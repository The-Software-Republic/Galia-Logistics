from django.core.management.base import BaseCommand
from core.models import Incoterm


class Command(BaseCommand):
    help = 'Seed Incoterms 2020 standard codes'

    def handle(self, *args, **options):
        codes = [
            ('EXW', 'Ex Works'),
            ('FCA', 'Free Carrier'),
            ('FAS', 'Free Alongside Ship'),
            ('FOB', 'Free on Board'),
            ('CFR', 'Cost and Freight'),
            ('CIF', 'Cost, Insurance and Freight'),
            ('CPT', 'Carriage Paid To'),
            ('CIP', 'Carriage and Insurance Paid To'),
            ('DAP', 'Delivered at Place'),
            ('DPU', 'Delivered at Place Unloaded'),
            ('DDP', 'Delivered Duty Paid'),
        ]

        created_count = 0
        for code, name in codes:
            obj, created = Incoterm.objects.get_or_create(
                code=code,
                defaults={'name': name}
            )
            if created:
                created_count += 1

        self.stdout.write(f'✓ Seeded {created_count} new Incoterms (total: {Incoterm.objects.count()})')
