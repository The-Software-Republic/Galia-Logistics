"""T6.3: Shipment API viewset for detail page."""
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import Shipment, Booking
from .shipment_serializers import ShipmentSerializer, ShipmentListSerializer


class ShipmentViewSet(viewsets.ModelViewSet):
    """T6.1-T6.3: Shipment detail page with M2M bookings."""
    queryset = Shipment.objects.all()
    lookup_field = 'shipment_number'

    def get_serializer_class(self):
        if self.action == 'retrieve':
            return ShipmentSerializer
        return ShipmentListSerializer

    def get_queryset(self):
        qs = Shipment.objects.select_related('customer_party', 'route', 'carrier', 'pol_location', 'pod_location')
        if self.action == 'retrieve':
            qs = qs.prefetch_related('bookings')
        return qs

    @action(detail=True, methods=['post'])
    def assign_booking(self, request, shipment_number=None):
        """T6.2: Assign booking to shipment via M2M."""
        shipment = self.get_object()
        booking_id = request.data.get('booking_id')

        try:
            booking = Booking.objects.get(id=booking_id)
            shipment.bookings.add(booking)
            return Response({'status': 'Booking assigned'})
        except Booking.DoesNotExist:
            return Response({'error': 'Booking not found'}, status=status.HTTP_404_NOT_FOUND)

    @action(detail=True, methods=['post'])
    def unassign_booking(self, request, shipment_number=None):
        """T6.2: Remove booking from shipment via M2M."""
        shipment = self.get_object()
        booking_id = request.data.get('booking_id')

        try:
            booking = Booking.objects.get(id=booking_id)
            shipment.bookings.remove(booking)
            return Response({'status': 'Booking unassigned'})
        except Booking.DoesNotExist:
            return Response({'error': 'Booking not found'}, status=status.HTTP_404_NOT_FOUND)

    @action(detail=True, methods=['get'])
    def summary(self, request, shipment_number=None):
        """T6.3: Get shipment summary."""
        shipment = self.get_object()
        return Response({
            'shipment_number': shipment.shipment_number,
            'status': shipment.status,
            'vessel': f"{shipment.vessel} {shipment.voyage}",
            'booking_count': shipment.bookings.count(),
            'etd': shipment.etd,
            'eta': shipment.eta,
        })
