"""
EPIC-10: Finance & Export Service
Handles export of financial data to external systems (CSV, XLSX, JSON).
"""
import json
import logging
import csv
from datetime import datetime
from decimal import Decimal
from io import BytesIO, StringIO
from uuid import uuid4

from django.utils import timezone
from django.apps import apps

logger = logging.getLogger(__name__)


class FinanceExportService:
    """Service for exporting financial data from quotations, bookings, shipments."""

    @staticmethod
    def create_export_lines_from_quotation(quotation):
        """Create FinanceExportLine entries from a Quotation and its lines."""
        FinanceExportLine = apps.get_model('core', 'FinanceExportLine')
        lines_created = []

        try:
            for quote_line in quotation.lines.all():
                line, created = FinanceExportLine.objects.get_or_create(
                    quotation=quotation,
                    quotation_line=quote_line,
                    source_type=FinanceExportLine.SourceType.QUOTATION,
                    defaults={
                        'customer_party': quotation.customer_party,
                        'currency': quotation.currency,
                        'cost_amount': getattr(quote_line, 'cost_amount', Decimal("0.00")) or Decimal("0.00"),
                        'sell_amount': getattr(quote_line, 'sell_amount', Decimal("0.00")) or Decimal("0.00"),
                        'reference': f"QT-{quotation.quotation_number}-L{getattr(quote_line, 'line_number', '')}",
                        'description': getattr(quote_line, 'description', '') or "",
                        'amount': getattr(quote_line, 'amount', Decimal("0.00")) or Decimal("0.00"),
                    }
                )
                if created:
                    lines_created.append(line)

            logger.info(f"Created {len(lines_created)} export lines from quotation {quotation.quotation_number}")
            return lines_created
        except Exception as exc:
            logger.error(f"Error creating export lines from quotation: {exc}")
            raise

    @staticmethod
    def create_export_lines_from_booking(booking):
        """Create FinanceExportLine entries from a Booking."""
        FinanceExportLine = apps.get_model('core', 'FinanceExportLine')

        try:
            # Get customer party (shipper or consignee)
            customer = getattr(booking, 'shipper_party', None) or getattr(booking, 'consignee_party', None)

            line, created = FinanceExportLine.objects.get_or_create(
                booking=booking,
                source_type=FinanceExportLine.SourceType.BOOKING,
                defaults={
                    'customer_party': customer,
                    'currency': getattr(booking, 'currency', None),
                    'sell_amount': Decimal("0.00"),
                    'reference': booking.booking_number,
                    'description': f"Booking {booking.booking_number}",
                    'amount': Decimal("0.00"),
                }
            )
            if created:
                logger.info(f"Created export line from booking {booking.booking_number}")
                return [line]
            return []
        except Exception as exc:
            logger.error(f"Error creating export line from booking: {exc}")
            raise

    @staticmethod
    def create_export_lines_from_shipment(shipment):
        """Create FinanceExportLine entries from a Shipment."""
        FinanceExportLine = apps.get_model('core', 'FinanceExportLine')

        try:
            # Link to associated bookings for financial data
            bookings = shipment.bookings.all()
            lines_created = []

            for booking in bookings:
                customer = getattr(booking, 'shipper_party', None) or getattr(booking, 'consignee_party', None)
                line, created = FinanceExportLine.objects.get_or_create(
                    shipment=shipment,
                    booking=booking,
                    source_type=FinanceExportLine.SourceType.SHIPMENT,
                    defaults={
                        'customer_party': customer,
                        'currency': getattr(booking, 'currency', None),
                        'sell_amount': Decimal("0.00"),
                        'reference': f"SH-{shipment.shipment_number}",
                        'description': f"Shipment {shipment.shipment_number}",
                        'amount': Decimal("0.00"),
                    }
                )
                if created:
                    lines_created.append(line)

            logger.info(f"Created {len(lines_created)} export lines from shipment {shipment.shipment_number}")
            return lines_created
        except Exception as exc:
            logger.error(f"Error creating export lines from shipment: {exc}")
            raise

    @staticmethod
    def generate_export_batch(source_type=None, export_format="json", filters=None):
        """Generate and prepare a FinanceExportBatch for export."""
        FinanceExportBatch = apps.get_model('core', 'FinanceExportBatch')
        FinanceExportLine = apps.get_model('core', 'FinanceExportLine')

        try:
            batch_id = f"EXP-{datetime.now().strftime('%Y%m%d%H%M%S')}-{str(uuid4())[:8]}"

            # Query lines
            queryset = FinanceExportLine.objects.filter(exported=False)
            if source_type:
                queryset = queryset.filter(source_type=source_type)

            if not queryset.exists():
                logger.warning(f"No lines to export for batch {batch_id}")
                return None

            # Create batch
            batch = FinanceExportBatch.objects.create(
                batch_id=batch_id,
                export_format=export_format,
                status=FinanceExportBatch.Status.READY,
                notes=f"Prepared at {timezone.now()}"
            )

            # Mark lines with batch ID
            queryset.update(export_batch_id=batch_id)

            logger.info(f"Generated batch {batch_id} with {queryset.count()} lines in {export_format} format")
            return batch
        except Exception as exc:
            logger.error(f"Error generating export batch: {exc}")
            raise

    @staticmethod
    def export_batch_to_csv(batch):
        """Export a FinanceExportBatch to CSV format."""
        FinanceExportLine = apps.get_model('core', 'FinanceExportLine')

        try:
            lines = FinanceExportLine.objects.filter(export_batch_id=batch.batch_id)

            output = StringIO()
            writer = csv.DictWriter(
                output,
                fieldnames=[
                    'reference', 'source_type', 'customer_party', 'currency',
                    'cost_amount', 'sell_amount', 'tax_amount', 'description'
                ]
            )
            writer.writeheader()

            for line in lines:
                writer.writerow({
                    'reference': line.reference,
                    'source_type': line.get_source_type_display(),
                    'customer_party': str(line.customer_party) if line.customer_party else "",
                    'currency': str(line.currency) if line.currency else "",
                    'cost_amount': str(line.cost_amount),
                    'sell_amount': str(line.sell_amount),
                    'tax_amount': str(line.tax_amount),
                    'description': line.description,
                })

            csv_data = output.getvalue()
            output.close()

            logger.info(f"Exported batch {batch.batch_id} to CSV ({len(lines)} lines)")
            return csv_data.encode('utf-8')
        except Exception as exc:
            logger.error(f"Error exporting batch to CSV: {exc}")
            raise

    @staticmethod
    def export_batch_to_json(batch):
        """Export a FinanceExportBatch to JSON format."""
        FinanceExportLine = apps.get_model('core', 'FinanceExportLine')

        try:
            lines = FinanceExportLine.objects.filter(export_batch_id=batch.batch_id)
            data = {
                'batch_id': batch.batch_id,
                'export_format': batch.export_format,
                'status': batch.status,
                'exported_at': batch.exported_at.isoformat() if batch.exported_at else None,
                'line_count': lines.count(),
                'lines': []
            }

            for line in lines:
                data['lines'].append({
                    'id': str(line.id),
                    'reference': line.reference,
                    'source_type': line.source_type,
                    'customer_party': str(line.customer_party) if line.customer_party else None,
                    'currency': str(line.currency.code) if line.currency else None,
                    'cost_amount': str(line.cost_amount),
                    'sell_amount': str(line.sell_amount),
                    'tax_amount': str(line.tax_amount),
                    'description': line.description,
                    'created_at': line.created_at.isoformat(),
                })

            json_data = json.dumps(data, indent=2, default=str)
            logger.info(f"Exported batch {batch.batch_id} to JSON ({len(lines)} lines)")
            return json_data.encode('utf-8')
        except Exception as exc:
            logger.error(f"Error exporting batch to JSON: {exc}")
            raise

    @staticmethod
    def export_batch_to_xlsx(batch):
        """Export a FinanceExportBatch to XLSX format (requires openpyxl)."""
        FinanceExportLine = apps.get_model('core', 'FinanceExportLine')

        try:
            import openpyxl
            from openpyxl.styles import Font, PatternFill
        except ImportError:
            logger.warning("openpyxl not installed, returning JSON instead")
            return FinanceExportService.export_batch_to_json(batch)

        try:
            lines = FinanceExportLine.objects.filter(export_batch_id=batch.batch_id)

            wb = openpyxl.Workbook()
            ws = wb.active
            ws.title = "Finance Export"

            # Header row
            headers = ['Reference', 'Source Type', 'Customer Party', 'Currency',
                       'Cost Amount', 'Sell Amount', 'Tax Amount', 'Description']
            for col, header in enumerate(headers, 1):
                cell = ws.cell(row=1, column=col, value=header)
                cell.font = Font(bold=True)
                cell.fill = PatternFill(start_color="4472C4", end_color="4472C4", fill_type="solid")
                cell.font = Font(bold=True, color="FFFFFF")

            # Data rows
            for row, line in enumerate(lines, 2):
                ws.cell(row=row, column=1, value=line.reference)
                ws.cell(row=row, column=2, value=line.get_source_type_display())
                ws.cell(row=row, column=3, value=str(line.customer_party) if line.customer_party else "")
                ws.cell(row=row, column=4, value=str(line.currency.code) if line.currency else "")
                ws.cell(row=row, column=5, value=float(line.cost_amount))
                ws.cell(row=row, column=6, value=float(line.sell_amount))
                ws.cell(row=row, column=7, value=float(line.tax_amount))
                ws.cell(row=row, column=8, value=line.description)

            # Auto-size columns
            for col in range(1, len(headers) + 1):
                ws.column_dimensions[openpyxl.utils.get_column_letter(col)].width = 18

            # Save to BytesIO
            output = BytesIO()
            wb.save(output)
            output.seek(0)
            xlsx_data = output.read()
            output.close()

            logger.info(f"Exported batch {batch.batch_id} to XLSX ({len(lines)} lines)")
            return xlsx_data
        except Exception as exc:
            logger.error(f"Error exporting batch to XLSX: {exc}")
            raise

    @staticmethod
    def mark_batch_exported(batch):
        """Mark batch and associated lines as exported."""
        FinanceExportLine = apps.get_model('core', 'FinanceExportLine')

        try:
            batch.status = batch.Status.EXPORTED
            batch.exported_at = timezone.now()
            batch.save(update_fields=['status', 'exported_at', 'updated_at'])

            lines = FinanceExportLine.objects.filter(export_batch_id=batch.batch_id)
            lines.update(exported=True)

            logger.info(f"Marked batch {batch.batch_id} and {lines.count()} lines as exported")
            return batch
        except Exception as exc:
            logger.error(f"Error marking batch as exported: {exc}")
            raise
