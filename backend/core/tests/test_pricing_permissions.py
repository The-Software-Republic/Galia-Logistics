from django.test import TestCase
from rest_framework.test import APIRequestFactory, force_authenticate

from core.models import Currency, Party, Route, Location, Tariff, User
from core.views import BookingViewSet, BillOfLadingViewSet, TariffViewSet


class PricingPermissionTest(TestCase):
    def setUp(self):
        self.factory = APIRequestFactory()
        self.currency = Currency.objects.create(code="EUR", name="Euro", symbol="€")
        self.party = Party.objects.create(name="Carrier One", country="ES", city="Valencia")
        origin = Location.objects.create(name="Valencia", mode=Location.Mode.SEA, country="ES", city="Valencia", unlocode="ESVLC", location_type=Location.LocationType.PORT)
        destination = Location.objects.create(name="Shanghai", mode=Location.Mode.SEA, country="CN", city="Shanghai", unlocode="CNSHA", location_type=Location.LocationType.PORT)
        self.route = Route.objects.create(origin_location=origin, destination_location=destination, origin_country="ES", destination_country="CN", mode=Route.Mode.SEA, operation_direction=Route.Direction.EXPORT, transport=Route.Transport.FCL)

    def test_non_commercial_cannot_create_tariff(self):
        user = User.objects.create_user(username="ops", password="secret", role=User.Role.OPERATIONS)
        request = self.factory.post("/api/tariffs/", {
            "route": str(self.route.pk),
            "carrier": str(self.party.pk),
            "currency": str(self.currency.pk),
            "valid_from": "2026-06-01",
            "valid_to": "2026-06-30",
        }, format="json")
        force_authenticate(request, user=user)
        response = TariffViewSet.as_view({"post": "create"})(request)
        self.assertEqual(response.status_code, 403)

    def test_commercial_can_create_tariff(self):
        user = User.objects.create_user(username="comm", password="secret", role=User.Role.COMMERCIAL)
        request = self.factory.post("/api/tariffs/", {
            "route": str(self.route.pk),
            "carrier": str(self.party.pk),
            "currency": str(self.currency.pk),
            "valid_from": "2026-06-01",
            "valid_to": "2026-06-30",
        }, format="json")
        force_authenticate(request, user=user)
        response = TariffViewSet.as_view({"post": "create"})(request)
        self.assertIn(response.status_code, (201, 400))

    def test_non_operations_cannot_execute_booking(self):
        user = User.objects.create_user(username="comm2", password="secret", role=User.Role.COMMERCIAL)
        request = self.factory.post("/api/bookings/123/create-shipment/", {}, format="json")
        force_authenticate(request, user=user)
        response = BookingViewSet.as_view({"post": "create_shipment"})(request, pk="123")
        self.assertEqual(response.status_code, 403)

    def test_operations_can_reach_booking_execution_guard(self):
        user = User.objects.create_user(username="ops2", password="secret", role=User.Role.OPERATIONS)
        request = self.factory.post("/api/bookings/123/create-shipment/", {}, format="json")
        force_authenticate(request, user=user)
        response = BookingViewSet.as_view({"post": "create_shipment"})(request, pk="123")
        self.assertIn(response.status_code, (400, 404))

    def test_non_documentation_cannot_create_bill_of_lading(self):
        user = User.objects.create_user(username="sales", password="secret", role=User.Role.COMMERCIAL)
        request = self.factory.post("/api/bills-of-lading/", {}, format="json")
        force_authenticate(request, user=user)
        response = BillOfLadingViewSet.as_view({"post": "create"})(request)
        self.assertEqual(response.status_code, 403)
