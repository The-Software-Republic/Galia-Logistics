"""
ViewSets para RBAC: Permisos, Roles, Notificaciones
"""
from rest_framework import viewsets, status, permissions
from rest_framework.decorators import action
from rest_framework.response import Response
from django.utils import timezone
from .models import Permission, Role, UserRole, Notification, NotificationPreference, User
from .rbac_serializers import (
    PermissionSerializer, RoleSerializer, UserRoleSerializer,
    NotificationSerializer, NotificationPreferenceSerializer
)


class PermissionViewSet(viewsets.ModelViewSet):
    """
    Gestión de permisos: resource.action
    Solo ADMIN puede modificar
    """
    queryset = Permission.objects.filter(is_active=True)
    serializer_class = PermissionSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_permissions(self):
        if self.action in ["create", "update", "partial_update", "destroy"]:
            return [permissions.IsAdminUser()]
        return super().get_permissions()

    @action(detail=False, methods=["get"])
    def by_resource(self, request):
        """Agrupar permisos por recurso"""
        resource = request.query_params.get("resource")
        if resource:
            perms = Permission.objects.filter(resource=resource, is_active=True)
        else:
            perms = Permission.objects.filter(is_active=True)

        grouped = {}
        for perm in perms:
            if perm.resource not in grouped:
                grouped[perm.resource] = []
            grouped[perm.resource].append(PermissionSerializer(perm).data)

        return Response(grouped)


class RoleViewSet(viewsets.ModelViewSet):
    """
    Gestión de roles y permisos asignados
    """
    queryset = Role.objects.filter(is_active=True)
    serializer_class = RoleSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_permissions(self):
        if self.action in ["create", "update", "partial_update", "destroy"]:
            return [permissions.IsAdminUser()]
        return super().get_permissions()

    @action(detail=True, methods=["get"])
    def users(self, request, pk=None):
        """Listar usuarios con este rol"""
        role = self.get_object()
        user_roles = UserRole.objects.filter(role=role).select_related("user")
        serializer = UserRoleSerializer(user_roles, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=["post"])
    def add_permission(self, request, pk=None):
        """Agregar permiso a rol"""
        role = self.get_object()
        permission_id = request.data.get("permission_id")
        try:
            permission = Permission.objects.get(id=permission_id)
            role.permissions.add(permission)
            return Response({"status": "permission added"})
        except Permission.DoesNotExist:
            return Response({"error": "Permission not found"}, status=status.HTTP_404_NOT_FOUND)

    @action(detail=True, methods=["post"])
    def remove_permission(self, request, pk=None):
        """Remover permiso de rol"""
        role = self.get_object()
        permission_id = request.data.get("permission_id")
        try:
            permission = Permission.objects.get(id=permission_id)
            role.permissions.remove(permission)
            return Response({"status": "permission removed"})
        except Permission.DoesNotExist:
            return Response({"error": "Permission not found"}, status=status.HTTP_404_NOT_FOUND)


class UserRoleViewSet(viewsets.ModelViewSet):
    """
    Asignación de roles a usuarios
    """
    queryset = UserRole.objects.all()
    serializer_class = UserRoleSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_permissions(self):
        if self.action in ["create", "update", "partial_update", "destroy"]:
            return [permissions.IsAdminUser()]
        return super().get_permissions()

    def perform_create(self, serializer):
        serializer.save(assigned_by=self.request.user)

    @action(detail=False, methods=["get"])
    def my_roles(self, request):
        """Obtener roles del usuario actual"""
        user_roles = UserRole.objects.filter(user=request.user).select_related("role")
        serializer = UserRoleSerializer(user_roles, many=True)
        return Response(serializer.data)

    @action(detail=False, methods=["post"])
    def assign_to_user(self, request):
        """Asignar rol a usuario"""
        user_id = request.data.get("user_id")
        role_id = request.data.get("role_id")
        expires_at = request.data.get("expires_at")

        try:
            user = User.objects.get(id=user_id)
            role = Role.objects.get(id=role_id)
            user_role, created = UserRole.objects.get_or_create(
                user=user, role=role,
                defaults={
                    "assigned_by": request.user,
                    "expires_at": expires_at
                }
            )
            return Response(
                UserRoleSerializer(user_role).data,
                status=status.HTTP_201_CREATED if created else status.HTTP_200_OK
            )
        except (User.DoesNotExist, Role.DoesNotExist) as e:
            return Response({"error": str(e)}, status=status.HTTP_404_NOT_FOUND)


class NotificationViewSet(viewsets.ModelViewSet):
    """
    Gestión de notificaciones del usuario
    """
    serializer_class = NotificationSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Notification.objects.filter(user=self.request.user).order_by("-created_at")

    def list(self, request, *args, **kwargs):
        """Listar notificaciones del usuario"""
        unread_only = request.query_params.get("unread", False)
        queryset = self.get_queryset()

        if unread_only:
            queryset = queryset.filter(read_at__isnull=True)

        serializer = self.get_serializer(queryset, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=["patch"])
    def mark_read(self, request, pk=None):
        """Marcar notificación como leída"""
        notification = self.get_object()
        notification.read_at = timezone.now()
        notification.save()
        return Response({"status": "marked as read"})

    @action(detail=False, methods=["patch"])
    def mark_all_read(self, request):
        """Marcar todas las notificaciones como leídas"""
        count = Notification.objects.filter(
            user=request.user, read_at__isnull=True
        ).update(read_at=timezone.now())
        return Response({"marked_read": count})

    @action(detail=False, methods=["get"])
    def unread_count(self, request):
        """Obtener cantidad de notificaciones no leídas"""
        count = Notification.objects.filter(
            user=request.user, read_at__isnull=True
        ).count()
        return Response({"unread_count": count})

    @action(detail=False, methods=["get"])
    def recent(self, request):
        """Obtener últimas 10 notificaciones"""
        limit = int(request.query_params.get("limit", 10))
        notifications = self.get_queryset()[:limit]
        serializer = self.get_serializer(notifications, many=True)
        return Response(serializer.data)

    @action(detail=False, methods=["delete"])
    def clear_all(self, request):
        """Limpiar todas las notificaciones"""
        count, _ = Notification.objects.filter(user=request.user).delete()
        return Response({"deleted": count})


class NotificationPreferenceViewSet(viewsets.ViewSet):
    """
    Preferencias de notificación del usuario
    """
    permission_classes = [permissions.IsAuthenticated]

    @action(detail=False, methods=["get", "put"])
    def my_preferences(self, request):
        """Obtener/actualizar preferencias del usuario"""
        try:
            prefs = NotificationPreference.objects.get(user=request.user)
        except NotificationPreference.DoesNotExist:
            prefs = NotificationPreference.objects.create(user=request.user)

        if request.method == "PUT":
            serializer = NotificationPreferenceSerializer(prefs, data=request.data, partial=True)
            serializer.is_valid(raise_exception=True)
            serializer.save()
            return Response(serializer.data)

        serializer = NotificationPreferenceSerializer(prefs)
        return Response(serializer.data)
