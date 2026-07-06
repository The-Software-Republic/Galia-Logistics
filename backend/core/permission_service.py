"""
EPIC-12: Security & Auth - Permission-based access control service
Granular permissions system for NVOCC operations.
"""
import logging
from enum import Enum
from django.apps import apps

logger = logging.getLogger(__name__)


class Permission(Enum):
    """Enumeration of all available permissions in the system."""

    # Authentication & Users
    VIEW_USER = "view_user"
    EDIT_USER = "edit_user"
    DELETE_USER = "delete_user"
    MANAGE_ROLES = "manage_roles"
    MANAGE_PERMISSIONS = "manage_permissions"

    # Quotations (EPIC-4)
    CREATE_QUOTATION = "create_quotation"
    VIEW_QUOTATION = "view_quotation"
    EDIT_QUOTATION = "edit_quotation"
    DELETE_QUOTATION = "delete_quotation"
    SEND_QUOTATION = "send_quotation"
    APPROVE_QUOTATION = "approve_quotation"

    # Bookings (EPIC-5)
    CREATE_BOOKING = "create_booking"
    VIEW_BOOKING = "view_booking"
    EDIT_BOOKING = "edit_booking"
    DELETE_BOOKING = "delete_booking"
    CONFIRM_BOOKING = "confirm_booking"
    CANCEL_BOOKING = "cancel_booking"

    # Shipments (EPIC-6)
    CREATE_SHIPMENT = "create_shipment"
    VIEW_SHIPMENT = "view_shipment"
    EDIT_SHIPMENT = "edit_shipment"
    DELETE_SHIPMENT = "delete_shipment"
    TRACK_SHIPMENT = "track_shipment"

    # Transport Documents (EPIC-7)
    GENERATE_BL = "generate_bl"
    GENERATE_SI = "generate_si"
    DOWNLOAD_DOCUMENT = "download_document"
    SEND_DOCUMENT = "send_document"

    # Compliance (EPIC-8)
    VALIDATE_DG = "validate_dg"
    VALIDATE_CUSTOMS = "validate_customs"
    VALIDATE_COMPLIANCE = "validate_compliance"

    # Tracking (EPIC-9)
    VIEW_TRACKING = "view_tracking"
    CREATE_EVENT = "create_event"
    RESOLVE_BLOCKER = "resolve_blocker"

    # Finance & Export (EPIC-10)
    VIEW_FINANCE = "view_finance"
    EXPORT_DATA = "export_data"
    EXPORT_FINANCIAL = "export_financial"

    # Finance (EPIC-20a: rol FINANCE dedicado)
    MANAGE_INVOICE = "manage_invoice"
    MANAGE_CREDIT_NOTE = "manage_credit_note"
    RECONCILE_PAYMENT = "reconcile_payment"
    MANAGE_CONTRACT = "manage_contract"

    # Customs (EPIC-20b: rol CUSTOMS dedicado)
    MANAGE_CUSTOMS_DECLARATION = "manage_customs_declaration"

    # Reference Data (EPIC-2)
    MANAGE_LOCATIONS = "manage_locations"
    MANAGE_ROUTES = "manage_routes"
    MANAGE_SCHEDULES = "manage_schedules"
    MANAGE_TARIFFS = "manage_tariffs"
    MANAGE_CURRENCIES = "manage_currencies"

    # System
    VIEW_AUDIT_LOG = "view_audit_log"
    MANAGE_SYSTEM = "manage_system"


