from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("core", "0050_agent_invoice_credit_note_relation"),
    ]

    operations = [
        migrations.AlterField(
            model_name="user",
            name="role",
            field=models.CharField(
                choices=[
                    ("ADMIN", "Administrador"),
                    ("COMMERCIAL", "Comercial"),
                    ("OPERATIONS", "Operaciones"),
                    ("DOCUMENTATION", "Documentación"),
                    ("READ_ONLY", "Solo lectura"),
                    ("SALES", "Comercial"),
                    ("SUPPORT", "Soporte"),
                ],
                db_index=True,
                default="COMMERCIAL",
                max_length=15,
            ),
        ),
    ]
