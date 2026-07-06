"""
EPIC-9 (EPIC-10): Tracking viewsets.
T10.4-T10.5: EventTracking API, T10.8: OperationalBlocker API
"""
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.apps import apps

from .tracking_service import TrackingService, OperationalBlockerService


class EventTrackingViewSet(viewsets.ViewSet):
    """T10.4-T10.5: Event tracking API."""
    permission_classes = [IsAuthenticated]

    @action(detail=False, methods=['post'])
    def create_event(self, request):
        """T10.4: Create new tracking event."""
        event_type = request.data.get('event_type')
        event_code = request.data.get('event_code')
        shipment_id = request.data.get('shipment_id')

        if not all([event_type, event_code]):
            return Response(
                {'error': 'event_type and event_code required'},
                status=status.HTTP_400_BAD_REQUEST
            )

        shipment = None
        if shipment_id:
            try:
                Shipment = apps.get_model('core', 'Shipment')
                shipment = Shipment.objects.get(id=shipment_id)
            except Exception:
                pass

        result = TrackingService.create_event(
            event_type=event_type,
            event_code=event_code,
            shipment=shipment,
            location=request.data.get('location', ''),
            source=request.data.get('source', 'api'),
            notes=request.data.get('notes', ''),
        )

        return Response(result)

    @action(detail=False, methods=['get'])
    def shipment_events(self, request):
        """T10.5: Get events for specific shipment."""
        shipment_id = request.query_params.get('shipment_id')
        if not shipment_id:
            return Response(
                {'error': 'shipment_id required'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            Shipment = apps.get_model('core', 'Shipment')
            shipment = Shipment.objects.get(id=shipment_id)
            events = TrackingService.get_shipment_events(shipment)
            return Response({
                'shipment_number': shipment.shipment_number,
                'event_count': len(events),
                'events': events,
            })
        except Exception as e:
            return Response(
                {'error': str(e)},
                status=status.HTTP_404_NOT_FOUND
            )

    @action(detail=False, methods=['get'])
    def events_by_type(self, request):
        """T10.5: Query events by type and time range."""
        event_type = request.query_params.get('event_type')
        days = int(request.query_params.get('days', '7'))

        if not event_type:
            return Response(
                {'error': 'event_type required'},
                status=status.HTTP_400_BAD_REQUEST
            )

        events = TrackingService.get_events_by_type(event_type, days=days)
        return Response({
            'event_type': event_type,
            'days': days,
            'event_count': len(events),
            'events': events,
        })


class OperationalBlockerViewSet(viewsets.ViewSet):
    """T10.8: Operational blocker API."""
    permission_classes = [IsAuthenticated]

    @action(detail=False, methods=['post'])
    def detect_blockers(self, request):
        """T10.7: Manually trigger blocker detection for shipment."""
        shipment_id = request.data.get('shipment_id')
        if not shipment_id:
            return Response(
                {'error': 'shipment_id required'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            Shipment = apps.get_model('core', 'Shipment')
            shipment = Shipment.objects.get(id=shipment_id)

            blockers = OperationalBlockerService.detect_blockers_for_shipment(shipment)
            return Response({
                'shipment_number': shipment.shipment_number,
                'blocker_count': len(blockers),
                'blockers': [
                    {
                        'type': b.get_blocker_type_display(),
                        'message': b.message,
                    }
                    for b in blockers
                ],
            })
        except Exception as e:
            return Response(
                {'error': str(e)},
                status=status.HTTP_404_NOT_FOUND
            )

    @action(detail=False, methods=['get'])
    def active_blockers(self, request):
        """T10.8: Get active blockers."""
        shipment_id = request.query_params.get('shipment_id')
        booking_id = request.query_params.get('booking_id')

        shipment = None
        booking = None

        if shipment_id:
            try:
                Shipment = apps.get_model('core', 'Shipment')
                shipment = Shipment.objects.get(id=shipment_id)
            except Exception:
                pass

        if booking_id:
            try:
                Booking = apps.get_model('core', 'Booking')
                booking = Booking.objects.get(id=booking_id)
            except Exception:
                pass

        blockers = OperationalBlockerService.get_active_blockers(
            shipment=shipment,
            booking=booking
        )
        return Response({
            'blocker_count': len(blockers),
            'blockers': blockers,
        })

    @action(detail=False, methods=['post'])
    def resolve_blocker(self, request):
        """T10.8: Mark blocker as resolved."""
        blocker_id = request.data.get('blocker_id')
        if not blocker_id:
            return Response(
                {'error': 'blocker_id required'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            OperationalBlocker = apps.get_model('core', 'OperationalBlocker')
            blocker = OperationalBlocker.objects.get(id=blocker_id)

            result = OperationalBlockerService.resolve_blocker(blocker)
            return Response(result)
        except Exception as e:
            return Response(
                {'error': str(e)},
                status=status.HTTP_404_NOT_FOUND
            )
