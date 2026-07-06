# Generated migration: reconcile operation_direction schema (NOT NULL → nullable with default)
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('core', '0072_alter_booking_operation_direction_and_more'),
    ]

    operations = [
        # Idempotent SQL: drop NOT NULL + set DEFAULT for operation_direction
        # where it was added by 0071 --fake but not properly constrained
        migrations.RunSQL(
            sql="""
            DO $$
            BEGIN
                -- Quotation.operation_direction
                IF EXISTS (
                    SELECT 1 FROM information_schema.columns
                    WHERE table_name='core_quotation' AND column_name='operation_direction'
                ) THEN
                    ALTER TABLE core_quotation
                        ALTER COLUMN operation_direction DROP NOT NULL,
                        ALTER COLUMN operation_direction SET DEFAULT '';
                END IF;

                -- Booking.operation_direction
                IF EXISTS (
                    SELECT 1 FROM information_schema.columns
                    WHERE table_name='core_booking' AND column_name='operation_direction'
                ) THEN
                    ALTER TABLE core_booking
                        ALTER COLUMN operation_direction DROP NOT NULL,
                        ALTER COLUMN operation_direction SET DEFAULT '';
                END IF;

                -- Shipment.operation_direction
                IF EXISTS (
                    SELECT 1 FROM information_schema.columns
                    WHERE table_name='core_shipment' AND column_name='operation_direction'
                ) THEN
                    ALTER TABLE core_shipment
                        ALTER COLUMN operation_direction DROP NOT NULL,
                        ALTER COLUMN operation_direction SET DEFAULT '';
                END IF;
            END $$;
            """,
            reverse_sql="-- Irreversible (schema reconciliation)"
        ),
        # Django state: AlterField to match (no-op if BD already correct)
        migrations.AlterField(
            model_name='quotation',
            name='operation_direction',
            field=models.CharField(
                blank=True, default='', max_length=20,
                choices=[('IMPORT', 'Import'), ('EXPORT', 'Export'), ('CROSS_TRADE', 'Cross Trade'), ('TRANSHIPMENT', 'Transhipment')],
                verbose_name='Operation Direction (auto-detected from route)'
            ),
        ),
        migrations.AlterField(
            model_name='booking',
            name='operation_direction',
            field=models.CharField(
                blank=True, default='', max_length=20,
                choices=[('IMPORT', 'Import'), ('EXPORT', 'Export'), ('CROSS_TRADE', 'Cross Trade'), ('TRANSHIPMENT', 'Transhipment')],
                verbose_name='Operation Direction (auto-detected from route)'
            ),
        ),
        migrations.AlterField(
            model_name='shipment',
            name='operation_direction',
            field=models.CharField(
                blank=True, default='', max_length=20,
                choices=[('IMPORT', 'Import'), ('EXPORT', 'Export'), ('CROSS_TRADE', 'Cross Trade'), ('TRANSHIPMENT', 'Transhipment')],
                verbose_name='Operation Direction (auto-detected from route)'
            ),
        ),
    ]
