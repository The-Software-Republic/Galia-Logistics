"""
EPIC-13: Frontend UX - Dashboard ViewSets
REST API endpoints for frontend dashboard data.
"""
import logging
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated

from .dashboard_service import DashboardService

logger = logging.getLogger(__name__)


class DashboardViewSet(viewsets.ViewSet):
    """ViewSet for dashboard data and widgets."""
    permission_classes = [IsAuthenticated]

    @action(detail=False, methods=['get'])
    def personal(self, request):
        """Get personalized dashboard for current user."""
        try:
            dashboard = DashboardService.get_user_dashboard(request.user)
            return Response(dashboard)
        except Exception as exc:
            logger.error(f"Error fetching personal dashboard: {exc}")
            return Response(
                {'error': str(exc)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    @action(detail=False, methods=['get'])
    def sales(self, request):
        """Get sales team dashboard (ADMIN/SALES only)."""
        if request.user.role not in ['ADMIN', 'COMMERCIAL', 'SALES']:
            return Response(
                {'error': 'Access denied'},
                status=status.HTTP_403_FORBIDDEN
            )

        try:
            dashboard = DashboardService.get_sales_dashboard()
            return Response(dashboard)
        except Exception as exc:
            logger.error(f"Error fetching sales dashboard: {exc}")
            return Response(
                {'error': str(exc)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    @action(detail=False, methods=['get'])
    def operations(self, request):
        """Get operations team dashboard (ADMIN/OPERATIONS only)."""
        if request.user.role not in ['ADMIN', 'OPERATIONS']:
            return Response(
                {'error': 'Access denied'},
                status=status.HTTP_403_FORBIDDEN
            )

        try:
            dashboard = DashboardService.get_operations_dashboard()
            return Response(dashboard)
        except Exception as exc:
            logger.error(f"Error fetching operations dashboard: {exc}")
            return Response(
                {'error': str(exc)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    @action(detail=False, methods=['get'])
    def finance(self, request):
        """Get finance team dashboard (ADMIN only)."""
        if request.user.role != 'ADMIN':
            return Response(
                {'error': 'Access denied'},
                status=status.HTTP_403_FORBIDDEN
            )

        try:
            dashboard = DashboardService.get_finance_dashboard()
            return Response(dashboard)
        except Exception as exc:
            logger.error(f"Error fetching finance dashboard: {exc}")
            return Response(
                {'error': str(exc)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    @action(detail=False, methods=['get'])
    def kpi(self, request):
        """Get KPI metrics for executives (ADMIN only)."""
        if request.user.role != 'ADMIN':
            return Response(
                {'error': 'Access denied'},
                status=status.HTTP_403_FORBIDDEN
            )

        try:
            metrics = DashboardService.get_kpi_metrics()
            return Response(metrics)
        except Exception as exc:
            logger.error(f"Error fetching KPI metrics: {exc}")
            return Response(
                {'error': str(exc)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
