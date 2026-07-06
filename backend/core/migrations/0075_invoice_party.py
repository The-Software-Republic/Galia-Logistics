from django.db import migrations


def purge_legacy_crm_invoices(apps, schema_editor):
    """Los Invoice existentes cuelgan de Client (CRM legacy) sin equivalente en Party.
    No hay forma fiel de migrarlos; se purgan junto con sus dependientes directos,
    siguiendo el mismo criterio de purga CRM aplicado en Fase 0."""
    Commission = apps.get_model("core", "Commission")
    Payment = apps.get_model("core", "Payment")
    CreditNote = apps.get_model("core", "CreditNote")
    InvoiceLine = apps.get_model("core", "InvoiceLine")
    Invoice = apps.get_model("core", "Invoice")

    Commission.objects.all().delete()
    Payment.objects.all().delete()
    CreditNote.objects.all().delete()
    InvoiceLine.objects.all().delete()
    Invoice.objects.all().delete()


class Migration(migrations.Migration):

    dependencies = [
        ("core", "0074_party_customer_tier"),
    ]

    operations = [
        migrations.RunPython(purge_legacy_crm_invoices, migrations.RunPython.noop),
    ]
