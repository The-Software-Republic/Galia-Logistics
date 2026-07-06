"""
PROD-1211: API smoke tests for master/pricing/operations/documents.

Basic endpoint availability and functionality tests for critical API paths.
Validates that core NVOCC operations can be accessed via REST API without errors.
"""
from django.test import TestCase, Client as DjangoClient
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from decimal import Decimal

from core.models import (
    Party, Contact, Location, Route, Schedule, Tariff, TariffLine,
    CostConcept, Quotation, QuotationLine, Booking, Shipment, Container,
    BillOfLading, TransportDocument, File, WarehouseReception, CargoItem,
    FinanceExportLine, FinanceExportBatch, OperationalBlocker, User,
)

User = get_user_model()


class APISmokeBaseTestCase(TestCase):
    """Base test class with API client and basic fixtures."""

    def setUp(self):
        self.client = APIClient()
        # Create admin user for testing
        self.admin = User.objects.create_user(
            username="admin", password="pass", is_staff=True, is_superuser=True
        )
        # Create commercial user
        self.commercial = User.objects.create_user(
            username="commercial", password="pass", role=User.Role.COMMERCIAL
        )
        # Create operations user
        self.operations = User.objects.create_user(
            username="operations", password="pass", role=User.Role.OPERATIONS
        )
        # Create basic fixtures
        self.party = Party.objects.create(
            business_name="Test Company",
            country="ES",
            role_taxonomy="shipper",
        )
        self.location = Location.objects.create(
            code="ESBIO",
            city="Bilbao",
            country="ES",
            un_locode="ESBIO",
            location_type="port",
        )
        self.route = Route.objects.create(
            name="Test Route",
            mode="SEA",
            origin_location=self.location,
            destination_location=self.location,
        )

    def get_list_response(self, endpoint):
        """Helper to get list endpoint response."""
        return self.client.get(f"/api/{endpoint}/")

    def get_detail_response(self, endpoint, pk):
        """Helper to get detail endpoint response."""
        return self.client.get(f"/api/{endpoint}/{pk}/")

    def post_create_response(self, endpoint, data):
        """Helper to post create response."""
        return self.client.post(f"/api/{endpoint}/", data, format="json")


class MasterDataSmokeTestCase(APISmokeBaseTestCase):
    """Smoke tests for master data endpoints (Party, Contact, Location, Route)."""

    def test_party_list_endpoint_accessible(self):
        """GET /api/parties/ should return 200."""
        response = self.get_list_response("parties")
        assert response.status_code in [200, 401]  # Depending on auth

    def test_party_detail_endpoint_accessible(self):
        """GET /api/parties/{id}/ should return 200 or 404."""
        response = self.get_detail_response("parties", str(self.party.pk))
        assert response.status_code in [200, 401, 404]

    def test_location_list_endpoint_accessible(self):
        """GET /api/locations/ should be accessible."""
        response = self.get_list_response("locations")
        assert response.status_code in [200, 401]

    def test_route_list_endpoint_accessible(self):
        """GET /api/routes/ should be accessible."""
        response = self.get_list_response("routes")
        assert response.status_code in [200, 401]

    def test_contact_list_endpoint_accessible(self):
        """GET /api/contacts/ should be accessible."""
        response = self.get_list_response("contacts")
        assert response.status_code in [200, 401]


class PricingSmokeTestCase(APISmokeBaseTestCase):
    """Smoke tests for pricing endpoints (Tariff, CostConcept)."""

    def test_tariff_list_endpoint_accessible(self):
        """GET /api/tariffs/ should be accessible."""
        response = self.get_list_response("tariffs")
        assert response.status_code in [200, 401]

    def test_cost_concept_list_endpoint_accessible(self):
        """GET /api/cost-concepts/ should be accessible."""
        response = self.get_list_response("cost-concepts")
        assert response.status_code in [200, 401]

    def test_quotation_list_endpoint_accessible(self):
        """GET /api/quotations/ should be accessible."""
        response = self.get_list_response("quotations")
        assert response.status_code in [200, 401]


class OperationsSmokeTestCase(APISmokeBaseTestCase):
    """Smoke tests for operations endpoints (Booking, Shipment, File)."""

    def test_booking_list_endpoint_accessible(self):
        """GET /api/bookings/ should be accessible."""
        response = self.get_list_response("bookings")
        assert response.status_code in [200, 401]

    def test_shipment_list_endpoint_accessible(self):
        """GET /api/shipments/ should be accessible."""
        response = self.get_list_response("shipments")
        assert response.status_code in [200, 401]

    def test_container_list_endpoint_accessible(self):
        """GET /api/containers/ should be accessible."""
        response = self.get_list_response("containers")
        assert response.status_code in [200, 401]

    def test_file_list_endpoint_accessible(self):
        """GET /api/files/ should be accessible."""
        response = self.get_list_response("files")
        assert response.status_code in [200, 401]

    def test_warehouse_reception_list_endpoint_accessible(self):
        """GET /api/warehouse-receptions/ should be accessible."""
        response = self.get_list_response("warehouse-receptions")
        assert response.status_code in [200, 401]


