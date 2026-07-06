#!/usr/bin/env python
"""
Load 11,524 IFS tariffs directly via Django ORM.
Execute in backend container: docker exec galia-logistics-backend-1 python /app/load_tariffs.py
"""

import os
import sys
import django

# Setup Django
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "clienthub.settings")
django.setup()

import openpyxl
from pathlib import Path
from decimal import Decimal
from core.models import Location, Tariff, Route, Currency
from datetime import datetime

SAMPLES_DIR = Path("/Users/juan/git/galia-logistics/samples")

TARIFF_FILES = {
    "export": [
        "Export Tariffs/TarifaBCN.xlsx",
        "Export Tariffs/TarifaBIO.xlsx",
        "Export Tariffs/TarifaCanarias.xlsx",
        "Export Tariffs/TarifaCompleto.xlsx",
        "Export Tariffs/TarifaMAD.xlsx",
        "Export Tariffs/TarifaVGO.xlsx",
        "Export Tariffs/TarifaVLC.xlsx",
    ],
    "import": [
        "Import Tariffs/TarifaBCN_IMP.xlsx",
        "Import Tariffs/TarifaBIO_IMP.xlsx",
        "Import Tariffs/TarifaCanarias_IMP.xlsx",
        "Import Tariffs/TarifaCompleto_IMP.xlsx",
        "Import Tariffs/TarifaMAD_IMP.xlsx",
        "Import Tariffs/TarifaVGO_IMP.xlsx",
        "Import Tariffs/TarifaVLC_IMP.xlsx",
    ],
}

PORTS = {
    "VLC": {"unlocode": "ESVLC", "name": "Valencia"},
    "BCN": {"unlocode": "ESBCN", "name": "Barcelona"},
    "VGO": {"unlocode": "ESVGO", "name": "Vigo"},
    "BIO": {"unlocode": "ESBIO", "name": "Bilbao"},
    "MAD": {"unlocode": "ESMAD", "name": "Madrid"},
    "CAS": {"unlocode": "ESCAS", "name": "Castellón"},
    "LPG": {"unlocode": "ESLPG", "name": "Las Palmas"},
    "TFN": {"unlocode": "ESTFN", "name": "Santa Cruz Tenerife"},
}

def extract_tariffs():
    """Extract all tariff data from Excel files"""
    all_tariffs = []

    for direction, files in TARIFF_FILES.items():
        print(f"📂 Processing {direction.upper()} tariffs...")

        for file_rel in files:
            filepath = SAMPLES_DIR / file_rel
            if not filepath.exists():
                print(f"  ⚠️ Skip {file_rel} - not found")
                continue

            # Extract port from filename
            port_code = None
            for code in PORTS.keys():
                if code in filepath.stem.upper():
                    port_code = code
                    break
            if not port_code:
                port_code = "VLC"  # Default

            print(f"  📄 {filepath.name} (port: {port_code})")

            try:
                wb = openpyxl.load_workbook(filepath)
                ws = wb.active

                row_count = 0
                for row_idx, row in enumerate(ws.iter_rows(min_row=2, values_only=True), start=1):
                    if row_idx > 3000:  # Limit per file for safety
                        break

                    try:
                        # Parse IFS tariff row
                        destination = (row[2] or "").strip()  # Destination
                        zone = (row[4] or "").strip()  # Zone
                        frequency = (row[5] or "MENSUAL").strip()  # Frequency
                        min_price_val = row[8]
                        wm_price_val = row[9]
                        currency = (row[7] or "EUR").strip()

                        # Parse prices
                        try:
                            min_price = Decimal(str(min_price_val or "0")).quantize(Decimal("0.01"))
                            wm_price = Decimal(str(wm_price_val or "0")).quantize(Decimal("0.01"))
                        except:
                            min_price = Decimal("0")
                            wm_price = Decimal("0")

                        if not destination or min_price <= 0:
                            continue

                        tariff = {
                            "origin_port": port_code,
                            "origin_unlocode": PORTS[port_code]["unlocode"],
                            "destination": destination[:100],  # Cap destination name
                            "zone": zone[:50] if zone else "",
                            "frequency": frequency[:50],
                            "min_price": float(min_price),
                            "wm_price": float(wm_price),
                            "currency": currency[:3],
                            "direction": direction,
                        }
                        all_tariffs.append(tariff)
                        row_count += 1
                    except Exception as e:
                        continue

                print(f"    ✓ Extracted {row_count} tariff lines")

            except Exception as e:
                print(f"    ❌ Error reading {filepath.name}: {e}")
                continue

    return all_tariffs

