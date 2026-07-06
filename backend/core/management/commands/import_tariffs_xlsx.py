"""
Import tariffs from Excel file: reads XLSX and creates Tariff + TariffLine objects.
Usage: python manage.py import_tariffs_xlsx path/to/file.xlsx [--provider-id <party_id>] [--route-id <route_id>]
"""
import openpyxl
from decimal import Decimal
from django.core.management.base import BaseCommand
from core.models import Tariff, TariffLine, RateConcept, Currency, Party, Route


class Command(BaseCommand):
    help = "Import tariffs from XLSX: gateway, direction, validity, lines (route, concept, sell, currency, min, w/m)"

    def add_arguments(self, parser):
        parser.add_argument("filepath", type=str, help="Path to XLSX file")
        parser.add_argument("--provider-id", type=str, default=None, help="Party ID (provider/carrier)")
        parser.add_argument("--route-id", type=str, default=None, help="Route ID (if known)")

    def handle(self, *args, **options):
        filepath = options["filepath"]
        provider_id = options.get("provider_id")
        route_id = options.get("route_id")

        try:
            wb = openpyxl.load_workbook(filepath, data_only=True)
            ws = wb.worksheets[0]
        except Exception as e:
            self.stdout.write(self.style.ERROR(f"Error reading XLSX: {e}"))
            return

        # Expected columns: POR, POL, DESTINO, VIA, PAIS, ZONA, T.T., FREC., NOTAS, MON, MIN, W/M, VIGENCIA
        # Minimal: route, rate_concept, sell (currency, min, wm are optional)
        created_tariffs = created_lines = 0

        for row_idx, row in enumerate(ws.iter_rows(values_only=True), 1):
            if row_idx == 1:  # skip header
                continue
            if not row[0]:  # empty row
                continue

            try:
                # Map columns (adjust if needed)
                por, pol, destino, via, pais, zona, tt, freq, notas, mon, min_charge, wm_ratio, valid_from = row[:13]

                # Create/get tariff (use first tariff or create one per file)
                tariff, created = Tariff.objects.get_or_create(
                    tariff_number=f"IMPORT-{por}-{valid_from}" if valid_from else "IMPORT-AUTO",
                    defaults={
                        "route_id": route_id or "1",  # placeholder
                        "carrier_id": provider_id or "1",  # placeholder
                        "valid_from": valid_from or "2026-06-01",
                        "valid_to": "2026-12-31",
                        "status": "draft",
                    },
                )
                if created:
                    created_tariffs += 1

                # Create tariff line
                rate_concept_code = notas.split()[0] if notas else "FREIGHT"
                try:
                    rate_concept = RateConcept.objects.get(code=rate_concept_code)
                except RateConcept.DoesNotExist:
                    self.stdout.write(
                        self.style.WARNING(
                            f"Row {row_idx}: RateConcept '{rate_concept_code}' not found, skipping"
                        )
                    )
                    continue

                currency_obj = None
                if mon:
                    try:
                        currency_obj = Currency.objects.get(code=mon)
                    except Currency.DoesNotExist:
                        pass

                line = TariffLine.objects.create(
                    tariff=tariff,
                    rate_concept=rate_concept,
                    sell=Decimal(str(row[10])) if isinstance(row[10], (int, float)) else Decimal("0.00"),
                    currency=currency_obj,
                    minimum_amount=Decimal(str(min_charge)) if isinstance(min_charge, (int, float)) else Decimal("0.00"),
                    wm_ratio_kg_per_cbm=int(wm_ratio) if isinstance(wm_ratio, (int, float)) else 1000,
                    calc_method="wm",
                    notes=f"Imported: {notas or ''}",
                )
                created_lines += 1
            except Exception as e:
                self.stdout.write(self.style.WARNING(f"Row {row_idx}: {e}"))

        self.stdout.write(
            self.style.SUCCESS(
                f"✅ Import complete: {created_tariffs} tariffs, {created_lines} lines"
            )
        )
