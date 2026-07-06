from __future__ import annotations

import json
from pathlib import Path
from urllib.parse import urlencode
from urllib.parse import quote
from urllib.request import Request, urlopen

from django.core.management.base import BaseCommand
from django.db import transaction

from core.models import Location


OVERPASS_URLS = [
    "https://overpass.kumi.systems/api/interpreter",
    "https://lz4.overpass-api.de/api/interpreter",
    "https://overpass-api.de/api/interpreter",
]
USER_AGENT = "Mozilla/5.0 (Codex Galia Logistics OSM cabotage import)"


QUERY = """
[out:json][timeout:120];
(
  node["amenity"="ferry_terminal"]["cargo"]({bbox});
  way["amenity"="ferry_terminal"]["cargo"]({bbox});
  relation["amenity"="ferry_terminal"]["cargo"]({bbox});
  node["amenity"="ferry_terminal"]["vehicle"]({bbox});
  way["amenity"="ferry_terminal"]["vehicle"]({bbox});
  relation["amenity"="ferry_terminal"]["vehicle"]({bbox});
  node["amenity"="ferry_terminal"]["cargo"="yes"]({bbox});
  way["amenity"="ferry_terminal"]["cargo"="yes"]({bbox});
  relation["amenity"="ferry_terminal"]["cargo"="yes"]({bbox});
);
out center tags;
"""


def _fetch_overpass() -> dict:
    data = urlencode({"data": QUERY.format(bbox="-90,-180,90,180").strip()}).encode("utf-8")
    headers = {
        "User-Agent": USER_AGENT,
        "Content-Type": "application/x-www-form-urlencoded",
        "Accept": "application/json",
    }
    last_error = None
    for url in OVERPASS_URLS:
        req = Request(url, data=data, headers=headers)
        try:
            with urlopen(req, timeout=240) as response:
                return json.load(response)
        except Exception as exc:  # pragma: no cover - network fallback path
            last_error = exc
    raise last_error  # type: ignore[misc]


def _country(value: str) -> str:
    value = (value or "").strip().upper()
    return value[:2]


def _coords(element: dict) -> str:
    lat = element.get("lat") or element.get("center", {}).get("lat")
    lon = element.get("lon") or element.get("center", {}).get("lon")
    if lat is None or lon is None:
        return ""
    return f"{float(lat):.6f}, {float(lon):.6f}"


class Command(BaseCommand):
    help = "Import OSM ferry terminals with cargo/vehicle tags into Location as cabotage terminals."

    def add_arguments(self, parser):
        parser.add_argument("--dry-run", action="store_true", help="Parse without saving.")
        parser.add_argument("--limit", type=int, default=None, help="Optional max number of terminals to import.")

    def handle(self, *args, **options):
        dry_run = options["dry_run"]
        limit = options["limit"]
        payload = _fetch_overpass()
        elements = payload.get("elements", [])

        imported = 0
        created = 0
        updated = 0
        skipped = 0

        with transaction.atomic():
            for element in elements:
                if limit is not None and imported >= limit:
                    break

                tags = element.get("tags") or {}
                name = (tags.get("name") or tags.get("operator") or "").strip()
                if not name:
                    skipped += 1
                    continue

                code = f"OSM{element.get('id')}"
                country = _country(tags.get("addr:country") or tags.get("country_code") or tags.get("is_in:country_code") or "")
                city = (tags.get("addr:city") or tags.get("is_in:city") or tags.get("addr:place") or name).strip()
                address = ", ".join(part for part in [
                    tags.get("addr:street", "").strip(),
                    tags.get("addr:housenumber", "").strip(),
                    tags.get("addr:postcode", "").strip(),
                    city,
                ] if part)
                cargo = (tags.get("cargo") or "").strip()
                operator = (tags.get("operator") or "").strip()
                website = (tags.get("website") or "").strip()
                phone = (tags.get("phone") or tags.get("contact:phone") or "").strip()
                email = (tags.get("email") or tags.get("contact:email") or "").strip()
                ferry = (tags.get("ferry") or "").strip()
                notes = " ; ".join(
                    part for part in [
                        f"OSM amenity: ferry_terminal",
                        f"cargo: {cargo}" if cargo else "",
                        f"ferry: {ferry}" if ferry else "",
                        f"operator: {operator}" if operator else "",
                        f"osm_id: {element.get('id')}",
                    ]
                    if part
                )

                defaults = {
                    "name": name,
                    "mode": Location.Mode.CABOTAGE,
                    "parent_location": None,
                    "operator_party": None,
                    "operator_name": operator,
                    "contact_name": "",
                    "contact_email": email,
                    "contact_phone": phone,
                    "website": website,
                    "country": country,
                    "state_province": "",
                    "city": city,
                    "coordinates": _coords(element),
                    "postal_code": tags.get("addr:postcode", "").strip(),
                    "address": address,
                    "unlocode": tags.get("locode", "").strip().upper(),
                    "iata_code": "",
                    "scac_code": "",
                    "terminal_code": code[:50],
                    "location_type": Location.LocationType.SEAPORT_TERMINAL,
                    "is_active": True,
                    "notes": notes,
                }

                if not dry_run:
                    obj, is_created = Location.objects.update_or_create(
                        terminal_code=code[:50],
                        defaults=defaults,
                    )
                    if is_created:
                        created += 1
                    else:
                        updated += 1
                else:
                    if Location.objects.filter(terminal_code=code[:50]).exists():
                        updated += 1
                    else:
                        created += 1
                imported += 1

        self.stdout.write(
            self.style.SUCCESS(
                f"Imported/updated {imported} OSM cabotage terminals; created={created}; updated={updated}; skipped={skipped}."
            )
        )
