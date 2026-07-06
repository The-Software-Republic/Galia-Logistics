from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [
        ("core", "0065_zone_region_country_state"),
    ]

    operations = [
        migrations.RunSQL(
            sql=(
                "ALTER TABLE zone "
                "ADD COLUMN IF NOT EXISTS transport_mode varchar(20) NOT NULL DEFAULT '';"
                "CREATE INDEX IF NOT EXISTS zone_transport_mode_idx ON zone (transport_mode);"
            ),
            reverse_sql=(
                "DROP INDEX IF EXISTS zone_transport_mode_idx;"
                "ALTER TABLE zone DROP COLUMN IF EXISTS transport_mode;"
            ),
        ),
    ]
