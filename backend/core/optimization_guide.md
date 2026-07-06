# Query Optimization Guide - Galia Logistics

## Completed ✅

### 1. PartyListSerializer (N+1 Fixed)
- **Issue:** PartySerializer con 6 SerializerMethodField causaba 294+ queries para 49 parties
- **Fix:** PartyListSerializer sin computed fields para list views
- **Status:** ✅ DONE

### 2. PAGE_SIZE Increase
- **Issue:** Paginación limitada a 25 items
- **Fix:** Aumentado a 100 en REST_FRAMEWORK settings
- **Status:** ✅ DONE

---

## Pending Optimizations

### 1. Dashboard - Revenue Summary
**Current issue:** Multiple LEFT JOINs en invoice aggregations

**Recomendación:**
```python
# MALO (causa múltiples queries)
for invoice in Invoice.objects.all():
    revenue += invoice.total
    
# BUENO (1 query)
from django.db.models import Sum
revenue = Invoice.objects.aggregate(
    total=Sum('total')
)['total']
```

**Archivo:** `backend/core/views.py` - DashboardViewSet (crear si no existe)

### 2. Shipment Tracking - Location Joins
**Current issue:** Cada shipment requiere queries para origin_location, destination_location

**Recomendación:**
```python
# MALO
shipments = Shipment.objects.all()
for shipment in shipments:
    origin = shipment.booking.route.origin_location.name

# BUENO (1 query con prefetch_related)
shipments = Shipment.objects.prefetch_related(
    'booking__route__origin_location',
    'booking__route__destination_location'
).all()
```

**Archivo:** `backend/core/views.py` - ShipmentViewSet.get_queryset()

### 3. Tariff List - Route + Carrier Joins
**Recomendación:**
```python
class TariffViewSet(viewsets.ModelViewSet):
    def get_queryset(self):
        return Tariff.objects.select_related(
            'route__origin_location',
            'route__destination_location', 
            'carrier',
            'currency'
        ).prefetch_related(
            'tariffline_set'
        )
```

### 4. Party Contacts - Denormalized Count
**Issue:** ContactCount computed field causes extra queries

**Recomendación:** Use Django annotations
```python
from django.db.models import Count

parties = Party.objects.annotate(
    contact_count=Count('contacts')
)
```

---

## Testing Queries

### Enable Query Logging
```python
# settings.py
LOGGING = {
    'handlers': {
        'django_db': {
            'level': 'DEBUG',
            'class': 'logging.StreamHandler',
        },
    },
    'loggers': {
        'django.db.backends': {
            'handlers': ['django_db'],
            'level': 'DEBUG',
        },
    },
}
```

### Count Queries in Tests
```python
from django.test.utils import CaptureQueriesContext
from django.db import connection

with CaptureQueriesContext(connection) as ctx:
    response = self.client.get('/api/parties/')
    print(f"Queries: {len(ctx)}")
```

### Django Debug Toolbar (Development only)
```bash
pip install django-debug-toolbar
# Add to INSTALLED_APPS, MIDDLEWARE, urls.py
```

---

## Checklist

- [ ] PartyViewSet: Already optimized with PartyListSerializer ✅
- [ ] ShipmentViewSet: Add select_related for locations
- [ ] TariffViewSet: Add select_related for relationships
- [ ] DashboardViewSet: Aggregate queries instead of looping
- [ ] InvoiceViewSet: Use aggregate(Sum) for totals
- [ ] BookingViewSet: Prefetch related objects

---

## Impact

Esperado:
- Reducción de 80-90% en queries para list endpoints
- Dashboard load time: 5-10 segundos → <1 segundo
- API response time: 500ms → 50ms

Status: **IN PROGRESS** - Varias optimizaciones already done, más por implementar
