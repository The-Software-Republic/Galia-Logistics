"""
ClientHub - Operations Analytics Engine.
Capacity planning, skill matrix, billability tracking, conflict detection.
"""
from collections import defaultdict
from datetime import date, timedelta
from decimal import Decimal

from django.db.models import Sum, Q, Count

from .models import (
    TeamMember, TeamMemberSkillLevel, Absence, ProjectAssignment,
    Project, TimeEntry, Skill, User,
)


def _to_float(v):
    return float(v) if v else 0.0


# ==========================================================================
# 1. Capacity Planning - Heatmap & Bench
# ==========================================================================
def get_capacity_heatmap(weeks_ahead=6):
    """
    Returns per-member weekly utilization % for the next N weeks.
    Accounts for assignments, absences, and weekly capacity.
    """
    today = date.today()
    members = TeamMember.objects.filter(is_active=True).select_related("user")
    result = []

    for member in members:
        weekly_cap = float(member.weekly_capacity_hours)
        if weekly_cap <= 0:
            continue

        weeks_data = []
        for w in range(weeks_ahead):
            week_start = today + timedelta(weeks=w) - timedelta(days=today.weekday())
            week_end = week_start + timedelta(days=6)

            # Total allocation % for this week
            assignments = ProjectAssignment.objects.filter(
                member=member,
                start_date__lte=week_end,
            ).filter(Q(end_date__gte=week_start) | Q(end_date__isnull=True))
            total_alloc = sum(a.allocation_pct for a in assignments)

            # Absence days this week
            absences = Absence.objects.filter(
                member=member, status=Absence.Status.APPROVED,
                start_date__lte=week_end, end_date__gte=week_start,
            )
            absence_days = 0
            for ab in absences:
                s = max(ab.start_date, week_start)
                e = min(ab.end_date, week_end)
                absence_days += (e - s).days + 1
            # Max 5 working days
            available_days = max(0, 5 - min(absence_days, 5))
            available_pct = (available_days / 5) * 100

            # Effective utilization
            utilization = min(total_alloc, available_pct)
            capacity_used = total_alloc

            if available_pct < 100:
                status = "absence"
            elif capacity_used > 100:
                status = "overload"
            elif capacity_used >= 80:
                status = "high"
            elif capacity_used >= 50:
                status = "medium"
            else:
                status = "low"

            weeks_data.append({
                "week_start": week_start.isoformat(),
                "week_label": f"Sem {week_start.strftime('%d/%m')}",
                "allocation_pct": capacity_used,
                "available_pct": round(available_pct, 1),
                "absence_days": absence_days,
                "projects_count": assignments.count(),
                "status": status,
            })

        result.append({
            "id": str(member.pk),
            "user_id": str(member.user_id),
            "name": member.user.get_full_name(),
            "seniority": member.seniority,
            "weekly_capacity": weekly_cap,
            "weeks": weeks_data,
        })

    return result


def get_bench_forecast(days_ahead=30):
    """
    All active team members with their current status: occupied or available.
    Shows current assignments for occupied members.
    """
    today = date.today()

    members = TeamMember.objects.filter(is_active=True).select_related("user")

    result = []
    for member in members:
        # Current and upcoming assignments (not yet ended)
        active = ProjectAssignment.objects.filter(
            member=member,
        ).filter(
            Q(end_date__gte=today) | Q(end_date__isnull=True)
        ).select_related("project")

        current_assignments = []
        total_allocation = 0
        for a in active:
            current_assignments.append({
                "project": a.project.name,
                "role": a.role_in_project,
                "allocation_pct": a.allocation_pct,
                "start_date": a.start_date.isoformat(),
                "end_date": a.end_date.isoformat() if a.end_date else None,
            })
            total_allocation += a.allocation_pct

        is_occupied = len(current_assignments) > 0

        result.append({
            "id": str(member.pk),
            "name": member.user.get_full_name(),
            "seniority": member.seniority,
            "status": "OCUPADO" if is_occupied else "DISPONIBLE",
            "total_allocation": total_allocation,
            "current_assignments": current_assignments,
            "available_capacity": max(0, 100 - total_allocation),
        })

    # Sort: available first, then by name
    result.sort(key=lambda x: (0 if x["status"] == "DISPONIBLE" else 1, x["name"]))
    return result


