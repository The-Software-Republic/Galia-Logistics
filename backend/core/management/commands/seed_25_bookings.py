"""
Seed script: Create 25 demo bookings across different routes
25 Bookings:
- 10 ES→CHINA (Beverages export)
- 5 CHINA→ES (Textiles import)
- 5 ES→EU (Road FTL)
- 5 INTRA-ES (Cabotage)
"""

import logging
from decimal import Decimal

from django.core.management.base import BaseCommand
from core.models import (
    Booking, Location, Route, Party, PartyRole, ContainerType
)

logger = logging.getLogger(__name__)


class Command(BaseCommand):
    help = "Seed 25 demo bookings across different trade routes"

    def handle(self, *args, **options):
        print("🚀 Starting to seed 25 bookings...")

        # Get or create parties (customer parties for bookings)
        customer_role, _ = PartyRole.objects.get_or_create(
            code="customer",
            defaults={"name": "Customer"}
        )

        cerveceria, _ = Party.objects.get_or_create(
            tax_id="ESC001",
            defaults={
                "name": "Cervecería Española S.A.",
                "country": "ES",
                "entity_type": "COMPANY",
            }
        )
        cerveceria.roles.add(customer_role)

        textiles_valencia, _ = Party.objects.get_or_create(
            tax_id="ESTx002",
            defaults={
                "name": "Textiles Valencia SL",
                "country": "ES",
                "entity_type": "COMPANY",
            }
        )
        textiles_valencia.roles.add(customer_role)

        frutas_levante, _ = Party.objects.get_or_create(
            tax_id="ESFr003",
            defaults={
                "name": "Frutas del Levante SA",
                "country": "ES",
                "entity_type": "COMPANY",
            }
        )
        frutas_levante.roles.add(customer_role)

        # Various cabotage clients
        cabotage_clients_data = [
            ("ESCA004", "Cerámica Industrial de Manises"),
            ("ESLQ005", "Lejías Químicas del Mediterráneo"),
            ("ESMC006", "Materiales de Construcción Andaluz"),
            ("ESPI007", "Productos Industriales Vascos"),
            ("ESEM008", "Equipos Mecánicos Catalanes"),
        ]

        cabotage_clients = {}
        for tax_id, name in cabotage_clients_data:
            party, _ = Party.objects.get_or_create(
                tax_id=tax_id,
                defaults={
                    "name": name,
                    "country": "ES",
                    "entity_type": "COMPANY",
                }
            )
            party.roles.add(customer_role)
            cabotage_clients[tax_id] = party

        # Get or create locations
        loc_es, _ = Location.objects.get_or_create(
            name="Spain",
            country="ES",
            defaults={
                "mode": Location.Mode.MULTIMODAL,
                "location_type": Location.LocationType.INLAND,
                "city": "Spain"
            }
        )

        loc_es_port, _ = Location.objects.get_or_create(
            name="Valencia Port",
            country="ES",
            defaults={
                "mode": Location.Mode.SEA,
                "location_type": Location.LocationType.SEAPORT_TERMINAL,
                "parent_location": loc_es,
                "city": "Valencia"
            }
        )

        loc_china, _ = Location.objects.get_or_create(
            name="Shanghai Port",
            country="CN",
            defaults={
                "mode": Location.Mode.SEA,
                "location_type": Location.LocationType.SEAPORT_TERMINAL,
                "city": "Shanghai"
            }
        )

        loc_eu, _ = Location.objects.get_or_create(
            name="European Union",
            country="EU",
            defaults={
                "mode": Location.Mode.ROAD,
                "location_type": Location.LocationType.INLAND,
                "city": "Europe"
            }
        )

        # Get or create container types
        container_20hc, _ = ContainerType.objects.get_or_create(
            iso_code="20HC",
            defaults={
                "name": "20ft High Cube",
                "teu_equivalent": Decimal("1.00"),
                "max_payload_kg": 28000,
                "internal_volume_m3": Decimal("32.00")
            }
        )

        container_40hc, _ = ContainerType.objects.get_or_create(
            iso_code="40HC",
            defaults={
                "name": "40ft High Cube",
                "teu_equivalent": Decimal("2.00"),
                "max_payload_kg": 28000,
                "internal_volume_m3": Decimal("67.70")
            }
        )

        # Get or create routes
        # ES→CHINA
        route_es_cn, _ = Route.objects.get_or_create(
            origin_location=loc_es_port,
            destination_location=loc_china,
            mode=Route.Mode.SEA,
            operation_direction=Route.Direction.EXPORT,
            transport=Route.Transport.FCL,
            defaults={
                "origin_country": "ES",
                "destination_country": "CN",
                "service_scope": Route.ServiceScope.PORT_PORT,
                "notes": "Spain to China (Maersk FCL)",
            }
        )

        # CHINA→ES
        route_cn_es, _ = Route.objects.get_or_create(
            origin_location=loc_china,
            destination_location=loc_es_port,
            mode=Route.Mode.SEA,
            operation_direction=Route.Direction.IMPORT,
            transport=Route.Transport.FCL,
            defaults={
                "origin_country": "CN",
                "destination_country": "ES",
                "service_scope": Route.ServiceScope.PORT_PORT,
                "notes": "China to Spain (CMA)",
            }
        )

        # ES→EU ROAD
        route_es_eu, _ = Route.objects.get_or_create(
            origin_location=loc_es,
            destination_location=loc_eu,
            mode=Route.Mode.ROAD,
            operation_direction=Route.Direction.EXPORT,
            transport=Route.Transport.ROAD_FTL,
            defaults={
                "origin_country": "ES",
                "destination_country": "EU",
                "service_scope": Route.ServiceScope.DOOR_DOOR,
                "notes": "Spain to EU (Schiber Road)",
            }
        )

        # INTRA-ES CABOTAGE
        route_intra_es, _ = Route.objects.get_or_create(
            origin_location=loc_es,
            destination_location=loc_es,
            mode=Route.Mode.CABOTAGE,
            operation_direction=Route.Direction.EXPORT,
            transport=Route.Transport.CABOTAGE_FERRY,
            defaults={
                "origin_country": "ES",
                "destination_country": "ES",
                "service_scope": Route.ServiceScope.PORT_PORT,
                "notes": "Intra-Spain Cabotage",
            }
        )

        bookings_created = []

        # 1. ES→CHINA exports (10 bookings)
        for i in range(1, 11):
            booking = Booking.objects.create(
                booking_number=f"BK-ESCY-{i:03d}",
                customer_party=cerveceria,
                route=route_es_cn,
                status="REQUESTED",
                notes=f"20x 20HC containers - Beer export batch {i} - Weight: {24000 + (i * 100)}kg, Volume: 32.00 CBM"
            )
            bookings_created.append({
                "booking_id": str(booking.id),
                "booking_number": booking.booking_number,
                "client": cerveceria.name,
                "route": "ES → CHINA (Maersk)",
                "containers": "20x 20HC",
                "weight_kg": 24000 + (i * 100),
                "volume_cbm": "32.00",
                "cargo_type": "BEVERAGES"
            })

        # 2. CHINA→ES imports (5 bookings)
        for i in range(1, 6):
            booking = Booking.objects.create(
                booking_number=f"BK-CNES-{i:03d}",
                customer_party=textiles_valencia,
                route=route_cn_es,
                status="REQUESTED",
                notes=f"Textile import batch {i} from China via CMA CGM - Weight: {20000 + (i * 50)}kg, Volume: 67.70 CBM"
            )
            bookings_created.append({
                "booking_id": str(booking.id),
                "booking_number": booking.booking_number,
                "client": textiles_valencia.name,
                "route": "CHINA → ES (CMA)",
                "containers": "5x 40HC",
                "weight_kg": 20000 + (i * 50),
                "volume_cbm": "67.70",
                "cargo_type": "TEXTILES"
            })

        # 3. ES→EU ROAD (5 bookings)
        for i in range(1, 6):
            booking = Booking.objects.create(
                booking_number=f"BK-ESEU-{i:03d}",
                customer_party=frutas_levante,
                route=route_es_eu,
                status="REQUESTED",
                notes=f"Fruit Road FTL shipment batch {i} - Weight: {24000 + (i * 100)}kg, Volume: 25.00 CBM"
            )
            bookings_created.append({
                "booking_id": str(booking.id),
                "booking_number": booking.booking_number,
                "client": frutas_levante.name,
                "route": "ES → EU (Road)",
                "containers": "1x FTL",
                "weight_kg": 24000 + (i * 100),
                "volume_cbm": "25.00",
                "cargo_type": "FRUITS"
            })

        # 4. INTRA-ES CABOTAGE (5 bookings)
        for i, (tax_id, client) in enumerate(cabotage_clients.items(), 1):
            booking = Booking.objects.create(
                booking_number=f"BK-CABA-{i:03d}",
                customer_party=client,
                route=route_intra_es,
                status="REQUESTED",
                notes=f"Cabotage domestic shipment batch {i} - Weight: {15000 + (i * 200)}kg, Volume: 18.00 CBM"
            )
            bookings_created.append({
                "booking_id": str(booking.id),
                "booking_number": booking.booking_number,
                "client": client.name,
                "route": "INTRA-ES (Cabotage)",
                "containers": "1x Ferry",
                "weight_kg": 15000 + (i * 200),
                "volume_cbm": "18.00",
                "cargo_type": "GENERAL CARGO"
            })

        # Print summary
        self.stdout.write(self.style.SUCCESS(f"\n✅ Successfully created {len(bookings_created)} bookings:"))
        for booking in bookings_created:
            self.stdout.write(
                f"  • {booking['booking_number']} ({booking['client']}) - "
                f"{booking['route']} - {booking['containers']}"
            )

        self.stdout.write(
            self.style.SUCCESS(
                f"\n🎉 Seeding complete! {len(bookings_created)} bookings created."
            )
        )
