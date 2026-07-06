from django.db import migrations, models
import uuid


class Migration(migrations.Migration):

    dependencies = [
        ("core", "0048_finance_export_line"),
    ]

    operations = [
        migrations.CreateModel(
            name="FinanceExportBatch",
            fields=[
                ("id", models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ("created_at", models.DateTimeField(auto_now_add=True, db_index=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("batch_id", models.CharField(db_index=True, max_length=100, unique=True, verbose_name="Batch id")),
                ("export_format", models.CharField(choices=[("csv", "CSV"), ("xlsx", "XLSX"), ("json", "JSON")], db_index=True, default="json", max_length=10, verbose_name="Export format")),
                ("status", models.CharField(choices=[("draft", "Draft"), ("ready", "Ready"), ("exported", "Exported"), ("failed", "Failed")], db_index=True, default="draft", max_length=20, verbose_name="Status")),
                ("exported_at", models.DateTimeField(blank=True, db_index=True, null=True, verbose_name="Exported at")),
                ("notes", models.TextField(blank=True, default="", verbose_name="Notes")),
            ],
            options={
                "db_table": "finance_export_batch",
                "ordering": ["-created_at"],
            },
        ),
    ]
