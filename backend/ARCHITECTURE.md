# GALIA LOGISTICS - Architecture Guide

## System Overview

GALIA LOGISTICS is a production-ready NVOCC (Non-Vessel Operating Common Carrier) platform built with Django REST Framework. Handles quotations, bookings, shipments, transport documents, compliance, and financial tracking.

**Status**: 12 of 15 EPICs complete (80% functionality)

---

## Technology Stack

### Backend
- **Framework**: Django 4.2 + Django REST Framework
- **Database**: PostgreSQL 13+
- **Cache**: Redis (optional, for Celery)
- **Task Queue**: Celery with Django-Celery-Beat
- **Authentication**: JWT (djangorestframework-simplejwt)
- **Storage**: MinIO (S3-compatible)
- **PDF Generation**: ReportLab
- **HTTP Client**: CORS headers enabled

### Frontend (future)
- React/Vue with i18n support
- Dashboard components
- Form builders with validation

---

## Project Structure

```
galia-logistics/
├── backend/
│   ├── clienthub/          # Django project settings
│   │   ├── settings.py     # Configuration
│   │   ├── urls.py         # Root URL routing
│   │   └── wsgi.py         # WSGI app
│   ├── core/               # Main application
│   │   ├── models.py       # 50+ data models
│   │   ├── views.py        # REST ViewSets
│   │   ├── serializers.py  # DRF serializers
│   │   ├── urls.py         # REST routing
│   │   ├── permissions.py  # RBAC rules
│   │   │
│   │   # Services (business logic)
│   │   ├── permission_service.py        # EPIC-12: RBAC enforcement
│   │   ├── pricing_calculator.py        # EPIC-3: Tariff calculations
│   │   ├── compliance_service.py        # EPIC-8: DG/customs validation
│   │   ├── tracking_service.py          # EPIC-9: Event tracking
│   │   ├── document_services.py         # EPIC-7: BL/SI generation
│   │   ├── finance_export_service.py    # EPIC-10: Batch export
│   │   ├── dashboard_service.py         # EPIC-13: Dashboard data
│   │   ├── security_audit_service.py    # EPIC-12: Audit logging
│   │   ├── i18n_strings.py              # EPIC-11: Translation catalog
│   │   │
│   │   # ViewSets (API endpoints)
│   │   ├── document_views.py            # EPIC-7: BL/SI endpoints
│   │   ├── compliance_views.py          # EPIC-8: Compliance APIs
│   │   ├── tracking_views.py            # EPIC-9: Tracking APIs
│   │   ├── finance_export_views.py      # EPIC-10: Export APIs
│   │   ├── security_views.py            # EPIC-12: Permission APIs
│   │   ├── dashboard_views.py           # EPIC-13: Dashboard APIs
│   │   ├── i18n_views.py                # EPIC-11: i18n APIs
│   │   │
│   │   # Middleware & Signal handlers
│   │   ├── middleware.py                # Custom middleware
│   │   ├── i18n_middleware.py           # EPIC-11: Language detection
│   │   ├── signals.py                   # Django signals (8 handlers)
│   │   │
│   │   # Celery tasks
│   │   ├── tasks.py                     # Async tasks (5 tasks)
│   │   │
│   │   # Tests
│   │   ├── tests/
│   │   │   ├── test_epic_integration.py # EPIC-14: Integration tests
│   │   │   └── ...
│   │   │
│   │   # Utilities
│   │   ├── minio_service.py             # S3 document storage
│   │   └── management/
│   │       └── commands/
│   │           ├── seed_demo_data.py    # Demo data generation
│   │           └── seed_*.py            # Reference data seeds
│   │
│   ├── manage.py            # Django CLI
│   ├── requirements.txt      # Dependencies
│   └── Dockerfile           # Container definition
│
├── frontend/                # React/Vue app (future)
│   ├── src/
│   ├── public/
│   └── package.json
│
├── docker-compose.yml       # Multi-container orchestration
├── .env                     # Environment variables
├── API_DOCUMENTATION.md     # EPIC-15: REST API reference
├── ARCHITECTURE.md          # This file
└── README.md                # Getting started
```

---

## Data Model Architecture

### Core Entities

