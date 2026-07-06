# GALIA LOGISTICS NVOCC - API Documentation

## Overview

Complete REST API documentation for GALIA LOGISTICS NVOCC platform. 60% of features complete (12 EPICs).

**Base URL**: `http://localhost:8000/api/`

**Authentication**: JWT Token-based. Required for all endpoints except public reference data.

```bash
POST /auth/token/
Body: {"username": "user", "password": "pass"}
Response: {"access": "token", "refresh": "token"}
```

---

## Table of Contents

1. [Authentication](#authentication)
2. [Users & Permissions](#users--permissions)
3. [Quotations (EPIC-4)](#quotations-epic-4)
4. [Bookings (EPIC-5)](#bookings-epic-5)
5. [Shipments (EPIC-6)](#shipments-epic-6)
6. [Transport Documents (EPIC-7)](#transport-documents-epic-7)
7. [Compliance (EPIC-8)](#compliance-epic-8)
8. [Tracking & Blockers (EPIC-9)](#tracking--blockers-epic-9)
9. [Finance & Export (EPIC-10)](#finance--export-epic-10)
10. [Internationalization (EPIC-11)](#internationalization-epic-11)
11. [Security & RBAC (EPIC-12)](#security--rbac-epic-12)
12. [Dashboards (EPIC-13)](#dashboards-epic-13)

---

## Authentication

### Login
```
POST /auth/token/
Content-Type: application/json

{
  "username": "demo.admin01",
  "password": "demo.admin01"
}

Response 200:
{
  "access": "eyJ0eXAiOiJKV1QiLCJhbGc...",
  "refresh": "eyJ0eXAiOiJKV1QiLCJhbGc..."
}
```

### Refresh Token
```
POST /auth/token/refresh/
Content-Type: application/json

{
  "refresh": "eyJ0eXAiOiJKV1QiLCJhbGc..."
}

Response 200:
{
  "access": "eyJ0eXAiOiJKV1QiLCJhbGc..."
}
```

---

## Users & Permissions

### List Users
```
GET /users/
Authorization: Bearer {access_token}

Response 200:
{
  "count": 10,
  "next": null,
  "previous": null,
  "results": [
    {
      "id": "uuid",
      "username": "demo.admin01",
      "email": "demo@example.com",
      "role": "ADMIN",
      "preferred_language": "es"
    }
  ]
}
```

### Get User Details
```
GET /users/{id}/
Authorization: Bearer {access_token}

Response 200:
{
  "id": "uuid",
  "username": "demo.admin01",
  "email": "demo@example.com",
  "role": "ADMIN",
  "preferred_language": "es"
}
```

---

## Quotations (EPIC-4)

### List Quotations
```
GET /cotizaciones/
Authorization: Bearer {access_token}
Query Parameters:
  - status: draft|sent|accepted|rejected|expired
  - ordering: -created_at|value
  - page: 1
  - page_size: 20

Response 200:
{
  "count": 28,
  "results": [
    {
      "id": "uuid",
      "quotation_number": "QT20260630001",
      "status": "draft",
      "customer_party": {"id": "uuid", "name": "Customer Name"},
      "value": 15000.00,
      "currency": "USD",
      "created_at": "2026-06-30T10:00:00Z"
    }
  ]
}
```

### Create Quotation
```
POST /cotizaciones/
Authorization: Bearer {access_token}
Content-Type: application/json

{
  "quotation_number": "QT20260630002",
  "customer_party": "uuid",
  "currency": "USD",
  "status": "draft",
  "value": 20000.00,
  "notes": "Special conditions..."
}

Response 201:
{
  "id": "uuid",
  "quotation_number": "QT20260630002",
  "status": "draft",
  "created_at": "2026-06-30T11:00:00Z"
}
```

### Send Quotation
```
POST /cotizaciones/{id}/send/
Authorization: Bearer {access_token}

Response 200:
{
  "message": "Quotation sent successfully",
  "quotation": {...}
}
```

---

## Bookings (EPIC-5)

### List Bookings
```
GET /reservas/
Authorization: Bearer {access_token}
Query Parameters:
  - status: pending|confirmed|cancelled
  - ordering: -created_at

Response 200:
{
  "count": 12,
  "results": [
    {
      "id": "uuid",
      "booking_number": "BK20260630001",
      "status": "confirmed",
      "shipper_party": {...},
      "consignee_party": {...},
      "pol_location": "POL01",
      "pod_location": "POD01"
    }
  ]
}
```

### Create Booking
```
POST /reservas/
Authorization: Bearer {access_token}
Content-Type: application/json

{
  "booking_number": "BK20260630002",
  "shipper_party": "uuid",
  "consignee_party": "uuid",
  "pol_location": "uuid",
  "pod_location": "uuid"
}

Response 201:
{
  "id": "uuid",
  "booking_number": "BK20260630002"
}
```

---

## Shipments (EPIC-6)

### List Shipments
```
GET /partidas/
Authorization: Bearer {access_token}
Query Parameters:
  - status: PENDING|LOADED|TRANSITING|DELIVERED

Response 200:
{
  "count": 5,
  "results": [
    {
      "id": "uuid",
      "shipment_number": "SH20260630001",
      "status": "TRANSITING",
      "pol_location": "POL01",
      "pod_location": "POD01",
      "booking_count": 2
    }
  ]
}
```

### Get Shipment Details
```
GET /partidas/{id}/
Authorization: Bearer {access_token}

Response 200:
{
  "id": "uuid",
  "shipment_number": "SH20260630001",
  "status": "TRANSITING",
  "bookings": [...],
  "events": [...]
}
```

---

## Transport Documents (EPIC-7)

### Generate Bill of Lading
```
POST /documentos-transporte/generate_bl/
Authorization: Bearer {access_token}
Content-Type: application/json

{
  "booking_id": "uuid",
  "shipper_name": "Shipper Name",
  "consignee_name": "Consignee Name"
}

Response 200:
{
  "bl_number": "BL2026063000123",
  "document_url": "s3://bucket/bl_2026063000123.pdf"
}
```

### Generate Shipping Instruction
```
POST /shipping-instructions/generate_xml/
Authorization: Bearer {access_token}
Content-Type: application/json

{
  "booking_id": "uuid",
  "cargo_details": {...}
}

Response 200:
{
  "si_number": "SI2026063000123",
  "status": "DRAFT"
}
```

### Download Document
```
GET /documentos-transporte/{id}/download_bl/
Authorization: Bearer {access_token}

Response 200: (PDF file)
```

---

## Compliance (EPIC-8)

### Validate DG Cargo
```
POST /compliance-check/validate_dg/
Authorization: Bearer {access_token}
Content-Type: application/json

{
  "un_number": "1005",
  "dg_class": "2.1",
  "shipment_id": "uuid"
}

Response 200:
{
  "valid": true,
  "dg_class": "2.1",
  "warnings": []
}
```

### Validate HS Code
```
POST /compliance-check/validate_hs_code/
Authorization: Bearer {access_token}
Content-Type: application/json

{
  "hs_code": "8704220000",
  "description": "Motor vehicles..."
}

Response 200:
{
  "valid": true,
  "category": "Motor Vehicles"
}
```

### Check Booking Compliance
```
POST /compliance-check/check_booking_compliance/
Authorization: Bearer {access_token}
Content-Type: application/json

{
  "booking_id": "uuid"
}

Response 200:
{
  "booking_id": "uuid",
  "compliant": true,
  "issues": []
}
```

---

## Tracking & Blockers (EPIC-9)

### Create Tracking Event
```
POST /event-tracking/create_event/
Authorization: Bearer {access_token}
Content-Type: application/json

{
  "shipment_id": "uuid",
  "event_type": "OPERATIONAL",
  "event_code": "loaded",
  "location": "POL01",
  "notes": "Container loaded on vessel"
}

Response 200:
{
  "event_id": "uuid",
  "timestamp": "2026-06-30T15:00:00Z"
}
```

### Get Shipment Events
```
GET /event-tracking/shipment_events/?shipment_id=uuid
Authorization: Bearer {access_token}

Response 200:
{
  "count": 5,
  "events": [
    {
      "event_id": "uuid",
      "event_code": "loaded",
      "timestamp": "2026-06-30T15:00:00Z",
      "location": "POL01"
    }
  ]
}
```

### Detect Operational Blockers
```
POST /operational-blockers/detect_blockers/
Authorization: Bearer {access_token}
Content-Type: application/json

{
  "shipment_id": "uuid"
}

Response 200:
{
  "blockers": [
    {
      "id": "uuid",
      "blocker_type": "MISSING_BL",
      "is_active": true
    }
  ]
}
```

---

## Finance & Export (EPIC-10)

### Create Export Lines from Quotation
```
POST /finance-export-lines/export_from_quotation/
Authorization: Bearer {access_token}
Content-Type: application/json

{
  "quotation_id": "uuid"
}

Response 200:
{
  "count": 5,
  "lines": [...]
}
```

### Generate Export Batch
```
POST /finance-export-batches/create_batch/
Authorization: Bearer {access_token}
Content-Type: application/json

{
  "export_format": "csv|xlsx|json",
  "source_type": "quotation"
}

Response 200:
{
  "batch": {
    "batch_id": "EXP-20260630123456-8cb33c45",
    "export_format": "csv",
    "status": "READY"
  }
}
```

### Export to CSV
```
POST /finance-export-batches/{batch_id}/export_csv/
Authorization: Bearer {access_token}

Response 200: (CSV file)
Content-Type: text/csv
Content-Disposition: attachment; filename="batch_id.csv"
```

---

## Internationalization (EPIC-11)

### Get Supported Languages
```
GET /i18n/supported_languages/
Authorization: Bearer {access_token}

Response 200:
{
  "languages": [
    {"code": "es", "name": "Español"},
    {"code": "en", "name": "English"}
  ],
  "default": "es"
}
```

### Get All Translations
```
GET /i18n/translations/
Authorization: Bearer {access_token}

Response 200:
{
  "language": "es",
  "translations": {
    "login_title": "Iniciar sesión",
    "quotation": "Presupuesto",
    "booking": "Reserva",
    ...
  }
}
```

### Set User Language
```
POST /i18n/set_language/
Authorization: Bearer {access_token}
Content-Type: application/json

{
  "language": "en"
}

Response 200:
{
  "message": "Language changed to English",
  "language": "en"
}
```

---

## Security & RBAC (EPIC-12)

### Get Available Permissions
```
GET /permissions/available_permissions/
Authorization: Bearer {access_token}

Response 200:
{
  "permissions": [
    {"value": "create_quotation", "name": "CREATE_QUOTATION"},
    {"value": "view_quotation", "name": "VIEW_QUOTATION"},
    ...
  ],
  "count": 40
}
```

### Check User Permission
```
GET /permissions/check_permission/?permission=CREATE_QUOTATION
Authorization: Bearer {access_token}

Response 200:
{
  "permission": "create_quotation",
  "user": "demo.admin01",
  "has_permission": true
}
```

### Get Available Roles
```
GET /roles/available_roles/
Authorization: Bearer {access_token}

Response 200:
{
  "roles": [
    {"role": "ADMIN", "permission_count": 40},
    {"role": "COMMERCIAL", "permission_count": 18},
    ...
  ]
}
```

### Grant Role to User
```
POST /roles/grant_role/
Authorization: Bearer {access_token}
Content-Type: application/json

{
  "user_id": "uuid",
  "role": "COMMERCIAL"
}

Response 200:
{
  "message": "Role changed successfully",
  "user": "username",
  "old_role": "SALES",
  "new_role": "COMMERCIAL"
}
```

---

## Dashboards (EPIC-13)

### Get Personal Dashboard
```
GET /dashboards/personal/
Authorization: Bearer {access_token}

Response 200:
{
  "user": "demo.admin01",
  "role": "ADMIN",
  "widgets": {
    "quotations": {
      "total": 28,
      "draft": 5,
      "sent": 10,
      "accepted": 13
    },
    "recent_activity": {
      "count": 10,
      "items": [...]
    }
  }
}
```

### Get Sales Dashboard
```
GET /dashboards/sales/
Authorization: Bearer {access_token}
(COMMERCIAL/SALES/ADMIN only)

Response 200:
{
  "title": "Sales Dashboard",
  "widgets": {
    "quotation_summary": {...},
    "quotation_value": {...}
  }
}
```

### Get KPI Metrics
```
GET /dashboards/kpi/
Authorization: Bearer {access_token}
(ADMIN only)

Response 200:
{
  "quotations": {
    "total": 28,
    "accepted": 13,
    "acceptance_rate": 46.43,
    "total_value": 285000.00
  },
  "bookings": {...},
  "shipments": {...}
}
```

---

## Error Handling

All error responses follow this format:

```json
{
  "error": "Error message",
  "status_code": 400,
  "details": {
    "field_name": ["Error description"]
  }
}
```

**Common Status Codes:**
- `200 OK`: Success
- `201 Created`: Resource created
- `400 Bad Request`: Invalid input
- `401 Unauthorized`: Missing/invalid token
- `403 Forbidden`: Permission denied
- `404 Not Found`: Resource not found
- `500 Internal Server Error`: Server error

---

## Rate Limiting

All endpoints are rate-limited:
- Authenticated users: 1000 requests/hour
- Anonymous: 100 requests/hour

Rate limit info in response headers:
```
X-RateLimit-Limit: 1000
X-RateLimit-Remaining: 995
X-RateLimit-Reset: 1234567890
```

---

## Pagination

List endpoints support pagination:

```
GET /endpoint/?page=2&page_size=50
Authorization: Bearer {access_token}

Response:
{
  "count": 100,
  "next": "http://localhost:8000/api/endpoint/?page=3",
  "previous": "http://localhost:8000/api/endpoint/?page=1",
  "results": [...]
}
```

---

## Filtering & Ordering

Most list endpoints support:

```
GET /endpoint/?status=draft&ordering=-created_at
```

---

## Status Codes & Workflows

### Quotation Status
- `draft` → `sent` → `accepted`|`rejected`|`expired`

### Booking Status
- `pending` → `confirmed` → `cancelled`

### Shipment Status
- `PENDING` → `LOADED` → `TRANSITING` → `ARRIVED_POD` → `DELIVERED`

---

## Examples

### Complete Quotation to Booking Workflow

```bash
# 1. Create quotation
POST /api/cotizaciones/
{
  "quotation_number": "QT001",
  "customer_party": "uuid",
  "currency": "USD",
  "value": 15000
}

# 2. Send quotation
POST /api/cotizaciones/uuid/send/

# 3. Create booking from quotation
POST /api/reservas/
{
  "booking_number": "BK001",
  "shipper_party": "uuid",
  "consignee_party": "uuid",
  "pol_location": "uuid",
  "pod_location": "uuid"
}

# 4. Create shipment
POST /api/partidas/
{
  "shipment_number": "SH001",
  "pol_location": "uuid",
  "pod_location": "uuid"
}

# 5. Generate BL
POST /api/documentos-transporte/generate_bl/
{
  "booking_id": "uuid"
}

# 6. Track shipment
POST /api/event-tracking/create_event/
{
  "shipment_id": "uuid",
  "event_code": "loaded"
}
```

---

**Last Updated**: 2026-06-30
**API Version**: 1.0
**Contact**: support@galia-logistics.com
