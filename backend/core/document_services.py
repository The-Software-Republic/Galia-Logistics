"""
EPIC-7: Servicios para generación de documentos de transporte (BL, SI).
T7.3-T7.7: PDF generation, XML generation, EDI stub.
"""
from io import BytesIO
from datetime import datetime
from decimal import Decimal
from xml.etree.ElementTree import Element, SubElement, tostring
import logging

from django.db import transaction
from django.utils import timezone

from .models import BillOfLading, ShippingInstruction, File
from .minio_service import MinioService

logger = logging.getLogger(__name__)


class BillOfLadingService:
    """T7.3-T7.4: BL generation (PDF + MinIO)."""

    @staticmethod
    @transaction.atomic
    def generate_bill_of_lading_pdf(bl: BillOfLading) -> File:
        """
        T7.3: Generate BL PDF document.
        Returns File object with PDF stored in MinIO.
        """
        try:
            from reportlab.lib.pagesizes import letter
            from reportlab.lib.units import inch
            from reportlab.pdfgen import canvas
        except ImportError:
            raise ImportError("reportlab required: pip install reportlab>=4.0.0")

        # Create PDF in memory
        pdf_buffer = BytesIO()
        c = canvas.Canvas(pdf_buffer, pagesize=letter)
        width, height = letter

        # Header
        c.setFont("Helvetica-Bold", 16)
        c.drawString(inch, height - inch, "BILL OF LADING")

        # BL Details
        c.setFont("Helvetica", 10)
        y_pos = height - 1.5 * inch

        details = [
            f"BL Number: {bl.bl_number}",
            f"BL Type: {bl.get_bl_type_display()}",
            f"Release Status: {bl.get_release_status_display()}",
            f"Date: {bl.created_at.strftime('%Y-%m-%d')}",
            "",
            "SHIPMENT DETAILS:",
            f"Origin: {bl.origin_location.city if bl.origin_location else 'N/A'}",
            f"Destination: {bl.destination_location.city if bl.destination_location else 'N/A'}",
            f"Loading: {bl.loading_location.city if bl.loading_location else 'N/A'}",
            f"Delivery: {bl.delivery_location.city if bl.delivery_location else 'N/A'}",
            "",
            "PARTIES:",
            f"Customer: {bl.customer_party.name if bl.customer_party else 'N/A'}",
            f"Shipper: {bl.shipper_party.name if bl.shipper_party else 'N/A'}",
            f"Consignee: {bl.consignee_party.name if bl.consignee_party else 'N/A'}",
        ]

        for detail in details:
            if detail:
                c.drawString(inch, y_pos, detail)
            y_pos -= 0.2 * inch

        c.save()
        pdf_buffer.seek(0)

        # Store in MinIO
        minio = MinioService()
        file_name = f"bills-of-lading/{bl.id}.pdf"
        file_url = minio.upload_file(
            bucket_name="documents",
            file_name=file_name,
            file_data=pdf_buffer.getvalue(),
            content_type="application/pdf"
        )

        # Create File record
        file_obj, created = File.objects.update_or_create(
            object_type="bill_of_lading",
            object_id=str(bl.id),
            defaults={
                "file_name": f"BL-{bl.bl_number}.pdf",
                "file_type": "pdf",
                "file_path": file_url,
                "file_size": len(pdf_buffer.getvalue()),
                "uploaded_at": timezone.now(),
            }
        )
        return file_obj

    @staticmethod
    @transaction.atomic
    def generate_master_bill_of_lading(bls: list) -> BillOfLading:
        """
        T7.4: Generate MBL from multiple HBLs.
        Creates a master BL that consolidates multiple house BLs.
        """
        if not bls:
            raise ValueError("At least one HBL required to generate MBL")

        # Use shipment from first BL
        shipment = bls[0].shipment
        if not shipment:
            raise ValueError("HBLs must be linked to a shipment")

        # Create MBL
        mbl_number = f"MBL-{shipment.shipment_number}"
        mbl, created = BillOfLading.objects.get_or_create(
            bl_number=mbl_number,
            defaults={
                "bl_type": BillOfLading.BLType.MBL,
                "release_status": BillOfLading.ReleaseStatus.DRAFT,
                "shipment": shipment,
                "origin_location": bls[0].origin_location,
                "destination_location": bls[0].destination_location,
                "loading_location": bls[0].loading_location,
                "delivery_location": bls[0].delivery_location,
                "customer_party": shipment.customer_party,
            }
        )

        # Link HBLs to MBL via File object (consolidation reference)
        for hbl in bls:
            hbl.bill_of_lading_mbl = mbl
            hbl.save(update_fields=["bill_of_lading_mbl"])

        logger.info(f"Created MBL: {mbl.bl_number} consolidating {len(bls)} HBLs")
        return mbl


