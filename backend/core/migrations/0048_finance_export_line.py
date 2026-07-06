from django.db import migrations, models
import django.db.models.deletion
import uuid


class Migration(migrations.Migration):

    dependencies = [
        ("core", "0047_operational_blocker"),
    ]

    operations = [
        migrations.CreateModel(
            name="FinanceExportLine",
            fields=[
                ("id", models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ("created_at", models.DateTimeField(auto_now_add=True, db_index=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("source_type", models.CharField(choices=[("quotation", "Quotation"), ("booking", "Booking"), ("shipment", "Shipment"), ("file", "File")], db_index=True, max_length=20, verbose_name="Source type")),
                ("reference", models.CharField(blank=True, default="", max_length=100, verbose_name="Reference")),
                ("description", models.CharField(blank=True, default="", max_length=255, verbose_name="Description")),
                ("amount", models.DecimalField(decimal_places=2, default=0, max_digits=14, verbose_name="Amount")),
                ("exported", models.BooleanField(db_index=True, default=False, verbose_name="Exported")),
                ("export_batch_id", models.CharField(blank=True, default="", db_index=True, max_length=100, verbose_name="Export batch id")),
                ("notes", models.TextField(blank=True, default="", verbose_name="Notes")),
                ("currency", models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.PROTECT, related_name="finance_export_lines", to="core.currency", verbose_name="Currency")),
                ("cost_amount", models.DecimalField(decimal_places=2, default=0, max_digits=14, verbose_name="Cost amount")),
                ("sell_amount", models.DecimalField(decimal_places=2, default=0, max_digits=14, verbose_name="Sell amount")),
                ("roe_rate", models.DecimalField(decimal_places=4, default=1, max_digits=8, verbose_name="ROE")),
                ("tax_amount", models.DecimalField(decimal_places=2, default=0, max_digits=14, verbose_name="Tax amount")),
                ("customer_party", models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.PROTECT, related_name="finance_export_lines", to="core.party", verbose_name="Customer party")),
                ("file", models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="finance_export_lines", to="core.file", verbose_name="File / Expediente")),
                ("quotation", models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="finance_export_lines", to="core.quotation", verbose_name="Quotation")),
                ("quotation_line", models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="finance_export_lines", to="core.quotationline", verbose_name="Quotation line")),
                ("booking", models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="finance_export_lines", to="core.booking", verbose_name="Booking")),
                ("shipment", models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="finance_export_lines", to="core.shipment", verbose_name="Shipment")),
            ],
            options={
                "db_table": "finance_export_line",
                "ordering": ["-created_at"],
                "indexes": [
                    models.Index(fields=["source_type", "exported"], name="finance_export_source_type_exported_idx"),
                    models.Index(fields=["export_batch_id"], name="finance_export_batch_idx"),
                ],
            },
        ),
    ]
