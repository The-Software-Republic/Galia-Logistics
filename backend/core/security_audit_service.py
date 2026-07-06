"""
EPIC-12: Security Audit Service
Logs security-critical events for compliance and forensics.
"""
import logging
import json
from datetime import datetime
from django.utils import timezone
from django.apps import apps
from enum import Enum

logger = logging.getLogger(__name__)


class SecurityEvent(Enum):
    """Types of security-critical events."""
    LOGIN_SUCCESS = "login_success"
    LOGIN_FAILED = "login_failed"
    LOGOUT = "logout"
    PASSWORD_CHANGE = "password_change"
    PERMISSION_DENIED = "permission_denied"
    ROLE_CHANGE = "role_change"
    DATA_EXPORT = "data_export"
    DATA_DELETE = "data_delete"
    SUSPICIOUS_ACTIVITY = "suspicious_activity"
    ACCESS_VIOLATION = "access_violation"
    TOKEN_REFRESH = "token_refresh"
    API_KEY_CREATED = "api_key_created"
    API_KEY_REVOKED = "api_key_revoked"


class SecurityAuditService:
    """Service for logging security-critical events."""

    @staticmethod
    def log_event(event_type, user, details=None, severity='INFO', source=None):
        """
        Log a security event.

        Args:
            event_type: SecurityEvent enum value
            user: Django User instance or None
            details: Dictionary with additional context
            severity: 'INFO', 'WARNING', or 'CRITICAL'
            source: Source of the event (IP, API, etc.)
        """
        AuditLog = apps.get_model('core', 'AuditLog')

        try:
            username = user.username if user else 'anonymous'
            user_id = str(user.id) if user else None

            message = f"[SECURITY] {event_type.value} - User: {username}"

            if details:
                message += f" - Details: {json.dumps(details)}"

            logger.log(
                logging.WARNING if severity == 'WARNING' else
                logging.CRITICAL if severity == 'CRITICAL' else
                logging.INFO,
                message
            )

            # Create audit log entry
            AuditLog.objects.create(
                user=user,
                action=AuditLog.Action.CREATE,
                model_name='SecurityEvent',
                object_id=event_type.value,
                new_value={
                    'event_type': event_type.value,
                    'severity': severity,
                    'source': source,
                    'details': details or {},
                    'timestamp': timezone.now().isoformat(),
                },
                notes=f"Security event: {event_type.value}",
            )

            return True
        except Exception as exc:
            logger.error(f"Error logging security event: {exc}")
            return False

    @staticmethod
    def log_login(user, success=True, source=None, reason=None):
        """Log login attempt."""
        event = SecurityEvent.LOGIN_SUCCESS if success else SecurityEvent.LOGIN_FAILED

        details = {
            'source': source,
            'timestamp': datetime.now().isoformat(),
        }

        if not success:
            details['reason'] = reason or 'unknown'

        SecurityAuditService.log_event(
            event,
            user if success else None,
            details=details,
            severity='WARNING' if not success else 'INFO',
            source=source,
        )

    @staticmethod
    def log_logout(user, source=None):
        """Log logout."""
        SecurityAuditService.log_event(
            SecurityEvent.LOGOUT,
            user,
            details={'timestamp': datetime.now().isoformat()},
            source=source,
        )

    @staticmethod
    def log_password_change(user, source=None):
        """Log password change."""
        SecurityAuditService.log_event(
            SecurityEvent.PASSWORD_CHANGE,
            user,
            details={
                'user': user.username if user else None,
                'timestamp': datetime.now().isoformat(),
            },
            severity='WARNING',
            source=source,
        )

    @staticmethod
    def log_permission_denied(user, permission, resource=None, source=None):
        """Log permission denial."""
        SecurityAuditService.log_event(
            SecurityEvent.PERMISSION_DENIED,
            user,
            details={
                'permission': permission,
                'resource': resource,
                'timestamp': datetime.now().isoformat(),
            },
            severity='WARNING',
            source=source,
        )

    @staticmethod
    def log_role_change(admin_user, target_user, old_role, new_role, source=None):
        """Log role assignment change."""
        SecurityAuditService.log_event(
            SecurityEvent.ROLE_CHANGE,
            admin_user,
            details={
                'target_user': target_user.username if target_user else None,
                'old_role': old_role,
                'new_role': new_role,
                'timestamp': datetime.now().isoformat(),
            },
            severity='WARNING',
            source=source,
        )

    @staticmethod
    def log_data_export(user, data_type, record_count, format_type, source=None):
        """Log data export for compliance audits."""
        SecurityAuditService.log_event(
            SecurityEvent.DATA_EXPORT,
            user,
            details={
                'data_type': data_type,
                'record_count': record_count,
                'format': format_type,
                'timestamp': datetime.now().isoformat(),
            },
            severity='INFO',
            source=source,
        )

    @staticmethod
    def log_data_delete(admin_user, data_type, record_count, reason=None, source=None):
        """Log data deletion for compliance."""
        SecurityAuditService.log_event(
            SecurityEvent.DATA_DELETE,
            admin_user,
            details={
                'data_type': data_type,
                'record_count': record_count,
                'reason': reason,
                'timestamp': datetime.now().isoformat(),
            },
            severity='CRITICAL',
            source=source,
        )

    @staticmethod
    def log_suspicious_activity(user, activity_type, details=None, source=None):
        """Log suspicious activity for investigation."""
        SecurityAuditService.log_event(
            SecurityEvent.SUSPICIOUS_ACTIVITY,
            user,
            details={
                'activity_type': activity_type,
                'extra_details': details,
                'timestamp': datetime.now().isoformat(),
            },
            severity='CRITICAL',
            source=source,
        )

    @staticmethod
    def log_access_violation(user, resource_type, resource_id, action, source=None):
        """Log attempted access violation."""
        SecurityAuditService.log_event(
            SecurityEvent.ACCESS_VIOLATION,
            user,
            details={
                'resource_type': resource_type,
                'resource_id': str(resource_id),
                'action': action,
                'timestamp': datetime.now().isoformat(),
            },
            severity='CRITICAL',
            source=source,
        )

    @staticmethod
    def get_recent_events(event_type=None, limit=100):
        """Get recent security events from audit log."""
        AuditLog = apps.get_model('core', 'AuditLog')

        queryset = AuditLog.objects.filter(
            model_name='SecurityEvent'
        ).order_by('-created_at')

        if event_type:
            queryset = queryset.filter(object_id=event_type.value)

        return queryset[:limit]

    @staticmethod
    def get_user_events(user, limit=50):
        """Get security events for a specific user."""
        AuditLog = apps.get_model('core', 'AuditLog')

        return AuditLog.objects.filter(
            user=user,
            model_name='SecurityEvent'
        ).order_by('-created_at')[:limit]

    @staticmethod
    def get_events_by_severity(severity, limit=100):
        """Get security events by severity level."""
        AuditLog = apps.get_model('core', 'AuditLog')

        return AuditLog.objects.filter(
            model_name='SecurityEvent',
            notes__icontains=severity
        ).order_by('-created_at')[:limit]
