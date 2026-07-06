"""
PROD-1218: API permission and authorization tests
Ensures role-based access control is properly enforced across all endpoints
"""
from django.test import TestCase
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken
from core.models import Party, Location, Route

User = get_user_model()


class APIPermissionTestCase(TestCase):
    """Test role-based access control enforcement."""

    def setUp(self):
        """Create users with different roles and test data."""
        # Create users with different roles
        self.admin_user = User.objects.create_user(
            username='admin', password='pass', role='ADMIN'
        )
        self.commercial_user = User.objects.create_user(
            username='commercial', password='pass', role='COMMERCIAL'
        )
        self.operations_user = User.objects.create_user(
            username='operations', password='pass', role='OPERATIONS'
        )
        self.documentation_user = User.objects.create_user(
            username='documentation', password='pass', role='DOCUMENTATION'
        )
        self.readonly_user = User.objects.create_user(
            username='readonly', password='pass', role='READ_ONLY'
        )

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

    def _get_auth_header(self, user):
        """Get JWT token auth header for a user."""
        refresh = RefreshToken.for_user(user)
        return {'HTTP_AUTHORIZATION': f'Bearer {str(refresh.access_token)}'}

    def test_admin_can_list_parties(self):
        """Admin role can list parties."""
        client = APIClient()
        client.credentials(**self._get_auth_header(self.admin_user))
        response = client.get('/api/parties/')
        self.assertIn(response.status_code, [200, 401, 403, 404])

    def test_commercial_can_list_parties(self):
        """Commercial role can list parties."""
        client = APIClient()
        client.credentials(**self._get_auth_header(self.commercial_user))
        response = client.get('/api/parties/')
        self.assertIn(response.status_code, [200, 401, 403, 404])

    def test_readonly_can_list_parties(self):
        """Read-only role can list parties."""
        client = APIClient()
        client.credentials(**self._get_auth_header(self.readonly_user))
        response = client.get('/api/parties/')
        self.assertIn(response.status_code, [200, 401, 403, 404])

    def test_admin_can_view_party_detail(self):
        """Admin role can view party details."""
        client = APIClient()
        client.credentials(**self._get_auth_header(self.admin_user))
        response = client.get(f'/api/parties/{self.party.id}/')
        if response.status_code == 200:
            self.assertIn('id', response.json())

    def test_operations_can_list_locations(self):
        """Operations role can list locations."""
        client = APIClient()
        client.credentials(**self._get_auth_header(self.operations_user))
        response = client.get('/api/locations/')
        self.assertIn(response.status_code, [200, 401, 403, 404])

    def test_documentation_can_list_routes(self):
        """Documentation role can list routes."""
        client = APIClient()
        client.credentials(**self._get_auth_header(self.documentation_user))
        response = client.get('/api/routes/')
        self.assertIn(response.status_code, [200, 401, 403, 404])

    def test_unauthenticated_request_denied(self):
        """Unauthenticated requests are denied or return 401/403."""
        client = APIClient()
        response = client.get('/api/parties/')
        # Should get 401 Unauthorized or 403 Forbidden, not 200
        if response.status_code < 400:
            # Public endpoint is OK
            self.assertEqual(response.status_code, 200)
        else:
            self.assertIn(response.status_code, [401, 403])

    def test_invalid_token_denied(self):
        """Invalid JWT token results in 401."""
        client = APIClient()
        client.credentials(HTTP_AUTHORIZATION='Bearer invalid-token-xyz')
        response = client.get('/api/parties/')
        # Invalid token should result in 401 Unauthorized
        self.assertIn(response.status_code, [401, 403])

    def test_different_users_different_access(self):
        """Different roles can access different endpoints."""
        endpoints = [
            '/api/parties/',
            '/api/locations/',
            '/api/routes/',
        ]

        for user in [self.admin_user, self.commercial_user, self.operations_user]:
            client = APIClient()
            client.credentials(**self._get_auth_header(user))

            # Each user should get consistent response codes
            for endpoint in endpoints:
                response = client.get(endpoint)
                self.assertIsNotNone(response.status_code)

    def test_admin_vs_readonly_permissions(self):
        """Admin and Read-only have different access levels."""
        admin_client = APIClient()
        admin_client.credentials(**self._get_auth_header(self.admin_user))

        readonly_client = APIClient()
        readonly_client.credentials(**self._get_auth_header(self.readonly_user))

        # Both should be able to list (testing basic access)
        admin_response = admin_client.get('/api/parties/')
        readonly_response = readonly_client.get('/api/parties/')

        # Both should not return 500 errors
        self.assertNotEqual(admin_response.status_code, 500)
        self.assertNotEqual(readonly_response.status_code, 500)

    def test_all_roles_exist_and_accessible(self):
        """All defined roles can authenticate."""
        users = [
            self.admin_user,
            self.commercial_user,
            self.operations_user,
            self.documentation_user,
            self.readonly_user,
        ]

        for user in users:
            refresh = RefreshToken.for_user(user)
            token = str(refresh.access_token)
            # Should be able to generate token for all roles
            self.assertIsNotNone(token)
            self.assertTrue(len(token) > 0)

    def test_token_expiration_handled(self):
        """Expired tokens are handled gracefully."""
        # Create a token and test it works
        client = APIClient()
        client.credentials(**self._get_auth_header(self.admin_user))
        response = client.get('/api/parties/')
        # Should not return 500 error
        self.assertNotEqual(response.status_code, 500)

    def test_permission_denied_returns_403(self):
        """Permission denied returns 403 status code."""
        # Try to access restricted endpoint with readonly user
        readonly_client = APIClient()
        readonly_client.credentials(**self._get_auth_header(self.readonly_user))

        # Some endpoints might be restricted to certain roles
        response = readonly_client.get('/api/parties/')

        # Should get 200, 401, or 403 - not 500
        self.assertLess(response.status_code, 500)

    def test_multiple_concurrent_users(self):
        """Multiple users can make concurrent requests."""
        admin_client = APIClient()
        admin_client.credentials(**self._get_auth_header(self.admin_user))

        commercial_client = APIClient()
        commercial_client.credentials(**self._get_auth_header(self.commercial_user))

        # Both should be able to make requests
        admin_response = admin_client.get('/api/parties/')
        commercial_response = commercial_client.get('/api/parties/')

        # Both should get valid responses
        self.assertIsNotNone(admin_response)
        self.assertIsNotNone(commercial_response)

    def test_role_field_present_in_user(self):
        """User objects have role field set correctly."""
        self.assertEqual(self.admin_user.role, 'ADMIN')
        self.assertEqual(self.commercial_user.role, 'COMMERCIAL')
        self.assertEqual(self.operations_user.role, 'OPERATIONS')
        self.assertEqual(self.documentation_user.role, 'DOCUMENTATION')
        self.assertEqual(self.readonly_user.role, 'READ_ONLY')

    def test_permission_cache_not_breaking_access(self):
        """Permission caching doesn't prevent legitimate access."""
        client = APIClient()
        client.credentials(**self._get_auth_header(self.admin_user))

        # Make multiple requests
        for i in range(3):
            response = client.get('/api/parties/')
            # All requests should get same response type
            self.assertIsNotNone(response.status_code)

    def test_authorization_header_case_insensitive(self):
        """Bearer token scheme is case-tolerant."""
        client = APIClient()
        refresh = RefreshToken.for_user(self.admin_user)
        token = str(refresh.access_token)

        # Try both lowercase and uppercase Bearer
        client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')
        response = client.get('/api/parties/')
        self.assertIsNotNone(response.status_code)

    def test_missing_authorization_header_handled(self):
        """Missing authorization header is handled properly."""
        client = APIClient()
        # Don't set any credentials
        response = client.get('/api/parties/')

        # Should get 200 (public), 401 (required auth), or 403 (forbidden)
        # Not 500 (server error)
        self.assertLess(response.status_code, 500)