# ==========================================================================
# 2. Skill Matrix
# ==========================================================================
def search_profiles(skills_filter=None, seniority=None, available_only=False):
    """
    Search team members by skills, seniority, and availability.
    """
    qs = TeamMember.objects.filter(is_active=True).select_related("user")

    if seniority:
        qs = qs.filter(seniority=seniority)

    if skills_filter:
        skill_names = [s.strip() for s in skills_filter.split(",") if s.strip()]
        for sn in skill_names:
            qs = qs.filter(
                Q(skills__name__icontains=sn) |
                Q(skill_levels__skill__name__icontains=sn)
            )

    if available_only:
        today = date.today()
        busy_members = ProjectAssignment.objects.filter(
            start_date__lte=today,
        ).filter(
            Q(end_date__gte=today) | Q(end_date__isnull=True)
        ).values("member_id").annotate(
            total_alloc=Sum("allocation_pct")
        ).filter(total_alloc__gte=100).values_list("member_id", flat=True)
        qs = qs.exclude(pk__in=busy_members)

    qs = qs.distinct()
    result = []
    for member in qs:
        skill_levels = TeamMemberSkillLevel.objects.filter(
            member=member
        ).select_related("skill")
        result.append({
            "id": str(member.pk),
            "name": member.user.get_full_name(),
            "email": member.user.email,
            "seniority": member.seniority,
            "domain_experience": member.domain_experience,
            "max_concurrent": member.max_concurrent_projects,
            "hourly_cost": str(member.hourly_cost),
            "skills": [
                {"name": sl.skill.name, "category": sl.skill.category, "level": sl.level}
                for sl in skill_levels
            ],
            "current_projects": ProjectAssignment.objects.filter(
                member=member, start_date__lte=date.today(),
            ).filter(
                Q(end_date__gte=date.today()) | Q(end_date__isnull=True)
            ).count(),
        })

    return result


# ==========================================================================
# 3. Billability / Utilization
# ==========================================================================
def get_utilization_report():
    """
    Utilization per team member based on current assignments and capacity.
    Shows: allocation, weekly hours assigned, estimated cost, projects.
    """
    today = date.today()

    members = TeamMember.objects.filter(is_active=True).select_related("user")
    result = []

    for member in members:
        # Active assignments (current + future, not ended)
        active = ProjectAssignment.objects.filter(
            member=member,
        ).filter(
            Q(end_date__gte=today) | Q(end_date__isnull=True)
        ).select_related("project")

        total_allocation = 0
        billable_allocation = 0
        projects = []
        for a in active:
            total_allocation += a.allocation_pct
            if a.is_billable:
                billable_allocation += a.allocation_pct
            projects.append({
                "project": a.project.name,
                "role": a.role_in_project,
                "allocation_pct": a.allocation_pct,
                "is_billable": a.is_billable,
                "estimated_hours": float(a.estimated_hours) if a.estimated_hours else None,
            })

        weekly_capacity = float(member.weekly_capacity_hours)
        assigned_hours_week = round(weekly_capacity * total_allocation / 100, 1)
        billable_hours_week = round(weekly_capacity * billable_allocation / 100, 1)
        non_billable_hours_week = round(assigned_hours_week - billable_hours_week, 1)
        hourly_cost = float(member.hourly_cost)
        weekly_cost = round(assigned_hours_week * hourly_cost, 2)
        monthly_cost = round(weekly_cost * 4.33, 2)

        result.append({
            "id": str(member.pk),
            "name": member.user.get_full_name(),
            "seniority": member.seniority,
            "weekly_capacity": weekly_capacity,
            "hourly_cost": hourly_cost,
            "total_allocation": total_allocation,
            "assigned_hours_week": assigned_hours_week,
            "billable_hours_week": billable_hours_week,
            "non_billable_hours_week": non_billable_hours_week,
            "weekly_cost": weekly_cost,
            "monthly_cost": monthly_cost,
            "num_projects": len(projects),
            "projects": projects,
        })

    result.sort(key=lambda x: x["total_allocation"], reverse=True)
    return result


