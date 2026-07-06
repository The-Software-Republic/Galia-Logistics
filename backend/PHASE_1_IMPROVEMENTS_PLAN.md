# PHASE 1: MEJORAS CRÍTICAS DE RBAC + NOTIFICACIONES + MASTER DATA

## 📋 PLAN INTEGRAL (En Orden de Ejecución)

### BLOQUE 1: KEYCLOAK INTEGRATION (Backend)
**Objetivo:** Usuarios centralizados en Keycloak realm "tsr"

- [ ] 1.1 Implementar OAuth2 con django-oauth-toolkit o social-auth
- [ ] 1.2 Crear realm roles en Keycloak:
  - [ ] import_export_operator
  - [ ] import_export_supervisor
  - [ ] transhipping_operator
  - [ ] transhipping_supervisor
  - [ ] operations_supervisor
  - [ ] pricing_operator
  - [ ] pricing_supervisor
  - [ ] commercial_operator
  - [ ] commercial_zone_manager
  - [ ] commercial_global_manager
  - [ ] finance_operator
  - [ ] finance_supervisor
  - [ ] finance_zone_manager
  - [ ] finance_global_manager
  - [ ] docs_tracking_operator
  - [ ] docs_tracking_supervisor
  - [ ] admin_global
- [ ] 1.3 Crear grupos en Keycloak con roles asignados
- [ ] 1.4 Sync usuarios desde Keycloak → galia_db con roles
- [ ] 1.5 Crear permisos Django basados en roles

### BLOQUE 2: RBAC BACKEND (Models + Permissions)
**Objetivo:** Sistema de permisos robusto por rol y recurso

- [ ] 2.1 Crear modelo Permission (resource + action)
- [ ] 2.2 Crear modelo RolePermission (rol + permission)
- [ ] 2.3 Crear decorador @require_permission("resource.action")
- [ ] 2.4 Crear permission middleware para checks automáticos
- [ ] 2.5 Definir permisos por recurso:
  - [ ] quotation.view, .create, .edit, .delete
  - [ ] booking.view, .create, .edit, .cancel
  - [ ] shipment.view, .create, .track
  - [ ] document.view, .download, .upload
  - [ ] tariff.view, .create, .edit (pricing)
  - [ ] masters.view, .edit (master data)

### BLOQUE 3: NOTIFICATION SYSTEM
**Objetivo:** Sistema real-time de alertas con campana

- [ ] 3.1 Crear modelo Notification (user, type, resource_id, read_at)
- [ ] 3.2 Crear modelo NotificationPreference (user, notification_type, enabled)
- [ ] 3.3 Crear API endpoints:
  - [ ] GET /api/notifications/ (listar)
  - [ ] PATCH /api/notifications/{id}/mark-read
  - [ ] PATCH /api/notifications/mark-all-read
  - [ ] DELETE /api/notifications/{id}
  - [ ] DELETE /api/notifications/clear-all
  - [ ] GET /api/notifications/unread-count
- [ ] 3.4 Trigger notificaciones en eventos:
  - [ ] quotation.created → usuarios en commercial
  - [ ] booking.created → usuarios en operations
  - [ ] shipment.departed → usuarios en tracking
  - [ ] document.ready → usuarios relevantes
- [ ] 3.5 WebSocket para notificaciones real-time (optional para v1)

### BLOQUE 4: MASTER DATA IMPORT
**Objetivo:** Cargar data maestras de referencias

#### 4.1 UN/LOCODES (Locations)
- [ ] Importar CSV de UN/LOCODES → locations
- [ ] Estructura: code, name, country, lat, lon
- [ ] Merge con existing Locations table

#### 4.2 Incoterms
- [ ] Crear modelo Incoterm (code: 2024, name, description)
- [ ] Cargar: EXW, FCA, CPT, CIP, DAP, DPU, DDP, FAS, FOB, CFR, CIF
- [ ] Agregar buyer/seller responsibilities por incoterm

#### 4.3 Monedas (Currencies)
- [ ] Crear modelo Currency (code, name, symbol, active)
- [ ] Crear modelo ExchangeRate (from, to, rate, date, source)
- [ ] APIs:
  - [ ] GET /api/master-data/currencies/
  - [ ] GET /api/master-data/exchange-rates/?from=USD&to=EUR&days=7

#### 4.4 Tipos de Contenedores (Container Types)
- [ ] Crear modelo ContainerType (code, name, capacity_cbm, teu)
- [ ] Cargar: 20HC, 40HC, 40HQ, etc.
- [ ] Agregar weight limits

