"""
Seed 100 developers with diverse profiles, assignments, and absences.
"""
import random
from datetime import date, timedelta
from decimal import Decimal

from django.core.management.base import BaseCommand
from core.models import (
    User, TeamMember, Skill, TeamMemberSkillLevel,
    Absence, ProjectAssignment, Project,
)

random.seed(2026)
TODAY = date.today()

FIRST_NAMES = [
    "Adrian", "Beatriz", "Carlos", "Diana", "Eduardo", "Fatima", "Gabriel", "Helena",
    "Ivan", "Julia", "Kevin", "Laura", "Miguel", "Nuria", "Oscar", "Patricia",
    "Quique", "Rosa", "Santiago", "Teresa", "Ulises", "Valentina", "Walter", "Ximena",
    "Yago", "Zara", "Alejandro", "Blanca", "Cristian", "Dolores", "Emilio", "Fernanda",
    "Gonzalo", "Irene", "Joaquin", "Karla", "Luis", "Marta", "Nicolas", "Olga",
    "Pablo", "Raquel", "Sergio", "Tania", "Umberto", "Veronica", "Wilfredo", "Yasmin",
    "Andres", "Camila", "Diego", "Eva", "Felipe", "Gloria", "Hector", "Isabel",
    "Jaime", "Lina", "Manuel", "Natalia", "Octavio", "Pilar", "Ruben", "Silvia",
    "Tomas", "Ursula", "Victor", "Wendy", "Xavier", "Yolanda", "Alvaro", "Barbara",
    "Cesar", "Daniela", "Enrique", "Flor", "Guillermo", "Hannah", "Ignacio", "Jessica",
    "Kiko", "Lorena", "Marcos", "Noelia", "Omar", "Paloma", "Rafael", "Sandra",
    "Abel", "Celia", "Dario", "Elisa", "Franco", "Gema", "Hugo", "Ines",
    "Joel", "Karina", "Leo", "Monica",
]

LAST_NAMES = [
    "Garcia", "Rodriguez", "Martinez", "Lopez", "Gonzalez", "Hernandez", "Perez", "Sanchez",
    "Ramirez", "Torres", "Flores", "Rivera", "Gomez", "Diaz", "Cruz", "Morales",
    "Reyes", "Gutierrez", "Ortiz", "Ramos", "Vargas", "Castro", "Romero", "Jimenez",
    "Ruiz", "Alvarez", "Mendoza", "Medina", "Aguilar", "Vega", "Soto", "Delgado",
    "Navarro", "Fernandez", "Blanco", "Molina", "Carrillo", "Serrano", "Campos", "Rojas",
    "Espinoza", "Herrera", "Paredes", "Leon", "Ibarra", "Marin", "Acosta", "Pena",
    "Salazar", "Mora",
]

SKILL_SETS = {
    "Backend Python": ["Python", "Django", "PostgreSQL", "Redis", "Docker", "Git"],
    "Backend Java": ["Java", "PostgreSQL", "Docker", "Kubernetes", "CI/CD", "Git"],
    "Backend Node": ["Node.js", "TypeScript", "MongoDB", "Docker", "GraphQL", "Git"],
    "Backend .NET": [".NET", "PostgreSQL", "Docker", "CI/CD", "Git", "Jira"],
    "Backend Go": ["Go", "PostgreSQL", "Docker", "Kubernetes", "Terraform", "Git"],
    "Frontend React": ["React", "TypeScript", "GraphQL", "Git", "Figma", "Jira"],
    "Frontend Angular": ["Angular", "TypeScript", "Git", "Figma", "Jira", "CI/CD"],
    "Frontend Vue": ["Vue.js", "TypeScript", "Git", "Figma", "Node.js", "Jira"],
    "Fullstack Python": ["Python", "Django", "React", "TypeScript", "PostgreSQL", "Docker", "AWS", "Git"],
    "Fullstack Node": ["Node.js", "React", "TypeScript", "MongoDB", "Docker", "AWS", "Git", "GraphQL"],
    "DevOps": ["Docker", "Kubernetes", "AWS", "Terraform", "CI/CD", "Python", "Git", "Jenkins"],
    "Data Engineer": ["Python", "PostgreSQL", "AWS", "Docker", "Git", "Jira"],
    "Mobile": ["React", "TypeScript", "Git", "Figma", "Jira", "CI/CD"],
    "QA Automation": ["Python", "Git", "Docker", "CI/CD", "Jira", "Jenkins"],
    "Arquitecto": ["Python", "Java", "AWS", "Docker", "Kubernetes", "Terraform", "PostgreSQL", "CI/CD", "Git"],
}

