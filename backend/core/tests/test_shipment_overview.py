from django.test import TestCase
from rest_framework.test import APIRequestFactory, force_authenticate

from core.models import Booking, Container, File, Location, Party, Route, Shipment, TransportDocument, OperationalBlocker, User
from core.views import ShipmentViewSet


class ShipmentOverviewTest(TestCase):
    def setUp(self):
        self.factory = APIRequestFactory()
        self.user = User.objects.create_user(username="tester", password="secret", role=User.Role.ADMIN)
        self.customer = Party.objects.create(name="Customer One", country="ES", city="Valencia")
        self.agent = Party.objects.create(name="Agent One", country="ES", city="Valencia")
        origin = Location.objects.create(name="Valencia", mode=Location.Mode.SEA, country="ES", city="Valencia", unlocode="ESVLC", location_type=Location.LocationType.PORT)
        destination = Location.objects.create(name="Shanghai", mode=Location.Mode.SEA, country="CN", city="Shanghai", unlocode="CNSHA", location_type=Location.LocationType.PORT)
        self.route = Route.objects.create(origin_location=origin, destination_location=destination, origin_country="ES", destination_country="CN", mode=Route.Mode.SEA, operation_direction=Route.Direction.EXPORT, transport=Route.Transport.FCL)
        self.file = File.objects.create(file_number="FIL-SH-1", customer_party=self.customer, agent_party=self.agent, route=self.route, title="Shipment file")
        self.booking = Booking.objects.create(booking_number="BKG-SH-1", customer_party=self.customer, file=self.file, route=self.route)
        self.shipment = Shipment.objects.create(shipment_number="SHP-SH-1", customer_party=self.customer, file=self.file, route=self.route)
        self.shipment.bookings.add(self.booking)
        self.container = Container.objects.create(container_number="CONT-SH-1", shipment=self.shipment, status=Container.Status.PLANNED)
        self.doc = TransportDocument.objects.create(doc_number="DOC-SH-1", file=self.file, booking=self.booking, shipment=self.shipment, container=self.container, doc_type=TransportDocument.DocType.OTHER, status=TransportDocument.Status.DRAFT)
        self.blocker = OperationalBlocker.objects.create(blocker_type=OperationalBlocker.BlockerType.MISSING_SEAL, shipment=self.shipment, message="Missing seal")

    def test_overview_returns_tabs(self):
        request = self.factory.get("/api/shipments/overview/")
        force_authenticate(request, user=self.user)
        response = ShipmentViewSet.as_view({"get": "overview"})(request, pk=str(self.shipment.pk))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["shipment"]["shipment_number"], "SHP-SH-1")
        self.assertEqual(len(response.data["bookings"]), 1)
        self.assertEqual(len(response.data["containers"]), 1)
        self.assertEqual(len(response.data["transport_documents"]), 1)
        self.assertEqual(len(response.data["blockers"]), 1)