#### 4.5 Tipos de Empaque (Package Types)
- [ ] Crear modelo PackageType (code, name, volume_factor)
- [ ] Cargar: BOX, PALLET, DRUM, CASE, BUNDLE, etc.

#### 4.6 Tipos de Documentos (Document Types)
- [ ] Crear modelo DocumentType (code, name, template_required)
- [ ] Cargar: INVOICE, PACKING_LIST, CERTIFICATE_OF_ORIGIN, etc.

#### 4.7 Regímenes Aduaneros (Custom Regimes)
- [ ] Crear modelo CustomRegime (code, name, description, complexity)
- [ ] Cargar: IMPORTATION, EXPORTATION, TRANSIT, etc.

#### 4.8 HS Codes
- [ ] Crear modelo HSCode (code, description, category, duty_rate)
- [ ] Carga inicial desde sample
- [ ] Plan de actualización 4x/día (via scheduler)

#### 4.9 Surcharge Catalog
- [ ] Crear modelo Surcharge (code, name, type, amount, currency)
- [ ] Tipos: fuel, congestion, documentation, insurance, customs, etc.
- [ ] Cargar desde ./samples/Tarifas

#### 4.10 Tariff Zones
- [ ] Crear modelo TariffZone (name, iata_code, regions, editable=true)
- [ ] Cargar desde ./samples/Tarifas
- [ ] Permitir edición por pricing usuarios

### BLOQUE 5: FRONTEND STRUCTURE (UI/UX)
**Objetivo:** Navegación clara con tabs y centros especializados

#### 5.1 Menu Principal (Top-level tabs)
```
Operaciones | Comercial | Financiero | Master Data | Documentos | Tracking | Admin
```

#### 5.2 Operaciones Center
```
Tabs: Bookings | Shipments | Documents | Compliance
```

#### 5.3 Comercial Center
```
Tabs: Quotations | Tariffs | Zones | Discounts | Customers
```

#### 5.4 Financiero Center
```
Tabs: Invoicing | Payments | Settlements | Reports | Cost Analysis
```

#### 5.5 Master Data Center (2-level tabs)
```
Level 1: Companies | Locations | Routes | Schedules | Catalogs
Level 2 (within Catalogs):
  - Incoterms | Currencies | Container Types | Package Types
  - Document Types | Custom Regimes | HS Codes | Surcharges | Tariff Zones
```

#### 5.6 Documentos Center
```
Tabs: BL | Invoices | Certificates | Tracking Docs | Templates
```

#### 5.7 Tracking Center
```
Tabs: Events | Status | Blockers | Notifications
```

#### 5.8 Admin Center
```
Tabs: Users (Keycloak) | Roles | Permissions | Audit Log | Settings
```

#### 5.9 Campana de Notificaciones (Top-right)
```
- Icono con contador de no-leídas
- Popup con últimas 10 notificaciones
- Color rojo si hay críticas (documentos vencidos, bloqueadores)
- Cada notificación: avatar + quien lo causó + qué pasó + timestamp
- Botones: marcar como leído, eliminar, click va al recurso
- Bottom: "Ver todas", "Marcar todas como leídas", "Limpiar todo"
```

## 🎯 FASES DE EJECUCIÓN

### Fase 1a: KEYCLOAK + RBAC (Week 1)
- Integración OAuth2 con Keycloak
- Crear roles en realm
- Backend permission system
- ✅ ~2-3 days

### Fase 1b: NOTIFICATION SYSTEM (Week 1-2)
- Modelo + APIs
- Trigger en eventos clave
- Frontend campana básica
- ✅ ~1-2 days

### Fase 1c: MASTER DATA (Week 2-3)
- Importar todas las tablas
- Crear APIs de lectura
- Crear ABM interfaces (admin)
- ✅ ~3-5 days

### Fase 1d: FRONTEND RESTRUCTURE (Week 3-4)
- Rediseñar navegación
- Crear layouts por center
- Implementar tabs
- ✅ ~3-4 days

## 📊 RECURSOS NECESARIOS

**Backend:**
- django-oauth-toolkit (Keycloak OAuth)
- django-celery-beat (Scheduler para HS Codes)
- django-cors-headers (si no existe)

**Frontend:**
- react-tabs (para tabs)
- react-notifications (para campana)
- recharts (ya existe)

**Data:**
- ~/git/Proyecto_DEVOPS_TSR/samples/Tarifas
- UN/LOCODES CSV (descargar o usar db online)

---

**TOTAL ESTIMATED TIME:** ~3-4 weeks
**PRIORITY:** 🔴 ALTO - Critical para operación real
**OWNER:** Sistema Core → todos los otros features dependen de esto
