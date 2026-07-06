"""T6.3: Shipment serializers for detail page and API."""
from rest_framework import serializers
from .models import Shipment, Booking


class BookingMinimalSerializer(serializers.ModelSerializer):
    """Minimal booking view for shipment detail."""
    class Meta:
        model = Booking
        fields = ['id', 'booking_number', 'status']


class ShipmentSerializer(serializers.ModelSerializer):
    """Shipment detail view with bookings."""
    bookings = BookingMinimalSerializer(many=True, read_only=True)
    booking_count = serializers.SerializerMethodField()

    class Meta:
        model = Shipment
        fields = [
            'id', 'shipment_number', 'status', 'operation_type',
            'customer_party', 'route', 'vessel', 'voyage',
            'pol_location', 'pod_location', 'bl_number', 'carrier',
            'etd', 'eta', 'closing_date',
            'booking_count', 'bookings', 'notes',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

    def get_booking_count(self, obj):
        return obj.bookings.count()


class ShipmentListSerializer(serializers.ModelSerializer):
    """Compact shipment list view."""
    booking_count = serializers.SerializerMethodField()

    class Meta:
        model = Shipment
        fields = [
            'id', 'shipment_number', 'status', 'operation_type',
            'vessel', 'voyage', 'etd', 'eta', 'booking_count', 'created_at'
        ]

    def get_booking_count(self, obj):
        return obj.bookings.count()
