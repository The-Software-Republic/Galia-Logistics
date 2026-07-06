from __future__ import annotations

import re
from collections import defaultdict
from pathlib import Path
from zipfile import ZipFile
from xml.etree import ElementTree as ET

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from core.models import Location


DEFAULT_PATH = Path("/Users/juan/Downloads/SMDG-Terminal-Code-List-v20260609.xlsx")
SHEET_NAME = "xl/worksheets/sheet2.xml"
SHARED_STRINGS = "xl/sharedStrings.xml"
USER_AGENT = "Mozilla/5.0 (Codex Galia Logistics SMDG terminal import)"


def _col(ref: str) -> str:
    return "".join(ch for ch in ref if ch.isalpha())


def _shared_strings(zf: ZipFile) -> list[str]:
    ns = {"a": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
    root = ET.fromstring(zf.read(SHARED_STRINGS))
    values: list[str] = []
    for si in root.findall("a:si", ns):
        values.append("".join(t.text or "" for t in si.iterfind(".//a:t", ns)))
    return values


def _cell_value(cell: ET.Element, shared: list[str]) -> str:
    ns = {"a": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
    value = cell.find("a:v", ns)
    if value is None:
        return ""
    if cell.attrib.get("t") == "s":
        return shared[int(value.text)]
    return value.text or ""


def _parse_workbook(path: Path) -> list[dict[str, str]]:
    ns = {"a": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
    with ZipFile(path) as zf:
        shared = _shared_strings(zf)
        sheet = ET.fromstring(zf.read(SHEET_NAME))
        rows: list[dict[str, str]] = []
        for row in sheet.find("a:sheetData", ns).findall("a:row", ns):
            values: dict[str, str] = {}
            for cell in row.findall("a:c", ns):
                values[_col(cell.attrib["r"])] = _cell_value(cell, shared)
            rows.append(values)
    return rows


def _terminal_name(change_details: str, terminal_code: str) -> str:
    quoted = re.findall(r'"([^"]+)"', change_details or "")
    def looks_like_name(value: str) -> bool:
        cleaned = value.strip()
        if not cleaned:
            return False
        if re.search(r"[A-Za-z]", cleaned) is None:
            return False
        if re.search(r"[°']", cleaned):
            return False
        return True

    for candidate in quoted:
        if looks_like_name(candidate):
            if change_details.lower().startswith("added"):
                return candidate.strip()
            if " to " in change_details.lower() or "changed" in change_details.lower() or "moved" in change_details.lower():
                return candidate.strip()
    if change_details.lower().startswith("added") and quoted:
        return quoted[0].strip()
    if " to " in change_details.lower() and quoted:
        return quoted[-1].strip()
    if quoted:
        return quoted[-1].strip()
    return terminal_code


def _first_code(value: str, max_length: int) -> str:
    code = (value or "").strip().upper()
    if not code:
        return ""
    code = re.split(r"[\s\r\n/_;|,]+", code, maxsplit=1)[0]
    return code[:max_length]


def _parent_from_unlocode(unlocode: str) -> Location | None:
    if not unlocode:
        return None
    return (
        Location.objects.filter(unlocode=unlocode, location_type=Location.LocationType.PORT)
        .order_by("name", "id")
        .first()
    )


class Command(BaseCommand):
    help = "Import SMDG terminal code list and merge terminal rows under their parent ports."

    def add_arguments(self, parser):
        parser.add_argument("--path", default=str(DEFAULT_PATH), help="Path to the SMDG Excel workbook.")
        parser.add_argument("--dry-run", action="store_true", help="Parse without saving.")
        parser.add_argument("--limit", type=int, default=None, help="Optional max number of terminal rows to import.")

    def handle(self, *args, **options):
        path = Path(options["path"])
        if not path.exists():
            raise CommandError(f"Workbook not found: {path}")

        dry_run = options["dry_run"]
        limit = options["limit"]
        rows = _parse_workbook(path)
        terminal_rows = rows[1:]  # skip header row

        imported = 0
        created = 0
        updated = 0
        skipped = 0

        with transaction.atomic():
            for row in terminal_rows:
                if limit is not None and imported >= limit:
                    break

                unlocode = _first_code(row.get("B") or "", 5)
                terminal_code = _first_code(row.get("C") or "", 50)
                change_details = (row.get("D") or "").strip()
                applicant = (row.get("E") or "").strip()
                remarks = (row.get("F") or "").strip()
                if not unlocode or not terminal_code:
                    skipped += 1
                    continue

                parent = _parent_from_unlocode(unlocode)
                if parent is None:
                    skipped += 1
                    continue

                name = _terminal_name(change_details, terminal_code)
                existing = Location.objects.filter(terminal_code=terminal_code).select_related("parent_location").first()
                if existing and existing.parent_location_id and existing.parent_location.unlocode != unlocode and not change_details.lower().startswith("added"):
                    skipped += 1
                    continue
                defaults = {
                    "name": name,
                    "mode": Location.Mode.SEA,
                    "parent_location": parent,
                    "operator_party": None,
                    "operator_name": "",
                    "contact_name": "",
                    "contact_email": "",
                    "contact_phone": "",
                    "website": "",
                    "country": parent.country,
                    "state_province": parent.state_province,
                    "city": parent.city,
                    "coordinates": parent.coordinates,
                    "postal_code": parent.postal_code,
                    "address": name,
                    "unlocode": unlocode,
                    "iata_code": "",
                    "scac_code": "",
                    "terminal_code": terminal_code,
                    "location_type": Location.LocationType.SEAPORT_TERMINAL,
                    "is_active": True,
                    "notes": " ; ".join(
                        part for part in [
                            f"SMDG terminal source UN/LOCODE: {unlocode}",
                            f"terminal code: {terminal_code}",
                            f"change details: {change_details}" if change_details else "",
                            f"applicant: {applicant}" if applicant else "",
                            f"remarks: {remarks}" if remarks else "",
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
                    if Location.objects.filter(terminal_code=terminal_code).exists():
                        updated += 1
                    else:
                        created += 1
                imported += 1

        self.stdout.write(
            self.style.SUCCESS(
                f"Imported/updated {imported} SMDG terminals; created={created}; updated={updated}; skipped={skipped}."
            )
        )
