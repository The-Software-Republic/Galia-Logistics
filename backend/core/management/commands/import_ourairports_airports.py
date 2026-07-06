from __future__ import annotations

import csv
import io
from pathlib import Path
from urllib.request import Request, urlopen

from django.core.management.base import BaseCommand
from django.db import transaction

from core.models import Location


DATASET_URL = "https://raw.githubusercontent.com/davidmegginson/ourairports-data/main/airports.csv"
USER_AGENT = "Mozilla/5.0 (Codex Galia Logistics OurAirports import)"


def _fetch_rows() -> list[dict[str, str]]:
    req = Request(DATASET_URL, headers={"User-Agent": USER_AGENT})
    with urlopen(req, timeout=240) as response:
        text = response.read().decode("utf-8")
    reader = csv.DictReader(io.StringIO(text))
    return list(reader)


def _region_from_iso_region(value: str) -> str:
    if not value or "-" not in value:
        return ""
    return value.split("-", 1)[1].strip()


def _coordinates(lat: str, lon: str) -> str:
    if not lat or not lon:
        return ""
    try:
        return f"{float(lat):.6f}, {float(lon):.6f}"
    except ValueError:
        return f"{lat}, {lon}"[:32]


class Command(BaseCommand):
    help = "Import the public OurAirports airport dataset into Location."

    def add_arguments(self, parser):
        parser.add_argument("--dry-run", action="store_true", help="Parse without saving.")
        parser.add_argument("--limit", type=int, default=None, help="Optional max number of airports to import.")

    def handle(self, *args, **options):
        dry_run = options["dry_run"]
        limit = options["limit"]
        rows = _fetch_rows()

        imported = 0
        created = 0
        updated = 0
        skipped = 0

        with transaction.atomic():
            for row in rows:
                if limit is not None and imported >= limit:
                    break

                airport_type = (row.get("type") or "").strip().lower()
                if airport_type not in {"large_airport", "medium_airport", "small_airport", "heliport", "seaplane_base"}:
                    skipped += 1
                    continue

                ident = (row.get("ident") or "").strip().upper()
                if not ident:
                    skipped += 1
                    continue
                terminal_code = ident[:32]

                name = (row.get("name") or ident).strip()
                municipality = (row.get("municipality") or "").strip()
                iso_country = (row.get("iso_country") or "").strip().upper()
                iso_region = (row.get("iso_region") or "").strip().upper()
                region = _region_from_iso_region(iso_region)
                lat = (row.get("latitude_deg") or "").strip()
                lon = (row.get("longitude_deg") or "").strip()
                iata = (row.get("iata_code") or "").strip().upper()
                icao = (row.get("icao_code") or "").strip().upper()
                gps = (row.get("gps_code") or "").strip().upper()
                local = (row.get("local_code") or "").strip().upper()
                scheduled_service = (row.get("scheduled_service") or "").strip().lower()
                home_link = (row.get("home_link") or "").strip()
                wikipedia_link = (row.get("wikipedia_link") or "").strip()
                keywords = (row.get("keywords") or "").strip()

                defaults = {
                    "name": name,
                    "mode": Location.Mode.AIR,
                    "parent_location": None,
                    "operator_party": None,
                    "operator_name": "",
                    "contact_name": "",
                    "contact_email": "",
                    "contact_phone": "",
                    "website": home_link,
                    "country": iso_country,
                    "state_province": region,
                    "city": municipality or name,
                    "coordinates": _coordinates(lat, lon),
                    "postal_code": "",
                    "address": municipality or name,
                    "unlocode": "",
                    "iata_code": iata,
                    "scac_code": "",
                    "terminal_code": terminal_code,
                    "location_type": Location.LocationType.AIRPORT,
                    "is_active": True,
                    "notes": " ; ".join(
                        part
                        for part in [
                            f"OurAirports type: {airport_type}",
                            f"scheduled service: {scheduled_service}" if scheduled_service else "",
                            f"ICAO: {icao}" if icao else "",
                            f"GPS: {gps}" if gps else "",
                            f"local code: {local}" if local else "",
                            f"ident: {ident}",
                            f"wikipedia: {wikipedia_link}" if wikipedia_link else "",
                            f"keywords: {keywords}" if keywords else "",
                        ]
                        if part
                    ),
                }

                if not dry_run:
                    obj, is_created = Location.objects.update_or_create(
                        terminal_code=terminal_code,
                        defaults=defaults,
                    )
                    if is_created:
                        created += 1
                    else:
                        updated += 1
                else:
                    if Location.objects.filter(terminal_code=ident).exists():
                        updated += 1
                    else:
                        created += 1
                imported += 1

        self.stdout.write(
            self.style.SUCCESS(
                f"Imported/updated {imported} airports from OurAirports; created={created}; updated={updated}; skipped={skipped}."
            )
        )
