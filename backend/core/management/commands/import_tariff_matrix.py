from __future__ import annotations

import re
from dataclasses import dataclass
from decimal import Decimal, InvalidOperation
from pathlib import Path
from zipfile import ZipFile
from xml.etree import ElementTree as ET

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from core.models import Currency, Location, Party, RateConcept, Route, Tariff, TariffLine


NS = {"a": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
DEFAULT_FREIGHT_CONCEPT_CODES = ("freight", "main_freight", "ocean_freight", "air_freight")


def _normalize(value: str) -> str:
    value = (value or "").strip().lower()
    value = re.sub(r"\s+", " ", value)
    return value


def _letter_to_index(cell_ref: str) -> int:
    letters = re.match(r"([A-Z]+)", cell_ref)
    if not letters:
        return 0
    idx = 0
    for char in letters.group(1):
        idx = idx * 26 + (ord(char) - 64)
    return idx - 1


def _shared_strings(zf: ZipFile) -> list[str]:
    if "xl/sharedStrings.xml" not in zf.namelist():
        return []
    root = ET.fromstring(zf.read("xl/sharedStrings.xml"))
    values: list[str] = []
    for node in root.findall("a:si", NS):
        text = "".join(part.text or "" for part in node.iterfind(".//a:t", NS))
        values.append(text)
    return values


def _cell_text(cell: ET.Element, shared: list[str]) -> str:
    value = cell.findtext("a:v", default="", namespaces=NS)
    if cell.attrib.get("t") == "s" and value.isdigit():
        return shared[int(value)]
    if cell.attrib.get("t") == "inlineStr":
        return "".join(part.text or "" for part in cell.iterfind(".//a:t", NS))
    return value or ""


def read_xlsx_rows(path: Path) -> list[list[str]]:
    with ZipFile(path) as zf:
        shared = _shared_strings(zf)
        root = ET.fromstring(zf.read("xl/worksheets/sheet1.xml"))
        rows: list[list[str]] = []
        for row in root.findall(".//a:sheetData/a:row", NS):
            cells = [""] * 64
            for cell in row.findall("a:c", NS):
                idx = _letter_to_index(cell.attrib["r"])
                if idx >= len(cells):
                    cells.extend([""] * (idx - len(cells) + 1))
                cells[idx] = _cell_text(cell, shared).strip()
            while cells and cells[-1] == "":
                cells.pop()
            rows.append(cells)
        return rows


def _pick_rate_concept() -> RateConcept:
    for code in DEFAULT_FREIGHT_CONCEPT_CODES:
        concept = RateConcept.objects.filter(code=code, is_active=True).first()
        if concept:
            return concept
    concept = RateConcept.objects.filter(is_active=True).order_by("code").first()
    if not concept:
        raise CommandError("No active rate concepts available")
    return concept


def _pick_carrier(carrier_id: str | None) -> Party:
    if carrier_id:
        carrier = Party.objects.filter(pk=carrier_id).first()
        if carrier:
            return carrier
        raise CommandError(f"Carrier party not found: {carrier_id}")
    carrier = (
        Party.objects.filter(roles__code__in=["ocean_carrier", "air_cargo_carrier", "rail_operator", "road_carrier", "feeder", "shipping_company", "airline", "carrier", "trucker"])
        .order_by("name")
        .first()
    )
    if not carrier:
        raise CommandError("No carrier party available")
    return carrier


def _pick_customer(customer_id: str | None) -> Party | None:
    if customer_id:
        customer = Party.objects.filter(pk=customer_id).first()
        if customer:
            return customer
        raise CommandError(f"Customer party not found: {customer_id}")
    return None


def _currency(value: str | None) -> Currency | None:
    if not value:
        return None
    value = value.strip().upper()
    if not value:
        return None
    return Currency.objects.filter(code=value).first()


def _to_decimal(value: str | None) -> Decimal:
    if not value:
        return Decimal("0.00")
    try:
        return Decimal(value.replace(",", "."))
    except (InvalidOperation, AttributeError):
        return Decimal("0.00")


def _location_matches(code: str, name: str):
    code = (code or "").strip().upper()
    name = (name or "").strip()
    candidates = []
    if code:
        candidates.extend(
            [
                {"unlocode": code},
                {"iata_code": code[:3]},
                {"terminal_code": code},
            ]
        )
    if name:
        candidates.append({"name__iexact": name})
    for query in candidates:
        location = Location.objects.filter(**query).first()
        if location:
            return location
    return None


def _resolve_route(origin_code: str, origin_name: str, destination_code: str, destination_name: str, mode: str):
    origin = _location_matches(origin_code, origin_name)
    destination = _location_matches(destination_code, destination_name)
    if not origin or not destination:
        return None
    route = (
        Route.objects.select_related("origin_location", "destination_location")
        .filter(
            origin_location=origin,
            destination_location=destination,
            mode=mode,
        )
        .first()
    )
    if route:
        return route
    route = (
        Route.objects.select_related("origin_location", "destination_location")
        .filter(
            origin_country=origin.country,
            destination_country=destination.country,
            mode=mode,
        )
        .first()
    )
    return route


def _direction_for_sheet(path: Path) -> str:
    text = str(path).lower()
    return "IMPORT" if "import" in text else "EXPORT"


def _mode_for_sheet(path: Path) -> str:
    text = str(path).lower()
    if "air" in text:
        return Route.Mode.AIR
    if "road" in text:
        return Route.Mode.ROAD
    if "rail" in text:
        return Route.Mode.RAIL
    return Route.Mode.SEA


def _header_map(headers: list[str]) -> dict[str, int]:
    return {_normalize(header): idx for idx, header in enumerate(headers) if header}


def _value(row: list[str], header_map: dict[str, int], *headers: str) -> str:
    for header in headers:
        idx = header_map.get(_normalize(header))
        if idx is not None and idx < len(row):
            value = row[idx].strip()
            if value:
                return value
    return ""


@dataclass
class ImportResult:
    created: int = 0
    updated: int = 0
    skipped: int = 0
    missing_routes: int = 0


class Command(BaseCommand):
    help = "Import tariff matrix XLSX files into canonical Tariff and TariffLine records."

    def add_arguments(self, parser):
        parser.add_argument("--file", required=True, help="Path to the XLSX tariff matrix file.")
        parser.add_argument("--carrier", default=None, help="Carrier party UUID. Defaults to the first carrier party.")
        parser.add_argument("--customer", default=None, help="Customer party UUID for the tariff scope.")
        parser.add_argument("--currency", default=None, help="Fallback currency code if the sheet is blank.")
        parser.add_argument("--mode", default=None, choices=[Route.Mode.SEA, Route.Mode.AIR, Route.Mode.ROAD, Route.Mode.RAIL], help="Override transport mode.")
        parser.add_argument("--dry-run", action="store_true", help="Parse without saving.")
        parser.add_argument("--limit", type=int, default=None, help="Optional maximum number of rows to process.")

    def handle(self, *args, **options):
        path = Path(options["file"]).expanduser()
        if not path.exists():
            raise CommandError(f"File not found: {path}")

        carrier = _pick_carrier(options.get("carrier"))
        customer = _pick_customer(options.get("customer"))
        fallback_currency = _currency(options.get("currency")) or Currency.objects.filter(code="EUR").first()
        if not fallback_currency:
            raise CommandError("No currency available")
        rate_concept = _pick_rate_concept()
        mode = options.get("mode") or _mode_for_sheet(path)
        direction = _direction_for_sheet(path)

        rows = read_xlsx_rows(path)
        if not rows:
            raise CommandError(f"No rows found in workbook: {path}")

        headers = rows[0]
        header_map = _header_map(headers)
        result = ImportResult()

        with transaction.atomic():
            for index, row in enumerate(rows[1:], start=2):
                if options.get("limit") is not None and (result.created + result.updated + result.skipped + result.missing_routes) >= options["limit"]:
                    break

                origin_code = _value(row, header_map, "POR (COD)", "ORIGEN (COD)")
                origin_name = _value(row, header_map, "POR", "ORIGEN")
                destination_code = _value(row, header_map, "DESTINO (COD)", "POD (COD)", "Lugar de Entrega (COD)")
                destination_name = _value(row, header_map, "DESTINO", "POD", "Lugar de Entrega")
                route = _resolve_route(origin_code, origin_name, destination_code, destination_name, mode)
                if not route:
                    result.missing_routes += 1
                    self.stdout.write(self.style.WARNING(f"[row {index}] route not found for {origin_code or origin_name} -> {destination_code or destination_name}"))
                    continue

                valid_from_raw = _value(row, header_map, "VIGENCIA DESDE", "Vigencia Desde")
                valid_from = None
                if valid_from_raw:
                    for fmt in ("%d/%m/%Y", "%d-%m-%Y", "%Y-%m-%d"):
                        try:
                            from datetime import datetime
                            valid_from = datetime.strptime(valid_from_raw, fmt).date()
                            break
                        except ValueError:
                            continue
                valid_from = valid_from or route.created_at.date()
                valid_to = valid_from

                tariff_defaults = {
                    "is_active": True,
                    "status": Tariff.Status.ACTIVE,
                    "scope_mode": Tariff.ScopeMode.GENERAL,
                    "customer_party": customer,
                    "notes": " ; ".join(
                        part
                        for part in [
                            f"source file: {path.name}",
                            f"sheet direction: {direction}",
                            f"via code: {_value(row, header_map, 'VIA (COD)', 'VIA')}",
                            f"zone: {_value(row, header_map, 'ZONA', 'Zona')}",
                            f"frequency: {_value(row, header_map, 'FREC.', 'Frec')}",
                            f"matrix notes: {_value(row, header_map, 'NOTAS', 'Notas')}",
                        ]
                        if part
                    ),
                }
                tariff_lookup = {
                    "route": route,
                    "carrier": carrier,
                    "valid_from": valid_from,
                    "valid_to": valid_to,
                }
                tariff_values = {
                    "currency": _currency(_value(row, header_map, "MON.", "Mon")) or fallback_currency,
                    "notes": tariff_defaults["notes"],
                    "status": tariff_defaults["status"],
                    "scope_mode": tariff_defaults["scope_mode"],
                    "is_active": tariff_defaults["is_active"],
                    "customer_party": customer,
                }

                if options["dry_run"]:
                    result.created += 1
                    continue

                tariff, created = Tariff.objects.get_or_create(
                    **tariff_lookup,
                    defaults=tariff_values,
                )
                if not created:
                    for field, value in tariff_values.items():
                        setattr(tariff, field, value)
                    tariff.save()
                    result.updated += 1
                else:
                    result.created += 1

                TariffLine.objects.update_or_create(
                    tariff=tariff,
                    rate_concept=rate_concept,
                    applies_to=TariffLine.AppliesTo.FREIGHT,
                    defaults={
                        "unit": "wm",
                        "calc_method": TariffLine.CalcMethod.W_M,
                        "cost": _to_decimal(_value(row, header_map, "W/M")),
                        "sell": _to_decimal(_value(row, header_map, "W/M")),
                        "currency": tariff.currency or fallback_currency,
                        "minimum_amount": _to_decimal(_value(row, header_map, "MIN.", "Min")),
                        "included": False,
                        "notes": " ; ".join(
                            part
                            for part in [
                                f"direction: {direction}",
                                f"trade lane: {origin_code or origin_name} -> {destination_code or destination_name}",
                                f"country: {_value(row, header_map, 'PAIS DESTINO', 'País de Origen')}",
                                f"zone: {_value(row, header_map, 'ZONA', 'Zona')}",
                            ]
                            if part
                        ),
                        "is_active": True,
                    },
                )

        self.stdout.write(
            self.style.SUCCESS(
                f"Processed {result.created + result.updated + result.skipped + result.missing_routes} rows from {path.name}; created={result.created}; updated={result.updated}; missing_routes={result.missing_routes}; dry_run={options['dry_run']}."
            )
        )
