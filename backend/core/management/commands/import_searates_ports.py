from __future__ import annotations

import re
from html import unescape
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from django.core.management.base import BaseCommand
from django.db import transaction

from core.models import Location


BASE_URL = "https://www.searates.com"
WORLD_PORTS_URL = f"{BASE_URL}/maritime"
USER_AGENT = "Mozilla/5.0 (Codex Galia Logistics SeaRates import)"

COUNTRY_LINK_RE = re.compile(r'href="/maritime/([a-z0-9_]+)"')
PORT_LINK_RE = re.compile(r'href="(/port/[a-z0-9_]+)"[^>]*>([^<]+)</a>')
KEY_VALUE_RE = re.compile(
    r'<span class="incoterms-block__text incoterms-block__text_color">([^<]+)</span>\s*'
    r'<span class="incoterms-block__text">(.*?)</span>',
    re.IGNORECASE | re.DOTALL,
)


def _clean(value: str) -> str:
    value = unescape(value)
    value = re.sub(r"<[^>]+>", "", value)
    return re.sub(r"\s+", " ", value).strip()


def _fetch(url: str) -> str:
    req = Request(url, headers={"User-Agent": USER_AGENT})
    return urlopen(req, timeout=90).read().decode("utf-8", "replace")


def _country_codes() -> list[str]:
    html = _fetch(WORLD_PORTS_URL)
    return sorted(set(COUNTRY_LINK_RE.findall(html)))


def _ports_for_country(country_code: str) -> list[tuple[str, str]]:
    html = _fetch(f"{BASE_URL}/maritime/{country_code}")
    return PORT_LINK_RE.findall(html)


def _country_from_slug(slug: str) -> str:
    return slug.replace("_", " ").title()


def _parse_port_detail(html: str) -> dict[str, str]:
    data: dict[str, str] = {}
    for key, raw_value in KEY_VALUE_RE.findall(html):
        key_clean = _clean(key).lower()
        value = _clean(raw_value)
        data[key_clean] = value
    return data


def _detect_type(name: str, port_type: str, terminal: str) -> tuple[str, str]:
    port_type_lower = port_type.lower()
    name_lower = name.lower()
    terminal_lower = terminal.lower()
    if "airport" in port_type_lower or "airport" in name_lower:
        return Location.LocationType.AIRPORT, Location.Mode.AIR
    if "rail" in port_type_lower or "terminal" in name_lower and "rail" in name_lower:
        return Location.LocationType.RAIL_TERMINAL, Location.Mode.RAIL
    if "terminal" in terminal_lower or "terminal" in name_lower:
        return Location.LocationType.SEAPORT_TERMINAL, Location.Mode.SEA
    return Location.LocationType.PORT, Location.Mode.SEA


class Command(BaseCommand):
    help = "Import SeaRates world sea ports and terminals as operational Location masters."

    def add_arguments(self, parser):
        parser.add_argument("--countries", nargs="*", default=None, help="Optional country slugs to import.")
        parser.add_argument("--limit", type=int, default=None, help="Optional max number of ports to import.")
        parser.add_argument("--dry-run", action="store_true", help="Parse without saving.")

    def handle(self, *args, **options):
        requested = options["countries"]
        limit = options["limit"]
        dry_run = options["dry_run"]
        countries = requested or _country_codes()
        imported = 0
        processed_countries = 0

        for country_slug in countries:
            try:
                ports = _ports_for_country(country_slug)
            except (HTTPError, URLError) as exc:
                self.stdout.write(self.style.WARNING(f"[{country_slug}] skipped: {exc}"))
                continue

            if not ports:
                continue
            processed_countries += 1
            country_name = _country_from_slug(country_slug)

            with transaction.atomic():
                for port_path, port_name in ports:
                    if limit is not None and imported >= limit:
                        break
                    try:
                        detail_html = _fetch(f"{BASE_URL}{port_path}")
                    except (HTTPError, URLError):
                        continue
                    detail = _parse_port_detail(detail_html)
                    unlocode = detail.get("un/locode", "").upper()
                    coords = detail.get("decimal", "")
                    website = detail.get("website", "")
                    port_type = detail.get("port type", "")
                    terminal_flag = detail.get("terminal", "")
                    loc_type, mode = _detect_type(port_name, port_type, terminal_flag)
                    is_terminal = loc_type == Location.LocationType.SEAPORT_TERMINAL
                    defaults = {
                        "name": port_name,
                        "mode": mode,
                        "country": (unlocode[:2] if len(unlocode) == 5 else ""),
                        "state_province": "",
                        "city": port_name,
                        "coordinates": coords,
                        "postal_code": "",
                        "address": "",
                        "unlocode": unlocode,
                        "iata_code": "",
                        "scac_code": "",
                        "terminal_code": "TERMINAL" if is_terminal else "",
                        "location_type": loc_type,
                        "is_active": True,
                        "notes": f"SeaRates source country: {country_name}; terminal: {terminal_flag or '—'}; port type: {port_type or '—'}; website: {website or '—'}.",
                    }
                    if not defaults["unlocode"]:
                        continue
                    if not dry_run:
                        obj, created = Location.objects.update_or_create(
                            unlocode=defaults["unlocode"],
                            defaults=defaults,
                        )
                    imported += 1
            self.stdout.write(self.style.SUCCESS(f"[{country_slug}] processed {len(ports)} ports"))
            if limit is not None and imported >= limit:
                break

        if dry_run:
            self.stdout.write(self.style.WARNING(f"Dry run parsed {imported} SeaRates ports across {processed_countries} countries."))
        else:
            self.stdout.write(self.style.SUCCESS(f"Imported/updated {imported} SeaRates ports across {processed_countries} countries."))
