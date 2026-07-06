from django.db import migrations, models

class Migration(migrations.Migration):
    dependencies = [
        ('core', '0065_zonecountry'),
    ]

    operations = [
        migrations.AlterField(
            model_name='location',
            name='country',
            field=models.CharField(max_length=2, db_index=True),
        ),
        migrations.AlterField(
            model_name='location',
            name='location_type',
            field=models.CharField(max_length=20, db_index=True),
        ),
        migrations.AlterField(
            model_name='location',
            name='is_active',
            field=models.BooleanField(default=True, db_index=True),
        ),
        migrations.AlterField(
            model_name='party',
            name='is_active',
            field=models.BooleanField(default=True, db_index=True),
        ),
        migrations.AlterField(
            model_name='route',
            name='mode',
            field=models.CharField(max_length=20, db_index=True),
        ),
        migrations.AlterField(
            model_name='route',
            name='is_active',
            field=models.BooleanField(default=True, db_index=True),
        ),
        migrations.AlterIndexTogether(
            name='location',
            index_together={('country', 'location_type'), ('country', 'is_active')},
        ),
        migrations.AlterIndexTogether(
            name='party',
            index_together={('is_active', 'parent_party')},
        ),
        migrations.AlterIndexTogether(
            name='route',
            index_together={('mode', 'is_active'), ('origin_location', 'destination_location')},
        ),
    ]
