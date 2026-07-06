# Generated migration for Contract - Party relationship
# Adding reverse FK from Contract to Party via customer_party

import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('core', '0067_commercial_interaction'),
    ]

    operations = [
        migrations.AddField(
            model_name='contract',
            name='customer_party',
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.PROTECT,
                related_name='contracts',
                to='core.party',
                verbose_name='Customer party'
            ),
        ),
    ]
