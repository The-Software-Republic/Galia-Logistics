"""
OAuth2 Pipeline - Sync Keycloak roles to Django
"""
from core.models import User, Role, UserRole


def sync_keycloak_roles_to_django(backend, user, response, *args, **kwargs):
    """
    Sync roles from Keycloak to Django RBAC system
    """
    if backend.name != "keycloak":
        return

    # Extraer roles de Keycloak (en token claims)
    keycloak_roles = response.get("realm_access", {}).get("roles", [])

    # Mapear roles Keycloak a Django Role objects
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

    # Limpiar roles antiguos del usuario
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

    return {"user": user}
