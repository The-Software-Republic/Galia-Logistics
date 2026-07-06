"""
Import the complete UN/LOCODE dataset (~105k entries) from the public
UNECE dataset hosted on GitHub (datasets/un-locode).
No auth required. Run once; re-running skips existing codes.

Usage:
    python manage.py import_unlocode
    python manage.py import_unlocode --limit 1000   # test run
    python manage.py import_unlocode --country ES   # single country
"""
import csv
import io
import urllib.request
from django.core.management.base import BaseCommand

CSV_URL = (
    "https://raw.githubusercontent.com/datasets/un-locode/master/data/code-list.csv"
)

FUNC_TYPE = {
    "4": "AIRPORT",
    "6": "DRY_PORT",
    "2": "RAIL_TERMINAL",
    "7": "INTERMODAL_HUB",
    "B": "BORDER_CROSSING",
    "3": "ROAD_HUB",
    "5": "DEPOT",
    "1": "PORT",
}
PRIORITY = ["4", "6", "2", "7", "B", "3", "5", "1"]


def parse_coords(s: str):
    if not s or len(s) < 9:
        return "", ""
    try:
        parts = s.strip().split()
        if len(parts) != 2:
            return "", ""
        lat_s, lon_s = parts
        lat = int(lat_s[:2]) + int(lat_s[2:4]) / 60
        if lat_s[4] == "S":
            lat = -lat
        lon = int(lon_s[:3]) + int(lon_s[3:5]) / 60
        if lon_s[5] == "W":
            lon = -lon
        return f"{lat:.4f},{lon:.4f}", ""
    except Exception:
        return "", ""


class Command(BaseCommand):
    help = "Import UN/LOCODE worldwide from UNECE public dataset (GitHub)"

    def add_arguments(self, parser):
        parser.add_argument("--limit",   type=int, default=None)
        parser.add_argument("--country", type=str, default=None)
        parser.add_argument("--replace", action="store_true")

    def handle(self, *args, **options):
        from core.models import Location

        limit   = options["limit"]
        country = (options["country"] or "").upper() or None
        replace = options["replace"]

        self.stdout.write("Downloading UN/LOCODE CSV from GitHub...")
        try:
            req = urllib.request.Request(CSV_URL, headers={"User-Agent": "galia-logistics/1.0"})
            with urllib.request.urlopen(req, timeout=60) as r:
                content = r.read().decode("utf-8", errors="replace")
        except Exception as e:
            self.stderr.write(self.style.ERROR(f"Download failed: {e}"))
            return

        existing = set(
            Location.objects.filter(unlocode__gt="").values_list("unlocode", flat=True)
        )
        self.stdout.write(f"  Existing entries: {len(existing):,}")

        reader  = csv.DictReader(io.StringIO(content))
        batch   = []
        created = skipped = 0
        BATCH   = 2000

        for row in reader:
            cty  = (row.get("Country") or "").strip()
            loc  = (row.get("Location") or "").strip()
            name = (row.get("NameWoDiacritics") or row.get("Name") or "").strip()
            func = (row.get("Function") or "").strip()
            sub  = (row.get("Subdivision") or "").strip()
            iata = (row.get("IATA") or "").strip()
            coords = (row.get("Coordinates") or "").strip()

            if not cty or not loc or not name:
                continue
            if country and cty != country:
                continue

            unlocode = cty + loc
            if len(unlocode) != 5:
                continue

            if unlocode in existing and not replace:
                skipped += 1
                continue

            loc_type = "PORT"
            for ch in PRIORITY:
                if ch in func:
                    loc_type = FUNC_TYPE[ch]
                    break

            coord_str, _ = parse_coords(coords)

            batch.append(Location(
                name=name,
                city=name,
                country=cty,
                unlocode=unlocode,
                location_type=loc_type,
                state_province=sub[:100],
                iata_code=iata[:3] if iata else "",
                coordinates=coord_str,
                is_active=True,
            ))
            existing.add(unlocode)
            created += 1

            if len(batch) >= BATCH:
                Location.objects.bulk_create(batch, ignore_conflicts=True)
                batch = []
                self.stdout.write(f"  ...{created:,} imported")

            if limit and created >= limit:
                break

        if batch:
            Location.objects.bulk_create(batch, ignore_conflicts=True)

        total = Location.objects.filter(unlocode__gt="").count()
        self.stdout.write(self.style.SUCCESS(
            f"Done: {created:,} new, {skipped:,} skipped, {total:,} total"
        ))
