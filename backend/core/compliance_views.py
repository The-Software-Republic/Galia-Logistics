"""
EPIC-8: Compliance viewsets using existing models.
T8.2: DG validation, T8.5: HS code validation, T8.6: Customs checklist.
"""
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.apps import apps

from .compliance_service import ComplianceValidator


class ComplianceCheckViewSet(viewsets.ViewSet):
    """T8.2-T8.6: Compliance checking endpoints."""
    permission_classes = [IsAuthenticated]

    @action(detail=False, methods=['post'])
    def validate_dg(self, request):
        """T8.2: Validate DG profile."""
        booking_id = request.data.get('booking_id')
        if not booking_id:
            return Response({'error': 'booking_id required'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            Booking = apps.get_model('core', 'Booking')
            booking = Booking.objects.get(id=booking_id)

            dg_profile = getattr(booking, 'dangerous_goods_profile', None)
            result = ComplianceValidator.validate_dg_cargo(dg_profile)
            return Response(result)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_404_NOT_FOUND)

    @action(detail=False, methods=['post'])
    def validate_hs_code(self, request):
        """T8.5: Validate HS code."""
        hs_code = request.data.get('hs_code')
        if not hs_code:
            return Response({'error': 'HS code required'}, status=status.HTTP_400_BAD_REQUEST)

        result = ComplianceValidator.validate_hs_code(hs_code)
        return Response(result)

    @action(detail=False, methods=['post'])
    def validate_customs_regime(self, request):
        """T8.4: Validate customs regime."""
        regime_code = request.data.get('regime_code')
        if not regime_code:
            return Response({'error': 'regime_code required'}, status=status.HTTP_400_BAD_REQUEST)

        result = ComplianceValidator.validate_customs_regime(regime_code)
        return Response(result)

    @action(detail=False, methods=['post'])
    def check_booking_compliance(self, request):
        """T8.6: Full booking compliance check."""
        booking_id = request.data.get('booking_id')
        if not booking_id:
            return Response({'error': 'booking_id required'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            Booking = apps.get_model('core', 'Booking')
            booking = Booking.objects.get(id=booking_id)
            result = ComplianceValidator.validate_booking_compliance(booking)
            return Response(result)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_404_NOT_FOUND)


class HSCodeViewSet(viewsets.ModelViewSet):
    """T8.5: HS code management."""
    permission_classes = [IsAuthenticated]
    filterset_fields = ['chapter', 'dg_related']
    search_fields = ['code', 'description']
    lookup_field = 'code'

    def get_queryset(self):
        HSCode = apps.get_model('core', 'HSCode')
        return HSCode.objects.filter(is_active=True)

    def get_serializer_class(self):
        from .serializers import HSCodeSerializer
        return HSCodeSerializer


class CustomsRegimeViewSet(viewsets.ModelViewSet):
    """T8.4-T8.6: Customs regime management."""
    permission_classes = [IsAuthenticated]
    filterset_fields = ['direction', 'requires_guarantee', 'requires_fumigation']
    search_fields = ['code', 'name']
    lookup_field = 'code'

    def get_queryset(self):
        CustomsRegime = apps.get_model('core', 'CustomsRegime')
        return CustomsRegime.objects.filter(is_active=True)

    def get_serializer_class(self):
        from .serializers import CustomsRegimeSerializer
        return CustomsRegimeSerializer

    @action(detail=True, methods=['get'])
    def requirements(self, request, code=None):
        """T8.6: Get regime requirements."""
        CustomsRegime = apps.get_model('core', 'CustomsRegime')
        regime = CustomsRegime.objects.get(code=code)
        return Response({
            'code': regime.code,
            'name': regime.name,
            'requires_guarantee': regime.requires_guarantee,
            'requires_fumigation': regime.requires_fumigation,
            'description': regime.description,
        })
