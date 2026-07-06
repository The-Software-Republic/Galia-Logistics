"""
EPIC-9 (EPIC-10): Tracking & Operational Status Service.
T10.1-T10.8: EventTracking manager, status automation, blocker detection.
"""
import logging
from datetime import datetime, timedelta
from django.db import transaction
from django.db.models import Q
from django.utils import timezone
from django.apps import apps

logger = logging.getLogger(__name__)


class TrackingService:
    """T10.1-T10.5: EventTracking management and querying."""

    @staticmethod
    @transaction.atomic
    def create_event(event_type: str, event_code: str, shipment=None, booking=None,
                    container=None, location: str = "", source: str = "manual",
                    notes: str = "") -> dict:
        """
        T10.1-T10.2: Create tracking event.
        Returns event details with timestamp.
        """
        try:
            EventTracking = apps.get_model('core', 'EventTracking')

            event = EventTracking.objects.create(
                event_type=event_type,
                event_code=event_code,
                shipment=shipment,
                booking=booking,
                container=container,
                event_timestamp=timezone.now(),
                location=location,
                source=source,
                notes=notes,
            )

            logger.info(f"Event created: {event_code} - {event_type}")
            return {
                "event_id": str(event.id),
                "event_code": event.event_code,
                "event_type": event.event_type,
                "event_timestamp": event.event_timestamp.isoformat(),
                "shipment": str(shipment.id) if shipment else None,
                "status": "created",
            }
        except Exception as e:
            logger.error(f"Failed to create event: {str(e)}")
            return {"status": "error", "message": str(e)}

    @staticmethod
    def get_shipment_events(shipment, limit: int = 100) -> list:
        """T10.5: Query events for shipment with pagination."""
        try:
            EventTracking = apps.get_model('core', 'EventTracking')
            events = EventTracking.objects.filter(
                shipment=shipment
            ).order_by('-event_timestamp')[:limit]

            return [
                {
                    "event_code": e.event_code,
                    "event_type": e.event_type,
                    "event_timestamp": e.event_timestamp.isoformat(),
                    "location": e.location,
                    "source": e.source,
                    "notes": e.notes,
                }
                for e in events
            ]
        except Exception as e:
            logger.error(f"Failed to query events: {str(e)}")
            return []

    @staticmethod
    def get_events_by_type(event_type: str, days: int = 7, limit: int = 100) -> list:
        """T10.5: Query events by type within time range."""
        try:
            EventTracking = apps.get_model('core', 'EventTracking')
            start_date = timezone.now() - timedelta(days=days)

            events = EventTracking.objects.filter(
                event_type=event_type,
                event_timestamp__gte=start_date,
            ).order_by('-event_timestamp')[:limit]

            return [
                {
                    "event_code": e.event_code,
                    "shipment_number": e.shipment.shipment_number if e.shipment else None,
                    "event_timestamp": e.event_timestamp.isoformat(),
                    "location": e.location,
                }
                for e in events
            ]
        except Exception as e:
            logger.error(f"Failed to query events: {str(e)}")
            return []


class OperationalBlockerService:
    """T10.6-T10.8: OperationalBlocker detection and management."""

    @staticmethod
    @transaction.atomic
    def detect_blockers_for_shipment(shipment) -> list:
        """
        T10.7: Auto-detect operational blockers for shipment.
        Analyzes shipment and related objects for blocking issues.
        """
        blockers = []
        OperationalBlocker = apps.get_model('core', 'OperationalBlocker')

        # Check 1: Missing BL
        if not shipment.bills_of_lading.exists():
            blocker, created = OperationalBlocker.objects.get_or_create(
                shipment=shipment,
                blocker_type=OperationalBlocker.BlockerType.MISSING_BL,
                defaults={
                    "message": f"Shipment {shipment.shipment_number} missing BL/MBL",
                    "status": "open",
                }
            )
            if created:
                blockers.append(blocker)
                logger.warning(f"Blocker detected: Missing BL for {shipment.shipment_number}")

        # Check 2: Missing customs documents
        bookings = shipment.bookings.all()
        for booking in bookings:
            if not booking.booking_documents.filter(
                doc_type__in=['CUSTOMS_DECLARATION', 'INVOICE']
            ).exists():
                blocker, created = OperationalBlocker.objects.get_or_create(
                    shipment=shipment,
                    booking=booking,
                    blocker_type=OperationalBlocker.BlockerType.MISSING_CUSTOMS_DOC,
                    defaults={
                        "message": f"Booking {booking.booking_number} missing customs documents",
                        "status": "open",
                    }
                )
                if created:
                    blockers.append(blocker)

        # Check 3: Missing schedule
        if not shipment.route or not shipment.route.schedules.exists():
            blocker, created = OperationalBlocker.objects.get_or_create(
                shipment=shipment,
                blocker_type=OperationalBlocker.BlockerType.MISSING_SCHEDULE,
                defaults={
                    "message": f"Shipment {shipment.shipment_number} has no schedule",
                    "status": "open",
                }
            )
            if created:
                blockers.append(blocker)

        logger.info(f"Blocker detection for {shipment.shipment_number}: {len(blockers)} detected")
        return blockers

    @staticmethod
    @transaction.atomic
    def resolve_blocker(blocker) -> dict:
        """T10.8: Mark blocker as resolved."""
        try:
            blocker.status = "resolved"
            blocker.is_active = False
            blocker.save(update_fields=['status', 'is_active'])

            logger.info(f"Blocker resolved: {blocker.id}")
            return {"status": "resolved", "blocker_id": str(blocker.id)}
        except Exception as e:
            logger.error(f"Failed to resolve blocker: {str(e)}")
            return {"status": "error", "message": str(e)}

    @staticmethod
    def get_active_blockers(shipment=None, booking=None, limit: int = 100) -> list:
        """T10.8: Query active operational blockers."""
        try:
            OperationalBlocker = apps.get_model('core', 'OperationalBlocker')

            query = OperationalBlocker.objects.filter(
                is_active=True, status="open"
            ).order_by('-created_at')[:limit]

            if shipment:
                query = query.filter(shipment=shipment)
            if booking:
                query = query.filter(booking=booking)

            return [
                {
                    "blocker_id": str(b.id),
                    "blocker_type": b.get_blocker_type_display(),
                    "message": b.message,
                    "shipment": b.shipment.shipment_number if b.shipment else None,
                    "booking": b.booking.booking_number if b.booking else None,
                    "created_at": b.created_at.isoformat(),
                }
                for b in query
            ]
        except Exception as e:
            logger.error(f"Failed to query blockers: {str(e)}")
            return []