class ShippingInstructionService:
    """T7.6-T7.7: SI generation (XML + EDI stub)."""

    @staticmethod
    def generate_shipping_instruction_xml(si: ShippingInstruction) -> str:
        """
        T7.6: Generate SI as XML document.
        Returns XML string ready for EDI transmission.
        """
        root = Element('ShippingInstruction')
        root.set('xmlns', 'urn:galia:logistics:si:v1')

        # Header
        header = SubElement(root, 'Header')
        SubElement(header, 'SINumber').text = si.si_number
        SubElement(header, 'CreatedDate').text = si.created_at.isoformat()
        SubElement(header, 'Status').text = si.status

        # Booking reference
        if si.booking:
            booking = SubElement(root, 'Booking')
            SubElement(booking, 'BookingNumber').text = si.booking.booking_number
            SubElement(booking, 'Status').text = si.booking.status

        # Shipment details
        if si.booking and si.booking.shipment:
            shipment = SubElement(root, 'Shipment')
            SubElement(shipment, 'ShipmentNumber').text = si.booking.shipment.shipment_number
            SubElement(shipment, 'Vessel').text = si.booking.shipment.vessel
            SubElement(shipment, 'Voyage').text = si.booking.shipment.voyage

            # Locations
            if si.booking.shipment.pol_location:
                SubElement(shipment, 'POL').text = si.booking.shipment.pol_location.unlocode
            if si.booking.shipment.pod_location:
                SubElement(shipment, 'POD').text = si.booking.shipment.pod_location.unlocode

        # Cargo details
        if si.cargo_description:
            cargo = SubElement(root, 'Cargo')
            SubElement(cargo, 'Description').text = si.cargo_description
            if si.packages_count:
                SubElement(cargo, 'PackageCount').text = str(si.packages_count)
            if si.gross_weight_kg:
                SubElement(cargo, 'GrossWeight').text = str(si.gross_weight_kg)
            if si.volume_cbm:
                SubElement(cargo, 'Volume').text = str(si.volume_cbm)

        # Parties
        parties = SubElement(root, 'Parties')
        if si.shipper_party:
            shipper = SubElement(parties, 'Shipper')
            SubElement(shipper, 'Name').text = si.shipper_party.name
            SubElement(shipper, 'Country').text = si.shipper_party.country or ''

        if si.consignee_party:
            consignee = SubElement(parties, 'Consignee')
            SubElement(consignee, 'Name').text = si.consignee_party.name
            SubElement(consignee, 'Country').text = si.consignee_party.country or ''

        if si.notify_party:
            notify = SubElement(parties, 'NotifyParty')
            SubElement(notify, 'Name').text = si.notify_party.name
            SubElement(notify, 'Country').text = si.notify_party.country or ''

        return tostring(root, encoding='unicode')

    @staticmethod
    @transaction.atomic
    def send_shipping_instruction_edi(si: ShippingInstruction) -> dict:
        """
        T7.7: EDI stub - marks SI as sent, generates tracking record.
        In production, would integrate with EDI provider (SMDG, etc).
        """
        if si.status not in [ShippingInstruction.Status.DRAFT, ShippingInstruction.Status.PENDING]:
            raise ValueError(f"Cannot send SI in {si.status} status")

        # Generate XML
        xml_content = ShippingInstructionService.generate_shipping_instruction_xml(si)

        # Mark as sent
        si.status = ShippingInstruction.Status.SENT
        si.sent_at = timezone.now()
        si.save(update_fields=['status', 'sent_at'])

        logger.info(
            f"SI {si.si_number} marked as SENT. "
            f"EDI transmission stub (in production: send to SMDG/carrier EDI port)"
        )

        return {
            "si_number": si.si_number,
            "status": "sent",
            "sent_at": si.sent_at.isoformat(),
            "xml_length": len(xml_content),
        }
