"""
Seed data for Operations module: TeamMembers, Skills, Assignments, Absences.
"""
import random
from datetime import date, timedelta
from decimal import Decimal

from django.core.management.base import BaseCommand
from core.models import (
    User, TeamMember, Skill, TeamMemberSkillLevel,
    Absence, ProjectAssignment, Project,
)

random.seed(77)
TODAY = date.today()


class Command(BaseCommand):
    help = "Seed operations module data"

    def handle(self, *args, **options):
        self.stdout.write("=" * 60)
        self.stdout.write("  Seeding Operations Module")
        self.stdout.write("=" * 60)

        # === Skills ===
        skills_data = [
            # --- Lenguajes de programacion ---
            ("Python", "TECH"), ("Java", "TECH"), ("JavaScript", "TECH"),
            ("TypeScript", "TECH"), ("C#", "TECH"), ("C++", "TECH"),
            ("Go", "TECH"), ("Rust", "TECH"), ("PHP", "TECH"),
            ("Swift", "TECH"), ("Kotlin", "TECH"), ("Dart", "TECH"),
            ("Ruby", "TECH"), ("Scala", "TECH"), ("R", "TECH"),
            # --- Frameworks Backend ---
            ("Django", "TECH"), ("FastAPI", "TECH"), ("Flask", "TECH"),
            ("Spring Boot", "TECH"), ("Express.js", "TECH"), ("NestJS", "TECH"),
            (".NET", "TECH"), ("ASP.NET Core", "TECH"), ("Laravel", "TECH"),
            ("Ruby on Rails", "TECH"), ("Gin", "TECH"),
            # --- Frameworks Frontend ---
            ("React", "TECH"), ("Angular", "TECH"), ("Vue.js", "TECH"),
            ("Next.js", "TECH"), ("Nuxt.js", "TECH"), ("Svelte", "TECH"),
            ("Astro", "TECH"), ("Tailwind CSS", "TECH"), ("Bootstrap", "TECH"),
            # --- Mobile ---
            ("React Native", "TECH"), ("Flutter", "TECH"), ("SwiftUI", "TECH"),
            ("Jetpack Compose", "TECH"), ("Ionic", "TECH"), ("Xamarin", "TECH"),
            # --- Bases de datos ---
            ("PostgreSQL", "TECH"), ("MySQL", "TECH"), ("SQL Server", "TECH"),
            ("Oracle DB", "TECH"), ("MongoDB", "TECH"), ("Redis", "TECH"),
            ("Elasticsearch", "TECH"), ("DynamoDB", "TECH"), ("Cassandra", "TECH"),
            ("Neo4j", "TECH"), ("SQLite", "TECH"),
            # --- Cloud & Infraestructura ---
            ("AWS", "TECH"), ("Azure", "TECH"), ("Google Cloud", "TECH"),
            ("Docker", "TECH"), ("Kubernetes", "TECH"), ("Serverless", "TECH"),
            ("Microservicios", "TECH"), ("API REST", "TECH"), ("GraphQL", "TECH"),
            ("gRPC", "TECH"), ("WebSockets", "TECH"),
            # --- Data & AI/ML ---
            ("Machine Learning", "TECH"), ("Deep Learning", "TECH"),
            ("TensorFlow", "TECH"), ("PyTorch", "TECH"), ("Pandas", "TECH"),
            ("Apache Spark", "TECH"), ("Power BI", "TECH"), ("Tableau", "TECH"),
            ("ETL", "TECH"), ("Data Warehouse", "TECH"),
            # --- DevOps & CI/CD ---
            ("Git", "TOOL"), ("GitHub Actions", "TOOL"), ("GitLab CI", "TOOL"),
            ("Jenkins", "TOOL"), ("Azure DevOps", "TOOL"), ("CircleCI", "TOOL"),
            ("ArgoCD", "TOOL"), ("Ansible", "TOOL"), ("Terraform", "TOOL"),
            ("Pulumi", "TOOL"), ("Helm", "TOOL"),
            # --- Testing & QA ---
            ("Jest", "TOOL"), ("Cypress", "TOOL"), ("Playwright", "TOOL"),
            ("Selenium", "TOOL"), ("JUnit", "TOOL"), ("Pytest", "TOOL"),
            ("SonarQube", "TOOL"), ("Postman", "TOOL"),
            # --- Herramientas de gestion ---
            ("Jira", "TOOL"), ("Confluence", "TOOL"), ("Notion", "TOOL"),
            ("Figma", "TOOL"), ("Miro", "TOOL"), ("Slack", "TOOL"),
            # --- Seguridad ---
            ("OWASP", "TOOL"), ("Vault", "TOOL"), ("Keycloak", "TOOL"),
            # --- Mensajeria & Streaming ---
            ("RabbitMQ", "TECH"), ("Apache Kafka", "TECH"), ("Celery", "TECH"),
            # --- Idiomas ---
            ("Castellano", "LANG"), ("Ingles", "LANG"), ("Frances", "LANG"),
            ("Aleman", "LANG"), ("Portugues", "LANG"), ("Italiano", "LANG"),
            ("Gallego", "LANG"), ("Catalan/Valenciano", "LANG"),
            ("Euskera", "LANG"), ("Asturiano", "LANG"), ("Aranes", "LANG"),
            ("Chino Mandarin", "LANG"), ("Arabe", "LANG"),
        ]
        skills = {}
        for name, cat in skills_data:
            s, _ = Skill.objects.get_or_create(name=name, defaults={"category": cat})
            skills[name] = s
        self.stdout.write(self.style.SUCCESS(f"  [OK] Skills: {Skill.objects.count()}"))

        # === TeamMembers ===
        seniorities = list(TeamMember.Seniority.values)
        costs = {"JUNIOR": 35, "MIDDLE": 50, "SENIOR": 70, "LEAD": 85, "ARCHITECT": 100}
        domains = [
            "Backend, APIs REST, microservicios",
            "Frontend React, mobile, UX",
            "Java enterprise, integraciones, legacy",
            "Full-stack Python/React, cloud AWS",
            "Frontend Vue.js, Node.js, e-commerce",
            "PHP/Laravel, WordPress, CMS",
            "DevOps, infraestructura, CI/CD",
            "Backend .NET, APIs, Azure",
            "Frontend React, diseno de producto",
            "Cloud native, Go, Kubernetes",
        ]
        skill_sets = [
            ["Python", "Django", "FastAPI", "PostgreSQL", "Docker", "AWS", "Git", "Celery", "Pytest"],
            ["React", "TypeScript", "Next.js", "Tailwind CSS", "Jest", "Figma", "Git", "GraphQL"],
            ["Java", "Spring Boot", ".NET", "PostgreSQL", "Docker", "Kubernetes", "Jenkins", "Git"],
            ["Python", "Django", "React", "TypeScript", "AWS", "Terraform", "GitHub Actions", "Redis"],
            ["Vue.js", "Nuxt.js", "Express.js", "MongoDB", "Docker", "Git", "Jira", "Cypress"],
            ["PHP", "Laravel", "React", "PostgreSQL", "Redis", "Docker", "Git", "Postman"],
            ["Python", "AWS", "Kubernetes", "Terraform", "Ansible", "Docker", "GitHub Actions", "Helm"],
            ["Angular", "TypeScript", "ASP.NET Core", "SQL Server", "Azure", "Azure DevOps", "Git"],
            ["React", "TypeScript", "Next.js", "GraphQL", "Docker", "AWS", "Figma", "Playwright"],
            ["Go", "Gin", "Kubernetes", "Docker", "AWS", "Terraform", "ArgoCD", "Apache Kafka"],
        ]

        users = list(User.objects.exclude(role=User.Role.ADMIN).order_by("username"))
        members = []
        for i, user in enumerate(users):
            sen = seniorities[i % len(seniorities)]
            tm, created = TeamMember.objects.get_or_create(
                user=user,
                defaults={
                    "seniority": sen,
                    "weekly_capacity_hours": Decimal("40.00"),
                    "hourly_cost": Decimal(str(costs.get(sen, 50))),
                    "domain_experience": domains[i % len(domains)],  # Perfil tecnico
                    "max_concurrent_projects": random.choice([2, 3, 3, 4]),
                    "is_active": True,
                },
            )
            members.append(tm)

            # Assign skills with levels
            member_skills = skill_sets[i % len(skill_sets)]
            levels = list(TeamMemberSkillLevel.Level.values)
            for sname in member_skills:
                if sname in skills:
                    tm.skills.add(skills[sname])
                    TeamMemberSkillLevel.objects.get_or_create(
                        member=tm, skill=skills[sname],
                        defaults={"level": random.choice(levels)},
                    )

        self.stdout.write(self.style.SUCCESS(f"  [OK] TeamMembers: {TeamMember.objects.count()}"))
        self.stdout.write(self.style.SUCCESS(f"  [OK] SkillLevels: {TeamMemberSkillLevel.objects.count()}"))

        # === Project Assignments ===
        projects = list(Project.objects.filter(
            status__in=[Project.Status.PLANNING, Project.Status.IN_PROGRESS, Project.Status.COMPLETED]
        ))
        roles = ["Desarrollador", "Tech Lead", "QA Engineer", "DevOps", "Analista", "Scrum Master"]

        for project in projects:
            n_members = random.randint(2, 4)
            assigned = random.sample(members, min(n_members, len(members)))
            for j, member in enumerate(assigned):
                alloc = random.choice([30, 40, 50, 60, 80, 100])
                start = TODAY - timedelta(days=random.randint(10, 120))
                end = start + timedelta(days=random.randint(60, 180))
                if project.status == Project.Status.COMPLETED:
                    end = TODAY - timedelta(days=random.randint(1, 30))
                ProjectAssignment.objects.get_or_create(
                    member=member, project=project,
                    defaults={
                        "role_in_project": roles[j % len(roles)],
                        "allocation_pct": alloc,
                        "start_date": start,
                        "end_date": end if random.random() > 0.2 else None,
                        "is_billable": random.choice([True, True, True, False]),
                        "estimated_hours": Decimal(str(random.choice([80, 120, 160, 200, 300]))),
                    },
                )
        self.stdout.write(self.style.SUCCESS(f"  [OK] Assignments: {ProjectAssignment.objects.count()}"))

        # === Absences ===
        abs_types = list(Absence.AbsenceType.values)
        abs_statuses = [Absence.Status.APPROVED, Absence.Status.APPROVED, Absence.Status.PENDING]
        for member in members:
            n_abs = random.randint(1, 3)
            for _ in range(n_abs):
                start = TODAY + timedelta(days=random.randint(-60, 60))
                duration = random.choice([1, 2, 3, 5, 5, 7, 10, 14])
                Absence.objects.create(
                    member=member,
                    absence_type=random.choice(abs_types),
                    start_date=start,
                    end_date=start + timedelta(days=duration - 1),
                    status=random.choice(abs_statuses),
                    notes=random.choice(["", "Solicitado con antelacion", "Dias de compensacion", "Vacaciones de verano"]),
                )
        self.stdout.write(self.style.SUCCESS(f"  [OK] Absences: {Absence.objects.count()}"))

        self.stdout.write("=" * 60)
        self.stdout.write(self.style.SUCCESS("  Operations seed completado."))
