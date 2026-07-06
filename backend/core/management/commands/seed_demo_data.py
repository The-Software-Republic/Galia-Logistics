"""
PROD-1214: Demo data seed for complete NVOCC operational flow.

Django management command to generate sample data for demonstration and testing.
Creates: parties, locations, routes, schedules, tariffs, quotations, bookings,
warehouse receptions, shipments, containers, bills of lading.

Usage:
    python manage.py seed_demo_data
    python manage.py seed_demo_data --clear  (clear existing data first)
    python manage.py seed_demo_data --verbosity=2
"""
from decimal import Decimal
from django.core.management.base import BaseCommand, CommandError
from django.utils import timezone
from django.contrib.auth import get_user_model

from core.models import (
    Party, Location, Route, Schedule, Tariff, TariffLine, RateConcept,
    Quotation, QuotationLine, Booking, WarehouseReception, Shipment, Container,
    BillOfLading, File, Cargo, Package, FinanceExportLine, FinanceExportBatch,
)

User = get_user_model()


class DemoDataGenerator:
    """Helper class to generate demo data for NVOCC operations."""

    def __init__(self, verbosity=1):
        self.verbosity = verbosity
        self.created = {}

    def log(self, msg, level=1):
        """Log message if verbosity is sufficient."""
        if self.verbosity >= level:
            print(msg)

    def create_parties(self):
        """Create demo parties: shipper, consignee, forwarder."""
        self.log("Creating parties...", 2)

        # Shipper
        shipper, created = Party.objects.get_or_create(
            name="Demo Shipper Ltd",
            defaults={
                "country": "ES",
                "role_taxonomy": "shipper",
                "tax_id": "ES-DEMO-SHIPPER",
                "is_active": True,
            }
        )
        self.created['shipper'] = shipper
        if created:
            self.log(f"  ✓ Created shipper: {shipper.name}")

        # Consignee
        consignee, created = Party.objects.get_or_create(
            name="Demo Consignee Inc",
            defaults={
                "country": "PK",
                "role_taxonomy": "consignee",
                "tax_id": "PK-DEMO-CONSIGNEE",
                "is_active": True,
            }
        )
        self.created['consignee'] = consignee
        if created:
            self.log(f"  ✓ Created consignee: {consignee.name}")

        # Forwarder/Agent
        forwarder, created = Party.objects.get_or_create(
            name="Demo Freight Forwarder",
            defaults={
                "country": "ES",
                "role_taxonomy": "freight_forwarder",
                "tax_id": "ES-DEMO-FORWARDER",
                "is_active": True,
            }
        )
        self.created['forwarder'] = forwarder
        if created:
            self.log(f"  ✓ Created forwarder: {forwarder.name}")

        # Carrier
        carrier, created = Party.objects.get_or_create(
            name="Maersk Line",
            defaults={
                "country": "DK",
                "role_taxonomy": "carrier",
                "tax_id": "DK-DEMO-CARRIER",
                "is_active": True,
            }
        )
        self.created['carrier'] = carrier
        if created:
            self.log(f"  ✓ Created carrier: {carrier.name}")

    def create_locations(self):
        """Create demo locations: ports."""
        self.log("Creating locations...", 2)

        # Bilbao
        bilbao, created = Location.objects.get_or_create(
            unlocode="ESBIO",
            defaults={
                "unlocode": "ESBIO",
                "city": "Bilbao",
                "country": "ES",
                "location_type": "port",
                "is_active": True,
            }
        )
        self.created['bilbao'] = bilbao
        if created:
            self.log(f"  ✓ Created location: {bilbao.city}")

        # Karachi
        karachi, created = Location.objects.get_or_create(
            unlocode="PKKAR",
            defaults={
                "unlocode": "PKKAR",
                "city": "Karachi",
                "country": "PK",
                "location_type": "port",
                "is_active": True,
            }
        )
        self.created['karachi'] = karachi
        if created:
            self.log(f"  ✓ Created location: {karachi.city}")

    def create_route(self):
        """Create demo route: Bilbao to Karachi."""
        self.log("Creating route...", 2)

        route, created = Route.objects.get_or_create(
            notes="Demo Bilbao-Karachi LCL",
            defaults={
                "mode": "SEA",
                "origin_location": self.created['bilbao'],
                "destination_location": self.created['karachi'],
                "service_scope": "port-port",
                "operation_direction": "export",
                "is_active": True,
            }
        )
        self.created['route'] = route
        if created:
            self.log(f"  ✓ Created route: {route.notes}")

    def create_schedule(self):
        """Create demo schedule: Maersk voyage."""
        self.log("Creating schedule...", 2)

        etd = timezone.now() + timezone.timedelta(days=3)
        eta = etd + timezone.timedelta(days=15)
        closing = etd - timezone.timedelta(hours=6)

        schedule, created = Schedule.objects.get_or_create(
            service_name="MAE-DEMO-2401",
            defaults={
                "route": self.created['route'],
                "carrier": self.created['carrier'],
                "service_name": "MAE123",
                "etd": etd,
                "eta": eta,
                "closing_date": closing,
                "status": "draft",
                "capacity_notes": "LCL consolidation available",
            }
        )
        self.created['schedule'] = schedule
        if created:
            self.log(f"  ✓ Created schedule: {schedule.service_name}")

    def create_tariff(self):
        """Create demo tariff with pricing lines."""
        self.log("Creating tariff...", 2)

        tariff, created = Tariff.objects.get_or_create(
            tariff_number="DEMO-BIO-KAR-STANDARD",
            defaults={
                "route": self.created['route'],
                "carrier": self.created['carrier'],
                "valid_from": timezone.now().date(),
                "valid_to": timezone.now().date() + timezone.timedelta(days=365),
                "status": "active",
            }
        )
        self.created['tariff'] = tariff
        if created:
            self.log(f"  ✓ Created tariff: {tariff.tariff_number}")

        # Create tariff lines if not already present
        lines_config = [
            ("Freight", Decimal("75.00"), "CBM", Decimal("500.00"), Decimal("1000.00")),
            ("THC Export", Decimal("200.00"), "FIXED", Decimal("0"), Decimal("0")),
            ("Port Tax", Decimal("100.00"), "FIXED", Decimal("0"), Decimal("0")),
            ("BL Issuance", Decimal("50.00"), "FIXED", Decimal("0"), Decimal("0")),
            ("Customs", Decimal("150.00"), "FIXED", Decimal("0"), Decimal("0")),
        ]

        for name, amount, unit, minimum, wm in lines_config:
            rate_concept = self._get_or_create_rate_concept(name)
            line, created = TariffLine.objects.get_or_create(
                tariff=tariff,
                rate_concept=rate_concept,
                defaults={
                    "cost": amount,
                    "sell": amount * Decimal("1.25"),  # Margen 25%
                    "unit": unit,
                    "minimum_amount": minimum,
                    "wm_ratio_kg_per_cbm": wm if wm > 0 else Decimal("1000"),  # Default 1000 kg/cbm
                }
            )
            if created:
                self.log(f"    ✓ Created tariff line: {name}")

    def _get_or_create_rate_concept(self, name):
        """Get or create a rate concept for the given name."""
        concept, _ = RateConcept.objects.get_or_create(
            code=name.upper().replace(" ", "_"),
            defaults={"name": name}
        )
        return concept

    def create_quotation(self):
        """Create demo quotation from tariff."""
        self.log("Creating quotation...", 2)

        now = timezone.now()
        quotation, created = Quotation.objects.get_or_create(
            quotation_number="QUOTE-DEMO-001",
            defaults={
                "customer_party": self.created['shipper'],
                "route": self.created['route'],
                "incoterm": "CIF",
                "cargo_basis": "LCL",
                "status": "draft",
                "validity_days": 7,
                "valid_from": now,
                "valid_to": now + timezone.timedelta(days=7),
            }
        )
        self.created['quotation'] = quotation
        if created:
            self.log(f"  ✓ Created quotation: {quotation.quotation_number}")

            # Create quotation lines from tariff
            for tariff_line in self.created['tariff'].tariff_lines.all():
                # Cost line
                cost_line = QuotationLine.objects.create(
                    quotation=quotation,
                    rate_concept=tariff_line.rate_concept,
                    unit_price=tariff_line.unit_price,
                    quantity=1,
                    unit=tariff_line.unit,
                    source_tariff=self.created['tariff'],
                    source_tariff_line=tariff_line,
                    line_type="COST",
                    is_manual_override=False,
                )
                # Sell line with markup
                sell_line = QuotationLine.objects.create(
                    quotation=quotation,
                    line_number=tariff_line.line_number,
                    rate_concept=tariff_line.rate_concept,
                    unit_price=tariff_line.unit_price * Decimal("1.5"),  # 50% markup
                    quantity=1,
                    unit=tariff_line.unit,
                    source_tariff=self.created['tariff'],
                    source_tariff_line=tariff_line,
                    line_type="SALE",
                    is_manual_override=False,
                )
                self.log(f"    ✓ Created quote lines for {tariff_line.rate_concept.name}")

    def create_booking(self):
        """Create demo booking from accepted quotation."""
        self.log("Creating booking...", 2)

        # Accept quotation
        self.created['quotation'].status = "accepted"
        self.created['quotation'].save()

        booking, created = Booking.objects.get_or_create(
            booking_number="BK-DEMO-001",
            defaults={
                "customer_party": self.created['shipper'],
                "route": self.created['route'],
                "quotation": self.created['quotation'],
                "status": "pending",
                "exporter_party": self.created['shipper'],
                "receiver_party": self.created['consignee'],
            }
        )
        self.created['booking'] = booking
        if created:
            self.log(f"  ✓ Created booking: {booking.booking_number}")

    def create_warehouse_reception(self):
        """Create demo warehouse reception."""
        self.log("Creating warehouse reception...", 2)

        reception, created = WarehouseReception.objects.get_or_create(
            booking=self.created['booking'],
            receipt_number="ALB-DEMO-001",
            defaults={
                "warehouse_party": self.created['forwarder'],
                "warehouse_location": self.created['bilbao'],
                "received_date": timezone.now(),
                "received_packages": 50,
                "pallet_type": "EUR",
                "verified_weight": Decimal("502"),
                "verified_volume": Decimal("1.21"),
                "condition": "good",
                "remarks": "All packages intact",
            }
        )
        self.created['warehouse_reception'] = reception
        if created:
            self.log(f"  ✓ Created warehouse reception: {reception.receipt_number}")

    def create_shipment(self):
        """Create demo shipment and file."""
        self.log("Creating file and shipment...", 2)

        # Create File/Expediente
        file, created = File.objects.get_or_create(
            file_number="EXP-DEMO-001",
            defaults={
                "customer_party": self.created['shipper'],
                "agent_party": self.created['forwarder'],
                "route": self.created['route'],
                "operation_direction": "export",
                "status": "open",
                "title": "Demo Bilbao-Karachi Consolidation",
            }
        )
        self.created['file'] = file
        if created:
            self.log(f"  ✓ Created file: {file.file_number}")

        # Create Shipment/Partida
        shipment, created = Shipment.objects.get_or_create(
            shipment_number="SH-DEMO-001",
            defaults={
                "file": file,
                "route": self.created['route'],
                "operation_type": "LCL",
                "status": "pending",
                "exporter_party": self.created['shipper'],
                "consignee_party": self.created['consignee'],
            }
        )
        self.created['shipment'] = shipment
        if created:
            self.log(f"  ✓ Created shipment: {shipment.shipment_number}")

        # Link booking to shipment
        self.created['booking'].shipment = shipment
        self.created['booking'].status = "in_shipment"
        self.created['booking'].save()

    def create_container(self):
        """Create demo container with consolidation."""
        self.log("Creating container...", 2)

        container, created = Container.objects.get_or_create(
            container_number="CONT-DEMO-001",
            defaults={
                "file": self.created['file'],
                "container_type": "20ft",
                "seal_number": "SEAL-DEMO-001",
                "iso_type": "20GP",
                "status": "packed",
            }
        )
        self.created['container'] = container
        if created:
            self.log(f"  ✓ Created container: {container.container_number}")

        # Add shipment to container (if container consolidation model exists)
        # This would depend on your specific implementation

    def create_bill_of_lading(self):
        """Create demo bill of lading."""
        self.log("Creating bill of lading...", 2)

        bl, created = BillOfLading.objects.get_or_create(
            bl_number="BL-DEMO-001",
            defaults={
                "file": self.created['file'],
                "shipment": self.created['shipment'],
                "bl_type": "HBL",
                "shipper_party": self.created['shipper'],
                "consignee_party": self.created['consignee'],
                "notify_party": self.created['forwarder'],
                "por_location": self.created['bilbao'],
                "pol_location": self.created['bilbao'],
                "pod_location": self.created['karachi'],
                "plod_location": self.created['karachi'],
                "vessel": "Demo Vessel",
                "voyage": "MAE-DEMO-2401",
                "freight_prepaid": True,
                "packages": 50,
                "weight_kg": Decimal("502"),
                "volume_cbm": Decimal("1.21"),
                "status": "draft",
                "release_status": "draft",
            }
        )
        self.created['bill_of_lading'] = bl
        if created:
            self.log(f"  ✓ Created bill of lading: {bl.bl_number}")

    def create_finance_export(self):
        """Create demo finance export lines and batch."""
        self.log("Creating finance export...", 2)

        batch, created = FinanceExportBatch.objects.get_or_create(
            batch_id=f"BATCH-DEMO-{timezone.now().strftime('%Y%m%d')}",
            defaults={
                "file": self.created['file'],
                "status": "ready",
            }
        )
        self.created['finance_batch'] = batch
        if created:
            self.log(f"  ✓ Created finance batch: {batch.batch_number}")

            # Create export lines from quotation
            for line in self.created['quotation'].lines.filter(line_type="COST"):
                sell_line = self.created['quotation'].lines.filter(
                    rate_concept=line.rate_concept,
                    line_type="SALE"
                ).first()

                export_line = FinanceExportLine.objects.create(
                    file=self.created['file'],
                    booking=self.created['booking'],
                    shipment=self.created['shipment'],
                    export_batch_id=batch.batch_id,
                    quotation_line=line,
                    cost=line.unit_price * line.quantity,
                    revenue=sell_line.unit_price * sell_line.quantity if sell_line else 0,
                    currency="EUR",
                    status="ready",
                )
                self.log(f"    ✓ Created export line: {line.rate_concept.name}")

    def run(self):
        """Execute all demo data creation steps."""
        try:
            self.create_parties()
            self.create_locations()
            self.create_route()
            self.create_schedule()
            self.create_tariff()
            self.create_quotation()
            self.create_booking()
            self.create_warehouse_reception()
            self.create_shipment()
            self.create_container()
            self.create_bill_of_lading()
            self.create_finance_export()

            self.log("\n✅ Demo data seeding completed successfully!", 1)
            self.log(f"Created {len(self.created)} main entities", 1)

            return True
        except Exception as e:
            self.log(f"\n❌ Error during demo data seeding: {str(e)}", 1)
            raise


