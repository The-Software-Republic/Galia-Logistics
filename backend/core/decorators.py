"""
Decoradores para RBAC: require_permission, require_role
"""
from functools import wraps
from rest_framework import status
from rest_framework.response import Response
from .models import UserRole, Role, Permission


def require_permission(resource, action):
    """
    Decorador para proteger endpoints con permisos específicos.
    Uso:
        @require_permission("quotation", "view")
        def get_quotation(request, pk):
            ...
    """
    def decorator(func):
        @wraps(func)
        def wrapper(self, request, *args, **kwargs):
            if not request.user.is_authenticated:
                return Response(
                    {"error": "Authentication required"},
                    status=status.HTTP_401_UNAUTHORIZED
                )

            # Super admin puede hacer todo
            if request.user.is_superuser:
                return func(self, request, *args, **kwargs)

            # Verificar si el usuario tiene el permiso
            try:
                permission = Permission.objects.get(resource=resource, action=action)
            except Permission.DoesNotExist:
                return Response(
                    {"error": f"Permission {resource}.{action} not found"},
                    status=status.HTTP_500_INTERNAL_SERVER_ERROR
                )

            # Buscar roles del usuario que tengan este permiso
            user_roles = request.user.user_roles.filter(
                role__permissions=permission,
                role__is_active=True
            ).exists()

            if not user_roles:
                return Response(
                    {"error": f"Permission denied: {resource}.{action}"},
                    status=status.HTTP_403_FORBIDDEN
                )

            return func(self, request, *args, **kwargs)

        return wrapper
    return decorator


def require_role(*role_names):
    """
    Decorador para requerir uno o más roles específicos.
    Uso:
        @require_role("ADMIN", "PRICING_SUPERVISOR")
        def edit_tariff(request):
            ...
    """
    def decorator(func):
        @wraps(func)
        def wrapper(self, request, *args, **kwargs):
            if not request.user.is_authenticated:
                return Response(
                    {"error": "Authentication required"},
                    status=status.HTTP_401_UNAUTHORIZED
                )

            # Super admin puede hacer todo
            if request.user.is_superuser:
                return func(self, request, *args, **kwargs)

            # Verificar si el usuario tiene uno de los roles
            user_has_role = request.user.user_roles.filter(
                role__name__in=role_names,
                role__is_active=True
            ).exists()

            if not user_has_role:
                return Response(
                    {"error": f"Role required: {', '.join(role_names)}"},
                    status=status.HTTP_403_FORBIDDEN
                )

            return func(self, request, *args, **kwargs)

        return wrapper
    return decorator


def check_permission(user, resource, action):
    """
    Función helper para verificar permisos dentro de vistas.
    Retorna: True si tiene permiso, False si no
    Uso:
        if not check_permission(request.user, "quotation", "edit"):
            raise PermissionDenied()
    """
    if not user.is_authenticated:
        return False

    if user.is_superuser:
        return True

    try:
        permission = Permission.objects.get(resource=resource, action=action)
        return user.user_roles.filter(
            role__permissions=permission,
            role__is_active=True
        ).exists()
    except Permission.DoesNotExist:
        return False


def check_role(user, *role_names):
    """
    Función helper para verificar roles dentro de vistas.
    Retorna: True si tiene alguno de los roles, False si no
    """
    if not user.is_authenticated:
        return False

    if user.is_superuser:
        return True

    return user.user_roles.filter(
        role__name__in=role_names,
        role__is_active=True
    ).exists()
