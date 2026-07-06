from django.core.management.base import BaseCommand
from core.models import HSCode, CustomsRegime


class Command(BaseCommand):
    help = 'Seed HS Codes and Customs Regimes'

    def handle(self, *args, **options):
        # HS Codes
        hs_codes = [
            ('010120', 'Live horses', 'Animals'),
            ('020110', 'Beef - Fresh or Chilled', 'Meat'),
            ('100191', 'Wheat (excluding durum)', 'Cereals'),
            ('150710', 'Crude palm oil', 'Oils'),
            ('170199', 'Other sugars', 'Sugars'),
            ('190590', 'Other bread and pastry products', 'Bakery'),
            ('210690', 'Other food preparations', 'Food Prep'),
            ('240220', 'Cigarettes containing tobacco', 'Tobacco'),
            ('280300', 'Carbon monoxide', 'Chemicals'),
            ('290220', 'Propane', 'Hydrocarbons'),
            ('310210', 'Urea with nitrogen content', 'Fertilizers'),
            ('330250', 'Toilet waters', 'Cosmetics'),
            ('390210', 'Polypropylene', 'Plastics'),
            ('440399', 'Other sawn wood', 'Wood'),
            ('490110', 'Printed books', 'Publishing'),
            ('520100', 'Cotton (not carded or combed)', 'Textiles'),
            ('640299', 'Other footwear', 'Footwear'),
        ]

        # Customs Regimes
        regimes = [
            {'code': 'FREE', 'name': 'Free Trade'},
            {'code': 'BONDED', 'name': 'Bonded Warehouse'},
            {'code': 'TI', 'name': 'Temporary Import'},
            {'code': 'TRANSIT', 'name': 'Transit Goods'},
            {'code': 'EPZ', 'name': 'Export Processing Zone'},
            {'code': 'DPZ', 'name': 'Domestic Processing Zone'},
            {'code': 'SUSPENSION', 'name': 'Suspension'},
            {'code': 'DRAWBACK', 'name': 'Customs Drawback'},
        ]

        hs_count = 0
        for code, description, category in hs_codes:
            obj, created = HSCode.objects.get_or_create(
                code=code,
                defaults={'description': description}
            )
            if created:
                hs_count += 1

        regime_count = 0
        for regime in regimes:
            obj, created = CustomsRegime.objects.get_or_create(
                code=regime['code'],
                defaults={'name': regime['name']}
            )
            if created:
                regime_count += 1

        self.stdout.write(f'✓ Seeded {hs_count} new HS codes (total: {HSCode.objects.count()})')
        self.stdout.write(f'✓ Seeded {regime_count} customs regimes (total: {CustomsRegime.objects.count()})')
