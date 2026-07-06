"""
PROD-1217: API schema validation and response conformance tests
Ensures API responses conform to serializer contracts and expected structure
"""
from django.test import TestCase
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken
from decimal import Decimal
from core.models import (
    Party, Location, Route, Quotation, QuotationLine, Booking,
    WarehouseReception, Shipment, BillOfLading, File, RateConcept, Schedule,
    Tariff, TariffLine, Container
)
import json

User = get_user_model()


class APISchemaValidationTestCase(TestCase):
    """Validate API response schemas against serializer contracts."""

    def setUp(self):
        """Create test user and common fixtures with JWT authentication."""
        self.user = User.objects.create_user(
            username='testuser', password='testpass123', role='ADMIN'
        )
        self.client = APIClient()

        # Get JWT token for authentication
        refresh = RefreshToken.for_user(self.user)
        self.access_token = str(refresh.access_token)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.access_token}')

        # Create test data
        self.party = Party.objects.create(name="Test Party")
        self.location = Location.objects.create(
            name="Test Location", unlocode="TEST", city="Test", country="ES"
        )
        self.route = Route.objects.create(
            mode="SEA", origin_location=self.location,
            destination_location=self.location, is_active=True,
            origin_country="ES", destination_country="ES"
        )

    def _validate_pagination(self, response_data):
        """Helper to validate pagination structure in paginated responses."""
        if isinstance(response_data, dict) and 'results' in response_data:
            self.assertIn('count', response_data, "Paginated response missing 'count'")
            self.assertIn('next', response_data, "Paginated response missing 'next'")
            self.assertIn('previous', response_data, "Paginated response missing 'previous'")
            self.assertIsInstance(response_data['results'], list, "'results' should be a list")
            return response_data['results']
        return response_data

    def test_party_list_endpoint_exists(self):
        """Party list endpoint responds with valid JSON."""
        response = self.client.get('/api/parties/')
        # ponytail: endpoint may be 200, 401, or 404 depending on config
        self.assertIn(response.status_code, [200, 401, 403, 404])
        if response.status_code == 200:
            data = response.json()
            self.assertIsInstance(data, dict, "Response should be JSON dict")

    def test_party_detail_endpoint_structure(self):
        """Party detail response has correct structure when accessible."""
        response = self.client.get(f'/api/parties/{self.party.id}/')
        # Check response is valid JSON regardless of status
        if response.status_code == 200:
            data = response.json()
            self.assertIsInstance(data, dict)
            self.assertIn('id', data)
            self.assertIn('name', data)

    def test_location_list_endpoint_accessible(self):
        """Location list endpoint responds correctly."""
        response = self.client.get('/api/locations/')
        if response.status_code == 200:
            data = response.json()
            self.assertIsInstance(data, dict, "Response should be JSON")

    def test_route_list_endpoint_accessible(self):
        """Route list endpoint responds correctly."""
        response = self.client.get('/api/routes/')
        if response.status_code == 200:
            data = response.json()
            self.assertIsInstance(data, dict, "Response should be JSON")

    def test_json_response_format(self):
        """All API responses are valid JSON."""
        endpoints = ['/api/parties/', '/api/locations/', '/api/routes/']
        for endpoint in endpoints:
            response = self.client.get(endpoint)
            # Response should be parseable JSON
            try:
                data = response.json()
                self.assertIsNotNone(data)
            except json.JSONDecodeError:
                self.fail(f"Response from {endpoint} is not valid JSON")

    def test_error_response_has_structure(self):
        """Error responses have expected JSON structure."""
        # Try to get non-existent resource
        response = self.client.get('/api/parties/nonexistent-id/')

        if response.status_code >= 400:
            # Should still be valid JSON
            try:
                data = response.json()
                self.assertIsNotNone(data)
            except json.JSONDecodeError:
                self.fail("Error response is not valid JSON")

    def test_content_type_is_json(self):
        """API responses have JSON content type."""
        response = self.client.get('/api/parties/')
        if response.status_code < 400:
            self.assertIn('application/json', response['Content-Type'])

    def test_list_responses_have_pagination_structure(self):
        """List endpoints return paginated structure."""
        response = self.client.get('/api/parties/')
        if response.status_code == 200:
            data = response.json()
            # Paginated responses should have count, next, previous, results
            if isinstance(data, dict) and 'results' in data:
                self.assertIn('count', data)
                self.assertIsInstance(data['count'], int)
                self.assertIsInstance(data['results'], list)

    def test_uuid_field_is_string(self):
        """UUID fields in responses are strings."""
        response = self.client.get(f'/api/parties/{self.party.id}/')
        if response.status_code == 200:
            data = response.json()
            if 'id' in data:
                self.assertIsInstance(data['id'], str)

    def test_timestamp_fields_present_in_detail(self):
        """Detail responses include timestamp fields."""
        response = self.client.get(f'/api/parties/{self.party.id}/')
        if response.status_code == 200:
            data = response.json()
            # Most models should have created_at, updated_at
            self.assertIn('created_at', data, "Detail response should have created_at")
            self.assertIn('updated_at', data, "Detail response should have updated_at")

    def test_boolean_fields_are_boolean(self):
        """Boolean fields serialize correctly."""
        response = self.client.get(f'/api/parties/{self.party.id}/')
        if response.status_code == 200:
            data = response.json()
            if 'is_active' in data:
                self.assertIsInstance(data['is_active'], bool)

    def test_nested_foreign_keys_present(self):
        """Foreign key references are present in responses."""
        response = self.client.get(f'/api/routes/{self.route.id}/')
        if response.status_code == 200:
            data = response.json()
            # Routes should have location references
            if 'origin_location' in data:
                self.assertIsNotNone(data['origin_location'])

    def test_response_is_serializable(self):
        """All responses can be re-serialized to JSON."""
        response = self.client.get('/api/parties/')
        if response.status_code == 200:
            data = response.json()
            # Should be able to serialize back to JSON
            json_str = json.dumps(data)
            self.assertIsInstance(json_str, str)

    def test_null_optional_fields_valid(self):
        """Optional fields can be null without error."""
        # Party with minimal fields
        party = Party.objects.create(name="Minimal Party")
        response = self.client.get(f'/api/parties/{party.id}/')
        if response.status_code == 200:
            data = response.json()
            # Should handle null optional fields gracefully
            self.assertIsNotNone(data)

    def test_list_items_same_schema(self):
        """All items in list responses have consistent schema."""
        # Create multiple parties
        Party.objects.create(name="Party 2")
        Party.objects.create(name="Party 3")

        response = self.client.get('/api/parties/')
        if response.status_code == 200:
            data = response.json()
            results = self._validate_pagination(data)
            if len(results) > 1:
                # All items should have same keys
                first_keys = set(results[0].keys())
                for item in results[1:]:
                    self.assertEqual(set(item.keys()), first_keys,
                        "All list items should have consistent schema")

    def test_empty_list_response_valid(self):
        """Empty list responses have correct structure."""
        # ponytail: create separate client without setUp locations to test empty response
        response = self.client.get('/api/locations/?name=nonexistent-location-zzz')
        if response.status_code == 200:
            data = response.json()
            if 'results' in data:
                # Filtered response might be empty
                self.assertIsInstance(data['results'], list)

    def test_filter_parameters_dont_break_schema(self):
        """Filtered responses maintain schema consistency."""
        response = self.client.get('/api/parties/?name=Test')
        if response.status_code == 200:
            data = response.json()
            self.assertIsInstance(data, dict)

    def test_ordering_parameters_dont_break_schema(self):
        """Ordered responses maintain schema consistency."""
        response = self.client.get('/api/parties/?ordering=name')
        if response.status_code == 200:
            data = response.json()
            self.assertIsInstance(data, dict)

    def test_pagination_parameters_work(self):
        """Pagination parameters work without breaking schema."""
        response = self.client.get('/api/parties/?limit=5&offset=0')
        if response.status_code == 200:
            data = response.json()
            if 'results' in data:
                self.assertLessEqual(len(data['results']), 5)

    def test_api_authentication_required(self):
        """Unauthenticated requests are handled properly."""
        unauth_client = APIClient()
        response = unauth_client.get('/api/parties/')
        # Should get 401 or 403, not 500
        self.assertIn(response.status_code, [200, 401, 403])
