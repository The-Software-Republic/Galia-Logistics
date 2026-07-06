# Generated manually to add authority role types

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('core', '0069_alter_contract_customer_party'),
    ]

    operations = [
        migrations.AlterField(
            model_name='party',
            name='role_taxonomy',
            field=models.CharField(
                choices=[
                    ('customer', 'Customer'),
                    ('shipper', 'Shipper'),
                    ('consignee', 'Consignee'),
                    ('agent', 'Agent/Forwarder'),
                    ('carrier', 'Carrier'),
                    ('warehouse', 'Warehouse'),
                    ('customs_broker', 'Customs Broker'),
                    ('supplier', 'Supplier'),
                    ('port_authority', 'Port Authority'),
                    ('airport_authority', 'Airport Authority'),
                    ('customs_authority', 'Customs Authority'),
                    ('other', 'Other')
                ],
                db_index=True,
                default='other',
                max_length=20,
                verbose_name='Operational role category'
            ),
        ),
    ]
