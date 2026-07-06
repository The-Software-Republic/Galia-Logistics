from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("core", "0036_add_event_tracking_backend"),
    ]

    operations = [
        migrations.AddField(
            model_name="location",
            name="mode",
            field=models.CharField(
                choices=[
                    ("SEA", "Sea"),
                    ("AIR", "Air"),
                    ("ROAD", "Road"),
                    ("RAIL", "Rail"),
                    ("CABOTAGE", "Cabotage"),
                    ("MULTIMODAL", "Multimodal"),
                ],
                db_index=True,
                default="MULTIMODAL",
                max_length=20,
                verbose_name="Mode",
            ),
        ),
        migrations.AddField(
            model_name="location",
            name="parent_location",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=models.PROTECT,
                related_name="child_locations",
                to="core.location",
                verbose_name="Parent Location",
            ),
        ),
        migrations.AddField(
            model_name="location",
            name="operator_party",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=models.PROTECT,
                related_name="operated_locations",
                to="core.party",
                verbose_name="Operator Party",
            ),
        ),
        migrations.AddField(
            model_name="location",
            name="operator_name",
            field=models.CharField(blank=True, default="", max_length=255, verbose_name="Operator Name"),
        ),
        migrations.AddField(
            model_name="location",
            name="contact_name",
            field=models.CharField(blank=True, default="", max_length=255, verbose_name="Contact Name"),
        ),
        migrations.AddField(
            model_name="location",
            name="contact_email",
            field=models.EmailField(blank=True, default="", max_length=254, verbose_name="Contact Email"),
        ),
        migrations.AddField(
            model_name="location",
            name="contact_phone",
            field=models.CharField(blank=True, default="", max_length=100, verbose_name="Contact Phone"),
        ),
        migrations.AddField(
            model_name="location",
            name="website",
            field=models.URLField(blank=True, default="", verbose_name="Website"),
        ),
        migrations.AddField(
            model_name="location",
            name="state_province",
            field=models.CharField(blank=True, default="", max_length=100, verbose_name="State / Province"),
        ),
        migrations.AddField(
            model_name="location",
            name="iata_code",
            field=models.CharField(blank=True, default="", max_length=3, verbose_name="IATA Code"),
        ),
        migrations.AddField(
            model_name="location",
            name="scac_code",
            field=models.CharField(blank=True, default="", max_length=4, verbose_name="SCAC Code"),
        ),
        migrations.AddField(
            model_name="location",
            name="terminal_code",
            field=models.CharField(blank=True, default="", max_length=50, verbose_name="Terminal Code"),
        ),
        migrations.AddField(
            model_name="location",
            name="is_active",
            field=models.BooleanField(db_index=True, default=True, verbose_name="Is Active"),
        ),
        migrations.AlterField(
            model_name="location",
            name="location_type",
            field=models.CharField(
                choices=[
                    ("PORT", "Port"),
                    ("AIRPORT", "Airport"),
                    ("SEAPORT_TERMINAL", "Sea Port Terminal"),
                    ("AIR_CARGO_TERMINAL", "Air Cargo Terminal"),
                    ("CFS", "CFS / Consolidation Center"),
                    ("WAREHOUSE", "Warehouse"),
                    ("DEPOT", "Depot"),
                    ("YARD", "Container Yard"),
                    ("ROAD_HUB", "Road Hub"),
                    ("RAIL_TERMINAL", "Rail Terminal"),
                    ("DRY_PORT", "Dry Port"),
                    ("BORDER_CROSSING", "Border Crossing"),
                    ("CUSTOMS_OFFICE", "Customs Office"),
                    ("PICKUP_POINT", "Pickup Point"),
                    ("DELIVERY_POINT", "Delivery Point"),
                    ("DISTRIBUTION_CENTER", "Distribution Center"),
                    ("INLAND", "Inland"),
                    ("OTHER", "Other"),
                ],
                db_index=True,
                default="OTHER",
                max_length=20,
                verbose_name="Location Type",
            ),
        ),
    ]
