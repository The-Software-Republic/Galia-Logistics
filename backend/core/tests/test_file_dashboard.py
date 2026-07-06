from django.test import TestCase
from rest_framework.test import APIRequestFactory, force_authenticate

from core.models import Client, File, Party, PartyRole, PartyRoleAssignment, Route, Location, User
from core.views import FileViewSet


class FileDashboardTest(TestCase):
    def setUp(self):
        self.factory = APIRequestFactory()
        self.user = User.objects.create_user(username="tester", password="secret", role=User.Role.ADMIN)
        self.customer = Party.objects.create(name="Customer One", country="ES", city="Valencia")
        self.agent = Party.objects.create(name="Agent One", country="ES", city="Valencia")
        origin = Location.objects.create(
            name="Valencia",
            mode=Location.Mode.SEA,
            country="ES",
            city="Valencia",
            unlocode="ESVLC",
            location_type=Location.LocationType.PORT,
        )
        destination = Location.objects.create(
            name="Shanghai",
            mode=Location.Mode.SEA,
            country="CN",
            city="Shanghai",
            unlocode="CNSHA",
            location_type=Location.LocationType.PORT,
        )
        self.route = Route.objects.create(
            origin_location=origin,
            destination_location=destination,
            origin_country="ES",
            destination_country="CN",
            mode=Route.Mode.SEA,
            operation_direction=Route.Direction.EXPORT,
            transport=Route.Transport.FCL,
        )

    def test_dashboard_groups_files_by_status(self):
        File.objects.create(customer_party=self.customer, agent_party=self.agent, route=self.route, status=File.Status.OPEN)
        File.objects.create(customer_party=self.customer, agent_party=self.agent, route=self.route, status=File.Status.CLOSED)

        request = self.factory.get("/api/files/dashboard/")
        force_authenticate(request, user=self.user)

        response = FileViewSet.as_view({"get": "dashboard"})(request)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["total_files"], 2)
        counts = {row["status"]: row["count"] for row in response.data["by_status"]}
        self.assertEqual(counts["open"], 1)
        self.assertEqual(counts["closed"], 1)
        self.assertEqual(counts["in_progress"], 0)
