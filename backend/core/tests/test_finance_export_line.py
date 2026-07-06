from django.test import TestCase
from rest_framework.test import APIRequestFactory, force_authenticate

from core.models import Booking, Client, Currency, File, FinanceExportLine, Location, Party, Quotation, QuotationLine, RateConcept, Route, Tariff, TariffLine, User
from core.views import FinanceExportLineViewSet


class FinanceExportLineTest(TestCase):
    def setUp(self):
        self.factory = APIRequestFactory()
        self.user = User.objects.create_user(username="tester", password="secret", role=User.Role.ADMIN)
        self.currency = Currency.objects.create(code="EUR", name="Euro", symbol="€")
        self.customer_party = Party.objects.create(name="Customer One", country="ES", city="Valencia")
        self.client = Client.objects.create(business_name="Customer One", tax_id="X1234567")
        origin = Location.objects.create(
            name="Valencia",
            mode=Location.Mode.SEA,
            country="ES",
            city="Valencia",
            unlocode="ESVLC",
            location_type=Location.LocationType.PORT,
        )
        destination = Location.objects.create(
            name="Shanghai",
            mode=Location.Mode.SEA,
            country="CN",
            city="Shanghai",
            unlocode="CNSHA",
            location_type=Location.LocationType.PORT,
        )
        self.route = Route.objects.create(
            origin_location=origin,
            destination_location=destination,
            origin_country="ES",
            destination_country="CN",
            mode=Route.Mode.SEA,
            operation_direction=Route.Direction.EXPORT,
            transport=Route.Transport.FCL,
        )
        self.file = File.objects.create(customer_party=self.customer_party, route=self.route)
        self.rate_concept = RateConcept.objects.create(code="freight-test", name="Freight test", category="freight")
        self.tariff = Tariff.objects.create(
            route=self.route,
            carrier=self.customer_party,
            currency=self.currency,
            valid_from="2026-06-01",
            valid_to="2026-06-30",
        )
        self.tariff_line = TariffLine.objects.create(
            tariff=self.tariff,
            rate_concept=self.rate_concept,
            calc_method=TariffLine.CalcMethod.FIXED,
            currency=self.currency,
            cost=150,
            sell=160,
            minimum_amount=150,
        )
        self.quotation = Quotation.objects.create(
            client=self.client,
            customer_party=self.customer_party,
            quotation_number="Q-001",
            currency=self.currency,
            route=self.route,
            status=Quotation.Status.DRAFT,
            title="Test quotation",
        )
        self.quotation_line = QuotationLine.objects.create(
            quotation=self.quotation,
            source_tariff=self.tariff,
            source_tariff_line=self.tariff_line,
            description="Main freight",
            charge_unit=QuotationLine.ChargeUnit.FIXED,
            quantity=1,
            unit_price=150,
            total_amount=150,
            currency=self.currency,
        )
        self.booking = Booking.objects.create(
            customer_party=self.customer_party,
            quotation=self.quotation,
            route=self.route,
        )

    def test_create_and_list_export_line(self):
        payload = {
            "source_type": FinanceExportLine.SourceType.FILE,
            "file": str(self.file.pk),
            "quotation": "",
            "quotation_line": "",
            "booking": "",
            "customer_party": str(self.customer_party.pk),
            "currency": str(self.currency.pk),
            "cost_amount": "120.00",
            "sell_amount": "150.00",
            "roe_rate": "1.0000",
            "tax_amount": "0.00",
            "reference": "FIN-001",
            "description": "Main freight",
            "amount": "150.00",
            "exported": False,
            "notes": "traceable line",
        }
        request = self.factory.post("/api/finance-export-lines/", payload, format="json")
        force_authenticate(request, user=self.user)
        response = FinanceExportLineViewSet.as_view({"post": "create"})(request)
        self.assertEqual(response.status_code, 201)
        self.assertEqual(FinanceExportLine.objects.count(), 1)
        line = FinanceExportLine.objects.first()
        self.assertEqual(line.reference, "FIN-001")

        request = self.factory.get("/api/finance-export-lines/")
        force_authenticate(request, user=self.user)
        response = FinanceExportLineViewSet.as_view({"get": "list"})(request)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["results"][0]["reference"], "FIN-001")

    def test_create_export_line_from_quotation_line(self):
        payload = {
            "source_type": FinanceExportLine.SourceType.QUOTATION,
            "quotation": str(self.quotation.pk),
            "quotation_line": str(self.quotation_line.pk),
            "booking": "",
            "customer_party": str(self.customer_party.pk),
            "currency": str(self.currency.pk),
            "cost_amount": "120.00",
            "sell_amount": "150.00",
            "roe_rate": "1.0000",
            "tax_amount": "0.00",
            "reference": "FIN-002",
            "description": "Quotation freight",
            "amount": "150.00",
            "exported": False,
        }
        request = self.factory.post("/api/finance-export-lines/", payload, format="json")
        force_authenticate(request, user=self.user)
        response = FinanceExportLineViewSet.as_view({"post": "create"})(request)
        self.assertEqual(response.status_code, 201)
        line = FinanceExportLine.objects.latest("created_at")
        self.assertEqual(line.quotation_line, self.quotation_line)

    def test_create_export_line_from_booking(self):
        payload = {
            "source_type": FinanceExportLine.SourceType.BOOKING,
            "booking": str(self.booking.pk),
            "customer_party": str(self.customer_party.pk),
            "currency": str(self.currency.pk),
            "cost_amount": "120.00",
            "sell_amount": "150.00",
            "roe_rate": "1.0000",
            "tax_amount": "0.00",
            "reference": "FIN-003",
            "description": "Booking freight",
            "amount": "150.00",
            "exported": False,
        }
        request = self.factory.post("/api/finance-export-lines/", payload, format="json")
        force_authenticate(request, user=self.user)
        response = FinanceExportLineViewSet.as_view({"post": "create"})(request)
        self.assertEqual(response.status_code, 201)
        line = FinanceExportLine.objects.latest("created_at")
        self.assertEqual(line.booking, self.booking)
        self.assertFalse(line.exported)
        self.assertEqual(line.export_batch_id, "")
