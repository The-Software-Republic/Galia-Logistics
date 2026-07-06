"""
OAuth2 views - Keycloak integration
"""
from django.shortcuts import redirect
from django.http import JsonResponse
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework_simplejwt.tokens import RefreshToken


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def oauth_callback(request):
    """
    OAuth2 callback - Exchange social auth for JWT
    """
    user = request.user

    # Generar JWT tokens
    refresh = RefreshToken.for_user(user)
    return JsonResponse({
        "access": str(refresh.access_token),
        "refresh": str(refresh),
        "user": {
            "id": str(user.id),
            "username": user.username,
            "email": user.email,
            "roles": [r.role.name for r in user.user_roles.all()],
        },
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def oauth_user_info(request):
    """
    Get current user info from OAuth2 session
    """
    user = request.user
    return JsonResponse({
        "id": str(user.id),
        "username": user.username,
        "email": user.email,
        "first_name": user.first_name,
        "last_name": user.last_name,
        "roles": [
            {
                "id": str(r.role.id),
                "name": r.role.name,
                "permissions": [f"{p.resource}.{p.action}" for p in r.role.permissions.all()],
            }
            for r in user.user_roles.all()
        ],
    })