# ==========================================================================
# 4. Conflict Detection
# ==========================================================================
def detect_conflicts():
    """
    Detect assignment conflicts: overallocation, overlaps, vacation conflicts.
    """
    today = date.today()
    alerts = []

    members = TeamMember.objects.filter(is_active=True).select_related("user")

    for member in members:
        # Current and future assignments (not ended)
        current = ProjectAssignment.objects.filter(
            member=member,
        ).filter(Q(end_date__gte=today) | Q(end_date__isnull=True)).select_related("project")

        total_alloc = sum(a.allocation_pct for a in current)
        project_count = current.count()

        # Multi-assignment alert
        if project_count > member.max_concurrent_projects:
            alerts.append({
                "type": "overload",
                "severity": "high",
                "member": member.user.get_full_name(),
                "member_id": str(member.pk),
                "message": f"{member.user.get_full_name()} asignado a {project_count} proyectos (max: {member.max_concurrent_projects})",
                "detail": [a.project.name for a in current],
            })

        # Over-allocation
        if total_alloc > 100:
            alerts.append({
                "type": "overallocation",
                "severity": "high",
                "member": member.user.get_full_name(),
                "member_id": str(member.pk),
                "message": f"{member.user.get_full_name()} tiene {total_alloc}% asignado (max 100%)",
                "detail": [f"{a.project.name}: {a.allocation_pct}%" for a in current],
            })

        # Vacation during critical milestones
        upcoming_absences = Absence.objects.filter(
            member=member,
            status__in=[Absence.Status.APPROVED, Absence.Status.PENDING],
            start_date__gte=today,
            start_date__lte=today + timedelta(days=30),
        )
        for absence in upcoming_absences:
            from .models import Milestone
            critical_milestones = Milestone.objects.filter(
                project__assignments__member=member,
                due_date__gte=absence.start_date,
                due_date__lte=absence.end_date,
                status__in=["PENDING", "DELAYED"],
            ).select_related("project")
            for ms in critical_milestones:
                alerts.append({
                    "type": "vacation_conflict",
                    "severity": "medium",
                    "member": member.user.get_full_name(),
                    "member_id": str(member.pk),
                    "message": f"Ausencia de {member.user.get_full_name()} ({absence.start_date} - {absence.end_date}) coincide con hito '{ms.name}'",
                    "detail": [ms.project.name, absence.get_absence_type_display()],
                })

    # Unassigned members (no current or future assignments)
    assigned_ids = set(
        ProjectAssignment.objects.filter(
            Q(end_date__gte=today) | Q(end_date__isnull=True)
        ).values_list("member_id", flat=True)
    )
    for member in members:
        if member.pk not in assigned_ids:
            last_end = ProjectAssignment.objects.filter(
                member=member
            ).order_by("-end_date").values_list("end_date", flat=True).first()
            if last_end and last_end < today:
                bench_days = (today - last_end).days
                detail_msg = f"{bench_days} dias sin asignacion"
            else:
                bench_days = None
                detail_msg = "Nunca ha sido asignado a un proyecto"

            alerts.append({
                "type": "sin_asignacion",
                "severity": "high",
                "member": member.user.get_full_name(),
                "member_id": str(member.pk),
                "message": f"{member.user.get_full_name()} no tiene ningun proyecto asignado",
                "detail": [member.seniority, detail_msg],
            })

    # Burnout risk (utilization > 95% based on allocation)
    for member in members:
        current = ProjectAssignment.objects.filter(
            member=member,
        ).filter(Q(end_date__gte=today) | Q(end_date__isnull=True))
        total_alloc = sum(a.allocation_pct for a in current)
        if 95 <= total_alloc <= 100:
            alerts.append({
                "type": "burnout_risk",
                "severity": "medium",
                "member": member.user.get_full_name(),
                "member_id": str(member.pk),
                "message": f"{member.user.get_full_name()} al {total_alloc}% de capacidad - riesgo de burnout",
                "detail": [f"{a.project.name}: {a.allocation_pct}%" for a in current],
            })

    alerts.sort(key=lambda x: {"high": 0, "medium": 1, "low": 2}.get(x["severity"], 3))
    return alerts


def get_resource_calendar(start_date=None, end_date=None):
    """Calendar events for operations: assignments, absences, milestones."""
    today = date.today()
    if not start_date:
        start_date = today - timedelta(days=30)
    if not end_date:
        end_date = today + timedelta(days=90)

    events = []

    # Assignments as events
    assignments = ProjectAssignment.objects.filter(
        start_date__lte=end_date,
    ).filter(
        Q(end_date__gte=start_date) | Q(end_date__isnull=True)
    ).select_related("member__user", "project")

    for a in assignments:
        events.append({
            "id": f"assign-{a.pk}",
            "title": f"{a.member.user.get_full_name()[:15]} → {a.project.name[:20]}",
            "start": a.start_date.isoformat(),
            "end": (a.end_date + timedelta(days=1)).isoformat() if a.end_date else end_date.isoformat(),
            "color": "#3b82f6" if a.is_billable else "#6b7280",
            "type": "assignment",
            "extendedProps": {
                "member": a.member.user.get_full_name(),
                "project": a.project.name,
                "role": a.role_in_project,
                "allocation": a.allocation_pct,
                "billable": a.is_billable,
            },
        })

    # Absences
    absences = Absence.objects.filter(
        status=Absence.Status.APPROVED,
        start_date__lte=end_date, end_date__gte=start_date,
    ).select_related("member__user")

    type_colors = {"VACATION": "#8b5cf6", "SICK": "#ef4444", "HOLIDAY": "#f59e0b", "PERSONAL": "#6b7280", "TRAINING": "#10b981"}
    for ab in absences:
        events.append({
            "id": f"absence-{ab.pk}",
            "title": f"🚫 {ab.member.user.get_full_name()[:15]} - {ab.get_absence_type_display()}",
            "start": ab.start_date.isoformat(),
            "end": (ab.end_date + timedelta(days=1)).isoformat(),
            "color": type_colors.get(ab.absence_type, "#6b7280"),
            "type": "absence",
            "extendedProps": {
                "member": ab.member.user.get_full_name(),
                "absence_type": ab.get_absence_type_display(),
                "days": (ab.end_date - ab.start_date).days + 1,
            },
        })

    return events


