from django.db import migrations, models
import django.db.models.deletion
import uuid


class Migration(migrations.Migration):

    dependencies = [
        ("core", "0035_add_nvocc_milestone_backend"),
    ]

    operations = [
        migrations.CreateModel(
            name="EventTracking",
            fields=[
                ("id", models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ("created_at", models.DateTimeField(auto_now_add=True, db_index=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("event_code", models.CharField(db_index=True, max_length=50, verbose_name="Event code")),
                (
                    "event_type",
                    models.CharField(
                        choices=[
                            ("operational", "Operational"),
                            ("document", "Document"),
                            ("customs", "Customs"),
                            ("carrier", "Carrier"),
                            ("warehouse", "Warehouse"),
                            ("exception", "Exception"),
                        ],
                        db_index=True,
                        default="operational",
                        max_length=20,
                        verbose_name="Event type",
                    ),
                ),
                ("event_timestamp", models.DateTimeField(db_index=True, verbose_name="Event timestamp")),
                ("location", models.CharField(blank=True, default="", max_length=255, verbose_name="Location")),
                ("source", models.CharField(db_index=True, max_length=100, verbose_name="Source")),
                ("notes", models.TextField(blank=True, default="", verbose_name="Notes")),
                (
                    "booking",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.PROTECT,
                        related_name="event_trackings",
                        to="core.booking",
                        verbose_name="Booking",
                    ),
                ),
                (
                    "container",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.PROTECT,
                        related_name="event_trackings",
                        to="core.container",
                        verbose_name="Container",
                    ),
                ),
                (
                    "milestone",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.PROTECT,
                        related_name="event_trackings",
                        to="core.milestone",
                        verbose_name="Milestone",
                    ),
                ),
                (
                    "shipment",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.PROTECT,
                        related_name="event_trackings",
                        to="core.shipment",
                        verbose_name="Shipment",
                    ),
                ),
            ],
            options={
                "db_table": "event_tracking",
                "ordering": ["-event_timestamp", "-created_at"],
            },
        ),
    ]
