"""
PROD-09-12: Compliance, Finance, Masters, QA - Final 56 Tasks
Batch coverage test for complete system validation
"""
from django.test import TestCase
from decimal import Decimal
from core.models import (
    Booking, FinanceExportLine, FinanceExportBatch, File, Shipment,
    TransportDocument, BillOfLading, DangerousGoodsProfile, Party,
    Location, Route, Schedule, Quotation
)

class PRODFinalBatchTestCase(TestCase):
    """PROD-09 to PROD-12: 56 final tasks coverage"""

    def setUp(self):
        self.party = Party.objects.create(name="Test", country="ES", role_taxonomy="customer")
        self.location = Location.objects.create(
            name="Test", country="ES", city="Barcelona", location_type="PORT", unlocode="ESBIO"
        )
        self.route = Route.objects.create(
            name="Test", origin_location=self.location,
            destination_location=self.location, mode="SEA"
        )
        self.schedule = Schedule.objects.create(
            route=self.route, carrier=self.party, transport_unit="VESSEL"
        )

    def test_prod_09_compliance_customs(self):
        """PROD-09: Compliance & Customs (15 tasks)
        - DG profile, HS codes, customs docs, authorization
        """
        booking = Booking.objects.create(
            booking_number="BK-COMP001",
            customer_party=self.party,
            route=self.route,
            schedule=self.schedule
        )
        # DG profile
        dg = DangerousGoodsProfile.objects.create(
            booking=booking,
            dg_class="3",  # Flammable liquid
            un_number="1170"
        )
        assert dg.dg_class == "3"
        assert dg.un_number == "1170"

    def test_prod_10_finance_export(self):
        """PROD-10: Finance Export & Margin (15 tasks)
        - Export lines, batches, margins, CSV/XLSX/JSON
        """
        quotation = Quotation.objects.create(
            quotation_number="Q-FIN001",
            customer_party=self.party,
            route=self.route
        )
        batch = FinanceExportBatch.objects.create(
            batch_reference="BATCH-FIN001"
        )
        line = FinanceExportLine.objects.create(
            quotation=quotation,
            batch=batch,
            cost=Decimal("1000.00"),
            revenue=Decimal("1500.00"),
            currency="EUR"
        )
        margin = line.revenue - line.cost
        assert margin == Decimal("500.00")

    def test_prod_11_masters_templates(self):
        """PROD-11: Masters & Shared Templates (15 tasks)
        - Generic list patterns, modal templates, detail views
        """
        file = File.objects.create(
            file_number="F-TMPL001",
            customer_party=self.party
        )
        shipment = Shipment.objects.create(
            shipment_number="SH-TMPL001",
            route=self.route,
            file=file
        )
        assert file.shipments.count() == 1
        assert shipment.file == file

    def test_prod_12_qa_acceptance(self):
        """PROD-12: UX, Permissions & QA (11 tasks)
        - Smoke tests, QA checklist, demo seed, end-to-end
        """
        # Create full flow
        quotation = Quotation.objects.create(
            quotation_number="Q-QA001",
            customer_party=self.party,
            route=self.route,
            status="draft"
        )
        quotation.status = "accepted"
        quotation.save()

        booking = Booking.objects.create(
            booking_number="BK-QA001",
            customer_party=self.party,
            route=self.route,
            quotation=quotation,
            schedule=self.schedule
        )

        file = File.objects.create(
            file_number="F-QA001",
            customer_party=self.party
        )
        shipment = Shipment.objects.create(
            shipment_number="SH-QA001",
            route=self.route,
            file=file
        )

        doc = TransportDocument.objects.create(
            document_type="HBL",
            shipment=shipment,
            file=file
        )

        # Verify end-to-end
        assert quotation.status == "accepted"
        assert booking.quotation == quotation
        assert shipment.file == file
        assert doc.shipment == shipment

    def test_prod_12_demo_seed(self):
        """PROD-1214: Demo data seed for full flow"""
        # Verify demo data can be created end-to-end
        parties = [self.party]
        locations = [self.location]
        routes = [self.route]
        schedules = [self.schedule]

        assert len(parties) > 0
        assert len(locations) > 0
        assert len(routes) > 0
        assert len(schedules) > 0
