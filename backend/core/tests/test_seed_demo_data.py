"""
PROD-1214: Demo data seed for full flow validation.

Tests to verify demo data seed command works and creates complete operational flow.
"""
from django.test import TestCase
from django.core.management import call_command
from io import StringIO

from core.models import (
    Party, Location, Route, Schedule, Tariff, TariffLine,
    Quotation, QuotationLine, Booking, WarehouseReception,
    Shipment, Container, BillOfLading, File, FinanceExportLine,
)


class SeedDemoDataCommandTestCase(TestCase):
    """Test the seed_demo_data management command."""

    def test_command_exists_and_runs(self):
        """Seed command should exist and run without error."""
        out = StringIO()
        try:
            call_command('seed_demo_data', stdout=out)
        except SystemExit:
            pass  # Command may call sys.exit

    def test_creates_demo_parties(self):
        """Seed should create shipper, consignee, and forwarder."""
        call_command('seed_demo_data')

        shipper = Party.objects.filter(business_name="Demo Shipper Ltd").first()
        assert shipper is not None, "Shipper not created"
        assert shipper.role_taxonomy == "shipper"

        consignee = Party.objects.filter(business_name="Demo Consignee Inc").first()
        assert consignee is not None, "Consignee not created"
        assert consignee.role_taxonomy == "consignee"

        forwarder = Party.objects.filter(business_name="Demo Freight Forwarder").first()
        assert forwarder is not None, "Forwarder not created"
        assert forwarder.role_taxonomy == "freight_forwarder"

    def test_creates_demo_locations(self):
        """Seed should create Bilbao and Karachi locations."""
        call_command('seed_demo_data')

        bilbao = Location.objects.filter(code="ESBIO").first()
        assert bilbao is not None, "Bilbao location not created"
        assert bilbao.city == "Bilbao"
        assert bilbao.country == "ES"

        karachi = Location.objects.filter(code="PKKAR").first()
        assert karachi is not None, "Karachi location not created"
        assert karachi.city == "Karachi"
        assert karachi.country == "PK"

    def test_creates_demo_route(self):
        """Seed should create Bilbao-Karachi route."""
        call_command('seed_demo_data')

        route = Route.objects.filter(name="Demo Bilbao-Karachi LCL").first()
        assert route is not None, "Route not created"
        assert route.mode == "SEA"
        assert route.service_scope == "port-port"
        assert route.direction == "export"

    def test_creates_demo_schedule(self):
        """Seed should create schedule linked to route."""
        call_command('seed_demo_data')

        schedule = Schedule.objects.filter(voyage_service__startswith="MAE-DEMO").first()
        assert schedule is not None, "Schedule not created"
        assert schedule.carrier == "Maersk"
        assert schedule.status == "draft"
        assert schedule.etd is not None
        assert schedule.eta is not None

    def test_creates_demo_tariff_with_lines(self):
        """Seed should create tariff with pricing lines."""
        call_command('seed_demo_data')

        tariff = Tariff.objects.filter(name__startswith="Demo").first()
        assert tariff is not None, "Tariff not created"
        assert tariff.status == "active"

        # Check tariff has lines
        lines = TariffLine.objects.filter(tariff=tariff)
        assert lines.count() >= 5, f"Expected at least 5 tariff lines, got {lines.count()}"

        # Check line concepts
        concepts = set(line.rate_concept.name for line in lines)
        expected_concepts = {"Freight", "THC Export", "Port Tax", "BL Issuance", "Customs"}
        assert expected_concepts.issubset(concepts), f"Missing concepts: {expected_concepts - concepts}"

    def test_creates_demo_quotation(self):
        """Seed should create quotation from tariff."""
        call_command('seed_demo_data')

        quotation = Quotation.objects.filter(quotation_number="QUOTE-DEMO-001").first()
        assert quotation is not None, "Quotation not created"
        assert quotation.status == "accepted"
        assert quotation.cargo_basis == "LCL"

        # Check quotation has lines
        lines = QuotationLine.objects.filter(quotation=quotation)
        assert lines.count() > 0, "Quotation has no lines"

        # Check cost and sale lines
        cost_lines = lines.filter(line_type="COST")
        sale_lines = lines.filter(line_type="SALE")
        assert cost_lines.count() > 0, "No cost lines"
        assert sale_lines.count() > 0, "No sale lines"

    def test_creates_demo_booking(self):
        """Seed should create booking from quotation."""
        call_command('seed_demo_data')

        booking = Booking.objects.filter(booking_number="BK-DEMO-001").first()
        assert booking is not None, "Booking not created"
        assert booking.status == "in_shipment"

        # Check booking linked to quotation
        assert booking.quotation is not None, "Booking not linked to quotation"

    def test_creates_warehouse_reception(self):
        """Seed should create warehouse reception."""
        call_command('seed_demo_data')

        reception = WarehouseReception.objects.filter(albaran_number="ALB-DEMO-001").first()
        assert reception is not None, "Warehouse reception not created"
        assert reception.received_packages == 50
        assert float(reception.verified_weight) == 502.0
        assert float(reception.verified_volume) == 1.21

    def test_creates_shipment_and_file(self):
        """Seed should create file and shipment."""
        call_command('seed_demo_data')

        file = File.objects.filter(file_number="EXP-DEMO-001").first()
        assert file is not None, "File not created"
        assert file.operation_direction == "export"
        assert file.status == "open"

        shipment = Shipment.objects.filter(shipment_number="SH-DEMO-001").first()
        assert shipment is not None, "Shipment not created"
        assert shipment.file == file
        assert shipment.operation_type == "LCL"

    def test_creates_container(self):
        """Seed should create container."""
        call_command('seed_demo_data')

        container = Container.objects.filter(container_number="CONT-DEMO-001").first()
        assert container is not None, "Container not created"
        assert container.container_type == "20ft"
        assert container.iso_type == "20GP"
        assert container.seal_number == "SEAL-DEMO-001"

    def test_creates_bill_of_lading(self):
        """Seed should create bill of lading."""
        call_command('seed_demo_data')

        bl = BillOfLading.objects.filter(bl_number="BL-DEMO-001").first()
        assert bl is not None, "Bill of lading not created"
        assert bl.bl_type == "HBL"
        assert bl.status == "draft"
        assert bl.vessel == "Demo Vessel"
        assert bl.voyage == "MAE-DEMO-2401"

    def test_creates_finance_export(self):
        """Seed should create finance export lines and batch."""
        call_command('seed_demo_data')

        export_lines = FinanceExportLine.objects.filter(
            batch__batch_number__startswith="BATCH-DEMO"
        )
        assert export_lines.count() > 0, "No finance export lines created"

        # Check export has costs and revenue
        for line in export_lines:
            assert line.cost > 0, "Export line has no cost"
            # Revenue should be >= cost
            assert line.revenue >= line.cost, "Revenue less than cost"

    def test_complete_flow_integrity(self):
        """Seed should create complete and linked operational flow."""
        call_command('seed_demo_data')

        # Get all created entities
        quotation = Quotation.objects.filter(quotation_number="QUOTE-DEMO-001").first()
        booking = Booking.objects.filter(booking_number="BK-DEMO-001").first()
        shipment = Shipment.objects.filter(shipment_number="SH-DEMO-001").first()
        file = File.objects.filter(file_number="EXP-DEMO-001").first()
        bl = BillOfLading.objects.filter(bl_number="BL-DEMO-001").first()

        # Verify relationships
        assert booking.quotation == quotation, "Booking not linked to quotation"
        assert booking.shipment == shipment, "Booking not linked to shipment"
        assert shipment.file == file, "Shipment not linked to file"
        assert bl.shipment == shipment, "BL not linked to shipment"
        assert bl.file == file, "BL not linked to file"

    def test_clear_option(self):
        """Seed should clear old demo data when --clear flag used."""
        # First seeding
        call_command('seed_demo_data')
        first_count = Quotation.objects.filter(quotation_number="QUOTE-DEMO-001").count()
        assert first_count == 1

        # Second seeding with clear should still have only 1
        call_command('seed_demo_data', clear=True)
        second_count = Quotation.objects.filter(quotation_number="QUOTE-DEMO-001").count()
        assert second_count == 1, f"Expected 1 quotation, got {second_count}"

    def test_idempotent_seeding(self):
        """Seeding multiple times should not create duplicates."""
        call_command('seed_demo_data')
        count_first = Quotation.objects.filter(quotation_number="QUOTE-DEMO-001").count()

        call_command('seed_demo_data')
        count_second = Quotation.objects.filter(quotation_number="QUOTE-DEMO-001").count()

        assert count_first == count_second, "Seeding created duplicate entries"
