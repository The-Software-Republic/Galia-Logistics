from django.core.management.base import BaseCommand
from core.models import SurchargeCatalog


class Command(BaseCommand):
    help = 'Seed ocean freight surcharges'

    def handle(self, *args, **options):
        surcharges = [
            {'code': 'BAF', 'name': 'Bunker Adjustment Factor'},
            {'code': 'CAF', 'name': 'Currency Adjustment Factor'},
            {'code': 'WSF', 'name': 'Weather Surcharge'},
            {'code': 'PSS', 'name': 'Peak Season Surcharge'},
            {'code': 'THC', 'name': 'Terminal Handling Charge'},
            {'code': 'PHC', 'name': 'Port Handling Charge'},
            {'code': 'SOLAS', 'name': 'SOLAS Charge'},
            {'code': 'AMS', 'name': 'Automated Manifest System'},
            {'code': 'EBS', 'name': 'Equipment Imbalance Surcharge'},
            {'code': 'INS', 'name': 'Insurance'},
            {'code': 'CLC', 'name': 'Carrier Levy'},
            {'code': 'DOC', 'name': 'Documentation Charge'},
            {'code': 'BL', 'name': 'Bill of Lading'},
            {'code': 'OBL', 'name': 'Original Bill of Lading'},
            {'code': 'PU', 'name': 'Pick-up Charge'},
            {'code': 'DEL', 'name': 'Delivery Charge'},
            {'code': 'LDD', 'name': 'Late Delivery Allowance'},
            {'code': 'DGF', 'name': 'Dangerous Goods Handling'},
            {'code': 'OOG', 'name': 'Out of Gauge Charge'},
            {'code': 'AW', 'name': 'All-Water Surcharge'},
        ]

        created_count = 0
        for surcharge in surcharges:
            obj, created = SurchargeCatalog.objects.get_or_create(
                code=surcharge['code'],
                defaults={'name': surcharge['name']}
            )
            if created:
                created_count += 1

        self.stdout.write(f'✓ Seeded {created_count} new surcharges (total: {SurchargeCatalog.objects.count()})')
