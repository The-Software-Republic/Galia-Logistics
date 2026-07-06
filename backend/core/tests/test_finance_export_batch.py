from django.test import TestCase
from rest_framework.test import APIRequestFactory, force_authenticate

from core.models import Booking, Client, Currency, FinanceExportBatch, FinanceExportLine, Quotation, QuotationLine, Party, Location, Route, Tariff, TariffLine, RateConcept, User, Invoice, CreditNote, AgentCommunicationPacket, OperationalBlocker
from core.views import BookingViewSet, FileViewSet, FinanceExportBatchViewSet, FinanceExportLineViewSet, ShipmentViewSet


class FinanceExportBatchTest(TestCase):
    def setUp(self):
        self.factory = APIRequestFactory()
        self.user = User.objects.create_user(username="tester", password="secret", role=User.Role.ADMIN)
        self.currency = Currency.objects.create(code="EUR", name="Euro", symbol="€")
        self.client = Client.objects.create(business_name="Client One", tax_id="X1234567")
        self.party = Party.objects.create(name="Party One", country="ES", city="Valencia")
        origin = Location.objects.create(name="Valencia", mode=Location.Mode.SEA, country="ES", city="Valencia", unlocode="ESVLC", location_type=Location.LocationType.PORT)
        destination = Location.objects.create(name="Shanghai", mode=Location.Mode.SEA, country="CN", city="Shanghai", unlocode="CNSHA", location_type=Location.LocationType.PORT)
        self.route = Route.objects.create(origin_location=origin, destination_location=destination, origin_country="ES", destination_country="CN", mode=Route.Mode.SEA, operation_direction=Route.Direction.EXPORT, transport=Route.Transport.FCL)
        self.rate_concept = RateConcept.objects.create(code="freight-test", name="Freight test", category="freight")
        self.tariff = Tariff.objects.create(route=self.route, carrier=self.party, currency=self.currency, valid_from="2026-06-01", valid_to="2026-06-30")
        self.tariff_line = TariffLine.objects.create(tariff=self.tariff, rate_concept=self.rate_concept, calc_method=TariffLine.CalcMethod.FIXED, currency=self.currency, cost=100, sell=150, minimum_amount=100)
        self.quotation = Quotation.objects.create(client=self.client, customer_party=self.party, route=self.route, currency=self.currency, title="Q1")
        self.quotation_line = QuotationLine.objects.create(quotation=self.quotation, source_tariff=self.tariff, source_tariff_line=self.tariff_line, description="Freight", charge_unit=QuotationLine.ChargeUnit.FIXED, quantity=1, unit_price=150, total_amount=150, currency=self.currency)
        self.booking = Booking.objects.create(booking_number="BKG-001", customer_party=self.party, quotation=self.quotation, route=self.route, status=Booking.Status.CONFIRMED)
        self.booking_line = FinanceExportLine.objects.create(source_type=FinanceExportLine.SourceType.BOOKING, booking=self.booking, customer_party=self.party, currency=self.currency, cost_amount=100, sell_amount=150, reference="BKG-001", description="Booking freight", amount=150)
        self.file = File.objects.create(file_number="FIL-001", customer_party=self.party, agent_party=self.party, route=self.route, title="File one")
        self.shipment = Shipment.objects.create(shipment_number="SHP-001", customer_party=self.party, route=self.route, status=Shipment.Status.PLANNED)
        self.file_line = FinanceExportLine.objects.create(source_type=FinanceExportLine.SourceType.FILE, file=self.file, customer_party=self.party, currency=self.currency, cost_amount=80, sell_amount=120, reference="FIL-001", description="File freight", amount=120)
        self.shipment_line = FinanceExportLine.objects.create(source_type=FinanceExportLine.SourceType.SHIPMENT, shipment=self.shipment, customer_party=self.party, currency=self.currency, cost_amount=70, sell_amount=110, reference="SHP-001", description="Shipment freight", amount=110)
        self.invoice = Invoice.objects.create(client=self.client, quotation=self.quotation, invoice_number="INV-001", date="2026-06-01", due_date="2026-06-30", client_business_name_frozen="Client One", client_tax_id_frozen="X1234567", subtotal=150, tax=31.5, total=181.5, status=Invoice.Status.DRAFT)
        self.credit_note = CreditNote.objects.create(invoice=self.invoice, credit_note_number="CN-001", date="2026-06-10", reason="Price correction", amount=10)
        self.packet = AgentCommunicationPacket.objects.create(packet_number="PKT-001", origin_agent=self.party, destination_agent=self.party, invoice=self.invoice, credit_note=self.credit_note, subject="Docs", status="draft")

    def test_create_and_list_batch(self):
        payload = {
            "batch_id": "BATCH-001",
            "export_format": "json",
            "status": "ready",
            "notes": "first batch",
        }
        request = self.factory.post("/api/finance-export-batches/", payload, format="json")
        force_authenticate(request, user=self.user)
        response = FinanceExportBatchViewSet.as_view({"post": "create"})(request)
        self.assertEqual(response.status_code, 201)
        self.assertEqual(FinanceExportBatch.objects.count(), 1)

        request = self.factory.get("/api/finance-export-batches/")
        force_authenticate(request, user=self.user)
        response = FinanceExportBatchViewSet.as_view({"get": "list"})(request)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["results"][0]["batch_id"], "BATCH-001")
        batch = FinanceExportBatch.objects.get(batch_id="BATCH-001")
        self.assertEqual(batch.export_format, FinanceExportBatch.ExportFormat.JSON)

    def test_export_csv_headers(self):
        request = self.factory.get("/api/finance-export-lines/export_csv/")
        force_authenticate(request, user=self.user)
        response = FinanceExportLineViewSet.as_view({"get": "export_csv"})(request)
        self.assertEqual(response.status_code, 200)
        self.assertIn("text/csv", response["Content-Type"])

    def test_export_xlsx_headers(self):
        request = self.factory.get("/api/finance-export-lines/export_xlsx/")
        force_authenticate(request, user=self.user)
        response = FinanceExportLineViewSet.as_view({"get": "export_xlsx"})(request)
        self.assertEqual(response.status_code, 200)
        self.assertIn("sheet", response["Content-Disposition"])

    def test_export_json_payload(self):
        request = self.factory.get("/api/finance-export-lines/export_json/")
        force_authenticate(request, user=self.user)
        response = FinanceExportLineViewSet.as_view({"get": "export_json"})(request)
        self.assertEqual(response.status_code, 200)
        self.assertIn("results", response.data)

    def test_margin_by_quotation(self):
        request = self.factory.get(f"/api/finance-export-batches/{self.quotation.pk}/margin_by_quotation/")
        force_authenticate(request, user=self.user)
        response = FinanceExportBatchViewSet.as_view({"get": "margin_by_quotation"})(request, pk=str(self.quotation.pk))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["quotation"], "Q1")
        self.assertEqual(response.data["margin"], 0.0)

    def test_margin_by_booking(self):
        request = self.factory.get(f"/api/bookings/{self.booking.pk}/margin/")
        force_authenticate(request, user=self.user)
        response = BookingViewSet.as_view({"get": "margin"})(request, pk=str(self.booking.pk))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["booking"], "BKG-001")
        self.assertEqual(response.data["sell_total"], 150.0)
        self.assertEqual(response.data["cost_total"], 100.0)
        self.assertEqual(response.data["margin"], 50.0)

    def test_margin_by_shipment(self):
        request = self.factory.get(f"/api/shipments/{self.shipment.pk}/margin/")
        force_authenticate(request, user=self.user)
        response = ShipmentViewSet.as_view({"get": "margin"})(request, pk=str(self.shipment.pk))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["shipment"], "SHP-001")
        self.assertEqual(response.data["sell_total"], 110.0)
        self.assertEqual(response.data["cost_total"], 70.0)
        self.assertEqual(response.data["margin"], 40.0)

    def test_margin_by_file(self):
        request = self.factory.get(f"/api/files/{self.file.pk}/margin/")
        force_authenticate(request, user=self.user)
        response = FileViewSet.as_view({"get": "margin"})(request, pk=str(self.file.pk))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["file"], "FIL-001")
        self.assertEqual(response.data["sell_total"], 120.0)
        self.assertEqual(response.data["cost_total"], 80.0)
        self.assertEqual(response.data["margin"], 40.0)

    def test_agent_packet_links_invoice_and_credit_note(self):
        self.assertEqual(self.packet.invoice.invoice_number, "INV-001")
        self.assertEqual(self.packet.credit_note.credit_note_number, "CN-001")

    def test_missing_commercial_lines_blocker(self):
        empty_file = File.objects.create(file_number="FIL-002", customer_party=self.party, agent_party=self.party, route=self.route, title="Empty file")
        request = self.factory.post(f"/api/files/{empty_file.pk}/missing-commercial-lines/")
        force_authenticate(request, user=self.user)
        response = FileViewSet.as_view({"post": "missing_commercial_lines"})(request, pk=str(empty_file.pk))
        self.assertEqual(response.status_code, 201)
        self.assertTrue(response.data["created"])
        self.assertEqual(response.data["blocker"]["blocker_type"], OperationalBlocker.BlockerType.MISSING_COMMERCIAL_LINES)

    def test_finance_export_acceptance_flow(self):
        request = self.factory.post(
            "/api/finance-export-batches/",
            {"batch_id": "BATCH-ACCEPT-1", "export_format": "json", "status": "ready", "notes": "acceptance"},
            format="json",
        )
        force_authenticate(request, user=self.user)
        response = FinanceExportBatchViewSet.as_view({"post": "create"})(request)
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["batch_id"], "BATCH-ACCEPT-1")

        request = self.factory.get("/api/finance-export-lines/export_json/")
        force_authenticate(request, user=self.user)
        response = FinanceExportLineViewSet.as_view({"get": "export_json"})(request)
        self.assertEqual(response.status_code, 200)
        self.assertGreaterEqual(response.data["count"], 4)
        self.assertTrue(any(item["source_type"] == "booking" for item in response.data["results"]))
        self.assertTrue(any(item["source_type"] == "file" for item in response.data["results"]))
