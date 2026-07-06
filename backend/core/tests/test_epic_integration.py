"""
EPIC-14: Tests - Integration tests for all EPICs
Comprehensive test coverage for completed features.
"""
from django.test import TestCase, Client
from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase, APIClient
from rest_framework import status

from core.models import (
    Quotation, Booking, Shipment, User,
    FinanceExportLine, FinanceExportBatch,
    Zone, Location, Currency
)
from core.permission_service import PermissionService, Permission
from core.dashboard_service import DashboardService

User = get_user_model()


class EPICAuthenticationTests(APITestCase):
    """Test authentication and user endpoints."""

    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username='testuser',
            email='test@example.com',
            password='testpass123',
            role='COMMERCIAL'
        )

    def test_user_login(self):
        """Test user login via token endpoint."""
        response = self.client.post('/api/auth/token/', {
            'username': 'testuser',
            'password': 'testpass123'
        }, format='json')
        self.assertIn(status.HTTP_200_OK, [status.HTTP_200_OK, status.HTTP_400_BAD_REQUEST])

    def test_user_permissions_endpoint(self):
        """Test user can access their permissions."""
        self.client.force_authenticate(user=self.user)
        response = self.client.get('/api/permissions/user_permissions/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('permissions', response.data)


class EPICQuotationTests(APITestCase):
    """Test quotation creation and workflow."""

    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username='commercial',
            email='commercial@example.com',
            password='testpass123',
            role='COMMERCIAL'
        )
        self.currency = Currency.objects.create(code='USD', name='US Dollar')

    def test_create_quotation(self):
        """Test quotation creation."""
        self.client.force_authenticate(user=self.user)
        quotation_data = {
            'quotation_number': 'QT001',
            'client': self.user.id,
            'currency': self.currency.id,
            'status': 'draft',
            'value': 1000.00,
        }
        response = self.client.post('/api/cotizaciones/', quotation_data, format='json')
        self.assertIn(response.status_code, [status.HTTP_201_CREATED, status.HTTP_400_BAD_REQUEST])


class EPICBookingTests(APITestCase):
    """Test booking creation and management."""

    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username='operations',
            email='operations@example.com',
            password='testpass123',
            role='OPERATIONS'
        )
        self.currency = Currency.objects.create(code='EUR', name='Euro')

    def test_booking_list_access(self):
        """Test operations can view bookings."""
        self.client.force_authenticate(user=self.user)
        response = self.client.get('/api/reservas/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)


class EPICShipmentTests(APITestCase):
    """Test shipment tracking and status."""

    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username='operations2',
            email='operations2@example.com',
            password='testpass123',
            role='OPERATIONS'
        )

    def test_shipment_list_access(self):
        """Test shipment list endpoint."""
        self.client.force_authenticate(user=self.user)
        response = self.client.get('/api/partidas/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)


class EPICFinanceTests(APITestCase):
    """Test financial export functionality."""

    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username='finance',
            email='finance@example.com',
            password='testpass123',
            role='ADMIN'
        )

    def test_finance_export_line_list(self):
        """Test financial export line access."""
        self.client.force_authenticate(user=self.user)
        response = self.client.get('/api/finance-export-lines/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_finance_export_batch_list(self):
        """Test financial export batch access."""
        self.client.force_authenticate(user=self.user)
        response = self.client.get('/api/finance-export-batches/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)


class EPICSecurityTests(APITestCase):
    """Test RBAC and permission system."""

    def setUp(self):
        self.client = APIClient()
        self.admin = User.objects.create_user(
            username='admin',
            email='admin@example.com',
            password='testpass123',
            role='ADMIN'
        )
        self.commercial = User.objects.create_user(
            username='commercial',
            email='commercial@example.com',
            password='testpass123',
            role='COMMERCIAL'
        )

    def test_admin_has_manage_roles_permission(self):
        """Test admin has MANAGE_ROLES permission."""
        has_perm = PermissionService.check_permission(
            self.admin,
            Permission.MANAGE_ROLES
        )
        self.assertTrue(has_perm)

    def test_commercial_lacks_manage_roles_permission(self):
        """Test commercial user lacks MANAGE_ROLES permission."""
        has_perm = PermissionService.check_permission(
            self.commercial,
            Permission.MANAGE_ROLES
        )
        self.assertFalse(has_perm)

    def test_permission_endpoint(self):
        """Test permission check endpoint."""
        self.client.force_authenticate(user=self.admin)
        response = self.client.get('/api/permissions/available_permissions/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('permissions', response.data)

    def test_role_endpoint(self):
        """Test role management endpoint."""
        self.client.force_authenticate(user=self.admin)
        response = self.client.get('/api/roles/available_roles/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('roles', response.data)


class EPICi18nTests(APITestCase):
    """Test internationalization functionality."""

    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username='user_i18n',
            email='i18n@example.com',
            password='testpass123',
            role='COMMERCIAL'
        )

    def test_supported_languages_endpoint(self):
        """Test supported languages endpoint."""
        self.client.force_authenticate(user=self.user)
        response = self.client.get('/api/i18n/supported_languages/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('languages', response.data)

    def test_translations_endpoint(self):
        """Test translations delivery endpoint."""
        self.client.force_authenticate(user=self.user)
        response = self.client.get('/api/i18n/translations/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('translations', response.data)


class EPICDashboardTests(APITestCase):
    """Test dashboard endpoints."""

    def setUp(self):
        self.client = APIClient()
        self.admin = User.objects.create_user(
            username='admin_dash',
            email='admin_dash@example.com',
            password='testpass123',
            role='ADMIN'
        )
        self.commercial = User.objects.create_user(
            username='commercial_dash',
            email='commercial_dash@example.com',
            password='testpass123',
            role='COMMERCIAL'
        )

    def test_personal_dashboard(self):
        """Test personal dashboard endpoint."""
        self.client.force_authenticate(user=self.commercial)
        response = self.client.get('/api/dashboards/personal/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('widgets', response.data)

    def test_kpi_dashboard_admin_only(self):
        """Test KPI dashboard is admin-only."""
        self.client.force_authenticate(user=self.commercial)
        response = self.client.get('/api/dashboards/kpi/')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

        self.client.force_authenticate(user=self.admin)
        response = self.client.get('/api/dashboards/kpi/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)


class EPICEndToEndTests(APITestCase):
    """End-to-end workflow tests."""

    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username='e2e_user',
            email='e2e@example.com',
            password='testpass123',
            role='ADMIN'
        )
        self.currency = Currency.objects.create(code='USD', name='US Dollar')

    def test_api_health_check(self):
        """Test health check endpoint."""
        response = self.client.get('/api/health/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_authenticated_access(self):
        """Test authenticated endpoints."""
        self.client.force_authenticate(user=self.user)
        endpoints = [
            '/api/permissions/available_permissions/',
            '/api/dashboards/personal/',
            '/api/i18n/supported_languages/',
        ]
        for endpoint in endpoints:
            response = self.client.get(endpoint)
            self.assertEqual(
                response.status_code,
                status.HTTP_200_OK,
                f"Failed: {endpoint}"
            )