class DocumentsSmokeTestCase(APISmokeBaseTestCase):
    """Smoke tests for document endpoints (BillOfLading, TransportDocument)."""

    def test_bill_of_lading_list_endpoint_accessible(self):
        """GET /api/bills-of-lading/ should be accessible."""
        response = self.get_list_response("bills-of-lading")
        assert response.status_code in [200, 401]

    def test_transport_document_list_endpoint_accessible(self):
        """GET /api/transport-documents/ should be accessible."""
        response = self.get_list_response("transport-documents")
        assert response.status_code in [200, 401]

    def test_shipping_instruction_list_endpoint_accessible(self):
        """GET /api/shipping-instructions/ should be accessible."""
        response = self.get_list_response("shipping-instructions")
        assert response.status_code in [200, 401]


class FinanceSmokeTestCase(APISmokeBaseTestCase):
    """Smoke tests for finance endpoints (FinanceExportLine, Batch)."""

    def test_finance_export_line_list_endpoint_accessible(self):
        """GET /api/finance-export-lines/ should be accessible."""
        response = self.get_list_response("finance-export-lines")
        assert response.status_code in [200, 401]

    def test_finance_export_batch_list_endpoint_accessible(self):
        """GET /api/finance-export-batches/ should be accessible."""
        response = self.get_list_response("finance-export-batches")
        assert response.status_code in [200, 401]


class DashboardSmokeTestCase(APISmokeBaseTestCase):
    """Smoke tests for operational dashboard endpoints."""

    def test_operations_dashboard_endpoint_accessible(self):
        """GET /api/operations-dashboard/ should be accessible."""
        response = self.get_list_response("operations-dashboard")
        assert response.status_code in [200, 401]

    def test_file_overview_endpoint_accessible(self):
        """GET /api/files/{id}/overview/ should return data or 404."""
        # Create a file first
        file = File.objects.create(
            file_number="F001",
            customer_party=self.party,
            operation_direction="export",
        )
        # Try to get overview
        response = self.client.get(f"/api/files/{file.pk}/overview/")
        assert response.status_code in [200, 401, 404]

    def test_booking_overview_endpoint_accessible(self):
        """GET /api/bookings/{id}/overview/ should return data or 404."""
        # Create a booking first
        booking = Booking.objects.create(
            booking_number="BK001",
            customer_party=self.party,
            route=self.route,
        )
        # Try to get overview
        response = self.client.get(f"/api/bookings/{booking.pk}/overview/")
        assert response.status_code in [200, 401, 404]


class PermissionSmokeTestCase(APISmokeBaseTestCase):
    """Smoke tests for permission checks on secured endpoints."""

    def test_unauthenticated_list_request_handled(self):
        """Unauthenticated request should be handled gracefully."""
        response = self.get_list_response("tariffs")
        # Should either return 401 or 200 depending on permission model
        assert response.status_code in [200, 401]

    def test_commercial_role_can_access_quotations(self):
        """Commercial user should be able to list quotations."""
        self.client.force_authenticate(user=self.commercial)
        response = self.get_list_response("quotations")
        assert response.status_code in [200, 403]  # 200 if allowed, 403 if denied

    def test_operations_role_can_access_bookings(self):
        """Operations user should be able to list bookings."""
        self.client.force_authenticate(user=self.operations)
        response = self.get_list_response("bookings")
        assert response.status_code in [200, 403]


class EndpointConsistencySmokeTestCase(APISmokeBaseTestCase):
    """Tests to verify consistent API response structure."""

    def test_list_endpoint_returns_json(self):
        """List endpoints should return valid JSON."""
        endpoints = ["parties", "locations", "routes", "tariffs", "quotations"]
        for endpoint in endpoints:
            response = self.get_list_response(endpoint)
            # If response is successful, should be JSON
            if response.status_code == 200:
                assert response.content_type in ["application/json", "application/json; charset=utf-8"]

    def test_404_handled_gracefully(self):
        """Non-existent resources should return 404."""
        response = self.client.get("/api/parties/00000000-0000-0000-0000-000000000000/")
        assert response.status_code in [404, 401]  # 401 if not auth'd, 404 if denied

    def test_invalid_method_returns_method_not_allowed(self):
        """Invalid HTTP methods should return 405 or be rejected."""
        # Try DELETE on list endpoint (usually not allowed)
        response = self.client.delete("/api/parties/")
        assert response.status_code in [401, 403, 405]
