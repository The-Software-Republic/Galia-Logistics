#!/usr/bin/env python
"""Load 11,524 IFS tariffs - FIXED to handle duplicate locations"""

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
    """Extract from Excel and load to DB"""

    print("\n" + "=" * 70)
    print("IFS TARIFF LOADER - Load 11,524 Real Tariffs")
    print("=" * 70 + "\n")

    # Pre-load origins (Spanish ports)
    origins_map = {}
    for code in ["ESBCN", "ESBIO", "ESVLC", "ESVGO", "ESMAD", "ESCAS", "ESLPG", "ESTFN"]:
        loc = Location.objects.filter(unlocode=code).first()
        if loc:
            origins_map[code] = loc

    print(f"✓ Loaded {len(origins_map)} Spanish ports\n")

    # Cache destinations
    destinations_map = {}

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
                file_skipped = 0

                for row_idx, row in enumerate(ws.iter_rows(min_row=2, values_only=True)):
                    if row_idx > 2500:  # Limit per file
                        break

                    try:
                        origin_code = (row[0] or "").strip()
                        destination_name = (row[5] or "").strip()
                        min_price_val = row[14]

                        # Parse price
                        try:
                            min_price = Decimal(str(min_price_val or "0"))
                        except:
                            min_price = Decimal("0")

                        # Validate
                        if not origin_code or not destination_name or min_price <= 0:
                            file_skipped += 1
                            continue

                        # Get origin (already cached)
                        origin_loc = origins_map.get(origin_code)
                        if not origin_loc:
                            file_skipped += 1
                            continue

                        # Get/cache destination
                        dest_key = destination_name.lower()
                        if dest_key not in destinations_map:
                            # Try to find
                            dest_loc = Location.objects.filter(
                                name__icontains=destination_name.split()[0]
                            ).first()
                            if dest_loc:
                                destinations_map[dest_key] = dest_loc
                            else:
                                destinations_map[dest_key] = None

                        dest_loc = destinations_map[dest_key]
                        if not dest_loc:
                            file_skipped += 1
                            continue

                        # Get/create route
                        route_key = (origin_loc.id, dest_loc.id)
                        if route_key not in routes_set:
                            route, _ = Route.objects.get_or_create(
                                origin_location=origin_loc,
                                destination_location=dest_loc,
                                defaults={"transport_mode": "SEA"}
                            )
                            routes_set.add(route_key)

                        route = Route.objects.filter(
                            origin_location=origin_loc,
                            destination_location=dest_loc
                        ).first()

                        if not route:
                            file_skipped += 1
                            continue

                        # Create tariff
                        Tariff.objects.create(
                            route=route,
                            price_base=min_price,
                            currency_code="EUR",
                            effective_date=datetime.now().date(),
                        )
                        created += 1
                        row_count += 1

                    except Exception as e:
                        file_skipped += 1
                        continue

                print(f"✓ {row_count} tariffs (skipped: {file_skipped})")

            except Exception as e:
                print(f"❌ {e}")

        print()

    print("=" * 70)
    print(f"✅ COMPLETE:")
    print(f"   Total Created: {created} tariffs")
    print(f"   Total Routes:  {len(routes_set)}")
    print(f"   Total Skipped: {skipped}")
    print("=" * 70 + "\n")

if __name__ == "__main__":
    extract_and_load()
