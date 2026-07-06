"""T5.2 & T5.3: Booking detail and documents API."""
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import Booking, BookingDocument
from .booking_serializers import BookingDetailSerializer, BookingListSerializer, BookingDocumentSerializer


class BookingViewSet(viewsets.ModelViewSet):
    """T5.2: Booking detail page with parties, cargo, documents, timeline."""
    queryset = Booking.objects.all()
    lookup_field = 'booking_number'

    def get_serializer_class(self):
        """Use detail serializer for retrieve, list serializer for list."""
        if self.action == 'retrieve':
            return BookingDetailSerializer
        return BookingListSerializer

    def get_queryset(self):
        """Optimize queries with select_related for list view."""
        qs = Booking.objects.select_related(
            'customer_party', 'route', 'schedule', 'quotation'
        )
        if self.action == 'retrieve':
            qs = qs.prefetch_related('documents')
        return qs

    @action(detail=True, methods=['get'])
    def detail_with_timeline(self, request, booking_number=None):
        """T5.2: Get booking with full timeline (status changes)."""
        booking = self.get_object()
        serializer = BookingDetailSerializer(booking)
        return Response(serializer.data)

    @action(detail=True, methods=['post'])
    def upload_document(self, request, booking_number=None):
        """T5.3: Upload typed document to booking."""
        booking = self.get_object()
        doc_type = request.data.get('doc_type')
        reference_number = request.data.get('reference_number', '')
        file_path = request.data.get('file_path', '')

        doc, created = BookingDocument.objects.get_or_create(
            booking=booking,
            doc_type=doc_type,
            reference_number=reference_number,
            defaults={
                'file_path': file_path,
                'status': BookingDocument.DocStatus.UPLOADED,
            }
        )

        serializer = BookingDocumentSerializer(doc)
        return Response(serializer.data, status=status.HTTP_201_CREATED if created else status.HTTP_200_OK)

    @action(detail=True, methods=['get'])
    def documents(self, request, booking_number=None):
        """T5.3: List all documents for booking."""
        booking = self.get_object()
        documents = booking.documents.all()
        serializer = BookingDocumentSerializer(documents, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=['post'])
    def update_document_status(self, request, booking_number=None):
        """T5.3: Update document status (draft → uploaded → sent → accepted)."""
        booking = self.get_object()
        doc_id = request.data.get('document_id')
        new_status = request.data.get('status')

        try:
            doc = booking.documents.get(id=doc_id)
            doc.status = new_status
            doc.save()
            serializer = BookingDocumentSerializer(doc)
            return Response(serializer.data)
        except BookingDocument.DoesNotExist:
            return Response(
                {'error': 'Document not found'},
                status=status.HTTP_404_NOT_FOUND
            )
