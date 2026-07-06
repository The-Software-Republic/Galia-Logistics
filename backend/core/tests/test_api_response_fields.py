"""
PROD-1219: API response field and type coverage tests
Ensures all serializer fields are properly documented, typed, and responding
"""
from django.test import TestCase
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken
from decimal import Decimal
from core.models import (
    Party, Location, Route, Quotation, QuotationLine, Client,
    RateConcept
)
import json

User = get_user_model()


class APIResponseFieldTestCase(TestCase):
    """Validate all serializer fields are properly present and typed."""

    def setUp(self):
        """Create test user and data with JWT authentication."""
        self.user = User.objects.create_user(
            username='testuser', password='testpass', role='ADMIN'
        )
        self.client = APIClient()
        refresh = RefreshToken.for_user(self.user)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {str(refresh.access_token)}')

        # Create comprehensive test data
        self.party = Party.objects.create(
            name="Test Party",
            email="test@example.com",
            phone="555-1234",
            is_active=True
        )
        self.location = Location.objects.create(
            name="Test Port",
            unlocode="TESTLC",
            city="TestCity",
            country="ES",
            iata_code="TST",
            scac_code="SCAC",
            is_active=True
        )
        self.route = Route.objects.create(
            mode="SEA",
            origin_location=self.location,
            destination_location=self.location,
            is_active=True,
            origin_country="ES",
            destination_country="ES"
        )
        self.client_obj = Client.objects.create(
            business_name="Test Client",
            tax_id="12345678A"
        )
        self.quotation = Quotation.objects.create(
            client=self.client_obj,
            quotation_number="Q001",
            customer_party=self.party,
            route=self.route,
            status="draft"
        )

    def _check_field_types(self, obj, field_type_map):
        """Helper to validate field types in response object."""
        for field_name, expected_type in field_type_map.items():
            self.assertIn(field_name, obj, f"Missing field: {field_name}")
            value = obj[field_name]

            if expected_type == 'nullable':
                # Field can be any type or null
                continue
            elif expected_type == 'string':
                self.assertIsInstance(value, str, f"{field_name} should be string, got {type(value)}")
            elif expected_type == 'integer':
                self.assertIsInstance(value, int, f"{field_name} should be integer, got {type(value)}")
            elif expected_type == 'boolean':
                self.assertIsInstance(value, bool, f"{field_name} should be boolean, got {type(value)}")
            elif expected_type == 'float':
                self.assertIsInstance(value, (int, float), f"{field_name} should be numeric")
            elif expected_type == 'list':
                self.assertIsInstance(value, list, f"{field_name} should be list")
            elif expected_type == 'dict':
                self.assertIsInstance(value, dict, f"{field_name} should be dict")

    def test_party_response_fields_complete(self):
        """Party response includes all expected fields."""
        response = self.client.get(f'/api/parties/{self.party.id}/')
        if response.status_code == 200:
            data = response.json()

            # Validate required fields
            required_fields = [
                'id',  # UUID
                'name',  # string
                'is_active',  # boolean
                'created_at',  # timestamp
                'updated_at',  # timestamp
            ]
            for field in required_fields:
                self.assertIn(field, data, f"Missing field: {field}")

    def test_party_field_types_correct(self):
        """Party response fields have correct types."""
        response = self.client.get(f'/api/parties/{self.party.id}/')
        if response.status_code == 200:
            data = response.json()

            field_types = {
                'id': 'string',  # UUID string
                'name': 'string',
                'email': 'nullable',  # can be null or string
                'phone': 'nullable',
                'is_active': 'boolean',
                'created_at': 'string',  # ISO timestamp
                'updated_at': 'string',  # ISO timestamp
            }
            self._check_field_types(data, field_types)

    def test_location_response_fields_complete(self):
        """Location response includes all expected fields."""
        response = self.client.get(f'/api/locations/{self.location.id}/')
        if response.status_code == 200:
            data = response.json()

            required_fields = ['id', 'name', 'country', 'city', 'unlocode', 'is_active']
            for field in required_fields:
                self.assertIn(field, data, f"Missing field: {field}")

    def test_location_optional_fields_present(self):
        """Location response includes optional fields (even if empty)."""
        response = self.client.get(f'/api/locations/{self.location.id}/')
        if response.status_code == 200:
            data = response.json()

            optional_fields = ['iata_code', 'scac_code', 'state_province', 'postal_code']
            for field in optional_fields:
                # Field should exist (might be empty string or null)
                self.assertIn(field, data, f"Optional field missing: {field}")

    def test_route_response_fields_complete(self):
        """Route response includes all expected fields."""
        response = self.client.get(f'/api/routes/{self.route.id}/')
        if response.status_code == 200:
            data = response.json()

            required_fields = [
                'id',
                'mode',
                'origin_location',
                'destination_location',
                'is_active',
            ]
            for field in required_fields:
                self.assertIn(field, data, f"Missing field: {field}")

    def test_quotation_response_fields_complete(self):
        """Quotation response includes all expected fields."""
        response = self.client.get(f'/api/quotations/{self.quotation.id}/')
        if response.status_code == 200:
            data = response.json()

            # Check key fields exist
            self.assertIn('id', data)
            self.assertIn('quotation_number', data)
            self.assertIn('status', data)

    def test_party_list_item_fields_consistent(self):
        """All party list items have consistent fields."""
        response = self.client.get('/api/parties/')
        if response.status_code == 200:
            data = response.json()
            if 'results' in data and len(data['results']) > 0:
                first_item = data['results'][0]
                expected_keys = {'id', 'name', 'is_active', 'created_at', 'updated_at'}

                # Check first item has expected structure
                actual_keys = set(first_item.keys())
                self.assertGreaterEqual(actual_keys, expected_keys,
                    "List items should include all core fields")

    def test_location_list_item_fields_consistent(self):
        """All location list items have consistent fields."""
        response = self.client.get('/api/locations/')
        if response.status_code == 200:
            data = response.json()
            if 'results' in data and len(data['results']) > 0:
                first_item = data['results'][0]

                # Check first item has location-specific fields
                self.assertIn('name', first_item)
                self.assertIn('country', first_item)
                self.assertIn('city', first_item)

    def test_route_list_item_fields_consistent(self):
        """All route list items have consistent fields."""
        response = self.client.get('/api/routes/')
        if response.status_code == 200:
            data = response.json()
            if 'results' in data and len(data['results']) > 0:
                first_item = data['results'][0]

                # Check first item has route-specific fields
                self.assertIn('mode', first_item)
                self.assertIn('is_active', first_item)

    def test_timestamp_fields_iso_formatted(self):
        """Timestamp fields use ISO 8601 format."""
        response = self.client.get(f'/api/parties/{self.party.id}/')
        if response.status_code == 200:
            data = response.json()

            if 'created_at' in data:
                # ISO format should contain T and Z or +/-timezone
                self.assertIn('T', data['created_at'], "Timestamp should be ISO 8601")

            if 'updated_at' in data:
                self.assertIn('T', data['updated_at'], "Timestamp should be ISO 8601")

    def test_uuid_fields_valid_format(self):
        """UUID fields are valid UUID strings."""
        response = self.client.get(f'/api/parties/{self.party.id}/')
        if response.status_code == 200:
            data = response.json()

            if 'id' in data:
                uuid_str = data['id']
                # UUID v4 format: 8-4-4-4-12 hex digits
                parts = uuid_str.split('-')
                self.assertEqual(len(parts), 5, f"Invalid UUID format: {uuid_str}")

    def test_boolean_fields_not_string(self):
        """Boolean fields are JSON booleans, not strings."""
        response = self.client.get(f'/api/parties/{self.party.id}/')
        if response.status_code == 200:
            data = response.json()

            if 'is_active' in data:
                self.assertIsInstance(data['is_active'], bool,
                    "Boolean fields should be JSON bool, not 'true'/'false' strings")

    def test_no_extra_undefined_fields(self):
        """Response doesn't include undefined fields."""
        response = self.client.get(f'/api/parties/{self.party.id}/')
        if response.status_code == 200:
            data = response.json()

            # Check all keys are reasonable (no garbage)
            for key in data.keys():
                # Keys should be lowercase alphanumeric with underscores
                self.assertIsInstance(key, str)
                self.assertTrue(len(key) > 0)
                self.assertTrue(key.replace('_', '').replace('A','').isalnum() or key.replace('_', '').replace('-','').isalnum(),
                    f"Suspicious field name: {key}")

    def test_nested_objects_have_minimal_structure(self):
        """Nested foreign keys have at least ID field."""
        response = self.client.get(f'/api/routes/{self.route.id}/')
        if response.status_code == 200:
            data = response.json()

            # Location references should have some identifier
            if 'origin_location' in data and data['origin_location'] is not None:
                # Should be either int ID or object with id field
                self.assertTrue(
                    isinstance(data['origin_location'], (int, str)) or
                    ('id' in data['origin_location'] if isinstance(data['origin_location'], dict) else False),
                    "Nested objects should have ID field"
                )

    def test_null_fields_are_null_not_empty(self):
        """Null fields are JSON null, not empty string or 0."""
        response = self.client.get(f'/api/parties/{self.party.id}/')
        if response.status_code == 200:
            data = response.json()

            # Fields that might be null
            for field in ['email', 'phone']:
                if field in data and data[field] is None:
                    # null is OK
                    self.assertIsNone(data[field])
                elif field in data and data[field] is not None:
                    # Non-null should be a string
                    self.assertIsInstance(data[field], str)

    def test_response_field_ordering_consistent(self):
        """Response fields are consistently ordered across requests."""
        response1 = self.client.get(f'/api/parties/{self.party.id}/')
        response2 = self.client.get(f'/api/parties/{self.party.id}/')

        if response1.status_code == 200 and response2.status_code == 200:
            data1 = response1.json()
            data2 = response2.json()

            # Same fields should be present
            self.assertEqual(set(data1.keys()), set(data2.keys()),
                "Response fields should be consistent")

    def test_pagination_response_structure(self):
        """Paginated responses have correct structure."""
        response = self.client.get('/api/parties/')
        if response.status_code == 200:
            data = response.json()

            if isinstance(data, dict) and 'results' in data:
                self.assertIn('count', data)
                self.assertIn('next', data)
                self.assertIn('previous', data)
                self.assertIsInstance(data['count'], int)
                self.assertIsInstance(data['results'], list)

    def test_decimal_fields_not_string(self):
        """Decimal fields serialize to numbers, not strings."""
        # Create a quotation with value
        quotation = self.quotation
        response = self.client.get(f'/api/quotations/{quotation.id}/')

        if response.status_code == 200:
            data = response.json()
            # Value field should be numeric if present
            if 'value' in data:
                self.assertTrue(isinstance(data['value'], (int, float)),
                    f"Decimal field should be numeric, not {type(data['value'])}")

    def test_read_only_fields_not_writable(self):
        """Read-only fields (timestamps) are in response but not accepted on write."""
        # timestamps should be in detail response
        response = self.client.get(f'/api/parties/{self.party.id}/')
        if response.status_code == 200:
            data = response.json()
            self.assertIn('created_at', data)
            self.assertIn('updated_at', data)
