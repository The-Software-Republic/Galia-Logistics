from django.test import TestCase
from rest_framework.test import APIRequestFactory, force_authenticate

from core.models import File, Location, OperationalBlocker, Party, Route, User
from core.views import OperationsView


class OperationsDashboardTest(TestCase):
    def setUp(self):
        self.factory = APIRequestFactory()
        self.user = User.objects.create_user(username="tester", password="secret", role=User.Role.ADMIN)
        self.customer = Party.objects.create(name="Customer One", country="ES", city="Valencia")
        self.agent = Party.objects.create(name="Agent One", country="ES", city="Valencia")
        origin = Location.objects.create(name="Valencia", mode=Location.Mode.SEA, country="ES", city="Valencia", unlocode="ESVLC", location_type=Location.LocationType.PORT)
        destination = Location.objects.create(name="Shanghai", mode=Location.Mode.SEA, country="CN", city="Shanghai", unlocode="CNSHA", location_type=Location.LocationType.PORT)
        self.route = Route.objects.create(origin_location=origin, destination_location=destination, origin_country="ES", destination_country="CN", mode=Route.Mode.SEA, operation_direction=Route.Direction.EXPORT, transport=Route.Transport.FCL)
        self.file = File.objects.create(file_number="FIL-OPS-1", customer_party=self.customer, agent_party=self.agent, route=self.route, status=File.Status.OPEN)
        OperationalBlocker.objects.create(blocker_type=OperationalBlocker.BlockerType.MISSING_COMMERCIAL_LINES, file=self.file, message="Missing commercial lines")

    def test_operations_dashboard_lists_blockers(self):
        request = self.factory.get("/api/operations/")
        force_authenticate(request, user=self.user)
        response = OperationsView.as_view({"get": "list"})(request)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["total_blockers"], 1)
        counts = {row["blocker_type"]: row["count"] for row in response.data["by_type"]}
        self.assertEqual(counts["missing_commercial_lines"], 1)
        self.assertEqual(response.data["results"][0]["message"], "Missing commercial lines")
