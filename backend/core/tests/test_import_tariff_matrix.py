from __future__ import annotations

from io import StringIO
from pathlib import Path
from tempfile import NamedTemporaryFile
from zipfile import ZipFile

from django.core.management import call_command
from django.test import TestCase

from core.models import Currency, Location, Party, PartyRole, PartyRoleAssignment, RateConcept, Route, Tariff, TariffLine


def _inline_cell(ref: str, value: str) -> str:
    return f'<c r="{ref}" t="inlineStr"><is><t>{value}</t></is></c>'


def _write_minimal_xlsx(path: Path, rows: list[list[str]]) -> None:
    def cell_ref(col: int, row: int) -> str:
        letters = ""
        col += 1
        while col:
            col, remainder = divmod(col - 1, 26)
            letters = chr(65 + remainder) + letters
        return f"{letters}{row}"

    sheet_rows = []
    for r_idx, row in enumerate(rows, start=1):
        cells = "".join(_inline_cell(cell_ref(c_idx, r_idx), str(value)) for c_idx, value in enumerate(row))
        sheet_rows.append(f'<row r="{r_idx}">{cells}</row>')
    sheet_xml = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
        f"<sheetData>{''.join(sheet_rows)}</sheetData>"
        "</worksheet>"
    )
    with ZipFile(path, "w") as zf:
        zf.writestr("xl/worksheets/sheet1.xml", sheet_xml)


class ImportTariffMatrixCommandTest(TestCase):
    def setUp(self):
        self.currency = Currency.objects.create(code="EUR", name="Euro", symbol="€")
        self.rate_concept = RateConcept.objects.create(
            code="freight",
            name="Ocean freight",
            category="freight",
            default_unit=RateConcept.ChargeUnit.WM,
        )
        self.origin = Location.objects.create(
            name="Valencia",
            mode=Location.Mode.SEA,
            country="ES",
            city="Valencia",
            unlocode="ESVLC",
            location_type=Location.LocationType.PORT,
        )
        self.destination = Location.objects.create(
            name="Luanda",
            mode=Location.Mode.SEA,
            country="AO",
            city="Luanda",
            unlocode="AOLAD",
            location_type=Location.LocationType.PORT,
        )
        self.route = Route.objects.create(
            origin_location=self.origin,
            destination_location=self.destination,
            origin_country="ES",
            destination_country="AO",
            mode=Route.Mode.SEA,
            operation_direction=Route.Direction.EXPORT,
            transport=Route.Transport.FCL,
        )
        self.role, _ = PartyRole.objects.get_or_create(
            code="ocean_carrier",
            defaults={"name": "Ocean carrier"},
        )
        self.carrier = Party.objects.create(name="Carrier One", country="ES", city="Madrid")
        PartyRoleAssignment.objects.create(party=self.carrier, role=self.role)

    def test_imports_one_row_from_minimal_xlsx(self):
        headers = [
            "POR (COD)", "POR", "POL (COD)", "POL", "DESTINO (COD)", "DESTINO", "VIA (COD)", "VIA",
            "PAIS DESTINO", "ZONA", "T.T.", "FREC.", "NOTAS", "MON.", "MIN.", "W/M", "VIGENCIA DESDE",
        ]
        row = [
            "ESVLC", "Valencia", "ESVLC", "Valencia", "AOLAD", "Luanda", "AOLAD", "Luanda",
            "Angola", "Africa", "33", "QUINCENAL", "AMS DAT HSC", "EUR", "155", "155", "03/06/2026",
        ]
        with NamedTemporaryFile(suffix=".xlsx") as tmp:
            _write_minimal_xlsx(Path(tmp.name), [headers, row])
            out = StringIO()
            call_command(
                "import_tariff_matrix",
                file=tmp.name,
                carrier=str(self.carrier.pk),
                currency="EUR",
                stdout=out,
            )

        self.assertEqual(Tariff.objects.count(), 1)
        self.assertEqual(TariffLine.objects.count(), 1)
        tariff = Tariff.objects.select_related("route", "carrier", "currency").first()
        assert tariff is not None
        self.assertEqual(tariff.route, self.route)
        self.assertEqual(tariff.carrier, self.carrier)
        self.assertEqual(tariff.currency, self.currency)
        line = TariffLine.objects.select_related("tariff", "rate_concept").first()
        assert line is not None
        self.assertEqual(line.rate_concept, self.rate_concept)
        self.assertEqual(line.minimum_amount, 155)
        self.assertEqual(line.cost, 155)
        self.assertEqual(line.sell, 155)
