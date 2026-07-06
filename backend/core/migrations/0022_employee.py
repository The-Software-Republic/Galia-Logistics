import django.db.models.deletion
import uuid
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("core", "0021_features_hours_billing_technologies"),
    ]

    operations = [
        migrations.CreateModel(
            name="Employee",
            fields=[
                ("id", models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ("created_at", models.DateTimeField(auto_now_add=True, db_index=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                # Identificación
                ("first_name", models.CharField(max_length=100, verbose_name="Nombre")),
                ("last_name", models.CharField(max_length=100, verbose_name="Apellidos")),
                ("dni", models.CharField(max_length=20, unique=True, verbose_name="DNI/NIE")),
                ("sex", models.CharField(choices=[("M", "Hombre"), ("F", "Mujer"), ("O", "Otro")], max_length=1, verbose_name="Sexo")),
                ("birth_date", models.DateField(verbose_name="Fecha de nacimiento")),
                ("address", models.TextField(blank=True, default="", verbose_name="Dirección")),
                ("phone", models.CharField(blank=True, default="", max_length=30, verbose_name="Teléfono")),
                # Contacto
                ("email_mindden", models.EmailField(max_length=254, verbose_name="Email Mindden")),
                ("email_personal", models.EmailField(blank=True, default="", max_length=254, verbose_name="Email personal")),
                # Laboral
                ("social_security_number", models.CharField(blank=True, default="", max_length=30, verbose_name="Número Seguridad Social")),
                ("team", models.CharField(blank=True, default="", max_length=100, verbose_name="Equipo")),
                ("professional_group", models.CharField(blank=True, default="", max_length=100, verbose_name="Grupo profesional")),
                ("is_freelance", models.BooleanField(default=False, verbose_name="Autónomo")),
                # Contratación
                ("start_date", models.DateField(verbose_name="Fecha de alta")),
                ("end_date", models.DateField(blank=True, null=True, verbose_name="Fecha de baja")),
                ("contract_type", models.CharField(
                    choices=[("INDEFINIDO", "Indefinido"), ("PARCIAL", "Tiempo parcial"), ("TEMPORAL", "Temporal"), ("PRACTICAS", "Prácticas")],
                    default="INDEFINIDO", max_length=12, verbose_name="Tipo de contrato",
                )),
                ("is_subsidized", models.BooleanField(default=False, verbose_name="Perfil bonificado")),
                ("contract_signed", models.BooleanField(default=False, verbose_name="Contrato firmado")),
                ("rgpd_signed", models.BooleanField(default=False, verbose_name="RGPD firmado")),
                # Seguro de salud
                ("has_health_insurance", models.BooleanField(default=False, verbose_name="Seguro de salud")),
                ("insurance_insured_count", models.IntegerField(blank=True, null=True, verbose_name="Número de asegurados")),
                ("insurance_payer", models.CharField(
                    blank=True, default="",
                    choices=[("MINDDEN", "Mindden"), ("TRABAJADOR", "Trabajador")],
                    max_length=12, verbose_name="Pagador del seguro",
                )),
                # Estado
                ("status", models.CharField(
                    choices=[("ACTIVE", "Activo"), ("INACTIVE", "Baja")],
                    db_index=True, default="ACTIVE", max_length=10, verbose_name="Estado",
                )),
                # FK
                ("team_member", models.OneToOneField(
                    blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL,
                    related_name="employee", to="core.teammember",
                    verbose_name="Perfil operativo",
                )),
            ],
            options={
                "db_table": "employee",
                "ordering": ["last_name", "first_name"],
            },
        ),
    ]
