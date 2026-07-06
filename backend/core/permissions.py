"""
ClientHub - Permisos basados en roles.
Seguridad por defecto: todos los endpoints requieren autenticación JWT.
"""
from rest_framework.permissions import BasePermission

from .models import User


class IsAdmin(BasePermission):
    """Solo usuarios con role=ADMIN."""
    def has_permission(self, request, view):
        return (
            request.user.is_authenticated
            and request.user.role == User.Role.ADMIN
        )


class IsAdminOrSales(BasePermission):
    """Usuarios con role=ADMIN o SALES."""
    def has_permission(self, request, view):
        return (
            request.user.is_authenticated
            and request.user.role in (User.Role.ADMIN, User.Role.SALES, User.Role.COMMERCIAL)
        )


class IsCommercial(BasePermission):
    """ADMIN o COMMERCIAL."""
    def has_permission(self, request, view):
        return (
            request.user.is_authenticated
            and request.user.role in (User.Role.ADMIN, User.Role.COMMERCIAL, User.Role.SALES)
        )


class IsOperations(BasePermission):
    """ADMIN u OPERATIONS."""
    def has_permission(self, request, view):
        return (
            request.user.is_authenticated
            and request.user.role in (User.Role.ADMIN, User.Role.OPERATIONS)
        )


class IsDocumentation(BasePermission):
    """ADMIN o DOCUMENTATION."""
    def has_permission(self, request, view):
        return (
            request.user.is_authenticated
            and request.user.role in (User.Role.ADMIN, User.Role.DOCUMENTATION)
        )


class IsAdminOrFinance(BasePermission):
    """ADMIN o FINANCE. Facturación, notas de crédito, pagos, contratos."""
    def has_permission(self, request, view):
        return (
            request.user.is_authenticated
            and request.user.role in (User.Role.ADMIN, User.Role.FINANCE)
        )


class IsAdminOrCustoms(BasePermission):
    """ADMIN o CUSTOMS. Declaraciones y validación aduanera."""
    def has_permission(self, request, view):
        return (
            request.user.is_authenticated
            and request.user.role in (User.Role.ADMIN, User.Role.CUSTOMS)
        )


class IsReadOnly(BasePermission):
    """ADMIN o READ_ONLY; READ_ONLY solo lectura."""
    def has_permission(self, request, view):
        if not request.user.is_authenticated:
            return False
        if request.method in ("GET", "HEAD", "OPTIONS"):
            return True
        return request.user.role == User.Role.ADMIN


class IsAdminOrReadOnly(BasePermission):
    """ADMIN puede todo; el resto solo lectura (GET, HEAD, OPTIONS)."""
    def has_permission(self, request, view):
        if not request.user.is_authenticated:
            return False
        if request.method in ("GET", "HEAD", "OPTIONS"):
            return True
        return request.user.role == User.Role.ADMIN


class IsAuthenticated(BasePermission):
    """Cualquier usuario autenticado."""
    def has_permission(self, request, view):
        return request.user.is_authenticated


class PublicReadOnly(BasePermission):
    """Público puede leer catálogos de referencia; autenticados pueden escribir."""
    def has_permission(self, request, view):
        if request.method in ("GET", "HEAD", "OPTIONS"):
            return True
        return request.user.is_authenticated and request.user.role == User.Role.ADMIN


# ==============================================================================
# EPIC-12: Permission-based access control
# ==============================================================================
class RequirePermission(BasePermission):
    """Generic permission class that requires specific permission."""
    permission_required = None

    def has_permission(self, request, view):
        if not request.user.is_authenticated:
            return False

        if not self.permission_required:
            return True

        from .permission_service import PermissionService
        return PermissionService.check_permission(
            request.user,
            self.permission_required
        )


class HasQuotationPermission(BasePermission):
    """Permission for quotation operations."""
    def has_permission(self, request, view):
        if not request.user.is_authenticated:
            return False

        from .permission_service import PermissionService, Permission

        # Map HTTP methods to permissions
        action = getattr(view, 'action', None)
        method = request.method

        if method == 'GET':
            return PermissionService.check_permission(
                request.user, Permission.VIEW_QUOTATION
            )
        elif method in ('POST', 'PUT', 'PATCH'):
            if action in ('create', 'partial_update', 'update'):
                return PermissionService.check_permission(
                    request.user, Permission.EDIT_QUOTATION
                ) or PermissionService.check_permission(
                    request.user, Permission.CREATE_QUOTATION
                )
            elif action == 'send':
                return PermissionService.check_permission(
                    request.user, Permission.SEND_QUOTATION
                )
        elif method == 'DELETE':
            return PermissionService.check_permission(
                request.user, Permission.DELETE_QUOTATION
            )

        return True


class HasBookingPermission(BasePermission):
    """Permission for booking operations."""
    def has_permission(self, request, view):
        if not request.user.is_authenticated:
            return False

        from .permission_service import PermissionService, Permission

        action = getattr(view, 'action', None)
        method = request.method

        if method == 'GET':
            return PermissionService.check_permission(
                request.user, Permission.VIEW_BOOKING
            )
        elif method in ('POST', 'PUT', 'PATCH'):
            if action in ('create', 'partial_update', 'update'):
                return PermissionService.check_permission(
                    request.user, Permission.EDIT_BOOKING
                ) or PermissionService.check_permission(
                    request.user, Permission.CREATE_BOOKING
                )
            elif action == 'confirm':
                return PermissionService.check_permission(
                    request.user, Permission.CONFIRM_BOOKING
                )
        elif method == 'DELETE':
            return PermissionService.check_permission(
                request.user, Permission.DELETE_BOOKING
            )

        return True


class HasShipmentPermission(BasePermission):
    """Permission for shipment operations."""
    def has_permission(self, request, view):
        if not request.user.is_authenticated:
            return False

        from .permission_service import PermissionService, Permission

        action = getattr(view, 'action', None)
        method = request.method

        if method == 'GET':
            return PermissionService.check_permission(
                request.user, Permission.VIEW_SHIPMENT
            )
        elif method in ('POST', 'PUT', 'PATCH'):
            if action in ('create', 'partial_update', 'update'):
                return PermissionService.check_permission(
                    request.user, Permission.EDIT_SHIPMENT
                ) or PermissionService.check_permission(
                    request.user, Permission.CREATE_SHIPMENT
                )
        elif method == 'DELETE':
            return PermissionService.check_permission(
                request.user, Permission.DELETE_SHIPMENT
            )

        return True
