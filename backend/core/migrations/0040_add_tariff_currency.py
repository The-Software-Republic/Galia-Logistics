from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("core", "0039_add_tariff_backend"),
    ]

    operations = [
        migrations.AddField(
            model_name="tariff",
            name="currency",
            field=models.ForeignKey(blank=True, null=True, on_delete=models.deletion.PROTECT, related_name="tariffs", to="core.currency", verbose_name="Currency"),
        ),
    ]
