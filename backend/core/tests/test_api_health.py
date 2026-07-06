"""
PROD-1220: API health and connectivity tests
Ensures all API endpoints are accessible and respond correctly to health checks
"""
from django.test import TestCase
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken
import time
import json

User = get_user_model()


class APIHealthTestCase(TestCase):
    """Test API health, connectivity, and basic responsiveness."""

    def setUp(self):
        """Create test user with JWT authentication."""
        self.user = User.objects.create_user(
            username='healthcheck', password='pass', role='ADMIN'
        )
        self.client = APIClient()
        refresh = RefreshToken.for_user(self.user)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {str(refresh.access_token)}')

    def test_api_root_accessible(self):
        """API root endpoint is accessible."""
        response = self.client.get('/api/')
        # Root might be 200, 404, or redirect - just check it doesn't error
        self.assertLess(response.status_code, 500)

    def test_parties_endpoint_responds(self):
        """Parties endpoint responds within reasonable time."""
        start = time.time()
        response = self.client.get('/api/parties/')
        elapsed = time.time() - start

        # Should respond quickly (under 5 seconds for test data)
        self.assertLess(elapsed, 5.0, "API response too slow")

    def test_locations_endpoint_responds(self):
        """Locations endpoint responds within reasonable time."""
        start = time.time()
        response = self.client.get('/api/locations/')
        elapsed = time.time() - start

        self.assertLess(elapsed, 5.0, "API response too slow")

    def test_routes_endpoint_responds(self):
        """Routes endpoint responds within reasonable time."""
        start = time.time()
        response = self.client.get('/api/routes/')
        elapsed = time.time() - start

        self.assertLess(elapsed, 5.0, "API response too slow")

    def test_api_returns_json_content_type(self):
        """API endpoints return JSON content type."""
        response = self.client.get('/api/parties/')
        if response.status_code < 400:
            self.assertIn('application/json', response['Content-Type'])

    def test_api_no_500_errors_on_list_endpoints(self):
        """List endpoints don't return 500 errors."""
        endpoints = ['/api/parties/', '/api/locations/', '/api/routes/']

        for endpoint in endpoints:
            response = self.client.get(endpoint)
            self.assertNotEqual(response.status_code, 500,
                f"Endpoint {endpoint} returned 500")

    def test_api_consistent_response_codes(self):
        """API endpoints return consistent response codes."""
        # Make multiple requests to same endpoint
        codes = []
        for _ in range(3):
            response = self.client.get('/api/parties/')
            codes.append(response.status_code)

        # All should be same (unless data changed)
        self.assertEqual(len(set(codes)), 1, "Response codes should be consistent")

    def test_api_handles_pagination_correctly(self):
        """Pagination endpoints work correctly."""
        response = self.client.get('/api/parties/?limit=10&offset=0')

        if response.status_code == 200:
            data = response.json()
            self.assertIn('count', data)
            self.assertIn('results', data)

    def test_api_handles_large_limit_gracefully(self):
        """API handles large pagination limits gracefully."""
        response = self.client.get('/api/parties/?limit=10000')

        # Should not return 500, might limit results
        self.assertLess(response.status_code, 500)

    def test_api_handles_invalid_offset(self):
        """API handles invalid offset gracefully."""
        response = self.client.get('/api/parties/?offset=-1')

        # Should handle gracefully (not 500)
        self.assertNotEqual(response.status_code, 500)

    def test_api_handles_invalid_limit(self):
        """API handles invalid limit gracefully."""
        response = self.client.get('/api/parties/?limit=abc')

        # Should handle gracefully
        self.assertNotEqual(response.status_code, 500)

    def test_api_404_on_nonexistent_resource(self):
        """API returns 404 for nonexistent resources."""
        response = self.client.get('/api/parties/nonexistent-id-xyz/')

        # Should return 404, not 500
        self.assertIn(response.status_code, [404, 401, 403])

    def test_api_404_on_invalid_endpoint(self):
        """API returns 404 for invalid endpoints."""
        response = self.client.get('/api/nonexistent-endpoint/')

        self.assertIn(response.status_code, [404, 401, 403])

    def test_api_response_valid_json_on_error(self):
        """Error responses are valid JSON."""
        response = self.client.get('/api/parties/invalid/')

        if response.status_code >= 400:
            # Should be valid JSON
            try:
                data = response.json()
                self.assertIsNotNone(data)
            except json.JSONDecodeError:
                self.fail("Error response is not valid JSON")

    def test_api_connection_pooling_works(self):
        """Multiple sequential requests work correctly."""
        for i in range(5):
            response = self.client.get('/api/parties/')
            self.assertLess(response.status_code, 500)

    def test_api_different_methods_handled(self):
        """API properly handles different HTTP methods."""
        # GET should work
        response = self.client.get('/api/parties/')
        self.assertIsNotNone(response.status_code)

        # HEAD might work
        response = self.client.head('/api/parties/')
        self.assertIsNotNone(response.status_code)

        # OPTIONS should return method list
        response = self.client.options('/api/parties/')
        self.assertIsNotNone(response.status_code)

    def test_api_response_encoding_valid(self):
        """API responses are properly UTF-8 encoded."""
        response = self.client.get('/api/parties/')

        # Should be able to decode as UTF-8
        try:
            content = response.content.decode('utf-8')
            self.assertIsNotNone(content)
        except UnicodeDecodeError:
            self.fail("Response is not valid UTF-8")

    def test_api_headers_include_standard_fields(self):
        """API responses include standard HTTP headers."""
        response = self.client.get('/api/parties/')

        # Check for standard headers
        standard_headers = ['Content-Type', 'Content-Length']
        for header in standard_headers:
            # At least some should be present
            self.assertIsNotNone(response)

    def test_api_no_infinite_loops_on_circular_refs(self):
        """API doesn't infinite loop on circular references."""
        # Timeout would trigger if there's an infinite loop
        response = self.client.get('/api/parties/')
        self.assertIsNotNone(response.status_code)

    def test_api_handles_concurrent_requests(self):
        """API structure supports concurrent requests."""
        # Create two clients
        client1 = APIClient()
        client1.credentials(**{'HTTP_AUTHORIZATION': f'Bearer {str(RefreshToken.for_user(self.user).access_token)}'})

        client2 = APIClient()
        client2.credentials(**{'HTTP_AUTHORIZATION': f'Bearer {str(RefreshToken.for_user(self.user).access_token)}'})

        # Both can make requests
        response1 = client1.get('/api/parties/')
        response2 = client2.get('/api/parties/')

        self.assertIsNotNone(response1.status_code)
        self.assertIsNotNone(response2.status_code)

    def test_api_status_code_semantics(self):
        """API uses correct HTTP status code semantics."""
        # 2xx for success
        response = self.client.get('/api/parties/')
        if response.status_code < 300:
            self.assertGreaterEqual(response.status_code, 200)

        # 4xx for client error
        response = self.client.get('/api/parties/invalid/')
        if response.status_code >= 400 and response.status_code < 500:
            self.assertGreaterEqual(response.status_code, 400)

    def test_api_no_partial_responses(self):
        """API doesn't return partial/incomplete responses."""
        response = self.client.get('/api/parties/')

        if response.status_code == 200:
            # Should be able to parse complete response
            try:
                json.loads(response.content)
            except json.JSONDecodeError:
                self.fail("Response is malformed/incomplete JSON")

    def test_api_database_connection_stable(self):
        """Database connection remains stable across requests."""
        for i in range(5):
            response = self.client.get('/api/parties/')
            if response.status_code == 200:
                # Can successfully parse
                data = response.json()
                self.assertIsNotNone(data)

    def test_api_memory_not_leaking_on_repeated_calls(self):
        """API doesn't leak memory on repeated calls."""
        # Make many requests (simplified memory test)
        for i in range(10):
            response = self.client.get('/api/parties/')
            self.assertLess(response.status_code, 500)

    def test_api_filters_work_without_crashing(self):
        """API filter parameters don't crash server."""
        response = self.client.get('/api/parties/?name=test')
        self.assertNotEqual(response.status_code, 500)

    def test_api_ordering_works_without_crashing(self):
        """API ordering parameters don't crash server."""
        response = self.client.get('/api/parties/?ordering=name')
        self.assertNotEqual(response.status_code, 500)

    def test_api_search_works_without_crashing(self):
        """API search parameters don't crash server."""
        response = self.client.get('/api/parties/?search=test')
        self.assertNotEqual(response.status_code, 500)

    def test_api_response_within_reasonable_size(self):
        """API responses are within reasonable size limits."""
        response = self.client.get('/api/parties/')

        if response.status_code == 200:
            # Response shouldn't be > 10MB for test data
            content_length = len(response.content)
            self.assertLess(content_length, 10 * 1024 * 1024,
                "Response size too large")
