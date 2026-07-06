from __future__ import annotations

import json
from urllib.request import urlopen, Request

from django.core.management.base import BaseCommand
from django.db import transaction

from core.models import Location


DATASET_URL = "https://raw.githubusercontent.com/tayljordan/ports/refs/heads/main/ports.json"
USER_AGENT = "Mozilla/5.0 (Codex Galia Logistics world ports import)"


def _fetch_dataset() -> dict:
    req = Request(DATASET_URL, headers={"User-Agent": USER_AGENT})
    with urlopen(req, timeout=180) as response:
        return json.load(response)


def _coordinates(lat: object, lon: object) -> str:
    if lat is None or lon is None:
        return ""
    return f"{lat}, {lon}"


class Command(BaseCommand):
    help = "Import the public worldwide maritime ports dataset from tayljordan/ports into Location."

    def add_arguments(self, parser):
        parser.add_argument("--dry-run", action="store_true", help="Parse without saving.")
        parser.add_argument("--limit", type=int, default=None, help="Optional max number of ports to import.")

    def handle(self, *args, **options):
        dry_run = options["dry_run"]
        limit = options["limit"]
        dataset = _fetch_dataset()
        ports = dataset.get("ports", [])
        imported = 0
        created = 0
        updated = 0

        with transaction.atomic():
            for port in ports:
                if limit is not None and imported >= limit:
                    break

                wpi_port_id = port.get("wpi_port_id")
                point_of_interest = (port.get("point_of_interest") or "").strip()
                wpi_port_name = (port.get("wpi_port_name") or "").strip()
                port_name = point_of_interest or wpi_port_name or "Unknown port"
                terminal_label = point_of_interest or wpi_port_name or port_name
                country = (port.get("country") or "").strip()
                state = (port.get("state") or "").strip()[:100]
                latitude = port.get("latitude")
                longitude = port.get("longitude")
                port_size = (port.get("port_size") or "").strip()
                max_vessel_size = (port.get("max_vessel_size") or "").strip()
                code = f"WPI{wpi_port_id}" if wpi_port_id is not None else port_name.upper().replace(" ", "")[:20]
                country_code = ""

                defaults = {
                    "name": port_name,
                    "mode": Location.Mode.SEA,
                    "country": country_code,
                    "state_province": state,
                    "city": port_name,
                    "coordinates": _coordinates(latitude, longitude),
                    "postal_code": "",
                    "address": terminal_label,
                    "unlocode": "",
                    "iata_code": "",
                    "scac_code": "",
                    "terminal_code": code,
                    "location_type": Location.LocationType.PORT,
                    "is_active": True,
                    "notes": (
                        f"World Port Index source country: {country or '—'}; "
                        f"port size: {port_size or '—'}; "
                        f"max vessel size: {max_vessel_size or '—'}; "
                        f"facility: {terminal_label or '—'}; "
                        f"wpi_port_id: {wpi_port_id if wpi_port_id is not None else '—'}."
                    ),
                }

                if not dry_run:
                    obj, is_created = Location.objects.update_or_create(
                        terminal_code=code,
                        defaults=defaults,
                    )
                    if is_created:
                        created += 1
                    else:
                        updated += 1
                else:
                    if Location.objects.filter(terminal_code=code).exists():
                        updated += 1
                    else:
                        created += 1
                imported += 1

        self.stdout.write(
            self.style.SUCCESS(
                f"Imported/updated {imported} ports from World Ports dataset; created={created}; updated={updated}."
            )
        )
