"""
Migración: Nuevas funcionalidades
- TeamMember.seniority: RESPONSABLE + max_length 12
- Milestone.estimated_hours: horas de dedicación por hito
- ProjectAssignment.technologies: M2M a Skill para ML de staffing
- BillingCommunication: comunicación mensual de facturación por proyecto
"""
import django.db.models.deletion
import uuid
from decimal import Decimal
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("core", "0020_add_milestone_notes_and_assigned_members"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        # TeamMember.seniority: ampliar max_length para "RESPONSABLE"
        migrations.AlterField(
            model_name="teammember",
            name="seniority",
            field=models.CharField(
                choices=[
                    ("JUNIOR", "Junior"), ("MIDDLE", "Middle"), ("SENIOR", "Senior"),
                    ("LEAD", "Lead"), ("ARCHITECT", "Arquitecto"), ("RESPONSABLE", "Responsable"),
                ],
                db_index=True, default="MIDDLE", max_length=12,
            ),
        ),

        # Milestone.estimated_hours
        migrations.AddField(
            model_name="milestone",
            name="estimated_hours",
            field=models.DecimalField(
                blank=True, decimal_places=2, max_digits=8, null=True,
                verbose_name="Estimación de horas de dedicación",
            ),
        ),

        # ProjectAssignment.technologies (M2M a Skill)
        migrations.AddField(
            model_name="projectassignment",
            name="technologies",
            field=models.ManyToManyField(
                blank=True, related_name="project_assignments", to="core.skill",
                verbose_name="Tecnologías en el proyecto",
                help_text="Tecnologías que utiliza el recurso en este proyecto (para ML de staffing)",
            ),
        ),

        # BillingCommunication model
        migrations.CreateModel(
            name="BillingCommunication",
            fields=[
                ("id", models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ("created_at", models.DateTimeField(auto_now_add=True, db_index=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("month", models.DateField(help_text="Primer día del mes al que corresponde", verbose_name="Mes")),
                ("advance_pct", models.DecimalField(decimal_places=2, max_digits=5, verbose_name="% de avance del proyecto")),
                ("amount_to_bill", models.DecimalField(decimal_places=2, max_digits=14, verbose_name="Importe a facturar")),
                ("notes", models.TextField(blank=True, default="", verbose_name="Observaciones")),
                ("communicated_by", models.ForeignKey(
                    on_delete=django.db.models.deletion.PROTECT,
                    related_name="billing_communications",
                    to=settings.AUTH_USER_MODEL,
                    verbose_name="Comunicado por",
                )),
                ("project", models.ForeignKey(
                    on_delete=django.db.models.deletion.CASCADE,
                    related_name="billing_communications",
                    to="core.project",
                    verbose_name="Proyecto",
                )),
            ],
            options={
                "db_table": "billing_communication",
                "ordering": ["-month", "-created_at"],
                "unique_together": {("project", "month")},
            },
        ),
    ]