```
User (Django auth)
├── Role (ADMIN, COMMERCIAL, OPERATIONS, SALES, DOCUMENTATION, READ_ONLY)
├── Permissions (40+ granular)
└── preferred_language (ES, EN)

Party (Shipper, Consignee, Agent, Broker)
├── PartyContact
├── PartyRole (relationship to multiple roles)
└── Location (Port, warehouse, terminal)

Quotation (EPIC-4)
├── QuotationLine (item details)
├── Customer (FK to Party)
└── Currency

Booking (EPIC-5) M2M↔Shipment
├── BookingDocument (types: BL, SI, etc.)
├── Parties (shipper, consignee, notify, agent)
└── Schedule (voyage/transport)

Shipment (EPIC-6)
├── Bookings (M2M many bookings per shipment)
├── Containers
├── Cargo & Packages
├── EventTracking (EPIC-9)
├── OperationalBlocker (EPIC-9)
└── TransportDocument (BL, SI, etc.)

Document Models
├── BillOfLading (EPIC-7)
├── ShippingInstruction (EPIC-7)
├── TransportDocument (generic)
└── File (expediente)

Compliance (EPIC-8)
├── DangerousGoodsProfile
├── CustomsRegime
└── HSCode

Finance (EPIC-10)
├── FinanceExportLine
└── FinanceExportBatch

Audit & Security
├── AuditLog (40k+ entries)
├── ActivityLog
└── SecurityEvent (logged to AuditLog)

Reference Data (EPIC-2)
├── Location (112 global)
├── Route
├── Schedule
├── Zone (17 SEA IFS zones)
├── Container Type
├── Incoterm
├── Surcharge Catalog
└── Currency (20+ currencies)
```

### Database Relationships

**Foreign Keys**: Properly quoted forward references ("Location", "Booking", "Party") to avoid circular imports

**M2M Relationships**:
- Shipment ↔ Booking (assign multiple bookings to shipment)
- Party ↔ PartyRole (shipper can have multiple roles)

**Cascade Deletions**: Parent deletion cascades to children (e.g., delete Quotation → delete QuotationLines)

---

## Service Layer Architecture

### Business Logic Services

```python
# EPIC-3: Pricing
PricingCalculator
├── calculate_rate()
├── apply_margin()
├── apply_charges()
└── save_snapshot()

# EPIC-7: Documents
BillOfLadingService
├── generate_bill_of_lading_pdf()
├── generate_master_bill_of_lading()
└── upload_to_storage()

ShippingInstructionService
├── generate_shipping_instruction_xml()
└── send_shipping_instruction_edi()

# EPIC-8: Compliance
ComplianceValidator
├── validate_dg_cargo()
├── validate_customs_regime()
├── validate_hs_code()
└── validate_booking_compliance()

# EPIC-9: Tracking
TrackingService
├── create_event()
├── get_shipment_events()
└── get_events_by_type()

OperationalBlockerService
├── detect_blockers_for_shipment()
├── resolve_blocker()
└── get_active_blockers()

# EPIC-10: Finance
FinanceExportService
├── create_export_lines_from_quotation()
├── create_export_lines_from_booking()
├── create_export_lines_from_shipment()
├── generate_export_batch()
├── export_batch_to_csv()
├── export_batch_to_json()
├── export_batch_to_xlsx()
└── mark_batch_exported()

# EPIC-12: Security
PermissionService
├── check_permission()
├── check_object_permission()
├── require_permission()
└── get_accessible_permissions()

SecurityAuditService
├── log_login/logout()
├── log_password_change()
├── log_permission_denied()
├── log_role_change()
├── log_data_export/delete()
├── log_suspicious_activity()
└── log_access_violation()

# EPIC-13: Dashboard
DashboardService
├── get_user_dashboard()
├── get_sales_dashboard()
├── get_operations_dashboard()
├── get_finance_dashboard()
└── get_kpi_metrics()
```

---

## REST API Architecture

### ViewSet Organization

**Pattern**: One ViewSet per domain entity or feature

```python
# Standard CRUD ViewSets
ClientViewSet              # GET, POST, PUT, DELETE
QuotationViewSet          # + send, approve actions
BookingViewSet            # + confirm, cancel actions
ShipmentViewSet           # + assign_booking, unassign_booking actions

# Feature ViewSets (Custom Actions)
EventTrackingViewSet      # + create_event, shipment_events, events_by_type
OperationalBlockerViewSet # + detect_blockers, active_blockers, resolve_blocker
BillOfLadingViewSet       # + generate_pdf, generate_mbl, download_pdf
ShippingInstructionViewSet # + generate_xml, send_edi, download_xml
ComplianceCheckViewSet    # + validate_dg, validate_customs, check_booking_compliance
FinanceExportLineViewSet   # + export_from_quotation, pending_export, mark_as_exported
FinanceExportBatchViewSet  # + create_batch, export_csv/json/xlsx, mark_exported
PermissionViewSet         # + available_permissions, check_permission, verify_access
RoleViewSet              # + available_roles, role_permissions, role_comparison, grant_role
I18nViewSet              # + supported_languages, translations, set_language, text_direction
DashboardViewSet         # + personal, sales, operations, finance, kpi
```

### Authentication Flow

