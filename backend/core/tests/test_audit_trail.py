"""
PROD-1210: Audit trail for money, cargo, and release changes.

Tests that changes to financial, cargo, and release entities are
captured in AuditLog with user and timestamp tracking.
"""
from django.test import TestCase
from django.contrib.auth import get_user_model
from decimal import Decimal

from core.models import (
    AuditLog, QuotationLine, Booking, Shipment, WarehouseReception,
    Container, BillOfLading, File, Party, Route, Quotation, User, Location,
)

User = get_user_model()


class AuditTrailForFinancialChangesTestCase(TestCase):
    """Test audit trail capture for quotation and finance changes."""

    def setUp(self):
        self.user = User.objects.create_user(
            username="auditor", password="pass"
        )
        self.party = Party.objects.create(
            business_name="Test Party", country="ES", role_taxonomy="shipper"
        )
        self.location = Location.objects.create(
            code="ESBIO", city="Bilbao", country="ES", un_locode="ESBIO"
        )
        self.route = Route.objects.create(
            name="Test Route",
            mode="SEA",
            origin_location=self.location,
            destination_location=self.location,
        )
        self.quotation = Quotation.objects.create(
            quotation_number="Q001",
            customer_party=self.party,
            route=self.route,
        )

    def test_quotation_line_create_captured(self):
        """Creating a quotation line creates an AuditLog entry."""
        line = QuotationLine.objects.create(
            quotation=self.quotation,
            line_number=1,
            unit_price=Decimal("100.00"),
            quantity=1,
        )

        audit = AuditLog.objects.filter(
            model_name="QuotationLine", object_id=str(line.pk)
        ).first()
        assert audit is not None
        assert audit.action == AuditLog.Action.CREATE
        assert audit.new_value is not None
        assert audit.old_value is None

    def test_quotation_line_update_captured(self):
        """Updating a quotation line creates an UPDATE AuditLog entry."""
        line = QuotationLine.objects.create(
            quotation=self.quotation,
            line_number=1,
            unit_price=Decimal("100.00"),
            quantity=1,
        )
        original_count = AuditLog.objects.filter(
            model_name="QuotationLine", object_id=str(line.pk)
        ).count()

        line.unit_price = Decimal("150.00")
        line.save()

        new_count = AuditLog.objects.filter(
            model_name="QuotationLine", object_id=str(line.pk)
        ).count()
        assert new_count == original_count + 1

        update_audit = AuditLog.objects.filter(
            model_name="QuotationLine",
            object_id=str(line.pk),
            action=AuditLog.Action.UPDATE,
        ).last()
        assert update_audit is not None
        assert update_audit.new_value is not None


class AuditTrailForCargoChangesTestCase(TestCase):
    """Test audit trail capture for booking and cargo changes."""

    def setUp(self):
        self.user = User.objects.create_user(
            username="operations", password="pass"
        )
        self.party = Party.objects.create(
            business_name="Customer", country="ES", role_taxonomy="shipper"
        )
        self.location = Location.objects.create(
            code="ESBIO", city="Bilbao", country="ES", un_locode="ESBIO"
        )
        self.route = Route.objects.create(
            name="Test Route",
            mode="SEA",
            origin_location=self.location,
            destination_location=self.location,
        )

    def test_booking_create_captured(self):
        """Creating a booking creates an AuditLog entry."""
        booking = Booking.objects.create(
            booking_number="BK001",
            customer_party=self.party,
            route=self.route,
        )

        audit = AuditLog.objects.filter(
            model_name="Booking", object_id=str(booking.pk)
        ).first()
        assert audit is not None
        assert audit.action == AuditLog.Action.CREATE

    def test_warehouse_reception_create_captured(self):
        """Creating a warehouse reception creates an AuditLog entry."""
        booking = Booking.objects.create(
            booking_number="BK001",
            customer_party=self.party,
            route=self.route,
        )
        reception = WarehouseReception.objects.create(
            booking=booking,
            albaran_number="ALB001",
            received_packages=10,
        )

        audit = AuditLog.objects.filter(
            model_name="WarehouseReception", object_id=str(reception.pk)
        ).first()
        assert audit is not None
        assert audit.action == AuditLog.Action.CREATE

    def test_container_status_update_captured(self):
        """Updating container status creates an UPDATE AuditLog entry."""
        container = Container.objects.create(
            container_number="CONT001",
            container_type="20ft",
        )
        original_count = AuditLog.objects.filter(
            model_name="Container", object_id=str(container.pk)
        ).count()

        container.status = "sealed"
        container.save()

        new_count = AuditLog.objects.filter(
            model_name="Container", object_id=str(container.pk)
        ).count()
        assert new_count == original_count + 1


class AuditTrailForReleaseChangesTestCase(TestCase):
    """Test audit trail capture for document and release changes."""

    def setUp(self):
        self.user = User.objects.create_user(
            username="documentation", password="pass"
        )
        self.party = Party.objects.create(
            business_name="Customer", country="ES", role_taxonomy="shipper"
        )
        self.location = Location.objects.create(
            code="ESBIO", city="Bilbao", country="ES", un_locode="ESBIO"
        )
        self.route = Route.objects.create(
            name="Test Route",
            mode="SEA",
            origin_location=self.location,
            destination_location=self.location,
        )
        self.booking = Booking.objects.create(
            booking_number="BK001",
            customer_party=self.party,
            route=self.route,
        )
        self.shipment = Shipment.objects.create(
            shipment_number="SH001",
            route=self.route,
        )

    def test_bill_of_lading_create_captured(self):
        """Creating a BL creates an AuditLog entry."""
        bl = BillOfLading.objects.create(
            bl_number="BL001",
            shipment=self.shipment,
        )

        audit = AuditLog.objects.filter(
            model_name="BillOfLading", object_id=str(bl.pk)
        ).first()
        assert audit is not None
        assert audit.action == AuditLog.Action.CREATE

    def test_bill_of_lading_release_status_update_captured(self):
        """Updating BL release status creates an UPDATE AuditLog entry."""
        bl = BillOfLading.objects.create(
            bl_number="BL001",
            shipment=self.shipment,
        )
        original_count = AuditLog.objects.filter(
            model_name="BillOfLading", object_id=str(bl.pk)
        ).count()

        bl.release_status = "released"
        bl.save()

        new_count = AuditLog.objects.filter(
            model_name="BillOfLading", object_id=str(bl.pk)
        ).count()
        assert new_count == original_count + 1

        release_audit = AuditLog.objects.filter(
            model_name="BillOfLading",
            object_id=str(bl.pk),
            action=AuditLog.Action.UPDATE,
        ).last()
        assert release_audit is not None


class AuditTrailFileAccessTestCase(TestCase):
    """Test that audit logs are accessible via the API endpoint."""

    def setUp(self):
        self.user = User.objects.create_user(
            username="admin", password="pass", is_staff=True, is_superuser=True
        )

    def test_audit_log_viewset_exists(self):
        """AuditLog viewset should be registered and queryable."""
        from core.views import AuditLogViewSet
        assert AuditLogViewSet is not None
        assert hasattr(AuditLogViewSet, "queryset")

    def test_audit_log_serializer_exists(self):
        """AuditLog serializer should exist."""
        from core.serializers import AuditLogSerializer
        assert AuditLogSerializer is not None
