"""
EPIC-7 T7.8-T7.10: Transport document viewsets and download endpoints.
"""
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.http import FileResponse
from django.shortcuts import get_object_or_404

from .models import BillOfLading, ShippingInstruction
from .document_services import BillOfLadingService, ShippingInstructionService


class BillOfLadingViewSet(viewsets.ModelViewSet):
    """T7.2-T7.4: BL management, generation, and download."""
    queryset = BillOfLading.objects.all()
    lookup_field = 'bl_number'
    permission_classes = [IsAuthenticated]

    def get_serializer_class(self):
        if self.action == 'retrieve':
            from .serializers import BillOfLadingDetailSerializer
            return BillOfLadingDetailSerializer
        from .serializers import BillOfLadingListSerializer
        return BillOfLadingListSerializer

    def get_queryset(self):
        qs = BillOfLading.objects.select_related(
            'shipment', 'origin_location', 'destination_location',
            'loading_location', 'delivery_location',
            'customer_party', 'shipper_party', 'consignee_party', 'notify_party'
        )
        return qs

    @action(detail=True, methods=['post'])
    def generate_pdf(self, request, bl_number=None):
        """T7.3: Generate BL PDF and upload to MinIO."""
        bl = self.get_object()
        try:
            file_obj = BillOfLadingService.generate_bill_of_lading_pdf(bl)
            return Response({
                'bl_number': bl.bl_number,
                'pdf_url': file_obj.file_path,
                'generated_at': bl.updated_at.isoformat()
            })
        except Exception as e:
            return Response(
                {'error': str(e)},
                status=status.HTTP_400_BAD_REQUEST
            )

    @action(detail=True, methods=['post'])
    def generate_mbl(self, request, bl_number=None):
        """T7.4: Generate MBL from multiple HBLs."""
        bl = self.get_object()
        hbl_ids = request.data.get('hbl_ids', [])

        if not hbl_ids:
            return Response(
                {'error': 'At least one HBL ID required'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            hbls = BillOfLading.objects.filter(
                id__in=hbl_ids,
                bl_type=BillOfLading.BLType.HBL
            )
            mbl = BillOfLadingService.generate_master_bill_of_lading(list(hbls))
            from .serializers import BillOfLadingDetailSerializer
            serializer = BillOfLadingDetailSerializer(mbl)
            return Response(serializer.data)
        except Exception as e:
            return Response(
                {'error': str(e)},
                status=status.HTTP_400_BAD_REQUEST
            )

    @action(detail=True, methods=['get'])
    def download_pdf(self, request, bl_number=None):
        """T7.8: Download BL PDF from MinIO."""
        bl = self.get_object()
        if not bl.file:
            return Response(
                {'error': 'PDF not generated yet'},
                status=status.HTTP_404_NOT_FOUND
            )

        try:
            from .minio_service import MinioService
            minio = MinioService()
            file_data = minio.get_file(
                bucket_name="documents",
                file_name=f"bills-of-lading/{bl.id}.pdf"
            )
            return FileResponse(
                file_data,
                as_attachment=True,
                filename=f"BL-{bl.bl_number}.pdf",
                content_type='application/pdf'
            )
        except Exception as e:
            return Response(
                {'error': str(e)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


class ShippingInstructionViewSet(viewsets.ModelViewSet):
    """T7.5-T7.7: SI management, generation, and transmission."""
    queryset = ShippingInstruction.objects.all()
    lookup_field = 'si_number'
    permission_classes = [IsAuthenticated]

    def get_serializer_class(self):
        if self.action == 'retrieve':
            from .serializers import ShippingInstructionDetailSerializer
            return ShippingInstructionDetailSerializer
        from .serializers import ShippingInstructionListSerializer
        return ShippingInstructionListSerializer

    def get_queryset(self):
        qs = ShippingInstruction.objects.select_related(
            'booking', 'shipper_party', 'consignee_party', 'notify_party'
        ).prefetch_related('booking__shipment')
        return qs

    @action(detail=True, methods=['post'])
    def generate_xml(self, request, si_number=None):
        """T7.6: Generate SI as XML."""
        si = self.get_object()
        try:
            xml_content = ShippingInstructionService.generate_shipping_instruction_xml(si)
            return Response({
                'si_number': si.si_number,
                'xml': xml_content,
                'length': len(xml_content)
            })
        except Exception as e:
            return Response(
                {'error': str(e)},
                status=status.HTTP_400_BAD_REQUEST
            )

    @action(detail=True, methods=['post'])
    def send_edi(self, request, si_number=None):
        """T7.7: Send SI via EDI stub."""
        si = self.get_object()
        try:
            result = ShippingInstructionService.send_shipping_instruction_edi(si)
            return Response(result)
        except Exception as e:
            return Response(
                {'error': str(e)},
                status=status.HTTP_400_BAD_REQUEST
            )

    @action(detail=True, methods=['get'])
    def download_xml(self, request, si_number=None):
        """T7.8: Download SI XML file."""
        si = self.get_object()
        try:
            xml_content = ShippingInstructionService.generate_shipping_instruction_xml(si)
            return Response({
                'si_number': si.si_number,
                'xml': xml_content,
                'download_url': f'/api/shipping-instructions/{si.si_number}/xml-file/'
            })
        except Exception as e:
            return Response(
                {'error': str(e)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    @action(detail=True, methods=['get'])
    def status(self, request, si_number=None):
        """Get SI current status and metadata."""
        si = self.get_object()
        return Response({
            'si_number': si.si_number,
            'status': si.status,
            'created_at': si.created_at.isoformat(),
            'sent_at': si.sent_at.isoformat() if si.sent_at else None,
            'booking_number': si.booking.booking_number if si.booking else None,
            'shipment_number': si.booking.shipment.shipment_number if si.booking and si.booking.shipment else None,
        })