ROLES_IN_PROJECT = [
    "Desarrollador Backend", "Desarrollador Frontend", "Fullstack Developer",
    "Tech Lead", "DevOps Engineer", "QA Engineer", "Scrum Master",
    "Analista Funcional", "Arquitecto de Software", "Data Engineer",
]


class Command(BaseCommand):
    help = "Seed 100 developers for operations module"

    def handle(self, *args, **options):
        self.stdout.write("=" * 60)
        self.stdout.write("  Seeding 100 Developers")
        self.stdout.write("=" * 60)

        # Ensure skills exist
        all_skill_names = set()
        for ss in SKILL_SETS.values():
            all_skill_names.update(ss)
        skills = {}
        for name in all_skill_names:
            s, _ = Skill.objects.get_or_create(name=name, defaults={"category": "TECH"})
            skills[name] = s
        # Domain skills
        for name in ["Finanzas", "Salud", "E-commerce", "Logistica", "Educacion", "Energia", "Telecomunicaciones", "Automocion", "Retail", "Seguros"]:
            s, _ = Skill.objects.get_or_create(name=name, defaults={"category": "DOMAIN"})
            skills[name] = s
        self.stdout.write(self.style.SUCCESS(f"  [OK] Skills: {Skill.objects.count()}"))

        # Create 100 users + team members
        seniorities = list(TeamMember.Seniority.values)
        sen_weights = [20, 30, 25, 15, 10]  # Junior 20%, Middle 30%, etc.
        sen_pool = []
        for s, w in zip(seniorities, sen_weights):
            sen_pool.extend([s] * w)

        costs = {"JUNIOR": 30, "MIDDLE": 50, "SENIOR": 70, "LEAD": 90, "ARCHITECT": 110}
        capacities = {"JUNIOR": 40, "MIDDLE": 40, "SENIOR": 40, "LEAD": 35, "ARCHITECT": 30}
        max_projects = {"JUNIOR": 2, "MIDDLE": 3, "SENIOR": 3, "LEAD": 4, "ARCHITECT": 5}

        profile_keys = list(SKILL_SETS.keys())
        domain_names = ["Finanzas", "Salud", "E-commerce", "Logistica", "Educacion", "Energia", "Telecomunicaciones", "Automocion", "Retail", "Seguros"]
        levels = list(TeamMemberSkillLevel.Level.values)
        level_by_sen = {
            "JUNIOR": ["BASIC", "BASIC", "INTERMEDIATE"],
            "MIDDLE": ["INTERMEDIATE", "INTERMEDIATE", "ADVANCED"],
            "SENIOR": ["ADVANCED", "ADVANCED", "EXPERT"],
            "LEAD": ["ADVANCED", "EXPERT", "EXPERT"],
            "ARCHITECT": ["EXPERT", "EXPERT", "EXPERT"],
        }

        members = []
        for i in range(100):
            fn = FIRST_NAMES[i % len(FIRST_NAMES)]
            ln = LAST_NAMES[i % len(LAST_NAMES)]
            username = f"dev_{i+1:03d}"

            user, created = User.objects.get_or_create(
                username=username,
                defaults={
                    "email": f"{username}@clienthub.local",
                    "first_name": fn,
                    "last_name": ln,
                    "role": User.Role.SUPPORT,
                },
            )
            if created:
                user.set_password("dev1234")
                user.save()

            sen = random.choice(sen_pool)
            profile_type = random.choice(profile_keys)
            n_domains = random.choice([0, 1, 1, 2])
            member_domains = ", ".join(random.sample(domain_names, n_domains)) if n_domains else ""

            tm, _ = TeamMember.objects.get_or_create(
                user=user,
                defaults={
                    "seniority": sen,
                    "weekly_capacity_hours": Decimal(str(capacities[sen])),
                    "hourly_cost": Decimal(str(costs[sen] + random.randint(-5, 15))),
                    "domain_experience": member_domains,
                    "max_concurrent_projects": max_projects[sen],
                    "is_active": random.random() > 0.05,  # 5% inactive
                },
            )
            members.append(tm)

            # Assign skills with appropriate levels
            skill_names = SKILL_SETS[profile_type]
            lvl_pool = level_by_sen[sen]
            for sn in skill_names:
                if sn in skills:
                    tm.skills.add(skills[sn])
                    TeamMemberSkillLevel.objects.get_or_create(
                        member=tm, skill=skills[sn],
                        defaults={"level": random.choice(lvl_pool)},
                    )

        self.stdout.write(self.style.SUCCESS(f"  [OK] Users: {User.objects.count()} | TeamMembers: {TeamMember.objects.count()}"))
        self.stdout.write(self.style.SUCCESS(f"  [OK] SkillLevels: {TeamMemberSkillLevel.objects.count()}"))

        # === Assignments ===
        projects = list(Project.objects.all())
        if not projects:
            self.stdout.write(self.style.WARNING("  No projects found. Run seed_data first."))
            return

        active_members = [m for m in members if m.is_active]

        # ~60% assigned, ~25% partially, ~15% bench
        assigned_count = int(len(active_members) * 0.60)
        partial_count = int(len(active_members) * 0.25)

        random.shuffle(active_members)
        fully_assigned = active_members[:assigned_count]
        partially_assigned = active_members[assigned_count:assigned_count + partial_count]
        bench = active_members[assigned_count + partial_count:]

        for member in fully_assigned:
            n_projects = random.randint(1, min(3, member.max_concurrent_projects))
            chosen_projects = random.sample(projects, min(n_projects, len(projects)))
            for proj in chosen_projects:
                alloc = random.choice([40, 50, 60, 80, 100]) // n_projects
                alloc = max(20, min(alloc, 100))
                start = TODAY - timedelta(days=random.randint(5, 90))
                end = TODAY + timedelta(days=random.randint(15, 120))
                ProjectAssignment.objects.create(
                    member=member, project=proj,
                    role_in_project=random.choice(ROLES_IN_PROJECT),
                    allocation_pct=alloc, start_date=start, end_date=end,
                    is_billable=random.random() > 0.15,
                    estimated_hours=Decimal(str(random.choice([60, 80, 120, 160, 200]))),
                )

        for member in partially_assigned:
            proj = random.choice(projects)
            alloc = random.choice([20, 30, 40, 50])
            start = TODAY - timedelta(days=random.randint(5, 60))
            end = TODAY + timedelta(days=random.randint(5, 60))
            ProjectAssignment.objects.create(
                member=member, project=proj,
                role_in_project=random.choice(ROLES_IN_PROJECT),
                allocation_pct=alloc, start_date=start,
                end_date=end,
                is_billable=random.random() > 0.3,
                estimated_hours=Decimal(str(random.choice([40, 60, 80]))),
            )

        # Some ending soon (for bench forecast)
        for member in random.sample(fully_assigned, min(15, len(fully_assigned))):
            ending = ProjectAssignment.objects.filter(member=member).order_by("-end_date").first()
            if ending and ending.end_date:
                ProjectAssignment.objects.filter(pk=ending.pk).update(
                    end_date=TODAY + timedelta(days=random.randint(3, 25))
                )

        self.stdout.write(self.style.SUCCESS(f"  [OK] Assignments: {ProjectAssignment.objects.count()}"))
        self.stdout.write(f"       Fully assigned: {len(fully_assigned)}, Partial: {len(partially_assigned)}, Bench: {len(bench)}")

        # === Absences ===
        abs_types = list(Absence.AbsenceType.values)
        for member in random.sample(active_members, min(40, len(active_members))):
            n_abs = random.randint(1, 2)
            for _ in range(n_abs):
                start = TODAY + timedelta(days=random.randint(-30, 45))
                duration = random.choice([1, 2, 3, 5, 7, 10, 14])
                Absence.objects.create(
                    member=member,
                    absence_type=random.choice(abs_types),
                    start_date=start,
                    end_date=start + timedelta(days=duration - 1),
                    status=random.choice([Absence.Status.APPROVED] * 3 + [Absence.Status.PENDING]),
                    notes=random.choice(["", "Vacaciones planificadas", "Dias de compensacion", "Formacion interna", "Asunto medico"]),
                )
        self.stdout.write(self.style.SUCCESS(f"  [OK] Absences: {Absence.objects.count()}"))

        self.stdout.write("=" * 60)
        self.stdout.write(self.style.SUCCESS("  100 developers seeded."))
