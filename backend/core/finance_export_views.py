"""
EPIC-10: Finance & Export ViewSets
REST API endpoints for financial export operations.
"""
import logging
from django.utils import timezone
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated

from .models import FinanceExportLine, FinanceExportBatch
from .serializers import FinanceExportLineSerializer, FinanceExportBatchSerializer
from .finance_export_service import FinanceExportService

logger = logging.getLogger(__name__)


class FinanceExportLineViewSet(viewsets.ModelViewSet):
    """ViewSet for FinanceExportLine CRUD and reporting."""
    queryset = FinanceExportLine.objects.all()
    serializer_class = FinanceExportLineSerializer
    permission_classes = [IsAuthenticated]
    filterset_fields = ['source_type', 'exported', 'export_batch_id']
    ordering_fields = ['created_at', 'sell_amount', 'source_type']

    @action(detail=False, methods=['post'])
    def export_from_quotation(self, request):
        """Create export lines from a quotation."""
        from django.apps import apps
        Quotation = apps.get_model('core', 'Quotation')

        quotation_id = request.data.get('quotation_id')
        if not quotation_id:
            return Response(
                {'error': 'quotation_id required'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            quotation = Quotation.objects.get(id=quotation_id)
            lines = FinanceExportService.create_export_lines_from_quotation(quotation)
            return Response({
                'message': f'Created {len(lines)} export lines',
                'count': len(lines),
                'lines': FinanceExportLineSerializer(lines, many=True).data
            })
        except Quotation.DoesNotExist:
            return Response(
                {'error': 'Quotation not found'},
                status=status.HTTP_404_NOT_FOUND
            )
        except Exception as exc:
            logger.error(f"Error exporting from quotation: {exc}")
            return Response(
                {'error': str(exc)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    @action(detail=False, methods=['post'])
    def export_from_booking(self, request):
        """Create export lines from a booking."""
        from django.apps import apps
        Booking = apps.get_model('core', 'Booking')

        booking_id = request.data.get('booking_id')
        if not booking_id:
            return Response(
                {'error': 'booking_id required'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            booking = Booking.objects.get(id=booking_id)
            lines = FinanceExportService.create_export_lines_from_booking(booking)
            return Response({
                'message': f'Created {len(lines)} export lines',
                'count': len(lines),
                'lines': FinanceExportLineSerializer(lines, many=True).data
            })
        except Booking.DoesNotExist:
            return Response(
                {'error': 'Booking not found'},
                status=status.HTTP_404_NOT_FOUND
            )
        except Exception as exc:
            logger.error(f"Error exporting from booking: {exc}")
            return Response(
                {'error': str(exc)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    @action(detail=False, methods=['post'])
    def export_from_shipment(self, request):
        """Create export lines from a shipment."""
        from django.apps import apps
        Shipment = apps.get_model('core', 'Shipment')

        shipment_id = request.data.get('shipment_id')
        if not shipment_id:
            return Response(
                {'error': 'shipment_id required'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            shipment = Shipment.objects.get(id=shipment_id)
            lines = FinanceExportService.create_export_lines_from_shipment(shipment)
            return Response({
                'message': f'Created {len(lines)} export lines',
                'count': len(lines),
                'lines': FinanceExportLineSerializer(lines, many=True).data
            })
        except Shipment.DoesNotExist:
            return Response(
                {'error': 'Shipment not found'},
                status=status.HTTP_404_NOT_FOUND
            )
        except Exception as exc:
            logger.error(f"Error exporting from shipment: {exc}")
            return Response(
                {'error': str(exc)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    @action(detail=False, methods=['get'])
    def pending_export(self, request):
        """Get all pending export lines."""
        queryset = self.get_queryset().filter(exported=False)
        serializer = self.get_serializer(queryset, many=True)
        return Response({
            'count': queryset.count(),
            'lines': serializer.data
        })

    @action(detail=False, methods=['post'])
    def mark_as_exported(self, request):
        """Mark specific lines as exported."""
        line_ids = request.data.get('line_ids', [])
        if not line_ids:
            return Response(
                {'error': 'line_ids required'},
                status=status.HTTP_400_BAD_REQUEST
            )

        updated = FinanceExportLine.objects.filter(id__in=line_ids).update(
            exported=True
        )
        return Response({
            'message': f'Updated {updated} lines',
            'count': updated
        })


class FinanceExportBatchViewSet(viewsets.ModelViewSet):
    """ViewSet for FinanceExportBatch CRUD and export operations."""
    queryset = FinanceExportBatch.objects.all()
    serializer_class = FinanceExportBatchSerializer
    permission_classes = [IsAuthenticated]
    filterset_fields = ['status', 'export_format']
    ordering_fields = ['created_at', 'exported_at', 'status']

    @action(detail=False, methods=['post'])
    def create_batch(self, request):
        """Create a new export batch."""
        export_format = request.data.get('export_format', 'json')
        source_type = request.data.get('source_type', None)

        if export_format not in ['csv', 'xlsx', 'json']:
            return Response(
                {'error': 'Invalid export_format (csv, xlsx, or json)'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            batch = FinanceExportService.generate_export_batch(
                source_type=source_type,
                export_format=export_format
            )

            if not batch:
                return Response(
                    {'error': 'No lines to export'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            return Response({
                'message': 'Batch created',
                'batch': FinanceExportBatchSerializer(batch).data
            })
        except Exception as exc:
            logger.error(f"Error creating batch: {exc}")
            return Response(
                {'error': str(exc)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    @action(detail='batch_id', methods=['post'])
    def export_csv(self, request, batch_id=None):
        """Export a batch to CSV."""
        try:
            batch = self.get_object()
            csv_data = FinanceExportService.export_batch_to_csv(batch)

            response = Response(csv_data, content_type='text/csv')
            response['Content-Disposition'] = f'attachment; filename="{batch.batch_id}.csv"'
            return response
        except FinanceExportBatch.DoesNotExist:
            return Response(
                {'error': 'Batch not found'},
                status=status.HTTP_404_NOT_FOUND
            )
        except Exception as exc:
            logger.error(f"Error exporting to CSV: {exc}")
            return Response(
                {'error': str(exc)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    @action(detail='batch_id', methods=['post'])
    def export_json(self, request, batch_id=None):
        """Export a batch to JSON."""
        try:
            batch = self.get_object()
            json_data = FinanceExportService.export_batch_to_json(batch)

            response = Response(json_data, content_type='application/json')
            response['Content-Disposition'] = f'attachment; filename="{batch.batch_id}.json"'
            return response
        except FinanceExportBatch.DoesNotExist:
            return Response(
                {'error': 'Batch not found'},
                status=status.HTTP_404_NOT_FOUND
            )
        except Exception as exc:
            logger.error(f"Error exporting to JSON: {exc}")
            return Response(
                {'error': str(exc)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    @action(detail='batch_id', methods=['post'])
    def export_xlsx(self, request, batch_id=None):
        """Export a batch to XLSX."""
        try:
            batch = self.get_object()
            xlsx_data = FinanceExportService.export_batch_to_xlsx(batch)

            response = Response(xlsx_data, content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
            response['Content-Disposition'] = f'attachment; filename="{batch.batch_id}.xlsx"'
            return response
        except FinanceExportBatch.DoesNotExist:
            return Response(
                {'error': 'Batch not found'},
                status=status.HTTP_404_NOT_FOUND
            )
        except Exception as exc:
            logger.error(f"Error exporting to XLSX: {exc}")
            return Response(
                {'error': str(exc)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    @action(detail='batch_id', methods=['post'])
    def mark_exported(self, request, batch_id=None):
        """Mark a batch as exported."""
        try:
            batch = self.get_object()
            batch = FinanceExportService.mark_batch_exported(batch)
            return Response({
                'message': 'Batch marked as exported',
                'batch': FinanceExportBatchSerializer(batch).data
            })
        except FinanceExportBatch.DoesNotExist:
            return Response(
                {'error': 'Batch not found'},
                status=status.HTTP_404_NOT_FOUND
            )
        except Exception as exc:
            logger.error(f"Error marking batch as exported: {exc}")
            return Response(
                {'error': str(exc)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    @action(detail=False, methods=['get'])
    def pending_batches(self, request):
        """Get all pending export batches."""
        queryset = self.get_queryset().filter(status__in=['draft', 'ready'])
        serializer = self.get_serializer(queryset, many=True)
        return Response({
            'count': queryset.count(),
            'batches': serializer.data
        })
