from django.core.management.base import BaseCommand
from core.models import ContainerType, PackageType


class Command(BaseCommand):
    help = 'Seed ISO 6346 container types and package types'

    def handle(self, *args, **options):
        containers = [
            {'code': '20DC', 'name': '20ft Dry Container', 'capacity_cbm': 28},
            {'code': '40DC', 'name': '40ft Dry Container', 'capacity_cbm': 59},
            {'code': '40HC', 'name': '40ft High Cube', 'capacity_cbm': 67},
            {'code': '45HC', 'name': '45ft High Cube', 'capacity_cbm': 75},
        ]

        packages = [
            {'code': 'BOX', 'name': 'Box'},
            {'code': 'CRATE', 'name': 'Crate'},
            {'code': 'PALLET', 'name': 'Pallet'},
            {'code': 'BAG', 'name': 'Bag'},
            {'code': 'DRUM', 'name': 'Drum'},
            {'code': 'ROLL', 'name': 'Roll'},
            {'code': 'CASE', 'name': 'Case'},
            {'code': 'UNIT', 'name': 'Unit'},
        ]

        container_count = 0
        for cont in containers:
            obj, created = ContainerType.objects.get_or_create(
                iso_code=cont['code'],
                defaults={'name': cont['name'], 'internal_volume_m3': cont['capacity_cbm']}
            )
            if created:
                container_count += 1

        package_count = 0
        for pkg in packages:
            obj, created = PackageType.objects.get_or_create(
                code=pkg['code'],
                defaults={'name': pkg['name']}
            )
            if created:
                package_count += 1

        self.stdout.write(f'✓ Seeded {container_count} containers (total: {ContainerType.objects.count()})')
        self.stdout.write(f'✓ Seeded {package_count} package types (total: {PackageType.objects.count()})')
