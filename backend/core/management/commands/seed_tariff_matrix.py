from django.core.management.base import BaseCommand
from datetime import date
from core.models import TariffMatrix, TariffMatrixLine, Zone, Currency


class Command(BaseCommand):
    help = 'Seed tariff matrix with standard lane rates (T3.1)'

    def handle(self, *args, **options):
        # Get or create currency
        usd, _ = Currency.objects.get_or_create(code='USD', defaults={'name': 'US Dollar', 'symbol': '$'})

        # Create master matrix
        matrix, created = TariffMatrix.objects.get_or_create(
            code='STDRATE-2026-H1',
            defaults={
                'name': 'Standard Rates H1 2026',
                'version': 1,
                'valid_from': date(2026, 1, 1),
                'valid_to': date(2026, 6, 30),
                'currency': usd,
                'import_source': 'seed_command',
            }
        )

        if not created:
            self.stdout.write(f'Matrix {matrix.code} already exists')
            return

        # Get zones
        zones = {}
        for zone_code in ['AP', 'EU', 'AM', 'ME', 'AF']:
            try:
                zones[zone_code] = Zone.objects.get(code=zone_code)
            except Zone.DoesNotExist:
                self.stdout.write(f'⚠ Zone {zone_code} not found, skipping')
                continue

        # Define intra-zone and inter-zone rates
        rates = [
            # Intra-zone
            ('AP', 'AP', 1500),
            ('EU', 'EU', 1200),
            ('AM', 'AM', 2000),
            ('ME', 'ME', 1800),
            ('AF', 'AF', 2200),
            # Inter-zone (sample lanes)
            ('AP', 'EU', 3500),
            ('AP', 'AM', 4000),
            ('EU', 'AM', 3200),
            ('EU', 'ME', 2500),
            ('AM', 'AF', 3800),
            ('ME', 'AF', 2800),
        ]

        line_count = 0
        for origin_code, dest_code, base_rate in rates:
            if origin_code not in zones or dest_code not in zones:
                continue

            obj, created = TariffMatrixLine.objects.get_or_create(
                matrix=matrix,
                origin_zone=zones[origin_code],
                dest_zone=zones[dest_code],
                defaults={
                    'base_rate': base_rate,
                    'min_charge': 500,
                }
            )
            if created:
                line_count += 1

        self.stdout.write(f'✓ Created matrix {matrix.code} with {line_count} rate lines')
