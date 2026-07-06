from django.core.management.base import BaseCommand
from core.models import Party, Location, Route, Tariff, TariffLine, RateConcept, Currency, Zone
from decimal import Decimal
from datetime import datetime, timedelta


class Command(BaseCommand):
    help = "Seed NVOCC demo data"

    def log(self, msg):
        self.stdout.write(self.style.SUCCESS(f"✓ {msg}"))

    def handle(self, *args, **options):
        try:
            self.create_parties()
            self.create_locations()
            self.create_routes()
            self.create_tariffs()
            self.stdout.write(self.style.SUCCESS("\n✅ NVOCC demo data seeded successfully!"))
        except Exception as e:
            self.stdout.write(self.style.ERROR(f"\n❌ Error: {str(e)}"))
            raise

    def create_parties(self):
        self.stdout.write("\n📦 Creating parties...")

        parties_data = [
            ("Galia Logistics Spain", "shipper", "ES", "ES123456"),
            ("Galia Logistics Pakistan", "consignee", "PK", "PK123456"),
            ("Maersk Line", "carrier", "DK", "DK123456"),
            ("COSCO Shipping", "carrier", "CN", "CN123456"),
            ("DP World", "warehouse", "AE", "AE123456"),
            ("Customs Broker Plus", "customs_broker", "ES", "ES789012"),
            ("Global Freight", "agent", "ES", "ES345678"),
        ]

        for name, role, country, tax_id in parties_data:
            party, created = Party.objects.get_or_create(
                name=name,
                defaults={
                    "country": country,
                    "role_taxonomy": role,
                    "tax_id": tax_id,
                    "is_active": True,
                }
            )
            if created:
                self.log(f"Created {role}: {name}")

    def create_locations(self):
        self.stdout.write("\n🌍 Creating locations...")

        locations_data = [
            ("ESBIO", "Bilbao", "ES", "port"),
            ("ESALG", "Algeciras", "ES", "port"),
            ("PKKAR", "Karachi", "PK", "port"),
            ("CNSHA", "Shanghai", "CN", "port"),
            ("CNSHA", "Singapore", "SG", "port"),
            ("AEDXB", "Dubai", "AE", "port"),
        ]

        for unlocode, city, country, loc_type in locations_data:
            location, created = Location.objects.get_or_create(
                unlocode=unlocode,
                defaults={
                    "city": city,
                    "country": country,
                    "location_type": loc_type,
                    "is_active": True,
                }
            )
            if created:
                self.log(f"Created location: {city} ({unlocode})")

    def create_routes(self):
        self.stdout.write("\n🚢 Creating routes...")

        routes = [
            ("Bilbao to Karachi", "SEA", "ESBIO", "PKKAR", "port-port", "export"),
            ("Bilbao to Shanghai", "SEA", "ESBIO", "CNSHA", "port-port", "export"),
            ("Karachi to Bilbao", "SEA", "PKKAR", "ESBIO", "port-port", "import"),
        ]

        for notes, mode, origin_code, dest_code, scope, direction in routes:
            try:
                origin = Location.objects.get(unlocode=origin_code)
                dest = Location.objects.get(unlocode=dest_code)

                route, created = Route.objects.get_or_create(
                    origin_location=origin,
                    destination_location=dest,
                    mode=mode,
                    operation_direction=direction,
                    defaults={
                        "service_scope": scope,
                        "notes": notes,
                        "is_active": True,
                    }
                )
                if created:
                    self.log(f"Created route: {notes}")
            except Location.DoesNotExist:
                self.stdout.write(self.style.WARNING(f"⚠️  Skipped route {notes}: location not found"))

    def create_tariffs(self):
        self.stdout.write("\n💰 Creating tariffs...")

        # Get carrier
        try:
            carrier = Party.objects.get(name="Maersk Line")
        except Party.DoesNotExist:
            self.stdout.write(self.style.WARNING("⚠️  Maersk Line not found, skipping tariffs"))
            return

        # Get route (try multiple ways to find it)
        try:
            origin = Location.objects.get(unlocode="ESBIO")
            dest = Location.objects.get(unlocode="PKKAR")
            route = Route.objects.get(
                origin_location=origin,
                destination_location=dest,
                mode="SEA"
            )
        except (Route.DoesNotExist, Location.DoesNotExist):
            self.stdout.write(self.style.WARNING("⚠️  Route or locations not found, skipping tariffs"))
            return

        # Create tariff
        tariff, created = Tariff.objects.get_or_create(
            tariff_number="MAE-BIO-KAR-2401",
            route=route,
            carrier=carrier,
            defaults={
                "valid_from": datetime.now(),
                "valid_to": datetime.now() + timedelta(days=365),
                "is_active": True,
            }
        )

        if created:
            self.log(f"Created tariff: {tariff.tariff_number}")

            # Create tariff lines (pricing)
            lines_config = [
                ("Freight", Decimal("200.00"), "CBM", Decimal("50.00"), Decimal("1000")),
                ("THC Export", Decimal("100.00"), "BL", Decimal("100.00"), Decimal("1000")),
                ("Customs", Decimal("50.00"), "BL", Decimal("0"), Decimal("1000")),
                ("BL Issuance", Decimal("30.00"), "BL", Decimal("0"), Decimal("1000")),
            ]

            for concept_name, cost, unit, min_amt, wm_ratio in lines_config:
                # Create or get rate concept
                concept, _ = RateConcept.objects.get_or_create(
                    name=concept_name,
                    defaults={"is_active": True}
                )

                # Create tariff line
                line, line_created = TariffLine.objects.get_or_create(
                    tariff=tariff,
                    rate_concept=concept,
                    defaults={
                        "cost": cost,
                        "sell": cost * Decimal("1.25"),
                        "unit": unit,
                        "minimum_amount": min_amt,
                        "wm_ratio_kg_per_cbm": wm_ratio,
                    }
                )

                if line_created:
                    self.log(f"  └─ Line: {concept_name} (€{cost}/{unit})")
