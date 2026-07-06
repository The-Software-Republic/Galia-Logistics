"""
Tests para APIs críticas de Galia Logistics.
Run: python manage.py test core
"""

from django.test import TestCase
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from rest_framework import status
from decimal import Decimal
from datetime import datetime, timedelta

from core.models import (
    Party, Location, Route, Tariff, Booking,
    Currency, RateConcept, CommercialInteraction
)

User = get_user_model()


class PartyAPITest(TestCase):
    """Test Party endpoints"""

    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username='testuser',
            password='testpass123',
            role='ADMIN'
        )
        self.client.force_authenticate(user=self.user)

        # Create test party
        self.party = Party.objects.create(
            name="Test Company",
            legal_name="Test Company S.L.",
            entity_type="COMPANY",
            country="ES",
            city="Barcelona"
        )

    def test_list_parties(self):
        """Test GET /api/parties/"""
        response = self.client.get('/api/parties/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('results', response.data)
        self.assertGreater(len(response.data['results']), 0)

    def test_retrieve_party(self):
        """Test GET /api/parties/{id}/"""
        response = self.client.get(f'/api/parties/{self.party.id}/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['name'], 'Test Company')

    def test_create_party(self):
        """Test POST /api/parties/"""
        data = {
            'name': 'New Company',
            'legal_name': 'New Company S.A.',
            'entity_type': 'COMPANY',
            'country': 'ES',
            'city': 'Madrid'
        }
        response = self.client.post('/api/parties/', data)
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['name'], 'New Company')

    def test_update_party(self):
        """Test PATCH /api/parties/{id}/"""
        data = {'city': 'Valencia'}
        response = self.client.patch(f'/api/parties/{self.party.id}/', data)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.party.refresh_from_db()
        self.assertEqual(self.party.city, 'Valencia')

    def test_delete_party(self):
        """Test DELETE /api/parties/{id}/"""
        party_id = self.party.id
        response = self.client.delete(f'/api/parties/{party_id}/')
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(Party.objects.filter(id=party_id).exists())


class LocationAPITest(TestCase):
    """Test Location endpoints"""

    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username='testuser',
            password='testpass123',
            role='ADMIN'
        )
        self.client.force_authenticate(user=self.user)

        self.location = Location.objects.create(
            name="Port of Barcelona",
            mode="SEA",
            country="ES",
            city="Barcelona",
            unlocode="ESBCN"
        )

    def test_list_locations(self):
        """Test GET /api/locations/"""
        response = self.client.get('/api/locations/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('results', response.data)

    def test_retrieve_location(self):
        """Test GET /api/locations/{id}/"""
        response = self.client.get(f'/api/locations/{self.location.id}/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['name'], 'Port of Barcelona')


class RouteAPITest(TestCase):
    """Test Route endpoints"""

    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username='testuser',
            password='testpass123',
            role='ADMIN'
        )
        self.client.force_authenticate(user=self.user)

        self.origin = Location.objects.create(
            name="Barcelona", mode="SEA", country="ES", city="Barcelona", unlocode="ESBCN"
        )
        self.destination = Location.objects.create(
            name="Shanghai", mode="SEA", country="CN", city="Shanghai", unlocode="CNSGH"
        )

        self.route = Route.objects.create(
            origin_location=self.origin,
            destination_location=self.destination,
            mode="SEA",
            operation_direction="EXPORT"
        )

    def test_list_routes(self):
        """Test GET /api/routes/"""
        response = self.client.get('/api/routes/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_retrieve_route(self):
        """Test GET /api/routes/{id}/"""
        response = self.client.get(f'/api/routes/{self.route.id}/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['mode'], 'SEA')


class TariffAPITest(TestCase):
    """Test Tariff endpoints"""

    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username='testuser',
            password='testpass123',
            role='ADMIN'
        )
        self.client.force_authenticate(user=self.user)

        self.origin = Location.objects.create(
            name="Barcelona", mode="SEA", country="ES", city="Barcelona", unlocode="ESBCN"
        )
        self.destination = Location.objects.create(
            name="Shanghai", mode="SEA", country="CN", city="Shanghai", unlocode="CNSGH"
        )

        self.route = Route.objects.create(
            origin_location=self.origin,
            destination_location=self.destination,
            mode="SEA"
        )

        self.carrier = Party.objects.create(
            name="IFS Spain", entity_type="COMPANY", country="ES"
        )

        self.tariff = Tariff.objects.create(
            route=self.route,
            carrier=self.carrier,
            valid_from=datetime.now().date(),
            valid_to=(datetime.now() + timedelta(days=180)).date(),
            status="active"
        )

    def test_list_tariffs(self):
        """Test GET /api/tariffs/"""
        response = self.client.get('/api/tariffs/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_retrieve_tariff(self):
        """Test GET /api/tariffs/{id}/"""
        response = self.client.get(f'/api/tariffs/{self.tariff.id}/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_tariff_valid_dates(self):
        """Test tariff validity dates"""
        self.assertLess(self.tariff.valid_from, self.tariff.valid_to)


class BookingAPITest(TestCase):
    """Test Booking endpoints"""

    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username='testuser',
            password='testpass123',
            role='ADMIN'
        )
        self.client.force_authenticate(user=self.user)

        self.origin = Location.objects.create(
            name="Barcelona", mode="SEA", country="ES", city="Barcelona", unlocode="ESBCN"
        )
        self.destination = Location.objects.create(
            name="Shanghai", mode="SEA", country="CN", city="Shanghai", unlocode="CNSGH"
        )

        self.route = Route.objects.create(
            origin_location=self.origin,
            destination_location=self.destination,
            mode="SEA"
        )

        self.client_party = Party.objects.create(
            name="Client", entity_type="COMPANY", country="ES"
        )

        self.booking = Booking.objects.create(
            booking_number="BK-001",
            route=self.route,
            customer_party=self.client_party,
            status="confirmed"
        )

    def test_list_bookings(self):
        """Test GET /api/bookings/"""
        response = self.client.get('/api/bookings/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_retrieve_booking(self):
        """Test GET /api/bookings/{id}/"""
        response = self.client.get(f'/api/bookings/{self.booking.id}/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['booking_number'], 'BK-001')

    def test_booking_status_valid(self):
        """Test booking status is valid"""
        valid_statuses = ['pending', 'confirmed', 'in_transit', 'delivered', 'cancelled']
        self.assertIn(self.booking.status, valid_statuses)


class CommercialInteractionAPITest(TestCase):
    """Test CommercialInteraction endpoints"""

    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username='testuser',
            password='testpass123',
            role='ADMIN'
        )
        self.client.force_authenticate(user=self.user)

        self.counterpart = Party.objects.create(
            name="Counterpart", entity_type="COMPANY", country="ES"
        )

        self.interaction = CommercialInteraction.objects.create(
            date=datetime.now().date(),
            contact_type="EMAIL",
            counterpart_type="CLIENT",
            counterpart_ref=self.counterpart,
            counterpart_name="John Doe",
            subject="Quote Request",
            notes="Client asking for rate",
            affects_agreements=False,
            created_by=self.user
        )

    def test_list_interactions(self):
        """Test GET /api/commercial-interactions/"""
        response = self.client.get('/api/commercial-interactions/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_retrieve_interaction(self):
        """Test GET /api/commercial-interactions/{id}/"""
        response = self.client.get(f'/api/commercial-interactions/{self.interaction.id}/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['subject'], 'Quote Request')

    def test_filter_by_contact_type(self):
        """Test filtering by contact_type"""
        response = self.client.get('/api/commercial-interactions/?contact_type=EMAIL')
        self.assertEqual(response.status_code, status.HTTP_200_OK)


class AuthenticationTest(TestCase):
    """Test authentication endpoints"""

    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username='testuser',
            password='testpass123',
            role='ADMIN'
        )

    def test_unauthorized_access(self):
        """Test accessing protected endpoint without auth"""
        response = self.client.get('/api/parties/')
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_authenticated_access(self):
        """Test accessing protected endpoint with auth"""
        self.client.force_authenticate(user=self.user)
        response = self.client.get('/api/parties/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
