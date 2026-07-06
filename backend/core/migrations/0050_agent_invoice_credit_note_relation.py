from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("core", "0049_finance_export_batch"),
    ]

    operations = [
        migrations.AddField(
            model_name="agentcommunicationpacket",
            name="credit_note",
            field=models.ForeignKey(blank=True, null=True, on_delete=models.SET_NULL, related_name="agent_packets", to="core.creditnote", verbose_name="Credit note"),
        ),
        migrations.AddField(
            model_name="agentcommunicationpacket",
            name="invoice",
            field=models.ForeignKey(blank=True, null=True, on_delete=models.SET_NULL, related_name="agent_packets", to="core.invoice", verbose_name="Invoice"),
        ),
    ]
