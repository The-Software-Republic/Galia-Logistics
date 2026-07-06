from django.test import TestCase
from rest_framework.test import APIRequestFactory, force_authenticate

from core.models import Booking, File, Location, Party, Route, Shipment, TransportDocument, User
from core.views import TransportDocumentViewSet


class TransportDocumentLifecycleTest(TestCase):
    def setUp(self):
        self.factory = APIRequestFactory()
        self.user = User.objects.create_user(username="tester", password="secret", role=User.Role.DOCUMENTATION)
        customer = Party.objects.create(name="Customer One", country="ES", city="Valencia")
        agent = Party.objects.create(name="Agent One", country="ES", city="Valencia")
        origin = Location.objects.create(name="Valencia", mode=Location.Mode.SEA, country="ES", city="Valencia", unlocode="ESVLC", location_type=Location.LocationType.PORT)
        destination = Location.objects.create(name="Shanghai", mode=Location.Mode.SEA, country="CN", city="Shanghai", unlocode="CNSHA", location_type=Location.LocationType.PORT)
        route = Route.objects.create(origin_location=origin, destination_location=destination, origin_country="ES", destination_country="CN", mode=Route.Mode.SEA, operation_direction=Route.Direction.EXPORT, transport=Route.Transport.FCL)
        file = File.objects.create(file_number="FIL-DOC-1", customer_party=customer, agent_party=agent, route=route, title="Doc file")
        booking = Booking.objects.create(booking_number="BKG-DOC-1", customer_party=customer, file=file, route=route)
        shipment = Shipment.objects.create(shipment_number="SHP-DOC-1", customer_party=customer, file=file, route=route)
        self.document = TransportDocument.objects.create(doc_number="DOC-001", file=file, booking=booking, shipment=shipment, doc_type=TransportDocument.DocType.OTHER, status=TransportDocument.Status.DRAFT)

    def test_document_lifecycle_actions_change_status(self):
        for action, expected in [
            ("send", TransportDocument.Status.SENT),
            ("receive", TransportDocument.Status.RECEIVED),
            ("approve", TransportDocument.Status.APPROVED),
            ("release", TransportDocument.Status.RELEASED),
            ("archive", TransportDocument.Status.ARCHIVED),
        ]:
            request = getattr(self.factory, "post")(f"/api/transport-documents/{self.document.pk}/{action}/")
            force_authenticate(request, user=self.user)
            response = TransportDocumentViewSet.as_view({"post": action})(request, pk=str(self.document.pk))
            self.assertEqual(response.status_code, 200)
            self.assertEqual(response.data["status"], expected)