class RolePermissionMap:
    """Maps roles to their associated permissions."""

    ROLE_PERMISSIONS = {
        'ADMIN': [
            # Full access
            Permission.MANAGE_ROLES,
            Permission.MANAGE_PERMISSIONS,
            Permission.MANAGE_SYSTEM,
            Permission.VIEW_AUDIT_LOG,
            # Quotations
            Permission.CREATE_QUOTATION,
            Permission.VIEW_QUOTATION,
            Permission.EDIT_QUOTATION,
            Permission.DELETE_QUOTATION,
            Permission.SEND_QUOTATION,
            Permission.APPROVE_QUOTATION,
            # Bookings
            Permission.CREATE_BOOKING,
            Permission.VIEW_BOOKING,
            Permission.EDIT_BOOKING,
            Permission.DELETE_BOOKING,
            Permission.CONFIRM_BOOKING,
            Permission.CANCEL_BOOKING,
            # Shipments
            Permission.CREATE_SHIPMENT,
            Permission.VIEW_SHIPMENT,
            Permission.EDIT_SHIPMENT,
            Permission.DELETE_SHIPMENT,
            Permission.TRACK_SHIPMENT,
            # Documents
            Permission.GENERATE_BL,
            Permission.GENERATE_SI,
            Permission.DOWNLOAD_DOCUMENT,
            Permission.SEND_DOCUMENT,
            # Compliance
            Permission.VALIDATE_DG,
            Permission.VALIDATE_CUSTOMS,
            Permission.VALIDATE_COMPLIANCE,
            # Tracking
            Permission.VIEW_TRACKING,
            Permission.CREATE_EVENT,
            Permission.RESOLVE_BLOCKER,
            # Finance
            Permission.VIEW_FINANCE,
            Permission.EXPORT_DATA,
            Permission.EXPORT_FINANCIAL,
            Permission.MANAGE_INVOICE,
            Permission.MANAGE_CREDIT_NOTE,
            Permission.RECONCILE_PAYMENT,
            Permission.MANAGE_CONTRACT,
            # Customs
            Permission.MANAGE_CUSTOMS_DECLARATION,
            # Reference
            Permission.MANAGE_LOCATIONS,
            Permission.MANAGE_ROUTES,
            Permission.MANAGE_SCHEDULES,
            Permission.MANAGE_TARIFFS,
            Permission.MANAGE_CURRENCIES,
            # Users
            Permission.VIEW_USER,
            Permission.EDIT_USER,
            Permission.DELETE_USER,
        ],
        'COMMERCIAL': [
            # Quotations (main responsibility)
            Permission.CREATE_QUOTATION,
            Permission.VIEW_QUOTATION,
            Permission.EDIT_QUOTATION,
            Permission.SEND_QUOTATION,
            Permission.APPROVE_QUOTATION,
            # Bookings (can create from quotations)
            Permission.CREATE_BOOKING,
            Permission.VIEW_BOOKING,
            Permission.EDIT_BOOKING,
            Permission.CONFIRM_BOOKING,
            # Shipments (view only)
            Permission.VIEW_SHIPMENT,
            Permission.TRACK_SHIPMENT,
            # Documents (download)
            Permission.DOWNLOAD_DOCUMENT,
            # Compliance (view)
            Permission.VALIDATE_COMPLIANCE,
            # Tracking
            Permission.VIEW_TRACKING,
            # Finance (export own)
            Permission.VIEW_FINANCE,
            Permission.EXPORT_DATA,
            # Reference (view)
            Permission.VIEW_USER,
        ],
        'OPERATIONS': [
            # Shipments (main responsibility)
            Permission.CREATE_SHIPMENT,
            Permission.VIEW_SHIPMENT,
            Permission.EDIT_SHIPMENT,
            Permission.TRACK_SHIPMENT,
            # Bookings (view + confirm)
            Permission.VIEW_BOOKING,
            Permission.CONFIRM_BOOKING,
            # Documents (generate + send)
            Permission.GENERATE_BL,
            Permission.GENERATE_SI,
            Permission.DOWNLOAD_DOCUMENT,
            Permission.SEND_DOCUMENT,
            # Compliance
            Permission.VALIDATE_DG,
            Permission.VALIDATE_CUSTOMS,
            Permission.VALIDATE_COMPLIANCE,
            # Tracking (full)
            Permission.VIEW_TRACKING,
            Permission.CREATE_EVENT,
            Permission.RESOLVE_BLOCKER,
            # Quotations (view only)
            Permission.VIEW_QUOTATION,
            # Reference (view)
            Permission.VIEW_USER,
        ],
        'SALES': [
            # Quotations
            Permission.VIEW_QUOTATION,
            Permission.SEND_QUOTATION,
            # Bookings (view only)
            Permission.VIEW_BOOKING,
            # Shipments (track)
            Permission.VIEW_SHIPMENT,
            Permission.TRACK_SHIPMENT,
            # Documents (download)
            Permission.DOWNLOAD_DOCUMENT,
            # Finance
            Permission.VIEW_FINANCE,
            Permission.EXPORT_DATA,
            # Reference (view)
            Permission.VIEW_USER,
        ],
        'DOCUMENTATION': [
            # Documents (all)
            Permission.VIEW_BOOKING,
            Permission.GENERATE_BL,
            Permission.GENERATE_SI,
            Permission.DOWNLOAD_DOCUMENT,
            Permission.SEND_DOCUMENT,
            # Shipments (view)
            Permission.VIEW_SHIPMENT,
            # Tracking
            Permission.VIEW_TRACKING,
        ],
        'READ_ONLY': [
            # View only
            Permission.VIEW_QUOTATION,
            Permission.VIEW_BOOKING,
            Permission.VIEW_SHIPMENT,
            Permission.DOWNLOAD_DOCUMENT,
            Permission.VIEW_TRACKING,
            Permission.VIEW_FINANCE,
            Permission.VIEW_USER,
        ],
        'SUPPORT': [
            # Hueco histórico: SUPPORT se comporta como READ_ONLY
            Permission.VIEW_QUOTATION,
            Permission.VIEW_BOOKING,
            Permission.VIEW_SHIPMENT,
            Permission.DOWNLOAD_DOCUMENT,
            Permission.VIEW_TRACKING,
            Permission.VIEW_FINANCE,
            Permission.VIEW_USER,
        ],
        'FINANCE': [
            # Facturación, notas de crédito, conciliación de pagos, contratos
            Permission.VIEW_FINANCE,
            Permission.EXPORT_DATA,
            Permission.EXPORT_FINANCIAL,
            Permission.MANAGE_INVOICE,
            Permission.MANAGE_CREDIT_NOTE,
            Permission.RECONCILE_PAYMENT,
            Permission.MANAGE_CONTRACT,
            # Vista de operaciones para conciliar contra bookings/shipments
            Permission.VIEW_QUOTATION,
            Permission.VIEW_BOOKING,
            Permission.VIEW_SHIPMENT,
            Permission.VIEW_USER,
        ],
        'CUSTOMS': [
            # Declaraciones y validación aduanera
            Permission.MANAGE_CUSTOMS_DECLARATION,
            Permission.VALIDATE_CUSTOMS,
            Permission.VALIDATE_COMPLIANCE,
            Permission.VALIDATE_DG,
            # Vista de operaciones para gestionar despachos
            Permission.VIEW_SHIPMENT,
            Permission.VIEW_BOOKING,
            Permission.VIEW_TRACKING,
            Permission.DOWNLOAD_DOCUMENT,
            Permission.VIEW_USER,
        ],
    }

    @classmethod
    def get_permissions_for_role(cls, role):
        """Get list of permissions for a given role."""
        return cls.ROLE_PERMISSIONS.get(role, [])

    @classmethod
    def has_permission(cls, user, permission):
        """Check if user has a specific permission."""
        if not user or not user.is_authenticated:
            return False

        if user.role == 'ADMIN':
            return True

        role_permissions = cls.get_permissions_for_role(user.role)
        return permission in role_permissions


