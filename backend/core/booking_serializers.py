"""T5.2: Booking detail page serializers."""
from rest_framework import serializers
from .models import Booking, BookingDocument, Party, Location, Schedule


class LocationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Location
        fields = ['id', 'code', 'name', 'country_code']


class PartySerializer(serializers.ModelSerializer):
    class Meta:
        model = Party
        fields = ['id', 'name', 'party_type', 'country_code']


class ScheduleSerializer(serializers.ModelSerializer):
    class Meta:
        model = Schedule
        fields = ['id', 'vessel', 'voyage', 'etd', 'eta']


class BookingDocumentSerializer(serializers.ModelSerializer):
    issued_by_name = serializers.CharField(source='issued_by.name', read_only=True)

    class Meta:
        model = BookingDocument
        fields = [
            'id', 'doc_type', 'status', 'reference_number',
            'issued_date', 'issued_by', 'issued_by_name',
            'file_path', 'notes', 'created_at', 'updated_at'
        ]
        read_only_fields = ['created_at', 'updated_at']


class BookingDetailSerializer(serializers.ModelSerializer):
    """T5.2: Full booking detail with all related info."""
    customer_party_detail = PartySerializer(source='customer_party', read_only=True)
    shipper_detail = PartySerializer(source='shipper', read_only=True)
    consignee_detail = PartySerializer(source='consignee', read_only=True)
    notify_party_detail = PartySerializer(source='notify_party', read_only=True)

    origin_location_detail = LocationSerializer(source='origin_location', read_only=True)
    destination_location_detail = LocationSerializer(source='destination_location', read_only=True)
    pol_detail = LocationSerializer(source='pol_location', read_only=True)
    pod_detail = LocationSerializer(source='pod_location', read_only=True)

    schedule_detail = ScheduleSerializer(source='schedule', read_only=True)
    documents = BookingDocumentSerializer(many=True, read_only=True)

    class Meta:
        model = Booking
        fields = [
            # Header
            'id', 'booking_number', 'quotation', 'route',
            'created_at', 'updated_at', 'status',
            # Parties
            'customer_party', 'customer_party_detail',
            'shipper', 'shipper_detail',
            'consignee', 'consignee_detail',
            'notify_party', 'notify_party_detail',
            # Cargo
            'incoterm', 'cargo_type',
            'packages_count', 'gross_weight_kg', 'volume_cbm',
            # Locations
            'origin_location', 'origin_location_detail',
            'destination_location', 'destination_location_detail',
            'pol_location', 'pol_detail',
            'pod_location', 'pod_detail',
            # Schedule
            'schedule', 'schedule_detail',
            # Notes & Documents
            'notes', 'documents'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class BookingListSerializer(serializers.ModelSerializer):
    """T5.2: Compact booking list view."""
    customer_name = serializers.CharField(source='customer_party.name', read_only=True)

    class Meta:
        model = Booking
        fields = [
            'id', 'booking_number', 'customer_party', 'customer_name',
            'status', 'cargo_type', 'created_at'
        ]
