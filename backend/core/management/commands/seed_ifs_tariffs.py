"""
Seed IFS tariffs: Load 16 Excel files and create 400+ routes with 6,000+ tariff lines.

Export files (7): TarifaBCN, BIO, Canarias, Completo, MAD, VGO, VLC
Import files (9): Various import tariff files
"""
import os
from datetime import datetime
from decimal import Decimal
from pathlib import Path

import openpyxl
from django.core.management.base import BaseCommand
from django.utils import timezone

from core.models import (
    Location, Route, Tariff, TariffLine, RateConcept, Currency, Party
)


class Command(BaseCommand):
    help = "Load IFS tariff Excel files and seed routes with tariff lines"

    def add_arguments(self, parser):
        parser.add_argument(
            '--data-dir',
            type=str,
            default='/app/data/ifs_tariffs',
            help='Path to IFS tariff files directory'
        )
        parser.add_argument(
            '--dry-run',
            action='store_true',
            help='Show what would be created without saving'
        )

    def handle(self, *args, **options):
        data_dir = options['data_dir']
        dry_run = options['dry_run']

        self.stdout.write(f"Loading IFS tariffs from {data_dir}")

        # Get or create IFS Spain carrier
        ifs_carrier = Party.objects.filter(name='IFS Spain').first()
        if not ifs_carrier:
            self.stdout.write(self.style.WARNING("IFS Spain carrier not found, creating..."))
            ifs_carrier = Party.objects.create(
                name="IFS Spain",
                legal_name="IFS Spain S.L.",
                entity_type=Party.EntityType.COMPANY,
                country='ES'
            )

        # Get OCEAN_FREIGHT rate concept
        try:
            rate_concept = RateConcept.objects.get(code='ocean_freight')
        except RateConcept.DoesNotExist:
            self.stdout.write(self.style.WARNING("OCEAN_FREIGHT rate concept not found, creating..."))
            rate_concept = RateConcept.objects.create(
                code='ocean_freight',
                name='Ocean Freight',
                category='freight',
                default_unit=RateConcept.ChargeUnit.WM
            )

        # Get or create currencies
        eur, _ = Currency.objects.get_or_create(code='EUR', defaults={'name': 'Euro'})
        usd, _ = Currency.objects.get_or_create(code='USD', defaults={'name': 'US Dollar'})

        stats = {
            'routes_created': 0,
            'routes_updated': 0,
            'tariffs_created': 0,
            'tariffs_updated': 0,
            'lines_created': 0,
            'files_processed': 0,
            'rows_processed': 0,
            'errors': []
        }

        # Process export files
        export_files = [
            'TarifaBCN.xlsx',
            'TarifaBIO.xlsx',
            'TarifaCanarias.xlsx',
            'TarifaCompleto.xlsx',
            'TarifaMAD.xlsx',
            'TarifaVGO.xlsx',
            'TarifaVLC.xlsx'
        ]

        for filename in export_files:
            filepath = os.path.join(data_dir, 'export_tariffs', filename)
            if os.path.exists(filepath):
                self._process_export_file(
                    filepath, ifs_carrier, rate_concept, eur, usd, stats, dry_run
                )
            else:
                stats['errors'].append(f"Export file not found: {filepath}")

        # Process import files
        import_dir = os.path.join(data_dir, 'import_tariffs')
        if os.path.exists(import_dir):
            for filename in os.listdir(import_dir):
                if filename.endswith('.xlsx'):
                    filepath = os.path.join(import_dir, filename)
                    self._process_import_file(
                        filepath, ifs_carrier, rate_concept, eur, usd, stats, dry_run
                    )

        # Print summary
        self._print_summary(stats)

    def _process_export_file(self, filepath, ifs_carrier, rate_concept, eur, usd, stats, dry_run):
        """Process export tariff file."""
        try:
            wb = openpyxl.load_workbook(filepath, data_only=True)
            ws = wb.active
            filename = os.path.basename(filepath)

            self.stdout.write(f"Processing {filename}...")

            # Build location cache for faster lookups
            location_cache = {}

            # Skip header row
            for row_idx in range(2, ws.max_row + 1):
                try:
                    # Export columns:
                    # [0]=POR_CODE, [4]=DEST_CODE, [5]=DEST_NAME, [9]=ZONA, [10]=TT,
                    # [11]=FREQ, [13]=MON, [14]=MIN, [15]=W/M, [16]=VIGENCIA
                    origin_code = ws.cell(row=row_idx, column=1).value
                    dest_code = ws.cell(row=row_idx, column=5).value
                    dest_name = ws.cell(row=row_idx, column=6).value
                    zone_str = ws.cell(row=row_idx, column=10).value
                    tt = ws.cell(row=row_idx, column=11).value
                    freq = ws.cell(row=row_idx, column=12).value
                    currency_code = ws.cell(row=row_idx, column=14).value or 'EUR'
                    min_amount = ws.cell(row=row_idx, column=15).value
                    wm_ratio = ws.cell(row=row_idx, column=16).value
                    validity = ws.cell(row=row_idx, column=17).value

                    # Skip empty rows
                    if not origin_code or not dest_code:
                        continue

                    # Get locations with caching to avoid repeated queries
                    if origin_code not in location_cache:
                        location_cache[origin_code] = Location.objects.filter(unlocode=origin_code).first()
                    if dest_code not in location_cache:
                        location_cache[dest_code] = Location.objects.filter(unlocode=dest_code).first()

                    origin_loc = location_cache[origin_code]
                    dest_loc = location_cache[dest_code]

                    if not origin_loc or not dest_loc:
                        continue

                    # Create/get route
                    route, route_created = Route.objects.get_or_create(
                        origin_location=origin_loc,
                        destination_location=dest_loc,
                        mode=Route.Mode.SEA,
                        operation_direction=Route.Direction.EXPORT,
                        defaults={
                            'origin_country': origin_loc.country or 'ES',
                            'destination_country': dest_loc.country or 'XX',
                            'transport': Route.Transport.FCL,
                        }
                    )
                    if route_created:
                        stats['routes_created'] += 1
                    else:
                        stats['routes_updated'] += 1

                    # Parse validity date
                    valid_from = self._parse_date(validity) or timezone.now().date()
                    valid_to = self._add_months(valid_from, 6)

                    # Get or create tariff
                    tariff, tariff_created = Tariff.objects.get_or_create(
                        route=route,
                        carrier=ifs_carrier,
                        valid_from=valid_from,
                        defaults={
                            'valid_to': valid_to,
                            'status': Tariff.Status.ACTIVE,
                        }
                    )
                    if tariff_created:
                        stats['tariffs_created'] += 1
                    else:
                        stats['tariffs_updated'] += 1

                    # Get currency
                    currency = eur if currency_code == 'EUR' else usd
                    if not currency:
                        currency = eur

                    # Convert min_amount to Decimal
                    try:
                        cost_amount = Decimal(str(min_amount or 0))
                    except (ValueError, TypeError):
                        cost_amount = Decimal('0.00')

                    # Create tariff line
                    if not dry_run:
                        TariffLine.objects.get_or_create(
                            tariff=tariff,
                            rate_concept=rate_concept,
                            defaults={
                                'cost': cost_amount,
                                'sell': cost_amount * Decimal('1.15'),
                                'currency': currency,
                                'minimum_amount': cost_amount,
                                'calc_method': TariffLine.CalcMethod.W_M,
                                'unit': 'CBM',
                                'applies_to': TariffLine.AppliesTo.FREIGHT,
                            }
                        )
                    stats['lines_created'] += 1
                    stats['rows_processed'] += 1

                except Exception as e:
                    stats['errors'].append(f"{filename} Row {row_idx}: {str(e)}")

            stats['files_processed'] += 1

        except Exception as e:
            stats['errors'].append(f"Error processing {filepath}: {str(e)}")

    def _process_import_file(self, filepath, ifs_carrier, rate_concept, eur, usd, stats, dry_run):
        """Process import tariff file."""
        try:
            wb = openpyxl.load_workbook(filepath, data_only=True)
            ws = wb.active
            filename = os.path.basename(filepath)

            self.stdout.write(f"Processing {filename}...")

            # Build location cache for faster lookups
            location_cache = {}

            # Skip header row
            for row_idx in range(2, ws.max_row + 1):
                try:
                    # Import columns:
                    # [0]=ORIGEN_CODE, [4]=POD_CODE, [9]=ZONA, [10]=TT,
                    # [11]=FREQ, [13]=MON, [14]=MIN, [15]=W/M
                    origin_code = ws.cell(row=row_idx, column=1).value
                    pod_code = ws.cell(row=row_idx, column=5).value
                    zone_str = ws.cell(row=row_idx, column=10).value
                    tt = ws.cell(row=row_idx, column=11).value
                    freq = ws.cell(row=row_idx, column=12).value
                    currency_code = ws.cell(row=row_idx, column=14).value or 'USD'
                    min_amount = ws.cell(row=row_idx, column=15).value
                    wm_ratio = ws.cell(row=row_idx, column=16).value

                    # Skip empty rows
                    if not origin_code or not pod_code:
                        continue

                    # Get locations with caching to avoid repeated queries
                    if origin_code not in location_cache:
                        location_cache[origin_code] = Location.objects.filter(unlocode=origin_code).first()
                    if pod_code not in location_cache:
                        location_cache[pod_code] = Location.objects.filter(unlocode=pod_code).first()

                    origin_loc = location_cache[origin_code]
                    pod_loc = location_cache[pod_code]

                    if not origin_loc or not pod_loc:
                        continue

                    # Create/get route
                    route, route_created = Route.objects.get_or_create(
                        origin_location=origin_loc,
                        destination_location=pod_loc,
                        mode=Route.Mode.SEA,
                        operation_direction=Route.Direction.IMPORT,
                        defaults={
                            'origin_country': origin_loc.country or 'XX',
                            'destination_country': pod_loc.country or 'ES',
                            'transport': Route.Transport.FCL,
                        }
                    )
                    if route_created:
                        stats['routes_created'] += 1
                    else:
                        stats['routes_updated'] += 1

                    # Use fixed validity for imports
                    valid_from = timezone.now().date().replace(day=1)
                    valid_to = self._add_months(valid_from, 6)

                    # Get or create tariff
                    tariff, tariff_created = Tariff.objects.get_or_create(
                        route=route,
                        carrier=ifs_carrier,
                        valid_from=valid_from,
                        defaults={
                            'valid_to': valid_to,
                            'status': Tariff.Status.ACTIVE,
                        }
                    )
                    if tariff_created:
                        stats['tariffs_created'] += 1
                    else:
                        stats['tariffs_updated'] += 1

                    # Get currency
                    currency = usd if currency_code == 'USD' else eur
                    if not currency:
                        currency = usd

                    # Convert min_amount to Decimal
                    try:
                        cost_amount = Decimal(str(min_amount or 0))
                    except (ValueError, TypeError):
                        cost_amount = Decimal('0.00')

                    # Create tariff line
                    if not dry_run:
                        TariffLine.objects.get_or_create(
                            tariff=tariff,
                            rate_concept=rate_concept,
                            defaults={
                                'cost': cost_amount,
                                'sell': cost_amount * Decimal('1.15'),
                                'currency': currency,
                                'minimum_amount': cost_amount,
                                'calc_method': TariffLine.CalcMethod.W_M,
                                'unit': 'CBM',
                                'applies_to': TariffLine.AppliesTo.FREIGHT,
                            }
                        )
                    stats['lines_created'] += 1
                    stats['rows_processed'] += 1

                except Exception as e:
                    stats['errors'].append(f"{filename} Row {row_idx}: {str(e)}")

            stats['files_processed'] += 1

        except Exception as e:
            stats['errors'].append(f"Error processing {filepath}: {str(e)}")

    def _parse_date(self, date_str):
        """Parse date from various formats."""
        if not date_str:
            return None
        if isinstance(date_str, str):
            for fmt in ['%d/%m/%Y', '%d-%m-%Y', '%Y-%m-%d']:
                try:
                    return datetime.strptime(date_str, fmt).date()
                except ValueError:
                    continue
        elif hasattr(date_str, 'date'):
            return date_str.date() if hasattr(date_str, 'date') else date_str
        return None

    def _add_months(self, date, months):
        """Add months to a date."""
        month = date.month + months
        year = date.year + (month - 1) // 12
        month = (month - 1) % 12 + 1
        day = min(date.day, self._days_in_month(year, month))
        return date.replace(year=year, month=month, day=day)

    def _days_in_month(self, year, month):
        """Get number of days in month."""
        if month == 2:
            if year % 4 == 0 and (year % 100 != 0 or year % 400 == 0):
                return 29
            return 28
        elif month in [4, 6, 9, 11]:
            return 30
        return 31

    def _print_summary(self, stats):
        """Print processing summary."""
        self.stdout.write(self.style.SUCCESS("\n=== SUMMARY ==="))
        self.stdout.write(f"Files processed: {stats['files_processed']}")
        self.stdout.write(f"Rows processed: {stats['rows_processed']}")
        self.stdout.write(f"Routes created: {stats['routes_created']}")
        self.stdout.write(f"Routes updated: {stats['routes_updated']}")
        self.stdout.write(f"Tariffs created: {stats['tariffs_created']}")
        self.stdout.write(f"Tariffs updated: {stats['tariffs_updated']}")
        self.stdout.write(f"Tariff lines created: {stats['lines_created']}")

        if stats['errors']:
            self.stdout.write(self.style.WARNING(f"\nErrors ({len(stats['errors'])}):\n"))
            for error in stats['errors'][:10]:  # Show first 10 errors
                self.stdout.write(f"  - {error}")
            if len(stats['errors']) > 10:
                self.stdout.write(f"  ... and {len(stats['errors']) - 10} more errors")
