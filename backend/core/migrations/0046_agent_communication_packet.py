from django.db import migrations, models
import django.db.models.deletion
import uuid


class Migration(migrations.Migration):

    dependencies = [
        ("core", "0045_bill_of_lading_operational_fields"),
    ]

    operations = [
        migrations.CreateModel(
            name="AgentCommunicationPacket",
            fields=[
                ("id", models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ("created_at", models.DateTimeField(auto_now_add=True, db_index=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("packet_number", models.CharField(db_index=True, max_length=100, unique=True, verbose_name="Packet number")),
                ("subject", models.CharField(blank=True, default="", max_length=255, verbose_name="Subject")),
                ("status", models.CharField(db_index=True, default="draft", max_length=20, verbose_name="Status")),
                ("notes", models.TextField(blank=True, default="", verbose_name="Notes")),
                ("destination_agent", models.ForeignKey(blank=True, limit_choices_to={"roles__code": "freight_forwarder"}, null=True, on_delete=django.db.models.deletion.PROTECT, related_name="destination_agent_packets", to="core.party", verbose_name="Destination agent")),
                ("file", models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="agent_packets", to="core.file", verbose_name="File / Expediente")),
                ("origin_agent", models.ForeignKey(blank=True, limit_choices_to={"roles__code": "freight_forwarder"}, null=True, on_delete=django.db.models.deletion.PROTECT, related_name="origin_agent_packets", to="core.party", verbose_name="Origin agent")),
            ],
            options={
                "db_table": "agent_communication_packet",
                "ordering": ["-created_at"],
            },
        ),
    ]