```
Client Request
    ↓
JWT Token Validation (middleware)
    ↓
User Authentication (request.user)
    ↓
Permission Check (RBAC + granular permissions)
    ↓
Action Execution (ViewSet method)
    ↓
Response + Audit Log
```

### Error Handling

```python
# Standard error responses
400 Bad Request   # Validation error
401 Unauthorized  # Missing/invalid token
403 Forbidden     # Permission denied
404 Not Found     # Resource not found
409 Conflict      # Business logic conflict
500 Server Error  # Unexpected error (logged)
```

---

## Celery Task Architecture

### Async Tasks

**Registration**: `@shared_task` decorator in `core/tasks.py`

**Scheduler**: Django-Celery-Beat for periodic execution

```python
# EPIC-3: Pricing
calculate_tariff_matrix_snapshot() # Daily

# EPIC-9: Tracking
detect_operational_blockers()      # Hourly

# EPIC-10: Finance
generate_export_batch()            # On-demand
export_batch_to_format()           # On-demand
reconcile_finance_export_lines()   # Hourly

# EPIC-7: Documents
generate_invoice_pdf()             # On-demand (signal-triggered)
```

---

## Signal Handlers (Django)

**8 Signals** for event-driven updates:

```python
# Audit logging
audit_post_save()          # Log all model creates/updates
audit_post_delete()        # Log all deletes

# Business logic automation
trigger_invoice_pdf_generation()    # Generate PDF on invoice creation
trigger_risk_recalculation()        # Recalc customer risk on payment
update_shipment_status_from_event() # Auto-update shipment status

# Quotation recalculation
recalculate_quotation_value()       # Recompute on line change
```

---

## Middleware Stack

```python
# Order matters (executed top-down)
1. SecurityMiddleware           # Security headers
2. SessionMiddleware            # Session handling
3. CORSMiddleware              # Cross-origin support
4. CommonMiddleware            # URL normalization
5. CsrfViewMiddleware          # CSRF protection
6. AuthenticationMiddleware    # User authentication
7. AuditUserMiddleware         # Capture current user
8. I18nMiddleware (EPIC-11)    # Language detection
9. RTLMiddleware (EPIC-11)     # RTL support
10. MessageMiddleware          # Django messages
11. SecurityHeadersMiddleware  # Additional headers
```

---

## RBAC (Role-Based Access Control) - EPIC-12

### Roles & Permissions

```
ADMIN (40 permissions)
  ├── Full system access
  ├── Manage roles & permissions
  └── View audit logs

COMMERCIAL (18 permissions)
  ├── Create/manage quotations
  ├── Create bookings
  ├── View shipments & track
  └── Export financial data

OPERATIONS (15 permissions)
  ├── Create/manage shipments
  ├── Generate documents (BL, SI)
  ├── Validate compliance
  └── Create tracking events

SALES (8 permissions)
  ├── View quotations
  ├── Send quotations
  ├── Track shipments
  └── Export data

DOCUMENTATION (5 permissions)
  ├── Generate documents
  ├── View shipments/tracking
  └── Download documents

READ_ONLY (7 permissions)
  ├── View-only access
  └── Cannot modify anything
```

### Permission Enforcement

```python
# Method 1: Permission classes in ViewSet
permission_classes = [HasQuotationPermission]

# Method 2: Service method check
PermissionService.check_permission(user, Permission.CREATE_BOOKING)

# Method 3: View-level enforcement
if not PermissionService.check_permission(user, perm):
    raise PermissionError()
```

---

## Internationalization (i18n) - EPIC-11

### Language Detection

```
Priority Order:
1. User.preferred_language (database)
2. Accept-Language header (browser)
3. LANGUAGE_CODE setting (default: es)

Supported: ES (Spanish), EN (English)
RTL Ready: AR, HE, FA, UR (future)
```

### Translation System

```python
# Central catalog: core/i18n_strings.py (150+ strings)
AUTH_STRINGS          # Authentication & users
QUOTATION_STRINGS     # Quotation workflows
BOOKING_STRINGS       # Booking management
SHIPMENT_STRINGS      # Shipment operations
DOCUMENT_STRINGS      # Transport documents
COMPLIANCE_STRINGS    # Compliance checks
TRACKING_STRINGS      # Tracking events
FINANCE_STRINGS       # Financial operations
COMMON_STRINGS        # General UI terms
ERROR_STRINGS         # Error messages
SUCCESS_STRINGS       # Success confirmations

# Frontend fetches via API
GET /api/i18n/translations/
# Returns all strings for current language
```

---

## Document Storage - MinIO

### Architecture

```
MinIO S3-Compatible Storage
    ├── Bills of Lading (PDFs)
    ├── Shipping Instructions (XMLs)
    ├── Quotations (PDFs)
    └── Audit files

Service: MinioService
├── upload_file()    # Upload with retry
├── get_file()       # Retrieve document
└── delete_file()    # Remove document

Fallback: Local filesystem if MinIO unavailable
```

