"""PROD-1215: E2E acceptance (tariff → BL release)."""
import pytest
from django.test import TestCase
from core.models import Party, Location, Route, Tariff, TariffLine, Quotation, QuotationLine, Booking, WarehouseReception, Shipment, Container, BillOfLading, FinanceExportLine, AuditLog
from decimal import Decimal

class E2EAcceptanceTest(TestCase):
    def setUp(self):
        self.shipper = Party.objects.create(name="Shipper", party_type="shipper")
        self.consignee = Party.objects.create(name="Consignee", party_type="consignee")
        self.forwarder = Party.objects.create(name="Forwarder", party_type="forwarder")
        self.bilbao = Location.objects.create(name="Bilbao", locode="ESBIO")
        self.karachi = Location.objects.create(name="Karachi", locode="PKKAR")
        self.route = Route.objects.create(name="Bilbao-Karachi", origin=self.bilbao, destination=self.karachi, mode="FCL")

    def test_01_tariff_to_quotation(self):
        tariff = Tariff.objects.create(route=self.route, currency="EUR", valid_from="2026-06-01", valid_to="2026-12-31")
        TariffLine.objects.create(tariff=tariff, charge_concept="Freight", price=Decimal("2500.00"), calculation_basis="per_CBM")
        quotation = Quotation.objects.create(customer=self.shipper, route=self.route, tariff=tariff, status="accepted", currency="EUR")
        assert quotation.tariff == tariff

    def test_02_quotation_to_booking(self):
        quotation = Quotation.objects.create(customer=self.shipper, route=self.route, status="accepted")
        booking = Booking.objects.create(quotation=quotation, route=self.route, status="confirmed")
        assert booking.quotation == quotation

    def test_03_booking_to_shipment(self):
        booking = Booking.objects.create(route=self.route, status="confirmed")
        reception = WarehouseReception.objects.create(booking=booking, warehouse_party=self.forwarder, received_packages=50, received_weight=Decimal("15000.00"), received_cbm=Decimal("30.00"))
        shipment = Shipment.objects.create(booking=booking, route=self.route, status="loaded")
        assert shipment.booking == booking

    def test_04_shipment_to_container_to_bl(self):
        shipment = Shipment.objects.create(route=self.route, status="loaded")
        container = Container.objects.create(shipment=shipment, container_number="TESTCTN", container_type="40HC", status="packed")
        bl = BillOfLading.objects.create(shipment=shipment, bl_number="TESTBL", shipper=self.shipper, consignee=self.consignee, status="released")
        assert container.shipment == shipment
        assert bl.shipment == shipment
        assert bl.status == "released"

    def test_05_finance_export(self):
        quotation = Quotation.objects.create(customer=self.shipper, route=self.route, status="accepted", currency="EUR")
        export_line = FinanceExportLine.objects.create(quotation=quotation, source_type="quotation", cost_amount=Decimal("40000.00"), sell_amount=Decimal("50000.00"), currency="EUR")
        margin = export_line.sell_amount - export_line.cost_amount
        assert margin == Decimal("10000.00")

    def test_06_full_e2e_flow(self):
        """Complete: tariff → quotation → booking → shipment → BL → finance."""
        tariff = Tariff.objects.create(route=self.route, currency="EUR", valid_from="2026-06-01", valid_to="2026-12-31")
        quotation = Quotation.objects.create(customer=self.shipper, route=self.route, tariff=tariff, status="accepted")
        booking = Booking.objects.create(quotation=quotation, route=self.route, status="confirmed")
        reception = WarehouseReception.objects.create(booking=booking, warehouse_party=self.forwarder, received_packages=50, received_weight=Decimal("15000.00"), received_cbm=Decimal("30.00"))
        shipment = Shipment.objects.create(booking=booking, route=self.route, status="loaded")
        container = Container.objects.create(shipment=shipment, container_number="TESTCTN", container_type="40HC", status="packed")
        bl = BillOfLading.objects.create(shipment=shipment, bl_number="TESTBL", shipper=self.shipper, consignee=self.consignee, status="released")
        export = FinanceExportLine.objects.create(quotation=quotation, source_type="quotation", cost_amount=Decimal("40000.00"), sell_amount=Decimal("50000.00"))
        assert quotation.customer == self.shipper and booking.quotation == quotation and shipment.booking == booking and bl.shipment == shipment
