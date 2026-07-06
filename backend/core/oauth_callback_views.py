"""
OAuth2 Callback - Exchange authorization code for JWT tokens
"""
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework import status
from rest_framework_simplejwt.tokens import RefreshToken
import requests
import os

KEYCLOAK_URL = "https://auth.thesoftwarerepublic.com"
KEYCLOAK_REALM = "tsr"
KEYCLOAK_CLIENT_ID = "7d67fc8d-5519-4bb2-919e-9c5b35890c9c"
KEYCLOAK_CLIENT_SECRET = "OXdVadGCYBxqn5dOTm3dxP72dUeqds1m"
REDIRECT_URI = "https://demo.gl.thesoftwarerepublic.com/api/callback"


@api_view(['POST'])
@permission_classes([AllowAny])
def oauth_callback(request):
    """
    Exchange authorization code for JWT token
    """
    code = request.data.get('code')

    if not code:
        return Response(
            {"error": "Missing authorization code"},
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        # Intercambiar código por token en Keycloak
        token_url = f"{KEYCLOAK_URL}/realms/{KEYCLOAK_REALM}/protocol/openid-connect/token"

        response = requests.post(
            token_url,
            data={
                "grant_type": "authorization_code",
                "client_id": KEYCLOAK_CLIENT_ID,
                "client_secret": KEYCLOAK_CLIENT_SECRET,
                "code": code,
                "redirect_uri": REDIRECT_URI,
            },
            timeout=10,
            verify=False  # Para desarrollo, producción debería usar verify=True
        )

        if response.status_code != 200:
            return Response(
                {"error": "Failed to obtain token from Keycloak"},
                status=status.HTTP_401_UNAUTHORIZED
            )

        keycloak_token = response.json()

        # Obtener info del usuario desde Keycloak
        userinfo_url = f"{KEYCLOAK_URL}/realms/{KEYCLOAK_REALM}/protocol/openid-connect/userinfo"
        userinfo_response = requests.get(
            userinfo_url,
            headers={"Authorization": f"Bearer {keycloak_token['access_token']}"},
            timeout=10,
            verify=False
        )

        if userinfo_response.status_code != 200:
            return Response(
                {"error": "Failed to get user info"},
                status=status.HTTP_401_UNAUTHORIZED
            )

        userinfo = userinfo_response.json()
        username = userinfo.get('preferred_username')
        email = userinfo.get('email')

        # Crear o actualizar usuario en Django
        from core.models import User
        user, created = User.objects.get_or_create(
            username=username,
            defaults={
                "email": email,
                "first_name": userinfo.get('given_name', ''),
                "last_name": userinfo.get('family_name', ''),
            }
        )

        # Sincronizar roles desde Keycloak
        from core.models import Role, UserRole
        keycloak_roles = userinfo.get('realm_access', {}).get('roles', [])

        # Mapear roles Keycloak → Django
        role_mapping = {
            "ADMIN": "ADMIN",
            "import_operator": "IMPORT_OPERATOR",
            "import_supervisor": "IMPORT_SUPERVISOR",
            "export_operator": "EXPORT_OPERATOR",
            "export_supervisor": "EXPORT_SUPERVISOR",
            "pricing_operator": "PRICING_OPERATOR",
            "pricing_supervisor": "PRICING_SUPERVISOR",
            "commercial_operator": "COMMERCIAL_OPERATOR",
            "finance_operator": "FINANCE_OPERATOR",
            "documentation_operator": "DOCUMENTATION_OPERATOR",
            "tracking_operator": "TRACKING_OPERATOR",
        }

        # Limpiar roles anteriores
        UserRole.objects.filter(user=user).delete()

        # Asignar nuevos roles
        for kc_role in keycloak_roles:
            django_role_name = role_mapping.get(kc_role)
            if django_role_name:
                try:
                    role = Role.objects.get(name=django_role_name)
                    UserRole.objects.create(user=user, role=role)
                except Role.DoesNotExist:
                    pass

        # Generar JWT tokens de Django
        refresh = RefreshToken.for_user(user)

        return Response({
            "access": str(refresh.access_token),
            "refresh": str(refresh),
            "user": {
                "id": str(user.id),
                "username": user.username,
                "email": user.email,
            }
        })

    except requests.RequestException as e:
        return Response(
            {"error": f"Request error: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )
    except Exception as e:
        return Response(
            {"error": f"Authentication error: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['GET'])
@permission_classes([AllowAny])
def users_me(request):
    """
    Get current authenticated user info
    """
    if not request.user or not request.user.is_authenticated:
        return Response(
            {"error": "Not authenticated"},
            status=status.HTTP_401_UNAUTHORIZED
        )

    user = request.user
    return Response({
        "id": str(user.id),
        "username": user.username,
        "email": user.email,
        "first_name": user.first_name,
        "last_name": user.last_name,
        "department": getattr(user, 'department', 'OPERATIONS'),
        "roles": [
            {
                "id": str(r.role.id),
                "name": r.role.name,
                "permissions": [f"{p.resource}.{p.action}" for p in r.role.permissions.all()],
            }
            for r in user.user_roles.all()
        ],
    })