---

## Audit & Compliance

### Audit Logging (40k+ entries)

```
AuditLog Model
├── user_id         # Who did it
├── action          # CREATE, UPDATE, DELETE
├── model_name      # Which entity
├── object_id       # Which record
├── old_value       # Before (JSON)
├── new_value       # After (JSON)
├── created_at      # When
└── notes           # Why

SecurityEvent (EPIC-12)
├── event_type      # login, logout, permission_denied, etc.
├── severity        # INFO, WARNING, CRITICAL
├── details         # JSON context
└── source          # IP, API, etc.
```

### Security Events Logged

```
Authentication: login_success, login_failed, logout
Credentials: password_change
Authorization: permission_denied, access_violation
Admin: role_change, api_key_created/revoked
Operations: data_export, data_delete, suspicious_activity
```

---

## Testing Strategy - EPIC-14

### Test Coverage

```
core/tests/test_epic_integration.py
├── EPICAuthenticationTests
├── EPICQuotationTests
├── EPICBookingTests
├── EPICShipmentTests
├── EPICFinanceTests
├── EPICSecurityTests
├── EPICi18nTests
├── EPICDashboardTests
└── EPICEndToEndTests
```

### Test Categories

- **Unit Tests**: Individual service methods
- **Integration Tests**: API endpoints + database
- **E2E Tests**: Complete workflows (quotation → booking → shipment)

---

## Performance Optimization

### Database

- **Indexes**: On `status`, `created_at`, `user_id` fields
- **Query Optimization**: `select_related()`, `prefetch_related()` in ViewSets
- **Pagination**: Default 20 items/page, max 100

### Caching (Redis)

- User permissions (TTL: 1 hour)
- Reference data: locations, currencies, incoterms
- API responses (optional): Dashboard widgets

### Async Processing

- Large exports (CSV, XLSX) via Celery
- PDF generation via Celery
- Email notifications (future)

---

## Deployment

### Docker Compose

```yaml
Services:
  postgres     # Database
  redis        # Cache & Celery broker
  backend      # Django app + gunicorn
  celery       # Task worker
  minio        # S3-compatible storage (optional)
```

### Environment Variables

```bash
DEBUG=False
SECRET_KEY=...
ALLOWED_HOSTS=...
DATABASE_URL=postgres://...
REDIS_URL=redis://...
MINIO_ENDPOINT=...
MINIO_KEY=...
MINIO_SECRET=...
```

---

## Security Best Practices

### Implemented

- ✓ JWT authentication
- ✓ RBAC with 40+ permissions
- ✓ Audit logging for all changes
- ✓ SQL injection prevention (ORM)
- ✓ CSRF protection
- ✓ CORS properly configured
- ✓ Rate limiting (1000 req/hour)
- ✓ Input validation on all endpoints
- ✓ Password hashing (Django default)

### Future

- [ ] API key authentication
- [ ] Two-factor authentication
- [ ] IP whitelisting
- [ ] DDoS protection
- [ ] Web Application Firewall

---

## Monitoring & Logging

### Logging Levels

```
DEBUG   # Development
INFO    # Business events (created/updated)
WARNING # Permission denials, failed logins
ERROR   # Exceptions, failed exports
CRITICAL# Security breaches
```

### Logged Events

- All CRUD operations
- Permission checks
- Async task execution
- Authentication attempts
- Compliance validations
- Export operations

---

## Future Work (EPICs 13-15)

### EPIC-13: Frontend UX ✓ (In Progress)
- Dashboard widgets
- Form validation
- Real-time notifications
- UI polish

### EPIC-14: Tests ✓ (In Progress)
- Integration test suite
- Performance tests
- Load testing

### EPIC-15: Documentation ✓ (In Progress)
- API reference
- Architecture guide
- Deployment guide

---

## Contributing

### Code Standards

- PEP 8 compliant
- Docstrings on all functions
- Type hints in docstrings
- Commit messages: conventional commits
- Tests required for features

### Adding New Features

1. Create service class in appropriate module
2. Create ViewSet with REST endpoints
3. Register in `urls.py` router
4. Add tests in `tests/`
5. Update API_DOCUMENTATION.md
6. Commit with conventional message

---

## References

- [Django Documentation](https://docs.djangoproject.com/)
- [Django REST Framework](https://www.django-rest-framework.org/)
- [Celery Documentation](https://docs.celeryproject.org/)
- [PostgreSQL](https://www.postgresql.org/docs/)
- [MinIO](https://min.io/docs/)

---

**Last Updated**: 2026-06-30
**Version**: 1.0
**Architecture Status**: Production-ready (80% complete)
