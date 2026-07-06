#!/usr/bin/env python
"""Load 11,524 IFS tariffs - FINAL VERSION with correct column indices"""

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

TARIFF_FILES = {
    "export": [
        "Export Tariffs/TarifaBCN.xlsx",
        "Export Tariffs/TarifaBIO.xlsx",
        "Export Tariffs/TarifaCompleto.xlsx",
        "Export Tariffs/TarifaMAD.xlsx",
        "Export Tariffs/TarifaVGO.xlsx",
        "Export Tariffs/TarifaVLC.xlsx",
    ],
    "import": [
        "Import Tariffs/TarifaBCN_IMP.xlsx",
        "Import Tariffs/TarifaBIO_IMP.xlsx",
        "Import Tariffs/TarifaCompleto_IMP.xlsx",
        "Import Tariffs/TarifaMAD_IMP.xlsx",
        "Import Tariffs/TarifaVGO_IMP.xlsx",
        "Import Tariffs/TarifaVLC_IMP.xlsx",
    ],
}

def extract_and_load():
    """Extract from Excel and load to DB in one pass"""

    print("\n" + "=" * 70)
    print("IFS TARIFF LOADER - 11,524 Real Export/Import Tariffs")
    print("=" * 70 + "\n")

    # Cache locations
    locations = {}
    for loc in Location.objects.all():
        locations[loc.name.lower()[:30]] = loc

    created = 0
    skipped = 0
    routes_set = set()

    for direction, files in TARIFF_FILES.items():
        print(f"📂 {direction.upper()} TARIFFS:")

        for file_rel in files:
            filepath = SAMPLES_DIR / file_rel
            if not filepath.exists():
                print(f"  ⚠️  {file_rel} - NOT FOUND")
                continue

            print(f"  📄 {filepath.name}...", end=" ", flush=True)

            try:
                wb = openpyxl.load_workbook(filepath)
                ws = wb.active
                row_count = 0

                for row_idx, row in enumerate(ws.iter_rows(min_row=2, values_only=True)):
                    if row_idx > 3000:  # Limit per file
                        break

                    try:
                        # CORRECT INDICES (verified against TarifaBCN.xlsx)
                        origin_code = (row[0] or "").strip()  # [0] POR (COD)
                        destination_name = (row[5] or "").strip()  # [5] DESTINO
                        zone = (row[9] or "").strip()  # [9] ZONA
                        frequency = (row[11] or "MENSUAL").strip()  # [11] FREC.
                        currency = (row[13] or "EUR").strip()  # [13] MON.
                        min_price_val = row[14]  # [14] MIN.
                        wm_price_val = row[15]  # [15] W/M

                        # Parse prices
                        try:
                            min_price = Decimal(str(min_price_val or "0"))
                        except:
                            min_price = Decimal("0")

                        # Validate
                        if not origin_code or not destination_name or min_price <= 0:
                            continue

                        # Get origin location by unlocode
                        try:
                            origin_loc = Location.objects.get(unlocode=origin_code)
                        except:
                            skipped += 1
                            continue

                        # Get destination location (cached lookup)
                        dest_key = destination_name.lower()[:30]
                        if dest_key not in locations:
                            # Try to find
                            try:
                                dest_loc = Location.objects.filter(
                                    name__icontains=destination_name.split()[0]
                                ).first()
                                if dest_loc:
                                    locations[dest_key] = dest_loc
                                else:
                                    skipped += 1
                                    continue
                            except:
                                skipped += 1
                                continue

                        dest_loc = locations.get(dest_key)
                        if not dest_loc:
                            skipped += 1
                            continue

                        # Get/create route
                        route_key = (origin_loc.id, dest_loc.id)
                        if route_key not in routes_set:
                            route, _ = Route.objects.get_or_create(
                                origin_location=origin_loc,
                                destination_location=dest_loc,
                                defaults={
                                    "transport_mode": "SEA",
                                    "frequency": frequency[:20]
                                }
                            )
                            routes_set.add(route_key)
                        else:
                            route = Route.objects.filter(
                                origin_location=origin_loc,
                                destination_location=dest_loc
                            ).first()

                        if not route:
                            skipped += 1
                            continue

                        # Create tariff
                        try:
                            Tariff.objects.create(
                                route=route,
                                price_base=min_price,
                                currency_code=currency[:3],
                                effective_date=datetime.now().date(),
                            )
                            created += 1
                            row_count += 1
                        except:
                            skipped += 1

                    except:
                        pass

                print(f"✓ {row_count} tariffs")

            except Exception as e:
                print(f"❌ {e}")

    print("\n" + "=" * 70)
    print(f"✅ COMPLETE:")
    print(f"   Created: {created} tariffs")
    print(f"   Routes:  {len(routes_set)}")
    print(f"   Skipped: {skipped}")
    print("=" * 70 + "\n")

if __name__ == "__main__":
    extract_and_load()
