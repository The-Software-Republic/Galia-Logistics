from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ("core", "0044_transport_document"),
    ]

    operations = [
        migrations.AddField(
            model_name="billoflading",
            name="origin_location",
            field=models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="origin_bills_of_lading", to="core.location", verbose_name="Origin location"),
        ),
        migrations.AddField(
            model_name="billoflading",
            name="destination_location",
            field=models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="destination_bills_of_lading", to="core.location", verbose_name="Destination location"),
        ),
        migrations.AddField(
            model_name="billoflading",
            name="loading_location",
            field=models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="loading_bills_of_lading", to="core.location", verbose_name="Loading location"),
        ),
        migrations.AddField(
            model_name="billoflading",
            name="delivery_location",
            field=models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="delivery_bills_of_lading", to="core.location", verbose_name="Delivery location"),
        ),
        migrations.AddField(
            model_name="billoflading",
            name="vessel",
            field=models.CharField(blank=True, default="", max_length=100, verbose_name="Vessel"),
        ),
        migrations.AddField(
            model_name="billoflading",
            name="voyage",
            field=models.CharField(blank=True, default="", max_length=100, verbose_name="Voyage / service"),
        ),
        migrations.AddField(
            model_name="billoflading",
            name="freight_terms",
            field=models.CharField(blank=True, default="", max_length=30, verbose_name="Freight terms"),
        ),
        migrations.AddField(
            model_name="billoflading",
            name="package_count",
            field=models.PositiveIntegerField(blank=True, null=True, verbose_name="Package count"),
        ),
        migrations.AddField(
            model_name="billoflading",
            name="gross_weight",
            field=models.DecimalField(blank=True, decimal_places=3, max_digits=12, null=True, verbose_name="Gross weight"),
        ),
        migrations.AddField(
            model_name="billoflading",
            name="volume",
            field=models.DecimalField(blank=True, decimal_places=3, max_digits=12, null=True, verbose_name="Volume"),
        ),
        migrations.AddField(
            model_name="billoflading",
            name="hs_codes",
            field=models.TextField(blank=True, default="", verbose_name="HS codes"),
        ),
        migrations.AddField(
            model_name="billoflading",
            name="seal_numbers",
            field=models.TextField(blank=True, default="", verbose_name="Seal numbers"),
        ),
    ]
