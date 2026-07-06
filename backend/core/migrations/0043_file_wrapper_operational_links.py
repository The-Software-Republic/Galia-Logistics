from django.db import migrations, models
import django.db.models.deletion
import uuid


class Migration(migrations.Migration):

    dependencies = [
        ("core", "0042_warehouse_reception"),
    ]

    operations = [
        migrations.CreateModel(
            name="File",
            fields=[
                ("id", models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ("created_at", models.DateTimeField(auto_now_add=True, db_index=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("file_number", models.CharField(blank=True, default="", db_index=True, max_length=50, unique=True, verbose_name="File number")),
                ("operation_direction", models.CharField(choices=[("EXPORT", "Export"), ("IMPORT", "Import"), ("CROSS_TRADE", "Cross Trade")], db_index=True, default="EXPORT", max_length=15, verbose_name="Direction")),
                ("status", models.CharField(choices=[("open", "Open"), ("in_progress", "In progress"), ("awaiting_docs", "Awaiting docs"), ("closed", "Closed"), ("archived", "Archived")], db_index=True, default="open", max_length=20, verbose_name="Status")),
                ("title", models.CharField(blank=True, default="", max_length=255, verbose_name="Title")),
                ("notes", models.TextField(blank=True, default="", verbose_name="Notes")),
                ("agent_party", models.ForeignKey(blank=True, limit_choices_to={"roles__code": "freight_forwarder"}, null=True, on_delete=django.db.models.deletion.PROTECT, related_name="agent_files", to="core.party", verbose_name="Agent party")),
                ("customer_party", models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name="files", to="core.party", verbose_name="Customer party")),
                ("route", models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.PROTECT, related_name="files", to="core.route", verbose_name="Route")),
            ],
            options={
                "db_table": "file_case",
                "ordering": ["-created_at"],
            },
        ),
        migrations.AddField(
            model_name="booking",
            name="file",
            field=models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="bookings", to="core.file", verbose_name="File / Expediente"),
        ),
        migrations.AddField(
            model_name="shipment",
            name="file",
            field=models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="shipments", to="core.file", verbose_name="File / Expediente"),
        ),
        migrations.AddField(
            model_name="container",
            name="file",
            field=models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="containers", to="core.file", verbose_name="File / Expediente"),
        ),
        migrations.AddField(
            model_name="billoflading",
            name="file",
            field=models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="bills_of_lading", to="core.file", verbose_name="File / Expediente"),
        ),
        migrations.AddField(
            model_name="shippinginstruction",
            name="file",
            field=models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="shipping_instructions", to="core.file", verbose_name="File / Expediente"),
        ),
    ]