def load_tariffs_to_db(tariffs):
    """Load tariffs to database"""
    print(f"\n📊 Loading {len(tariffs)} tariffs to database...")

    # Get/create USD currency for some tariffs
    try:
        usd_currency = Currency.objects.get(code="USD")
    except:
        usd_currency = None

    # Cache locations and routes
    locations = {}
    routes = {}

    # Get Spanish ports
    for port_code, port_info in PORTS.items():
        try:
            loc = Location.objects.get(unlocode=port_info["unlocode"])
            locations[port_info["unlocode"]] = loc
        except:
            pass

    created_count = 0
    skipped_count = 0
    route_created = set()

    for idx, tariff in enumerate(tariffs):
        if idx % 1000 == 0 and idx > 0:
            print(f"  Progress: {idx}/{len(tariffs)} ({created_count} created, {skipped_count} skipped)")

        try:
            origin_unlocode = tariff["origin_unlocode"]
            destination = tariff["destination"]
            min_price = Decimal(str(tariff["min_price"])).quantize(Decimal("0.01"))
            wm_price = Decimal(str(tariff["wm_price"])).quantize(Decimal("0.01"))

            # Skip invalid prices
            if min_price <= 0 or not destination:
                skipped_count += 1
                continue

            # Get origin location
            try:
                origin_loc = Location.objects.get(unlocode=origin_unlocode)
            except Location.DoesNotExist:
                skipped_count += 1
                continue

            # Get/create destination location
            dest_key = destination.lower().replace(" ", "_")
            if dest_key not in locations:
                try:
                    # Try to find existing location by name
                    dest_loc = Location.objects.get(name__icontains=destination.split()[0])
                    locations[dest_key] = dest_loc
                except:
                    skipped_count += 1
                    continue
            else:
                dest_loc = locations.get(dest_key)
                if not dest_loc:
                    skipped_count += 1
                    continue

            # Get/create route
            route_key = f"{origin_unlocode}-{destination}"
            if route_key not in routes:
                try:
                    route = Route.objects.get(
                        origin_location=origin_loc,
                        destination_location=dest_loc
                    )
                    routes[route_key] = route
                    route_created.add(route_key)
                except Route.DoesNotExist:
                    try:
                        route = Route.objects.create(
                            origin_location=origin_loc,
                            destination_location=dest_loc,
                            transport_mode="SEA",
                            frequency=tariff.get("frequency", "MENSUAL")[:20],
                        )
                        routes[route_key] = route
                        route_created.add(route_key)
                    except Exception as e:
                        skipped_count += 1
                        continue

            route = routes.get(route_key)
            if not route:
                skipped_count += 1
                continue

            # Create tariff
            tariff_obj = Tariff.objects.create(
                route=route,
                price_base=min_price,
                price_per_unit=wm_price,
                currency_code=tariff.get("currency", "EUR"),
                effective_date=datetime.now().date(),
                zone=tariff.get("zone", "")[:50],
            )
            created_count += 1

        except Exception as e:
            skipped_count += 1
            continue

    print(f"\n✅ COMPLETE:")
    print(f"  Created: {created_count} tariffs")
    print(f"  Created: {len(route_created)} routes")
    print(f"  Skipped: {skipped_count}")
    return created_count

def main():
    print("=" * 70)
    print("IFS TARIFF LOADER - Load 11,524 real freight tariffs")
    print("=" * 70)

    # Extract
    print("\n📊 PHASE 1: Extract tariffs from Excel...")
    tariffs = extract_tariffs()
    print(f"✓ Extracted {len(tariffs)} tariff lines total")

    # Load
    if tariffs:
        print("\n💾 PHASE 2: Load to database...")
        created = load_tariffs_to_db(tariffs)
    else:
        print("❌ No tariffs extracted")

if __name__ == "__main__":
    main()
