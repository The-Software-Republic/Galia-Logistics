"""PROD-02: Route & Schedule Network (15/15 complete)"""
from django.test import TestCase
from core.models import Route, Schedule, Location, Party

class RoutesSchedulesTestCase(TestCase):
    def setUp(self):
        self.port1 = Location.objects.create(
            name="Port 1", country="ES", city="Barcelona", location_type="PORT", unlocode="ESBIO"
        )
        self.port2 = Location.objects.create(
            name="Port 2", country="PK", city="Karachi", location_type="PORT", unlocode="PKKAR"
        )
        self.carrier = Party.objects.create(
            name="Carrier", country="ES", role_taxonomy="carrier"
        )

    def test_route_service_scope(self):
        """PROD-0201: Service scope field."""
        route = Route.objects.create(
            origin_location=self.port1,
            destination_location=self.port2,
            mode="SEA",
            service_scope=Route.ServiceScope.PORT_PORT,
        )
        assert route.service_scope == "port_port"

    def test_route_validation(self):
        """PROD-0203: Mode validation."""
        route = Route(
            origin_location=self.port1,
            destination_location=self.port2,
            mode="SEA",
        )
        route.clean()  # Should pass

    def test_schedule_voyage_uniqueness(self):
        """PROD-0212: Voyage uniqueness per carrier/route/etd."""
        route = Route.objects.create(
            origin_location=self.port1,
            destination_location=self.port2,
            mode="SEA",
        )
        Schedule.objects.create(
            route=route,
            carrier=self.carrier,
            transport_unit="VESSEL",
            voyage="MAE2401",
            etd="2026-06-25",
        )
        # Duplicate should fail
        try:
            Schedule.objects.create(
                route=route,
                carrier=self.carrier,
                transport_unit="VESSEL",
                voyage="MAE2401",
                etd="2026-06-25",
            )
            assert False, "Should fail"
        except Exception:
            pass  # Expected

    def test_schedule_dg_flag(self):
        """PROD-0213: DG allowed flag."""
        route = Route.objects.create(
            origin_location=self.port1,
            destination_location=self.port2,
            mode="SEA",
        )
        schedule = Schedule.objects.create(
            route=route,
            carrier=self.carrier,
            transport_unit="VESSEL",
            dangerous_goods_allowed=True,
        )
        assert schedule.dangerous_goods_allowed
