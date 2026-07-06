import django.db.models
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("core", "0064_chargeconcept_tariffmatrix_tariffdiscount_and_more"),
    ]

    operations = [
        migrations.SeparateDatabaseAndState(
            database_operations=[
                migrations.RunSQL(
                    sql=(
                        "ALTER TABLE zone "
                        "ADD COLUMN IF NOT EXISTS region varchar(100) NOT NULL DEFAULT '';"
                        "ALTER TABLE zone "
                        "ADD COLUMN IF NOT EXISTS country varchar(2) NOT NULL DEFAULT '';"
                        "ALTER TABLE zone "
                        "ADD COLUMN IF NOT EXISTS transport_mode varchar(20) NOT NULL DEFAULT '';"
                        "CREATE INDEX IF NOT EXISTS zone_region_idx ON zone (region);"
                        "CREATE INDEX IF NOT EXISTS zone_country_idx ON zone (country);"
                        "CREATE INDEX IF NOT EXISTS zone_transport_mode_idx ON zone (transport_mode);"
                    ),
                    reverse_sql=(
                        "DROP INDEX IF EXISTS zone_region_idx;"
                        "DROP INDEX IF EXISTS zone_country_idx;"
                        "DROP INDEX IF EXISTS zone_transport_mode_idx;"
                        "ALTER TABLE zone DROP COLUMN IF EXISTS transport_mode;"
                        "ALTER TABLE zone DROP COLUMN IF EXISTS region;"
                        "ALTER TABLE zone DROP COLUMN IF EXISTS country;"
                    ),
                ),
            ],
            state_operations=[
                migrations.AddField(
                    model_name="zone",
                    name="region",
                    field=models.CharField(blank=True, db_index=True, default="", max_length=100, verbose_name="Region"),
                ),
                migrations.AddField(
                    model_name="zone",
                    name="country",
                    field=models.CharField(blank=True, db_index=True, default="", max_length=2, verbose_name="Country (ISO)"),
                ),
                migrations.AddField(
                    model_name="zone",
                    name="transport_mode",
                    field=models.CharField(blank=True, db_index=True, default="", max_length=20, verbose_name="Transport mode"),
                ),
            ],
        ),
    ]
