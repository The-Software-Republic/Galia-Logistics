"""
EPIC-13: Frontend UX - Dashboard Service
Provides aggregated data for frontend dashboards and widgets.
"""
import logging
from django.utils import timezone
from django.db.models import Count, Sum, Q, Avg
from django.apps import apps
from decimal import Decimal

logger = logging.getLogger(__name__)


class DashboardService:
    """Service for aggregating dashboard data for frontend."""

    @staticmethod
    def get_user_dashboard(user):
        """Get personalized dashboard data for user."""
        Quotation = apps.get_model('core', 'Quotation')
        Booking = apps.get_model('core', 'Booking')
        Shipment = apps.get_model('core', 'Shipment')

        dashboard = {
            'user': user.username,
            'role': user.role,
            'widgets': {},
        }

        # Role-specific widgets
        if user.role in ['ADMIN', 'COMMERCIAL', 'SALES']:
            dashboard['widgets']['quotations'] = {
                'total': Quotation.objects.count(),
                'draft': Quotation.objects.filter(status='draft').count(),
                'sent': Quotation.objects.filter(status='sent').count(),
                'accepted': Quotation.objects.filter(status='accepted').count(),
            }

        if user.role in ['ADMIN', 'COMMERCIAL', 'OPERATIONS']:
            dashboard['widgets']['bookings'] = {
                'total': Booking.objects.count(),
                'pending': Booking.objects.filter(status__in=['pending', 'draft']).count(),
                'confirmed': Booking.objects.filter(status='confirmed').count(),
            }

        if user.role in ['ADMIN', 'OPERATIONS']:
            dashboard['widgets']['shipments'] = {
                'total': Shipment.objects.count(),
                'in_transit': Shipment.objects.filter(status__in=['LOADED', 'TRANSITING']).count(),
                'delivered': Shipment.objects.filter(status='DELIVERED').count(),
            }

        # Common widgets for all roles
        dashboard['widgets']['recent_activity'] = DashboardService._get_recent_activity(user)

        return dashboard

    @staticmethod
    def _get_recent_activity(user):
        """Get recent activity for user."""
        from .models import ActivityLog

        activities = ActivityLog.objects.filter(
            user=user
        ).order_by('-created_at')[:10]

        return {
            'count': activities.count(),
            'items': [
                {
                    'action': a.action,
                    'timestamp': a.created_at.isoformat(),
                    'description': a.description,
                }
                for a in activities
            ]
        }

    @staticmethod
    def get_sales_dashboard():
        """Get sales team dashboard metrics."""
        Quotation = apps.get_model('core', 'Quotation')

        return {
            'title': 'Sales Dashboard',
            'widgets': {
                'quotation_summary': {
                    'total': Quotation.objects.count(),
                    'draft': Quotation.objects.filter(status='draft').count(),
                    'sent': Quotation.objects.filter(status='sent').count(),
                    'accepted': Quotation.objects.filter(status='accepted').count(),
                    'rejected': Quotation.objects.filter(status='rejected').count(),
                    'expired': Quotation.objects.filter(status='expired').count(),
                },
                'quotation_value': {
                    'total': float(
                        Quotation.objects.aggregate(Sum('value'))['value__sum'] or Decimal('0')
                    ),
                    'by_status': {
                        'draft': float(
                            Quotation.objects.filter(status='draft').aggregate(
                                Sum('value')
                            )['value__sum'] or Decimal('0')
                        ),
                        'sent': float(
                            Quotation.objects.filter(status='sent').aggregate(
                                Sum('value')
                            )['value__sum'] or Decimal('0')
                        ),
                        'accepted': float(
                            Quotation.objects.filter(status='accepted').aggregate(
                                Sum('value')
                            )['value__sum'] or Decimal('0')
                        ),
                    },
                },
            },
        }

    @staticmethod
    def get_operations_dashboard():
        """Get operations team dashboard metrics."""
        Shipment = apps.get_model('core', 'Shipment')
        OperationalBlocker = apps.get_model('core', 'OperationalBlocker')

        return {
            'title': 'Operations Dashboard',
            'widgets': {
                'shipment_status': {
                    'total': Shipment.objects.count(),
                    'pending': Shipment.objects.filter(status='PENDING').count(),
                    'loaded': Shipment.objects.filter(status='LOADED').count(),
                    'transiting': Shipment.objects.filter(status='TRANSITING').count(),
                    'arrived': Shipment.objects.filter(status='ARRIVED_POD').count(),
                    'delivered': Shipment.objects.filter(status='DELIVERED').count(),
                },
                'operational_blockers': {
                    'total': OperationalBlocker.objects.filter(is_active=True).count(),
                    'critical': OperationalBlocker.objects.filter(
                        is_active=True,
                        blocker_type__in=['MISSING_BL', 'MISSING_CUSTOMS_DOC']
                    ).count(),
                },
            },
        }

    @staticmethod
    def get_finance_dashboard():
        """Get finance team dashboard metrics."""
        FinanceExportLine = apps.get_model('core', 'FinanceExportLine')
        FinanceExportBatch = apps.get_model('core', 'FinanceExportBatch')

        return {
            'title': 'Finance Dashboard',
            'widgets': {
                'export_lines': {
                    'total': FinanceExportLine.objects.count(),
                    'pending': FinanceExportLine.objects.filter(exported=False).count(),
                    'exported': FinanceExportLine.objects.filter(exported=True).count(),
                },
                'export_batches': {
                    'total': FinanceExportBatch.objects.count(),
                    'draft': FinanceExportBatch.objects.filter(status='draft').count(),
                    'ready': FinanceExportBatch.objects.filter(status='ready').count(),
                    'exported': FinanceExportBatch.objects.filter(status='exported').count(),
                },
            },
        }

    @staticmethod
    def get_kpi_metrics():
        """Get KPI metrics for executives."""
        Quotation = apps.get_model('core', 'Quotation')
        Booking = apps.get_model('core', 'Booking')
        Shipment = apps.get_model('core', 'Shipment')

        total_quotation_value = Quotation.objects.filter(
            status='accepted'
        ).aggregate(Sum('value'))['value__sum'] or Decimal('0')

        total_bookings = Booking.objects.count()
        total_shipments = Shipment.objects.count()

        return {
            'quotations': {
                'total': Quotation.objects.count(),
                'accepted': Quotation.objects.filter(status='accepted').count(),
                'acceptance_rate': (
                    (Quotation.objects.filter(status='accepted').count() /
                     Quotation.objects.count() * 100)
                    if Quotation.objects.count() > 0
                    else 0
                ),
                'total_value': float(total_quotation_value),
            },
            'bookings': {
                'total': total_bookings,
                'confirmed': Booking.objects.filter(status='confirmed').count(),
            },
            'shipments': {
                'total': total_shipments,
                'on_time': Shipment.objects.filter(status='DELIVERED').count(),
            },
        }
