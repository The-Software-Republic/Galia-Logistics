from __future__ import annotations

from datetime import date, timedelta

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand, CommandError
from rest_framework.test import APIClient

from core.models import Party, RateConcept, Route, Tariff, TariffLine
from core.models import Currency


BASE = date(2026, 1, 1)
WINDOW_DAYS = 60


def pick_concept(candidates, fallback):
    for item in candidates:
        if item:
            return item
    return fallback


def party_in_country(country: str):
    return Party.objects.filter(country=country).order_by("name").first()


def family_branches(party: Party):
    if not party:
        return []
    return list(party.branch_parties.order_by("name"))


class Command(BaseCommand):
    help = "Seed 50 coherent tariffs via the API for the Valencia route matrix."

    def handle(self, *args, **options):
        user = get_user_model().objects.filter(is_superuser=True).first() or get_user_model().objects.first()
        if not user:
            raise CommandError("No user available for API auth")

        routes = list(Route.objects.filter(is_active=True).select_related("origin_location", "destination_location").order_by("mode", "operation_direction", "id"))
        if not routes:
            raise CommandError("No active routes available")

        api = APIClient()
        api.force_authenticate(user=user)

        TariffLine.objects.all().delete()
        Tariff.objects.all().delete()

        concepts = list(RateConcept.objects.filter(is_active=True).order_by("code"))
        fallback = concepts[0] if concepts else None
        if not fallback:
            raise CommandError("No rate concepts available")
        currency = Currency.objects.filter(code="EUR").first() or Currency.objects.order_by("code").first()

        origin_concept = pick_concept([c for c in concepts if "origin" in c.code or "origin" in c.name.lower()], fallback)
        freight_concept = pick_concept([c for c in concepts if "freight" in c.code or "freight" in c.name.lower()], fallback)
        destination_concept = pick_concept([c for c in concepts if "destination" in c.code or "destination" in c.name.lower()], fallback)
        docs_concept = pick_concept([c for c in concepts if "bl" in c.code or "document" in c.name.lower()], fallback)
        discount_concept = pick_concept([c for c in concepts if "demo" in c.code], fallback)
        surcharge_concept = pick_concept([c for c in concepts if "baf" in c.code or "surcharge" in c.name.lower()], fallback)

        mode_carriers = {
            "SEA": Party.objects.filter(roles__code__in=["ocean_carrier", "shipping_company", "feeder", "carrier"]).distinct().order_by("name"),
            "AIR": Party.objects.filter(roles__code__in=["air_cargo_carrier", "airline", "carrier"]).distinct().order_by("name"),
            "RAIL": Party.objects.filter(roles__code__in=["rail_operator", "carrier"]).distinct().order_by("name"),
            "ROAD": Party.objects.filter(roles__code__in=["road_carrier", "trucker", "carrier"]).distinct().order_by("name"),
        }
        cabotage_carriers = Party.objects.filter(roles__code__in=["feeder", "cabotage", "shipping_company", "carrier"]).distinct().order_by("name")

        created = 0
        route_buckets = routes[:10]
        if len(route_buckets) < 10:
            raise CommandError("Need 10 active routes for the Valencia tariff matrix")

        for route_index, route in enumerate(route_buckets):
            carrier_pool = cabotage_carriers if (route.mode == "SEA" and route.transport == "CABOTAGE_FERRY") else mode_carriers.get(route.mode) or Party.objects.none()
            carriers = list(carrier_pool)
            if not carriers:
                carriers = list(Party.objects.filter(roles__code__in=["carrier"]).distinct().order_by("name"))
            if not carriers:
                raise CommandError(f"No carrier parties available for mode {route.mode}")

            if route.operation_direction == Route.Direction.EXPORT:
                customer_base = party_in_country(route.origin_country)
            elif route.operation_direction == Route.Direction.IMPORT:
                customer_base = party_in_country(route.destination_country)
            else:
                customer_base = party_in_country(route.origin_country) or party_in_country(route.destination_country)

            selected_parties = family_branches(customer_base)[:2] if customer_base else []
            if route_index < 2:
                scope_mode = "general"
            elif route_index < 5:
                scope_mode = "parent_only"
            else:
                scope_mode = "selected_branches"

            for period in range(5):
                valid_from = BASE + timedelta(days=60 * period)
                valid_to = valid_from + timedelta(days=59)
                tariff_payload = {
                    "name": f"{route.mode}-{route.operation_direction}-{route_index + 1}-{period + 1}",
                    "trade_lane": str(route.id),
                    "carrier": str(carriers[(route_index + period) % len(carriers)].id),
                    "currency": currency.code if currency else "EUR",
                    "customer_party": str(customer_base.id) if customer_base else None,
                    "scope_mode": scope_mode,
                    "valid_from": valid_from.isoformat(),
                    "valid_to": valid_to.isoformat(),
                    "status": "active" if valid_from <= date.today() <= valid_to else ("draft" if valid_from > date.today() else "expired"),
                    "is_active": True,
                    "notes": f"Seed tariff for {route.mode} {route.operation_direction} on {route}.",
                    "applicable_parties": [str(p.id) for p in selected_parties],
                    "lines": [
                        {
                            "rate_concept": str(origin_concept.id),
                            "unit": "fixed",
                            "calc_method": "fixed",
                            "cost": "35.00",
                            "sell": "55.00",
                            "currency": None,
                            "minimum_amount": "35.00",
                            "included": False,
                            "applies_to": "ORIGIN",
                            "notes": "Origin charge",
                            "is_active": True,
                        },
                        {
                            "rate_concept": str(freight_concept.id),
                            "unit": "wm" if route.mode in {"SEA", "RAIL"} else "fixed",
                            "calc_method": "wm" if route.mode in {"SEA", "RAIL"} else "fixed",
                            "cost": "150.00" if route.mode == "SEA" else "120.00" if route.mode == "AIR" else "95.00" if route.mode == "RAIL" else "80.00",
                            "sell": "220.00" if route.mode == "SEA" else "180.00" if route.mode == "AIR" else "145.00" if route.mode == "RAIL" else "115.00",
                            "currency": None,
                            "minimum_amount": "125.00",
                            "included": False,
                            "applies_to": "FREIGHT",
                            "notes": "Main freight charge",
                            "is_active": True,
                        },
                        {
                            "rate_concept": str(destination_concept.id),
                            "unit": "fixed",
                            "calc_method": "fixed",
                            "cost": "40.00",
                            "sell": "60.00",
                            "currency": None,
                            "minimum_amount": "40.00",
                            "included": False,
                            "applies_to": "DESTINATION",
                            "notes": "Destination charge",
                            "is_active": True,
                        },
                        {
                            "rate_concept": str(docs_concept.id),
                            "unit": "document",
                            "calc_method": "fixed",
                            "cost": "15.00",
                            "sell": "25.00",
                            "currency": None,
                            "minimum_amount": "15.00",
                            "included": True,
                            "applies_to": "DOCUMENTATION",
                            "notes": "Docs and handling",
                            "is_active": True,
                        },
                    ],
                }
                if period in {1, 3}:
                    tariff_payload["lines"].append(
                        {
                            "rate_concept": str(surcharge_concept.id),
                            "unit": "percentage",
                            "calc_method": "percentage",
                            "cost": "8.00",
                            "sell": "12.00",
                            "currency": None,
                            "minimum_amount": "0.00",
                            "included": False,
                            "applies_to": "SURCHARGE",
                            "notes": "Peak season surcharge",
                            "is_active": True,
                        }
                    )
                if period in {2, 4}:
                    tariff_payload["lines"].append(
                        {
                            "rate_concept": str(discount_concept.id),
                            "unit": "percentage",
                            "calc_method": "percentage",
                            "cost": "0.00",
                            "sell": "5.00",
                            "currency": None,
                            "minimum_amount": "0.00",
                            "included": False,
                            "applies_to": "DISCOUNT",
                            "notes": "Commercial discount preview",
                            "is_active": True,
                        }
                    )
                response = api.post("/api/tariffs/", tariff_payload, format="json")
                if response.status_code not in (200, 201):
                    raise CommandError(f"Failed creating tariff for {route}: {response.status_code} {response.data}")
                created += 1

        self.stdout.write(self.style.SUCCESS(f"Seeded {created} tariffs across {len(route_buckets)} routes."))
        self.stdout.write(self.style.SUCCESS(f"Tariffs total: {Tariff.objects.count()}"))
        self.stdout.write(self.style.SUCCESS(f"Tariff lines total: {TariffLine.objects.count()}"))
