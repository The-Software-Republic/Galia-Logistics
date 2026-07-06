"""
EPIC-12: Security & Auth - REST API endpoints for security management
Permission management, role management, and security policies.
"""
import logging
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated

from .models import User
from .permission_service import PermissionService, Permission, RolePermissionMap

logger = logging.getLogger(__name__)


class PermissionViewSet(viewsets.ViewSet):
    """ViewSet for permission management."""
    permission_classes = [IsAuthenticated]

    @action(detail=False, methods=['get'])
    def available_permissions(self, request):
        """Get all available permissions in the system."""
        permissions = [
            {
                'value': perm.value,
                'name': perm.name,
            }
            for perm in Permission
        ]

        return Response({
            'permissions': permissions,
            'count': len(permissions),
        })

    @action(detail=False, methods=['get'])
    def user_permissions(self, request):
        """Get all permissions for the current user."""
        permissions = PermissionService.get_accessible_permissions(request.user)
        permission_values = [p.value for p in permissions]

        return Response({
            'user': request.user.username,
            'role': request.user.role,
            'permissions': permission_values,
            'count': len(permission_values),
        })

    @action(detail=False, methods=['get'])
    def check_permission(self, request):
        """Check if current user has a specific permission."""
        permission_name = request.query_params.get('permission')

        if not permission_name:
            return Response(
                {'error': 'permission parameter required'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            permission = Permission[permission_name.upper()]
            has_permission = PermissionService.check_permission(
                request.user, permission
            )

            return Response({
                'permission': permission.value,
                'user': request.user.username,
                'has_permission': has_permission,
            })
        except KeyError:
            return Response(
                {'error': f'Unknown permission: {permission_name}'},
                status=status.HTTP_400_BAD_REQUEST
            )

    @action(detail=False, methods=['post'])
    def verify_access(self, request):
        """Verify access to a specific resource."""
        permission_name = request.data.get('permission')
        resource_type = request.data.get('resource_type')
        resource_id = request.data.get('resource_id')

        if not permission_name:
            return Response(
                {'error': 'permission required'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            permission = Permission[permission_name.upper()]
            has_access = PermissionService.check_permission(
                request.user, permission
            )

            return Response({
                'resource_type': resource_type,
                'resource_id': resource_id,
                'permission': permission.value,
                'user': request.user.username,
                'has_access': has_access,
            })
        except KeyError:
            return Response(
                {'error': f'Unknown permission: {permission_name}'},
                status=status.HTTP_400_BAD_REQUEST
            )


class RoleViewSet(viewsets.ViewSet):
    """ViewSet for role and RBAC management."""
    permission_classes = [IsAuthenticated]

    @action(detail=False, methods=['get'])
    def available_roles(self, request):
        """Get all available roles."""
        roles = [
            {
                'role': role,
                'permission_count': len(perms),
            }
            for role, perms in RolePermissionMap.ROLE_PERMISSIONS.items()
        ]

        return Response({
            'roles': roles,
            'count': len(roles),
        })

    @action(detail=False, methods=['get'])
    def role_permissions(self, request):
        """Get permissions for a specific role."""
        role = request.query_params.get('role')

        if not role:
            return Response(
                {'error': 'role parameter required'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if role not in RolePermissionMap.ROLE_PERMISSIONS:
            return Response(
                {'error': f'Unknown role: {role}'},
                status=status.HTTP_400_BAD_REQUEST
            )

        permissions = RolePermissionMap.get_permissions_for_role(role)
        permission_values = [p.value for p in permissions]

        return Response({
            'role': role,
            'permissions': permission_values,
            'count': len(permission_values),
        })

    @action(detail=False, methods=['get'])
    def role_comparison(self, request):
        """Compare permissions between two roles."""
        role1 = request.query_params.get('role1')
        role2 = request.query_params.get('role2')

        if not role1 or not role2:
            return Response(
                {'error': 'role1 and role2 parameters required'},
                status=status.HTTP_400_BAD_REQUEST
            )

        perms1 = set(RolePermissionMap.get_permissions_for_role(role1))
        perms2 = set(RolePermissionMap.get_permissions_for_role(role2))

        common = perms1 & perms2
        only_in_role1 = perms1 - perms2
        only_in_role2 = perms2 - perms1

        return Response({
            'role1': role1,
            'role2': role2,
            'common': [p.value for p in common],
            'only_in_role1': [p.value for p in only_in_role1],
            'only_in_role2': [p.value for p in only_in_role2],
        })

    @action(detail=False, methods=['post'])
    def grant_role(self, request):
        """Grant a role to a user (ADMIN only)."""
        if request.user.role != 'ADMIN':
            return Response(
                {'error': 'Only admins can grant roles'},
                status=status.HTTP_403_FORBIDDEN
            )

        user_id = request.data.get('user_id')
        role = request.data.get('role')

        if not user_id or not role:
            return Response(
                {'error': 'user_id and role required'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            user = User.objects.get(id=user_id)

            if role not in RolePermissionMap.ROLE_PERMISSIONS:
                return Response(
                    {'error': f'Unknown role: {role}'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            old_role = user.role
            user.role = role
            user.save(update_fields=['role', 'updated_at'])

            logger.info(
                f"Admin {request.user.username} changed user {user.username} "
                f"role from {old_role} to {role}"
            )

            return Response({
                'message': f'Role changed successfully',
                'user': user.username,
                'old_role': old_role,
                'new_role': role,
                'permissions_count': len(RolePermissionMap.get_permissions_for_role(role)),
            })
        except User.DoesNotExist:
            return Response(
                {'error': 'User not found'},
                status=status.HTTP_404_NOT_FOUND
            )
        except Exception as exc:
            logger.error(f"Error granting role: {exc}")
            return Response(
                {'error': str(exc)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
