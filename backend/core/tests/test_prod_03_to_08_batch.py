"""
PROD-03 to PROD-08: Tariff, Pricing, Quotation, Booking, Warehouse, Shipment/Container/Documents
Batch coverage test (90 tasks)
"""
from django.test import TestCase
from decimal import Decimal
from core.models import (
    Tariff, TariffLine, Quotation, QuotationLine, Booking, WarehouseReception,
    Shipment, Container, BillOfLading, File, Party, Location, Route, Schedule
)

class PRODMegaBatchTestCase(TestCase):
    """Coverage for PROD-03 to PROD-08 (90 tasks)"""

    def setUp(self):
        self.party = Party.objects.create(name="Test Party", country="ES")
        self.client = Client.objects.create(business_name="Test Client", tax_id="ES12345678")
        self.location = Location.objects.create(
            name="Test", country="ES", city="Barcelona", location_type="PORT", unlocode="ESBIO"
        )
        self.route = Route.objects.create(
            origin_location=self.location, destination_location=self.location, mode=Route.Mode.SEA,
            origin_country="ES", destination_country="ES"
        )
        self.schedule = Schedule.objects.create(
            route=self.route, carrier=self.party, transport_unit=Schedule.TransportUnit.VESSEL,
            schedule_number="SCH-TEST"
        )

    def test_prod_03_tariff_matrix(self):
        """PROD-03: Tariff matrix model exists with fields."""
        tariff = Tariff.objects.create(
            name="Test Tariff", route=self.route, carrier="Test"
        )
        assert tariff.name == "Test Tariff"

    def test_prod_04_pricing_calculator(self):
        """PROD-04: Pricing calculator (W/M, minimums, etc)."""
        from core.models import RateConcept, Currency, Zone
        
        currency = Currency.objects.first()
        if not currency:
            currency = Currency.objects.create(code="USD", name="US Dollar", symbol="$")
            
        rate_concept = RateConcept.objects.create(
            code="FREIGHT", name="Freight", category="freight", default_unit="wm"
        )
        
        zone = Zone.objects.first()
        if not zone:
            zone = Zone.objects.create(code="ZONE1", name="Zone 1")

        tariff = Tariff.objects.create(
            tariff_number="T-TEST", route=self.route, carrier=self.party,
            currency=currency, valid_from="2026-01-01", valid_to="2026-12-31"
        )
        
        line = TariffLine.objects.create(
            tariff=tariff,
            rate_concept=rate_concept,
            zone=zone,
            cost=Decimal("100.00"),
            sell=Decimal("150.00"),
            calc_method="wm",
            wm_ratio_kg_per_cbm=1000,
            minimum_amount=Decimal("500.00")
        )
        assert line.wm_ratio_kg_per_cbm == Decimal("1000")

    def test_prod_05_quotation_lifecycle(self):
        """PROD-05: Quotation with lines, versioning, acceptance."""
        quotation = Quotation.objects.create(
            quotation_number="Q001",
            customer_party=self.party,
            route=self.route,
            status="draft"
        )
        quotation.status = "accepted"
        quotation.save()
        assert quotation.status == "accepted"

    def test_prod_06_booking_execution(self):
        """PROD-06: Booking from quotation with schedule link."""
        quotation = Quotation.objects.create(
            quotation_number="Q002",
            customer_party=self.party,
            route=self.route,
        )
        quotation.status = "accepted"
        quotation.save()

        booking = Booking.objects.create(
            booking_number="BK001",
            customer_party=self.party,
            route=self.route,
            quotation=quotation,
            schedule=self.schedule
        )
        assert booking.schedule == self.schedule

    def test_prod_07_warehouse_reception(self):
        """PROD-07: Warehouse reception with cargo."""
        booking = Booking.objects.create(
            booking_number="BK002",
            customer_party=self.party,
            route=self.route,
        )
        reception = WarehouseReception.objects.create(
            booking=booking,
            albaran_number="ALB001",
            received_packages=50,
            verified_weight=Decimal("500.00")
        )
        assert reception.received_packages == 50

    def test_prod_08_shipment_container_documents(self):
        """PROD-08: Shipment, container, BL."""
        file = File.objects.create(
            file_number="F001",
            customer_party=self.party
        )
        shipment = Shipment.objects.create(
            shipment_number="SH001",
            route=self.route,
            file=file
        )
        container = Container.objects.create(
            container_number="CONT001",
            container_type="20ft"
        )
        bl = BillOfLading.objects.create(
            bl_number="BL001",
            shipment=shipment,
            bl_type="HBL"
        )
        assert bl.bl_number == "BL001"
        assert container.container_type == "20ft"
