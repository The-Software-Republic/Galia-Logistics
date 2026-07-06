"""
# (16) Archivo de Auditoría - Signals
Señales post_save y post_delete para registrar cambios en modelos críticos:
Client, ClientPriceList, Quotation, Invoice.

También dispara tareas asíncronas de Celery:
- Generación de PDF al crear/enviar factura
- Recálculo de riesgo al modificar pagos
"""
import logging

from django.db.models.signals import post_save, post_delete
from django.dispatch import receiver
from django.forms.models import model_to_dict

from .models import (
    AuditLog, Client, ClientPriceList, Quotation, Invoice, Payment,
    QuotationLine, FinanceExportLine, FinanceExportBatch,
    Booking, Shipment, WarehouseReception, Container, Cargo, Package,
    BillOfLading, TransportDocument, File, AgentCommunicationPacket,
)

logger = logging.getLogger(__name__)

AUDITED_MODELS = [
    # Legacy models
    Client, ClientPriceList, Quotation, Invoice,
    # Financial models (money changes)
    QuotationLine, FinanceExportLine, FinanceExportBatch,
    # Cargo models (cargo changes)
    Booking, Shipment, WarehouseReception, Container, Cargo, Package,
    # Document and release models
    BillOfLading, TransportDocument, File, AgentCommunicationPacket,
]


def _serialize(instance):
    """Serializa un modelo a dict JSON-compatible."""
    from decimal import Decimal
    from django.db.models.fields.files import FieldFile
    data = model_to_dict(instance)
    result = {}
    for key, value in data.items():
        if value is None:
            result[key] = None
        elif isinstance(value, Decimal):
            result[key] = str(value)
        elif isinstance(value, FieldFile):
            result[key] = value.name if value else None
        elif hasattr(value, "isoformat"):
            result[key] = value.isoformat()
        elif hasattr(value, "hex"):  # UUID
            result[key] = str(value)
        elif isinstance(value, (str, int, float, bool)):
            result[key] = value
        elif isinstance(value, (dict, list)):
            result[key] = value
        else:
            result[key] = str(value)
    return result


# ==============================================================================
# (16) Auditoría automática
# ==============================================================================
@receiver(post_save)
def audit_post_save(sender, instance, created, **kwargs):
    """Registra CREATE y UPDATE en modelos auditados."""
    if sender not in AUDITED_MODELS:
        return

    from .middleware import get_current_user
    user = get_current_user()
    if user and not user.is_authenticated:
        user = None

    # For UPDATE, try to get old value from update_fields context if available.
    # Note: Django signals don't natively provide the old values, so we store
    # the current state. For detailed field-level tracking, use pre_save signals.
    old_value = None
    if not created and hasattr(instance, '_audit_old_value'):
        old_value = instance._audit_old_value

    AuditLog.objects.create(
        user=user,
        action=AuditLog.Action.CREATE if created else AuditLog.Action.UPDATE,
        model_name=sender.__name__,
        object_id=str(instance.pk),
        old_value=old_value,
        new_value=_serialize(instance),
    )


@receiver(post_delete)
def audit_post_delete(sender, instance, **kwargs):
    """Registra DELETE en modelos auditados."""
    if sender not in AUDITED_MODELS:
        return

    from .middleware import get_current_user
    user = get_current_user()
    if user and not user.is_authenticated:
        user = None

    AuditLog.objects.create(
        user=user,
        action=AuditLog.Action.DELETE,
        model_name=sender.__name__,
        object_id=str(instance.pk),
        old_value=_serialize(instance),
        new_value=None,
    )


# ==============================================================================
# (8) Generación automática de PDF al crear factura
# ==============================================================================
@receiver(post_save, sender=Invoice)
def trigger_invoice_pdf_generation(sender, instance, created, **kwargs):
    """
    # (8) Motor de Facturación
    Dispara generación de PDF vía Celery al crear una factura.
    """
    if created:
        try:
            from core.tasks import generate_invoice_pdf
            generate_invoice_pdf.delay(str(instance.pk))
            logger.info(
                "PDF generation task queued for invoice %s",
                instance.invoice_number,
            )
        except Exception as exc:
            logger.warning(
                "Could not queue PDF task for %s: %s",
                instance.invoice_number, exc,
            )


# ==============================================================================
# (9, 17) Recálculo de riesgo al completar pago
# ==============================================================================
@receiver(post_save, sender=Payment)
def trigger_risk_recalculation(sender, instance, **kwargs):
    """
    # (9) Conciliador de Cobros / (17) Semáforo de Riesgo
    Al guardar un pago, recalcula el riesgo del cliente asociado.
    """
    update_fields = kwargs.get("update_fields")
    if update_fields and "status" in update_fields:
        try:
            client = instance.invoice.client
            client.update_risk_status()
            logger.info(
                "Risk recalculated for %s after payment update",
                client.business_name,
            )
        except Exception as exc:
            logger.warning(
                "Could not recalculate risk for payment %s: %s",
                instance.pk, exc,
            )


# ==============================================================================
# EPIC-9: T10.3 Auto-update Shipment status via EventTracking
# ==============================================================================
@receiver(post_save, sender=lambda: __import__('django.apps', fromlist=['apps']).apps.get_model('core', 'EventTracking'))
def update_shipment_status_from_event(sender, instance, created, **kwargs):
    """
    T10.3: Auto-update Shipment status when operational events are recorded.
    Maps event_codes to shipment statuses.
    """
    if not created or not instance.shipment:
        return

    event_code = instance.event_code.lower()
    event_type = instance.event_type

    # Only process OPERATIONAL events
    if event_type != 'OPERATIONAL':
        return

    # Map event_code to shipment status
    status_map = {
        'loaded': 'LOADED',
        'departed': 'TRANSITING',
        'arrived_pod': 'ARRIVED_POD',
        'customs_cleared': 'CUSTOMS_CLEARED',
        'delivered': 'DELIVERED',
    }

    new_status = status_map.get(event_code)
    if new_status and instance.shipment.status != new_status:
        try:
            instance.shipment.status = new_status
            instance.shipment.save(update_fields=['status', 'updated_at'])
            logger.info(
                f"Shipment {instance.shipment.shipment_number} status updated to {new_status} via event {event_code}"
            )
        except Exception as exc:
            logger.warning(
                f"Could not update shipment status: {exc}"
            )
