from django.test import TestCase
from rest_framework.test import APIRequestFactory, force_authenticate

from core.models import AgentCommunicationPacket, Currency, File, Location, Party, Route, Shipment, TransportDocument, User, Booking
from core.views import FileViewSet


class FileOverviewTest(TestCase):
    def setUp(self):
        self.factory = APIRequestFactory()
        self.user = User.objects.create_user(username="tester", password="secret", role=User.Role.ADMIN)
        self.currency = Currency.objects.create(code="EUR", name="Euro", symbol="€")
        self.customer = Party.objects.create(name="Customer One", country="ES", city="Valencia")
        self.agent = Party.objects.create(name="Agent One", country="ES", city="Valencia")
        origin = Location.objects.create(name="Valencia", mode=Location.Mode.SEA, country="ES", city="Valencia", unlocode="ESVLC", location_type=Location.LocationType.PORT)
        destination = Location.objects.create(name="Shanghai", mode=Location.Mode.SEA, country="CN", city="Shanghai", unlocode="CNSHA", location_type=Location.LocationType.PORT)
        self.route = Route.objects.create(origin_location=origin, destination_location=destination, origin_country="ES", destination_country="CN", mode=Route.Mode.SEA, operation_direction=Route.Direction.EXPORT, transport=Route.Transport.FCL)
        self.file = File.objects.create(file_number="FIL-OV-1", customer_party=self.customer, agent_party=self.agent, route=self.route, title="Overview file")
        self.booking = Booking.objects.create(booking_number="BKG-OV-1", customer_party=self.customer, file=self.file, route=self.route)
        self.shipment = Shipment.objects.create(shipment_number="SHP-OV-1", customer_party=self.customer, file=self.file, route=self.route)
        self.shipment.bookings.add(self.booking)
        self.doc = TransportDocument.objects.create(doc_number="DOC-OV-1", file=self.file, shipment=self.shipment, booking=self.booking, doc_type=TransportDocument.DocType.OTHER, status=TransportDocument.Status.DRAFT)
        self.packet = AgentCommunicationPacket.objects.create(packet_number="PKT-OV-1", file=self.file, origin_agent=self.agent, destination_agent=self.agent, subject="Docs", status="draft")

    def test_overview_returns_related_entities(self):
        request = self.factory.get("/api/files/overview/")
        force_authenticate(request, user=self.user)
        response = FileViewSet.as_view({"get": "overview"})(request, pk=str(self.file.pk))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["file"]["file_number"], "FIL-OV-1")
        self.assertEqual(len(response.data["bookings"]), 1)
        self.assertEqual(len(response.data["shipments"]), 1)
        self.assertEqual(len(response.data["transport_documents"]), 1)
        self.assertEqual(len(response.data["agent_packets"]), 1)