class Command(BaseCommand):
    """Django management command for seeding demo data."""

    help = "Seed demo data for complete NVOCC operational flow"

    def add_arguments(self, parser):
        parser.add_argument(
            '--clear',
            action='store_true',
            help='Clear existing demo data before seeding',
        )

    def handle(self, *args, **options):
        if options['clear']:
            self.stdout.write(self.style.WARNING('Clearing demo data...'))
            # Clear in reverse dependency order
            FinanceExportLine.objects.filter(export_batch_id__startswith='BATCH-DEMO').delete()
            FinanceExportBatch.objects.filter(batch_id__startswith='BATCH-DEMO').delete()
            BillOfLading.objects.filter(bl_number__startswith='BL-DEMO').delete()
            Container.objects.filter(container_number__startswith='CONT-DEMO').delete()
            Shipment.objects.filter(shipment_number__startswith='SH-DEMO').delete()
            File.objects.filter(file_number__startswith='EXP-DEMO').delete()
            WarehouseReception.objects.filter(receipt_number__startswith='ALB-DEMO').delete()
            Booking.objects.filter(booking_number__startswith='BK-DEMO').delete()
            Quotation.objects.filter(quotation_number__startswith='QUOTE-DEMO').delete()
            Tariff.objects.filter(notes__icontains='demo').delete()
            Schedule.objects.filter(service_name__startswith='MAE-DEMO').delete()
            Route.objects.filter(notes__icontains='demo').delete()
            Location.objects.filter(unlocode__in=['ESBIO', 'PKKAR']).delete()
            Party.objects.filter(tax_id__startswith='ES-DEMO').delete()
            Party.objects.filter(tax_id__startswith='PK-DEMO').delete()
            self.stdout.write(self.style.SUCCESS('Demo data cleared'))

        generator = DemoDataGenerator(verbosity=options['verbosity'])
        try:
            generator.run()
            self.stdout.write(self.style.SUCCESS('✅ Demo data seeding completed successfully'))
        except Exception as e:
            raise CommandError(f'Failed to seed demo data: {str(e)}')
