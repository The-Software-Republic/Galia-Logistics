from django.core.management.base import BaseCommand
from core.models import ChargeConcept, Currency


class Command(BaseCommand):
    help = 'Seed charge concept catalog (T3.2)'

    def handle(self, *args, **options):
        usd, _ = Currency.objects.get_or_create(code='USD', defaults={'name': 'US Dollar', 'symbol': '$'})

        concepts = [
            # Freight charges
            {'code': 'OCN_FRT', 'name': 'Ocean Freight', 'type': 'FREIGHT', 'default_amount': 1500},
            {'code': 'AIR_FRT', 'name': 'Air Freight', 'type': 'FREIGHT', 'default_amount': 3000},
            {'code': 'ROAD_FRT', 'name': 'Road Freight', 'type': 'FREIGHT', 'default_amount': 800},
            # Handling charges
            {'code': 'PORT_THC', 'name': 'Port Terminal Handling', 'type': 'HANDLING', 'default_amount': 350},
            {'code': 'WREHSE', 'name': 'Warehouse Handling', 'type': 'HANDLING', 'default_amount': 250},
            {'code': 'CUSTOMS_CLR', 'name': 'Customs Clearance', 'type': 'HANDLING', 'default_amount': 200},
            # Documentation
            {'code': 'BL_CHG', 'name': 'Bill of Lading', 'type': 'DOCUMENTATION', 'default_amount': 50},
            {'code': 'SI_CHG', 'name': 'Shipping Instructions', 'type': 'DOCUMENTATION', 'default_amount': 30},
            {'code': 'AMS_CHG', 'name': 'AMS Filing', 'type': 'DOCUMENTATION', 'default_amount': 25},
            {'code': 'INV_CHG', 'name': 'Invoice Processing', 'type': 'DOCUMENTATION', 'default_amount': 20},
            # Insurance
            {'code': 'CARGO_INS', 'name': 'Cargo Insurance', 'type': 'INSURANCE', 'default_amount': None},
            {'code': 'LIABILITY_INS', 'name': 'Liability Insurance', 'type': 'INSURANCE', 'default_amount': None},
            # Surcharges
            {'code': 'BAF', 'name': 'Bunker Adjustment Factor', 'type': 'SURCHARGE', 'default_amount': None},
            {'code': 'CAF', 'name': 'Currency Adjustment Factor', 'type': 'SURCHARGE', 'default_amount': None},
            {'code': 'PSS', 'name': 'Peak Season Surcharge', 'type': 'SURCHARGE', 'default_amount': None},
            {'code': 'EBS', 'name': 'Equipment Imbalance', 'type': 'SURCHARGE', 'default_amount': None},
            {'code': 'OOG_CHG', 'name': 'Out of Gauge Charge', 'type': 'SURCHARGE', 'default_amount': 500},
            {'code': 'HAZMAT', 'name': 'Hazardous Material Handling', 'type': 'SURCHARGE', 'default_amount': 300},
            # Discounts
            {'code': 'VOL_DISC', 'name': 'Volume Discount', 'type': 'DISCOUNT', 'default_amount': None},
            {'code': 'CUST_DISC', 'name': 'Customer Loyalty Discount', 'type': 'DISCOUNT', 'default_amount': None},
            {'code': 'SEASONAL_DISC', 'name': 'Seasonal Discount', 'type': 'DISCOUNT', 'default_amount': None},
            # Other
            {'code': 'MISC_CHG', 'name': 'Miscellaneous Charge', 'type': 'OTHER', 'default_amount': None},
            {'code': 'ADMIN_FEE', 'name': 'Administrative Fee', 'type': 'OTHER', 'default_amount': 100},
        ]

        created_count = 0
        for concept in concepts:
            obj, created = ChargeConcept.objects.get_or_create(
                code=concept['code'],
                defaults={
                    'name': concept['name'],
                    'type': concept['type'],
                    'default_amount': concept['default_amount'],
                    'currency': usd if concept['default_amount'] else None,
                }
            )
            if created:
                created_count += 1

        self.stdout.write(f'✓ Seeded {created_count} new charge concepts (total: {ChargeConcept.objects.count()})')
