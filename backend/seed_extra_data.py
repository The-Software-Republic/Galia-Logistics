#!/usr/bin/env python
"""Increase demo data by 50% for better list visualization"""

import os
import sys
import django

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "clienthub.settings")
django.setup()

from core.models import Party, Booking, Shipment, Location, Tariff, Route, RateConcept, Currency
from datetime import datetime, timedelta
import random
from decimal import Decimal

print("\n" + "=" * 70)
print("SEED EXTRA DATA - Increase by 50%")
print("=" * 70 + "\n")

# ============================================================================
# 1. CREATE 18 MORE SPANISH PARTIES (20 → 38 new)
# ============================================================================

print("📦 Creating 18 additional Spanish parties...")

additional_parties = [
    # More exporters (entity_type="COMPANY")
    ("Frutas Tropicales SA", "ES-FT0012", "Huelva", "COMPANY"),
    ("Vinos Premium Rioja SL", "ES-VP0012", "Logroño", "COMPANY"),
    ("Jamón Ibérico Montanegra", "ES-JI0012", "Jabugo", "COMPANY"),
    ("Confecciones Textiles Barcelona", "ES-CT0012", "Barcelona", "COMPANY"),
    ("Muebles Modernos SL", "ES-MM0012", "Yecla", "COMPANY"),
    ("Electrónica de Precisión SA", "ES-EP0012", "Valencia", "COMPANY"),

    # More importers
    ("Distribuidora Asiática Madrid", "ES-DA0012", "Madrid", "COMPANY"),
    ("Componentes Electrónicos Import", "ES-CE0012", "Barcelona", "COMPANY"),
    ("Materias Primas Químicas SL", "ES-MC0012", "Tarragona", "COMPANY"),
    ("Textiles Orientales SA", "ES-TO0012", "Valencia", "COMPANY"),
    ("Maquinaria Agrícola Import", "ES-MA0012", "Sevilla", "COMPANY"),

    # More carriers
    ("Naviera Baleares Express", "ES-NBE002", "Palma", "COMPANY"),
    ("Atlantic Shipping Lines", "ES-ASL002", "Vigo", "COMPANY"),
    ("Mediterranean Logistics", "ES-ML0012", "Barcelona", "COMPANY"),

    # More agents
    ("Global Trade Solutions", "ES-GTS002", "Madrid", "COMPANY"),
    ("Europa Logistics Network", "ES-ELN002", "Barcelona", "COMPANY"),
    ("Iberia Freight Services", "ES-IFS002", "Valencia", "COMPANY"),
    ("Península Logistics SL", "ES-PL0012", "Sevilla", "COMPANY"),
]

party_count = 0
for name, tax_id, city, entity_type in additional_parties:
    try:
        party, created = Party.objects.get_or_create(
            tax_id=tax_id,
            defaults={
                "name": name,
                "legal_name": name,
                "entity_type": entity_type,
                "country": "ES",
                "city": city,
                "email": f"info@{name.lower().replace(' ', '')}.es",
                "website": f"https://{name.lower().replace(' ', '')}.es",
            }
        )
        if created:
            party_count += 1
    except Exception as e:
        print(f"Error creating party {name}: {e}")
        pass

print(f"✓ {party_count} additional parties created")

# ============================================================================
# 2. CREATE 25 MORE BOOKINGS (35 → 60 total)
# ============================================================================

print("\n📋 Creating 25 additional bookings...")

ifs_carrier = Party.objects.filter(name__icontains="IFS Spain").first()
if not ifs_carrier:
    print("⚠️  IFS Carrier not found, skipping bookings")
else:
    # Get some routes and clients
    routes = list(Route.objects.all()[:10])
    clients = list(Party.objects.all()[:5])

    booking_count = 0
    for i in range(25):
        try:
            if not routes or not clients:
                break
            route = random.choice(routes)
            client = random.choice(clients)

            booking, created = Booking.objects.get_or_create(
                reference=f"BK-EXTRA-{i:04d}",
                defaults={
                    "route": route,
                    "client_party": client,
                    "carrier_party": ifs_carrier,
                    "shipment_date": datetime.now() + timedelta(days=random.randint(1, 30)),
                    "container_count": random.randint(1, 5),
                    "status": random.choice(["confirmed", "in_transit", "delivered"]),
                }
            )
            if created:
                booking_count += 1
        except Exception as e:
            pass

    print(f"✓ {booking_count} additional bookings created")

# ============================================================================
# 3. CREATE 20 MORE SHIPMENTS (25 → 45 total)
# ============================================================================

print("\n📦 Creating 20 additional shipments...")

shipment_count = 0
bookings = Booking.objects.all()[:20]

for booking in bookings:
    try:
        shipment, created = Shipment.objects.get_or_create(
            booking=booking,
            defaults={
                "status": random.choice(["pending", "in_transit", "delivered"]),
                "departure_date": datetime.now(),
                "arrival_date": datetime.now() + timedelta(days=random.randint(7, 45)),
            }
        )
        if created:
            shipment_count += 1
    except Exception as e:
        pass

print(f"✓ {shipment_count} additional shipments created")

# ============================================================================
# 4. CREATE 200 MORE TARIFFS (400 → 600 total)
# ============================================================================

print("\n💰 Creating 200 additional tariffs...")

tariff_count = 0
rate_concept = RateConcept.objects.filter(code="OCEAN_FREIGHT").first()
if not rate_concept:
    rate_concept = RateConcept.objects.first()

currency_eur = Currency.objects.filter(code="EUR").first()

routes = Route.objects.all()[:300]

for route in routes[:200]:
    try:
        tariff, created = Tariff.objects.get_or_create(
            route=route,
            carrier=ifs_carrier,
            defaults={
                "valid_from": datetime.now().date(),
                "valid_to": (datetime.now() + timedelta(days=180)).date(),
                "status": "active",
                "notes": f"Additional demo tariff for {route.origin_location.name} → {route.destination_location.name}"
            }
        )
        if created:
            tariff_count += 1

            # Create tariff line
            from core.models import TariffLine
            TariffLine.objects.get_or_create(
                tariff=tariff,
                rate_concept=rate_concept,
                defaults={
                    "cost": Decimal(str(random.randint(100, 1000))),
                    "sell": Decimal(str(random.randint(150, 1200))),
                    "currency": currency_eur,
                    "calc_method": "wm",
                    "unit": "TEU",
                }
            )
    except Exception as e:
        pass

print(f"✓ {tariff_count} additional tariffs created")

# ============================================================================
# SUMMARY
# ============================================================================

print("\n" + "=" * 70)
print("✅ EXTRA DATA SEEDING COMPLETE")
print("=" * 70)
print(f"Parties: +{party_count} (18 expected)")
print(f"Bookings: +{booking_count} (25 expected)")
print(f"Shipments: +{shipment_count} (20 expected)")
print(f"Tariffs: +{tariff_count} (200 expected)")
print("\n📊 FINAL COUNTS:")
print(f"Total Parties:    {Party.objects.count()}")
print(f"Total Bookings:   {Booking.objects.count()}")
print(f"Total Shipments:  {Shipment.objects.count()}")
print(f"Total Tariffs:    {Tariff.objects.count()}")
print("=" * 70 + "\n")
