from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ("core", "0041_quotationline_source_snapshot"),
    ]

    operations = [
        migrations.CreateModel(
            name="WarehouseReception",
            fields=[
                ("id", models.UUIDField(default=__import__("uuid").uuid4, editable=False, primary_key=True, serialize=False)),
                ("created_at", models.DateTimeField(auto_now_add=True, db_index=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("receipt_number", models.CharField(blank=True, default="", db_index=True, max_length=100, verbose_name="Receipt number")),
                ("received_at", models.DateTimeField(blank=True, null=True, verbose_name="Received at")),
                ("package_count", models.PositiveIntegerField(default=0, verbose_name="Package count")),
                ("pallet_type", models.CharField(blank=True, default="", max_length=100, verbose_name="Pallet / package type")),
                ("length", models.DecimalField(blank=True, decimal_places=3, max_digits=10, null=True, verbose_name="Length")),
                ("width", models.DecimalField(blank=True, decimal_places=3, max_digits=10, null=True, verbose_name="Width")),
                ("height", models.DecimalField(blank=True, decimal_places=3, max_digits=10, null=True, verbose_name="Height")),
                ("volume", models.DecimalField(decimal_places=3, default="0.000", max_digits=12, verbose_name="Volume")),
                ("gross_weight", models.DecimalField(decimal_places=3, default="0.000", max_digits=12, verbose_name="Gross weight")),
                ("verified_weight", models.DecimalField(blank=True, decimal_places=3, max_digits=12, null=True, verbose_name="Verified weight")),
                ("declared_vs_received_notes", models.TextField(blank=True, default="", verbose_name="Declared vs received notes")),
                ("discrepancy_notes", models.TextField(blank=True, default="", verbose_name="Discrepancy notes")),
                ("large_bundle", models.BooleanField(default=False, verbose_name="Large bundle")),
                ("packing_ok", models.BooleanField(default=True, verbose_name="Packing OK")),
                ("notes", models.TextField(blank=True, default="", verbose_name="Notes")),
                ("booking", models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name="warehouse_receptions", to="core.booking", verbose_name="Booking")),
                ("warehouse_location", models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.PROTECT, related_name="warehouse_receptions", to="core.location", verbose_name="Warehouse location")),
                ("warehouse_party", models.ForeignKey(limit_choices_to={"roles__code__in": ["warehouse", "consolidator"]}, on_delete=django.db.models.deletion.PROTECT, related_name="warehouse_receptions", to="core.party", verbose_name="Warehouse party")),
            ],
            options={
                "db_table": "warehouse_reception",
                "ordering": ["-received_at", "-created_at"],
            },
        ),
    ]