def suggest_replacement(member_id):
    """
    Suggest team members with similar skills and availability.
    """
    try:
        member = TeamMember.objects.get(pk=member_id)
    except TeamMember.DoesNotExist:
        return []

    member_skills = set(member.skills.values_list("id", flat=True))
    member_skill_levels = {
        sl.skill_id: sl.level
        for sl in TeamMemberSkillLevel.objects.filter(member=member)
    }

    candidates = TeamMember.objects.filter(
        is_active=True, seniority=member.seniority,
    ).exclude(pk=member.pk).select_related("user")

    scored = []
    for candidate in candidates:
        cand_skills = set(candidate.skills.values_list("id", flat=True))
        overlap = member_skills & cand_skills
        skill_match = len(overlap) / max(len(member_skills), 1) * 100

        # Availability check
        today = date.today()
        current_alloc = sum(
            a.allocation_pct for a in ProjectAssignment.objects.filter(
                member=candidate, start_date__lte=today,
            ).filter(Q(end_date__gte=today) | Q(end_date__isnull=True))
        )

        if skill_match > 0:
            scored.append({
                "id": str(candidate.pk),
                "name": candidate.user.get_full_name(),
                "seniority": candidate.seniority,
                "skill_match_pct": round(skill_match, 0),
                "current_allocation": current_alloc,
                "available_pct": max(0, 100 - current_alloc),
                "matching_skills": [
                    Skill.objects.get(pk=s).name for s in overlap
                ],
            })

    scored.sort(key=lambda x: (-x["skill_match_pct"], x["current_allocation"]))
    return scored[:5]


# ==========================================================================
# Summary KPIs
# ==========================================================================
def get_operations_kpis():
    """Overview KPIs for the operations dashboard."""
    today = date.today()
    members = TeamMember.objects.filter(is_active=True)
    total_members = members.count()

    # Active assignments
    active_assignments = ProjectAssignment.objects.filter(
        start_date__lte=today,
    ).filter(Q(end_date__gte=today) | Q(end_date__isnull=True))

    # Average allocation
    alloc_by_member = defaultdict(int)
    for a in active_assignments:
        alloc_by_member[a.member_id] += a.allocation_pct
    avg_alloc = round(sum(alloc_by_member.values()) / max(len(alloc_by_member), 1), 1)

    # Overloaded
    overloaded = sum(1 for v in alloc_by_member.values() if v > 100)

    # On bench (no assignments)
    assigned_ids = set(alloc_by_member.keys())
    on_bench = total_members - len(assigned_ids)

    # Billability (last 30 days)
    month_ago = today - timedelta(days=30)
    total_h = _to_float(TimeEntry.objects.filter(date__gte=month_ago).aggregate(t=Sum("hours"))["t"])
    billable_proj_ids = ProjectAssignment.objects.filter(is_billable=True).values_list("project_id", flat=True)
    billable_h = _to_float(TimeEntry.objects.filter(
        date__gte=month_ago, project_id__in=billable_proj_ids,
    ).aggregate(t=Sum("hours"))["t"])
    billability = round(billable_h / total_h * 100, 1) if total_h > 0 else 0

    # Conflicts
    conflicts = detect_conflicts()

    # Upcoming absences
    upcoming_abs = Absence.objects.filter(
        status=Absence.Status.APPROVED,
        start_date__gte=today,
        start_date__lte=today + timedelta(days=14),
    ).count()

    return {
        "total_members": total_members,
        "avg_allocation": avg_alloc,
        "overloaded": overloaded,
        "on_bench": on_bench,
        "billability_pct": billability,
        "active_assignments": active_assignments.count(),
        "conflicts_count": len(conflicts),
        "upcoming_absences": upcoming_abs,
    }
