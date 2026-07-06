"""
Serializers para RBAC: Permisos, Roles, Notificaciones
"""
from rest_framework import serializers
from .models import Permission, Role, UserRole, Notification, NotificationPreference, User


class PermissionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Permission
        fields = ["id", "resource", "action", "description", "is_active"]
        read_only_fields = ["id"]


class RoleSerializer(serializers.ModelSerializer):
    permissions = PermissionSerializer(many=True, read_only=True)
    permission_ids = serializers.PrimaryKeyRelatedField(
        queryset=Permission.objects.all(),
        source="permissions",
        many=True,
        write_only=True,
        required=False
    )

    class Meta:
        model = Role
        fields = [
            "id", "name", "description", "permissions", "permission_ids",
            "is_active", "keycloak_role_id", "created_at"
        ]
        read_only_fields = ["id", "created_at"]


class UserRoleSerializer(serializers.ModelSerializer):
    user_username = serializers.CharField(source="user.username", read_only=True)
    role_name = serializers.CharField(source="role.name", read_only=True)
    assigned_by_username = serializers.CharField(source="assigned_by.username", read_only=True, allow_null=True)

    class Meta:
        model = UserRole
        fields = [
            "id", "user", "user_username", "role", "role_name",
            "assigned_by", "assigned_by_username", "assigned_at",
            "expires_at", "notes"
        ]
        read_only_fields = ["id", "assigned_at"]


class NotificationSerializer(serializers.ModelSerializer):
    related_user_name = serializers.CharField(source="related_user.username", read_only=True, allow_null=True)
    is_unread = serializers.SerializerMethodField()

    class Meta:
        model = Notification
        fields = [
            "id", "notification_type", "title", "message",
            "resource_type", "resource_id", "related_user", "related_user_name",
            "read_at", "is_critical", "is_unread", "created_at"
        ]
        read_only_fields = ["id", "user", "created_at"]

    def get_is_unread(self, obj):
        return obj.is_unread


class NotificationPreferenceSerializer(serializers.ModelSerializer):
    class Meta:
        model = NotificationPreference
        fields = [
            "email_notifications", "browser_notifications", "disabled_types"
        ]


class UserWithRolesSerializer(serializers.ModelSerializer):
    roles = RoleSerializer(source="user_roles.all", many=True, read_only=True)
    role_ids = serializers.PrimaryKeyRelatedField(
        queryset=Role.objects.all(),
        source="user_roles",
        many=True,
        write_only=True,
        required=False
    )

    class Meta:
        model = User
        fields = [
            "id", "username", "email", "first_name", "last_name",
            "role", "department", "branch", "roles", "role_ids",
            "is_active", "is_staff"
        ]
        read_only_fields = ["id"]
