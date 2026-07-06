from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ("core", "0075_invoice_party"),
    ]

    operations = [
        migrations.RemoveField(model_name="invoice", name="client"),
        migrations.RemoveField(model_name="invoice", name="project"),
        migrations.RemoveField(model_name="invoice", name="client_business_name_frozen"),
        migrations.RemoveField(model_name="invoice", name="client_tax_id_frozen"),
        migrations.RemoveField(model_name="invoiceline", name="product"),
        migrations.AddField(
            model_name="invoice",
            name="customer_party",
            field=models.ForeignKey(default=None, on_delete=django.db.models.deletion.PROTECT, related_name="invoices", to="core.party", verbose_name="Cliente"),
            preserve_default=False,
        ),
        migrations.AddField(
            model_name="invoice",
            name="booking",
            field=models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="invoices", to="core.booking", verbose_name="Booking"),
        ),
        migrations.AddField(
            model_name="invoice",
            name="shipment",
            field=models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="invoices", to="core.shipment", verbose_name="Shipment"),
        ),
        migrations.AddField(
            model_name="invoice",
            name="currency",
            field=models.ForeignKey(default=None, on_delete=django.db.models.deletion.PROTECT, related_name="invoices", to="core.currency", verbose_name="Divisa"),
            preserve_default=False,
        ),
        migrations.AddField(
            model_name="invoice",
            name="customer_name_frozen",
            field=models.CharField(blank=True, default="", max_length=255, verbose_name="Razón social (congelada)"),
        ),
        migrations.AddField(
            model_name="invoice",
            name="customer_tax_id_frozen",
            field=models.CharField(blank=True, default="", max_length=50, verbose_name="NIF/CIF (congelado)"),
        ),
        migrations.AddField(
            model_name="invoice",
            name="customer_address_frozen",
            field=models.TextField(blank=True, default="", verbose_name="Dirección fiscal (congelada)"),
        ),
        migrations.AddField(
            model_name="invoice",
            name="notes",
            field=models.TextField(blank=True, default="", verbose_name="Notas / Condiciones de pago"),
        ),
        migrations.AddField(
            model_name="invoice",
            name="send_status",
            field=models.CharField(choices=[("NOT_SENT", "No enviada"), ("PENDING", "Enviando"), ("SENT", "Enviada"), ("FAILED", "Fallo de envío")], db_index=True, default="NOT_SENT", max_length=10, verbose_name="Estado de envío"),
        ),
        migrations.AddField(
            model_name="invoice",
            name="sent_at",
            field=models.DateTimeField(blank=True, null=True, verbose_name="Enviada el"),
        ),
        migrations.AddField(
            model_name="invoice",
            name="sent_to_email",
            field=models.EmailField(blank=True, default="", max_length=254, verbose_name="Enviada a"),
        ),
        migrations.AddField(
            model_name="invoice",
            name="send_error",
            field=models.TextField(blank=True, default="", verbose_name="Error de envío"),
        ),
        migrations.AlterField(
            model_name="invoice",
            name="invoice_number",
            field=models.CharField(blank=True, db_index=True, max_length=20, unique=True, verbose_name="Nº Factura"),
        ),
        migrations.AlterField(
            model_name="invoice",
            name="subtotal",
            field=models.DecimalField(decimal_places=2, default=0, max_digits=14),
        ),
        migrations.AlterField(
            model_name="invoice",
            name="tax",
            field=models.DecimalField(decimal_places=2, default=0, max_digits=14),
        ),
        migrations.AlterField(
            model_name="invoice",
            name="total",
            field=models.DecimalField(decimal_places=2, default=0, max_digits=14),
        ),
        migrations.AlterField(
            model_name="invoice",
            name="quotation",
            field=models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="invoices", to="core.quotation"),
        ),
        migrations.AddField(
            model_name="invoiceline",
            name="rate_concept",
            field=models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="invoice_lines", to="core.rateconcept", verbose_name="Concepto tarifario"),
        ),
        migrations.AddField(
            model_name="invoiceline",
            name="source_quotation_line",
            field=models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="invoice_lines", to="core.quotationline", verbose_name="Línea de cotización de origen"),
        ),
    ]
