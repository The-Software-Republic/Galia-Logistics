#!/usr/bin/env python
"""Debug tariff loading - find where it's breaking"""

import os
import sys
import django

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "clienthub.settings")
django.setup()

import openpyxl
from pathlib import Path
from decimal import Decimal
from core.models import Location, Tariff, Route
from datetime import datetime

SAMPLES_DIR = Path("/app/samples")
filepath = SAMPLES_DIR / "Export Tariffs/TarifaBCN.xlsx"

print("=" * 70)
print("TARIFF LOADER - DEBUG MODE")
print("=" * 70)

if not filepath.exists():
    print(f"❌ File not found: {filepath}")
    sys.exit(1)

print(f"\n📄 Loading: {filepath}")

# Load Excel
wb = openpyxl.load_workbook(filepath)
ws = wb.active

# Get origins and destinations
print("\n📊 Extracting first 10 rows:")

origins = set()
destinations = set()

for row_idx, row in enumerate(ws.iter_rows(min_row=2, max_row=11, values_only=True)):
    origin_code = (row[0] or "").strip()  # [0] POR (COD)
    destination_name = (row[5] or "").strip()  # [5] DESTINO
    min_price = row[14]  # [14] MIN.

    print(f"\nRow {row_idx + 2}:")
    print(f"  Origin: {origin_code}")
    print(f"  Dest: {destination_name}")
    print(f"  Price: {min_price}")

    origins.add(origin_code)
    destinations.add(destination_name)

    # Try to find locations
    print(f"  Lookup:")

    try:
        origin_loc = Location.objects.get(unlocode=origin_code)
        print(f"    ✓ Origin: {origin_loc.name}")
    except Location.DoesNotExist:
        print(f"    ✗ Origin: NOT FOUND")
        continue

    try:
        # Try exact match first
        dest_loc = Location.objects.get(name__iexact=destination_name)
        print(f"    ✓ Dest (exact): {dest_loc.name}")
    except:
        # Try partial match
        dest_loc = Location.objects.filter(name__icontains=destination_name.split()[0]).first()
        if dest_loc:
            print(f"    ✓ Dest (partial): {dest_loc.name}")
        else:
            print(f"    ✗ Dest: NOT FOUND")
            continue

    # Try to create route
    try:
        route, created = Route.objects.get_or_create(
            origin_location=origin_loc,
            destination_location=dest_loc,
            defaults={"transport_mode": "SEA"}
        )
        print(f"    ✓ Route: {origin_loc.name} → {dest_loc.name} ({'new' if created else 'exists'})")

        # Try to create tariff
        try:
            tariff = Tariff.objects.create(
                route=route,
                price_base=Decimal(str(min_price or "0")),
                currency_code="EUR",
                effective_date=datetime.now().date(),
            )
            print(f"    ✓ Tariff created: €{min_price}")
        except Exception as e:
            print(f"    ✗ Tariff error: {e}")

    except Exception as e:
        print(f"    ✗ Route error: {e}")

print("\n" + "=" * 70)
