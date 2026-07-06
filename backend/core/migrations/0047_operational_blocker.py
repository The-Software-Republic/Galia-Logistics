from django.db import migrations, models
import django.db.models.deletion
import uuid


class Migration(migrations.Migration):

    dependencies = [
        ("core", "0046_agent_communication_packet"),
    ]

    operations = [
        migrations.CreateModel(
            name="OperationalBlocker",
            fields=[
                ("id", models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ("created_at", models.DateTimeField(auto_now_add=True, db_index=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("blocker_type", models.CharField(choices=[("missing_tariff", "Missing tariff"), ("missing_route", "Missing route"), ("missing_schedule", "Missing schedule"), ("missing_warehouse_reception", "Missing warehouse reception"), ("cargo_discrepancy", "Cargo discrepancy"), ("missing_customs_doc", "Missing customs/HS/IMO document"), ("missing_seal", "Missing seal"), ("missing_bl", "Missing HBL/MBL"), ("release_not_authorized", "Release not authorized")], db_index=True, max_length=40)),
                ("message", models.CharField(max_length=255, verbose_name="Message")),
                ("status", models.CharField(db_index=True, default="open", max_length=20, verbose_name="Status")),
                ("is_active", models.BooleanField(db_index=True, default=True, verbose_name="Is active")),
                ("booking", models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="operational_blockers", to="core.booking", verbose_name="Booking")),
                ("container", models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="operational_blockers", to="core.container", verbose_name="Container")),
                ("file", models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="operational_blockers", to="core.file", verbose_name="File / Expediente")),
                ("shipment", models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="operational_blockers", to="core.shipment", verbose_name="Shipment")),
                ("transport_document", models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="operational_blockers", to="core.transportdocument", verbose_name="Transport document")),
            ],
            options={
                "db_table": "operational_blocker",
                "ordering": ["-created_at"],
            },
        ),
    ]