class PermissionService:
    """Service for permission-based access control."""

    @staticmethod
    def check_permission(user, permission):
        """
        Check if user has permission.

        Args:
            user: Django User instance
            permission: Permission enum value

        Returns:
            bool: True if user has permission, False otherwise
        """
        if not user or not user.is_authenticated:
            return False

        return RolePermissionMap.has_permission(user, permission)

    @staticmethod
    def check_object_permission(user, permission, obj):
        """
        Check if user has permission for a specific object.
        Can be extended for object-level permissions.

        Args:
            user: Django User instance
            permission: Permission enum value
            obj: Django model instance

        Returns:
            bool: True if user has permission for object, False otherwise
        """
        if not PermissionService.check_permission(user, permission):
            return False

        # Additional object-level checks can be added here
        # E.g., users can only edit their own created objects, etc.

        return True

    @staticmethod
    def require_permission(user, permission):
        """
        Require user to have permission, raise PermissionDenied if not.

        Args:
            user: Django User instance
            permission: Permission enum value

        Raises:
            PermissionError: If user doesn't have permission
        """
        if not PermissionService.check_permission(user, permission):
            logger.warning(
                f"Permission denied for user {user.username}: {permission.value}"
            )
            raise PermissionError(
                f"User {user.username} does not have permission: {permission.value}"
            )

    @staticmethod
    def get_accessible_permissions(user):
        """Get all permissions accessible to user."""
        if not user or not user.is_authenticated:
            return []

        return RolePermissionMap.get_permissions_for_role(user.role)

    @staticmethod
    def log_permission_check(user, permission, allowed):
        """Log permission check for audit trail."""
        logger.info(
            f"Permission check - User: {user.username}, Permission: {permission.value}, Allowed: {allowed}"
        )
