from django.core.management.base import BaseCommand
from core.models import Zone


class Command(BaseCommand):
    help = 'Seed tariff zones'

    def handle(self, *args, **options):
        zones = [
            {'code': 'AP', 'name': 'Asia-Pacific', 'description': 'Asia-Pacific tariff zone', 'region': 'Asia-Pacific', 'country': '', 'transport_mode': 'MULTIMODAL'},
            {'code': 'EU', 'name': 'European Union', 'description': 'European Union tariff zone', 'region': 'Europe', 'country': '', 'transport_mode': 'MULTIMODAL'},
            {'code': 'AM', 'name': 'Americas', 'description': 'Americas tariff zone', 'region': 'Americas', 'country': '', 'transport_mode': 'MULTIMODAL'},
            {'code': 'ME', 'name': 'Middle East', 'description': 'Middle East tariff zone', 'region': 'Middle East', 'country': '', 'transport_mode': 'MULTIMODAL'},
            {'code': 'AF', 'name': 'Africa', 'description': 'Africa tariff zone', 'region': 'Africa', 'country': '', 'transport_mode': 'MULTIMODAL'},
        ]

        zone_count = 0
        for zone in zones:
            obj, created = Zone.objects.get_or_create(
                code=zone['code'],
                defaults={
                    'name': zone['name'],
                    'description': zone['description'],
                    'region': zone['region'],
                    'country': zone['country'],
                    'transport_mode': zone['transport_mode'],
                }
            )
            if created:
                zone_count += 1

        self.stdout.write(f'✓ Seeded {zone_count} zones (total: {Zone.objects.count()})')
