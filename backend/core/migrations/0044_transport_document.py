from django.db import migrations, models
import django.db.models.deletion
import uuid


class Migration(migrations.Migration):

    dependencies = [
        ("core", "0043_file_wrapper_operational_links"),
    ]

    operations = [
        migrations.CreateModel(
            name="TransportDocument",
            fields=[
                ("id", models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ("created_at", models.DateTimeField(auto_now_add=True, db_index=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("doc_number", models.CharField(db_index=True, max_length=100, unique=True, verbose_name="Document number")),
                ("doc_type", models.CharField(choices=[("commercial_invoice", "Commercial invoice"), ("packing_list", "Packing list"), ("customs_authorization", "Customs authorization"), ("cr_receipt", "CR / warehouse receipt"), ("HBL", "House BL"), ("MBL", "Master BL"), ("shipping_instruction", "Shipping instruction"), ("release_email", "Release email"), ("agent_packet", "Agent packet"), ("invoice", "Invoice"), ("credit_note", "Credit note"), ("other", "Other")], db_index=True, default="other", max_length=40, verbose_name="Document type")),
                ("version", models.PositiveIntegerField(default=1, verbose_name="Version")),
                ("status", models.CharField(choices=[("draft", "Draft"), ("sent", "Sent"), ("received", "Received"), ("under_review", "Under review"), ("approved", "Approved"), ("rejected", "Rejected"), ("released", "Released"), ("archived", "Archived")], db_index=True, default="draft", max_length=20, verbose_name="Status")),
                ("release_status", models.CharField(choices=[("draft", "Draft"), ("sent", "Sent"), ("received", "Received"), ("under_review", "Under review"), ("approved", "Approved"), ("rejected", "Rejected"), ("released", "Released"), ("archived", "Archived")], db_index=True, default="draft", max_length=20, verbose_name="Release status")),
                ("file_name", models.CharField(blank=True, default="", max_length=255, verbose_name="File name")),
                ("notes", models.TextField(blank=True, default="", verbose_name="Notes")),
                ("bill_of_lading", models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="transport_documents", to="core.billoflading", verbose_name="Bill of Lading")),
                ("booking", models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="transport_documents", to="core.booking", verbose_name="Booking")),
                ("container", models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="transport_documents", to="core.container", verbose_name="Container")),
                ("file", models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="transport_documents", to="core.file", verbose_name="File / Expediente")),
                ("shipment", models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="transport_documents", to="core.shipment", verbose_name="Shipment")),
                ("shipping_instruction", models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="transport_documents", to="core.shippinginstruction", verbose_name="Shipping Instruction")),
            ],
            options={
                "db_table": "transport_document",
                "ordering": ["-created_at"],
            },
        ),
    ]
