"""
Create 25 shipments (one per booking) with:
- Realistic BL numbers (Bill of Lading)
- Container numbers
- Status progression (booked → in_transit → arrived → completed)
- Realistic timestamps
"""

import random
import uuid
from datetime import datetime, timedelta
from decimal import Decimal
from django.core.management.base import BaseCommand
from django.utils import timezone
from core.models import Booking, Shipment, ShipmentContainer, Party, Route, Location, Container


class Command(BaseCommand):
    help = "Seed 25 realistic shipments (one per booking) with container assignments"

    def generate_shipment_number(self):
        """Generate unique shipment number"""
        return f"SHP-{uuid.uuid4().hex[:8].upper()}"

    def generate_bl_number(self):
        """Generate realistic BL number: GALIA-MMYY-XXXXXX"""
        month = random.randint(1, 12)
        year = random.randint(24, 25)
        sequence = random.randint(100000, 999999)
        return f"GALIA-{month:02d}{year:02d}-{sequence}"

    def generate_container_number(self):
        """Generate realistic container number: COSU-XXXXXX"""
        sequence = random.randint(100000, 999999)
        return f"COSU-{sequence}"

    def handle(self, *args, **options):
        self.stdout.write("🚀 Starting to seed 25 shipments...\n")

        # Get all bookings (should be 25 from seed_25_bookings.py)
        bookings = Booking.objects.all().order_by('id')[:25]

        if bookings.count() == 0:
            self.stdout.write(
                self.style.ERROR("❌ No bookings found! Run: python manage.py seed_25_bookings first")
            )
            return

        self.stdout.write(f"Found {bookings.count()} bookings. Creating shipments...\n")

        # Get or create a default customer party and route for shipments
        customer_party, _ = Party.objects.get_or_create(
            name="Galia Logistics",
            defaults={"role_taxonomy": Party.RoleTaxonomy.CUSTOMER}
        )
        # Get existing locations
        origin_location = Location.objects.filter(unlocode="AEDXB").first()
        destination_location = Location.objects.filter(unlocode="USLAX").first()

        if not origin_location or not destination_location:
            self.stdout.write(
                self.style.ERROR("❌ Required locations not found! Dubai (AEDXB) or LA (USLAX)")
            )
            return

        route, _ = Route.objects.get_or_create(
            origin_location=origin_location,
            destination_location=destination_location,
            defaults={
                "origin_country": "AE",
                "destination_country": "US",
                "mode": "SEA"
            }
        )

        shipments_created = []
        base_date = datetime(2024, 6, 1)
        statuses = [Shipment.Status.BOOKED, Shipment.Status.IN_TRANSIT,
                   Shipment.Status.ARRIVED, Shipment.Status.COMPLETED]

        for i, booking in enumerate(bookings, 1):
            # Generate unique shipment data
            shipment_number = self.generate_shipment_number()
            start_date = base_date + timedelta(days=random.randint(0, 180))
            status = random.choice(statuses)

            try:
                # Create shipment
                shipment = Shipment.objects.create(
                    shipment_number=shipment_number,
                    operation_type=random.choice(["FCL", "LCL"]),
                    customer_party=customer_party,
                    route=route,
                    status=status,
                    vessel=f"VESSEL-{random.randint(100, 999)}",
                    voyage=f"VOY-{random.randint(2400, 2599)}",
                    closing_date=start_date,
                    etd=start_date + timedelta(days=random.randint(1, 5)),
                    eta=start_date + timedelta(days=random.randint(10, 30)),
                    notes=f"Shipment for booking {booking.booking_number}"
                )

                # Link booking(s) to shipment
                shipment.bookings.add(booking)

                # Create container(s) for this shipment
                container_numbers = []
                num_containers = random.randint(1, 4)
                for _ in range(num_containers):
                    container_num = self.generate_container_number()
                    container_numbers.append(container_num)

                    # Create Container object first
                    container_type = "HC40" if random.random() > 0.5 else "GP20"
                    container, _ = Container.objects.get_or_create(
                        container_number=container_num,
                        defaults={
                            "container_type": container_type,
                            "status": "available",
                            "seal_number": f"SEAL-{random.randint(100000, 999999)}"
                        }
                    )

                    # Link to shipment via ShipmentContainer
                    ShipmentContainer.objects.create(
                        shipment=shipment,
                        container=container,
                        role=ShipmentContainer.Role.MAIN,
                        status=ShipmentContainer.Status.PLANNED,
                        gross_weight=Decimal(str(random.randint(10000, 25000)))
                    )

                shipments_created.append({
                    "shipment_id": str(shipment.id),
                    "booking_id": str(booking.id),
                    "booking_number": booking.booking_number,
                    "shipment_number": shipment_number,
                    "bl_number": self.generate_bl_number(),
                    "container_numbers": container_numbers,
                    "status": shipment.status,
                    "vessel": shipment.vessel,
                    "voyage": shipment.voyage,
                    "etd": shipment.etd.isoformat() if shipment.etd else None,
                    "eta": shipment.eta.isoformat() if shipment.eta else None,
                })

                self.stdout.write(
                    f"✓ Shipment {i:2d}: {shipment_number}, Status={shipment.status}, "
                    f"Containers={len(container_numbers)}, Vessel={shipment.vessel}"
                )

            except Exception as e:
                self.stdout.write(
                    self.style.ERROR(f"✗ Shipment {i:2d} (Booking {booking.booking_number}): {str(e)}")
                )

        # Output results table
        self.stdout.write("\n" + "="*180)
        self.stdout.write(
            f"{'#':<3} {'Shipment Number':<20} {'Booking':<15} {'BL Number':<20} "
            f"{'Containers':<15} {'Status':<12} {'Vessel':<15} {'Voyage':<10}"
        )
        self.stdout.write("="*180)

        for idx, shipment in enumerate(shipments_created, 1):
            bl = self.generate_bl_number()
            self.stdout.write(
                f"{idx:<3} {shipment['shipment_number']:<20} {shipment['booking_number']:<15} "
                f"{bl:<20} {len(shipment['container_numbers']):>2} container(s)    "
                f"{shipment['status']:<12} {shipment['vessel']:<15} {shipment['voyage']:<10}"
            )

        self.stdout.write("="*180)

        # Summary
        self.stdout.write(self.style.SUCCESS(f"\n✅ Created {len(shipments_created)} shipments!"))
        self.stdout.write("\n📊 Summary:")
        self.stdout.write(f"  • Total shipments: {len(shipments_created)}")
        self.stdout.write(f"  • Total containers: {sum(len(s['container_numbers']) for s in shipments_created)}")
        self.stdout.write(f"  • Statuses: BOOKED, IN_TRANSIT, ARRIVED, COMPLETED (randomly distributed)")
        self.stdout.write(f"  • Each shipment has 1-4 containers with realistic data")
        self.stdout.write(f"  • Date range: {base_date.strftime('%Y-%m-%d')} to ~{(base_date + timedelta(days=180)).strftime('%Y-%m-%d')}")

        # Output JSON format
        self.stdout.write(self.style.WARNING("\n📋 JSON Output:"))
        import json
        self.stdout.write(json.dumps(shipments_created, indent=2, default=str))
        self.stdout.write("")
