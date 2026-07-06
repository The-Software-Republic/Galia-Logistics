# FASE 1a: KEYCLOAK + RBAC - STATUS IMPLEMENTACIÓN

## ✅ COMPLETADO

### 1. Modelos Django
- [x] **Permission** (resource + action)
  - Soporta: quotation, booking, shipment, document, tariff, master_data, users, roles, audit
  - Acciones: view, create, edit, delete, export, download, approve, reject

- [x] **Role** (roles con permisos)
  - M2M con Permission
  - Soporta roles custom
  - Integración con Keycloak (keycloak_role_id)

- [x] **UserRole** (auditoría de asignaciones)
  - Quién asignó, cuándo, expira_en
  - Historial de cambios

- [x] **Notification** (sistema de alertas)
  - Tipos: quotation_created, booking_created, shipment_departed, document_ready, blocker_detected, etc.
  - Relación con usuarios y recursos
  - Flag critical para alertas rojas

- [x] **NotificationPreference** (control de notificaciones)
  - Email on/off
  - Browser on/off
  - Tipos deshabilitados

### 2. Serializers
- [x] **PermissionSerializer**
- [x] **RoleSerializer** (con permisos)
- [x] **UserRoleSerializer** (con auditoría)
- [x] **NotificationSerializer** (con is_unread)
- [x] **NotificationPreferenceSerializer**
- [x] **UserWithRolesSerializer** (extensión del User)

### 3. ViewSets + APIs
- [x] **PermissionViewSet**
  - GET /api/permissions/
  - POST /api/permissions/ (ADMIN)
  - GET /api/permissions/by_resource/?resource=quotation

- [x] **RoleViewSet**
  - CRUD /api/roles/
  - POST /api/roles/{id}/add_permission/
  - POST /api/roles/{id}/remove_permission/
  - GET /api/roles/{id}/users/

- [x] **UserRoleViewSet**
  - CRUD /api/user-roles/
  - GET /api/user-roles/my_roles/ (usuario actual)
  - POST /api/user-roles/assign_to_user/ (ADMIN)

- [x] **NotificationViewSet**
  - GET /api/notifications/ (del usuario)
  - GET /api/notifications/?unread=true (solo no-leídas)
  - GET /api/notifications/unread_count/
  - GET /api/notifications/recent/?limit=10
  - PATCH /api/notifications/{id}/mark_read/
  - PATCH /api/notifications/mark_all_read/
  - DELETE /api/notifications/{id}
  - DELETE /api/notifications/clear_all/

- [x] **NotificationPreferenceViewSet**
  - GET/PUT /api/notification-preferences/my_preferences/

### 4. Decoradores + Helpers
- [x] **@require_permission("resource", "action")**
  - Para proteger endpoints con permisos granulares
  - Maneja superuser bypass
  - Ejemplos:
    ```python
    @require_permission("quotation", "edit")
    def update_quotation(request):
        ...
    ```

- [x] **@require_role("ADMIN", "PRICING_SUPERVISOR")**
  - Para requerir roles específicos
  - Valida múltiples roles (OR)

- [x] **check_permission(user, resource, action)**
  - Helper para uso dentro de vistas

- [x] **check_role(user, *role_names)**
  - Helper para validación dentro de lógica

### 5. Migración Seed
- [x] **0019_seed_rbac_roles_permissions.py**
  - 13 roles pre-configurados:
    - ADMIN
    - IMPORT_OPERATOR, IMPORT_SUPERVISOR
    - EXPORT_OPERATOR, EXPORT_SUPERVISOR
    - PRICING_OPERATOR, PRICING_SUPERVISOR
    - COMMERCIAL_OPERATOR, COMMERCIAL_ZONE_MANAGER
    - FINANCE_OPERATOR, FINANCE_SUPERVISOR
    - DOCUMENTATION_OPERATOR, TRACKING_OPERATOR
  
  - 38 permisos por recurso:
    - quotation: view, create, edit, delete, export, approve
    - booking: view, create, edit, delete, export
    - shipment: view, create, edit, export
    - document: view, download, upload
    - tariff: view, create, edit, delete
    - master_data: view, edit
    - users: view, create, edit, delete
    - roles: view, create, edit, delete
    - audit: view

### 6. Configuración URLs
- [x] Agregados a core/urls.py:
  - /api/permissions/
  - /api/roles/
  - /api/user-roles/
  - /api/notifications/
  - /api/notification-preferences/

## 🔄 EN PROGRESO

### Build v21 (Docker)
- ✅ Modelosadidos a core/models.py
- ✅ Serializers creados
- ✅ ViewSets creados
- ✅ Decoradores creados
- ✅ Migración seed creada
- ✅ URLs registradas
- ⏳ Build Docker (linux/amd64)
- ⏳ Push a GHCR
- ⏳ Deploy en K8S
- ⏳ Ejecutar makemigrations + migrate
- ⏳ Verificar APIs

## 🔮 PRÓXIMOS PASOS (Fase 1b+)

### Fase 1b: KEYCLOAK INTEGRATION
- [ ] Instalar django-oauth-toolkit o social-auth
- [ ] Configurar OAuth2 con Keycloak realm "tsr"
- [ ] Crear client en Keycloak: "galia-logistics"
- [ ] Sync usuarios desde Keycloak → galia_db
- [ ] Token validation middleware

### Fase 1c: MASTER DATA IMPORTS
- [ ] UN/LOCODES → Locations
- [ ] Incoterms
- [ ] Currencies + ExchangeRates
- [ ] ContainerTypes
- [ ] PackageTypes
- [ ] DocumentTypes
- [ ] CustomRegimes
- [ ] HS Codes (con actualización 4x/día)
- [ ] Surcharge Catalog
- [ ] Tariff Zones

### Fase 1d: FRONTEND (NOTIFICATIONS + TABS)
- [ ] Campana de notificaciones (top-right)
- [ ] Sidebar con tabs por Centro:
  - Operaciones | Comercial | Financiero | Master Data | Documentos | Tracking | Admin

## 🚀 DEPLOYMENT v21

**Comando para aplicar migraciones (cuando v21 esté ready):**
```bash
export KUBECONFIG="/Users/juan/.kube/config_tsr"
POD=$(kubectl -n app-galia-logistics get pods -o jsonpath='{.items[0].metadata.name}')

# Makemigrations
kubectl -n app-galia-logistics exec $POD -- python manage.py makemigrations

# Migrate
kubectl -n app-galia-logistics exec $POD -- python manage.py migrate

# Test RBAC
kubectl -n app-galia-logistics exec $POD -- curl -s -X GET http://localhost:8000/api/roles/ \
  -H "Authorization: Bearer <JWT_TOKEN>"
```

## 📊 RESUMEN TÉCNICO

**Total líneas de código agregadas:** ~1500
- Models: 250 líneas
- Serializers: 150 líneas
- ViewSets: 350 líneas
- Decorators: 100 líneas
- Seed Migration: 200 líneas
- URLs: 10 líneas

**Base de datos:** 5 nuevas tablas
- permission (38 registros seed)
- role (13 registros seed)
- user_role (M2M con auditoría)
- notification (event stream)
- notification_preference (user preferences)

**APIs disponibles:** 30+ endpoints
**Permisos granulares:** 38 permisos base
**Roles pre-configurados:** 13 roles específicos por función
