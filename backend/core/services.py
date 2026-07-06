"""
ClientHub - Servicios de lógica de negocio.
Funciones puras que encapsulan reglas de negocio complejas.
"""
from datetime import date
from decimal import Decimal

from django.db import transaction
from django.db.models import Sum

from .models import (
    Invoice, Payment, Commission, Project, Opportunity, Quotation, User,
)


def generate_invoice_number():
    """
    # (8) Motor de Facturación
    Genera el siguiente número de factura con formato FAC-YYYY-NNNN.
    """
    year = date.today().year
    prefix = f"FAC-{year}-"
    last = (
        Invoice.objects
        .filter(invoice_number__startswith=prefix)
        .order_by("-invoice_number")
        .values_list("invoice_number", flat=True)
        .first()
    )
    if last:
        seq = int(last.split("-")[-1]) + 1
    else:
        seq = 1
    return f"{prefix}{seq:04d}"


def create_invoice_from_quotation(quotation, user=None):
    """
    # (8) Motor de Facturación
    Crea una factura a partir de un presupuesto APROBADO.
    Los datos fiscales se congelan automáticamente en Invoice.save().
    Regla: SOLO crear si Quotation.validation_status = 'APPROVED'.
    """
    if quotation.validation_status != Quotation.ValidationStatus.APPROVED:
        raise ValueError(
            "No se puede facturar: el presupuesto no está aprobado (APPROVED)."
        )

    # Verificar que no exista ya una factura para este presupuesto
    existing_invoice = Invoice.objects.filter(quotation=quotation).first()
    if existing_invoice:
        raise ValueError(
            f"Ya existe una factura ({existing_invoice.invoice_number}) "
            f"generada desde este presupuesto."
        )

    # (17) Semáforo de Riesgo - bloquear si riesgo RED
    client = quotation.client
    if client.risk_status == "RED":
        raise ValueError(
            "No se puede facturar: el cliente tiene riesgo RED "
            "(facturas vencidas pendientes)."
        )

    subtotal = quotation.value
    tax = (subtotal * Decimal("0.21")).quantize(Decimal("0.01"))
    total = subtotal + tax

    # Auto-rellenar proyecto desde presupuesto
    from .models import Project
    linked_project = Project.objects.filter(quotation=quotation).first()

    invoice = Invoice.objects.create(
        client=client,
        quotation=quotation,
        project=linked_project,
        invoice_number=generate_invoice_number(),
        date=date.today(),
        due_date=date.today() + __import__("datetime").timedelta(days=30),
        subtotal=subtotal,
        tax=tax,
        total=total,
        status=Invoice.Status.DRAFT,
    )
    return invoice


@transaction.atomic
def reconcile_payment(payment_id):
    """
    # (9) Conciliador de Cobros
    Marca el pago como COMPLETED, verifica si la factura está totalmente
    pagada, genera comisión y recalcula el semáforo de riesgo.
    """
    payment = Payment.objects.select_for_update().get(pk=payment_id)

    if payment.status == Payment.Status.COMPLETED:
        raise ValueError("Este pago ya está conciliado.")

    # Marcar pago como completado
    payment.status = Payment.Status.COMPLETED
    payment.save(update_fields=["status", "updated_at"])

    # Verificar si la factura está totalmente pagada
    invoice = payment.invoice
    total_paid = (
        invoice.payments
        .filter(status=Payment.Status.COMPLETED)
        .aggregate(total=Sum("amount"))["total"]
    ) or Decimal("0.00")

    if total_paid >= invoice.total:
        invoice.status = Invoice.Status.PAID
        invoice.save(update_fields=["status", "updated_at"])

        # (19) Generar comisión al confirmar cobro completo
        create_commission(invoice)

    # (17) Recalcular semáforo de riesgo
    invoice.client.update_risk_status()

    return payment


def create_commission(invoice):
    """
    # (19) Control de Comisiones
    Calcula y crea la comisión para el vendedor asignado a la oportunidad.
    amount = invoice.total * user_seller.commission_rate / 100
    La comisión SOLO se genera si el cobro está confirmado (factura PAID).
    """
    if invoice.status != Invoice.Status.PAID:
        raise ValueError(
            "No se puede generar comisión: la factura no está pagada."
        )

    # Evitar duplicados
    if invoice.commissions.exists():
        return invoice.commissions.first()

    # Buscar el vendedor asignado a la oportunidad vinculada
    seller = None
    if invoice.quotation and invoice.quotation.opportunity:
        seller = invoice.quotation.opportunity.assigned_to
    else:
        # Buscar cualquier oportunidad CLOSED_WON del mismo cliente
        opp = Opportunity.objects.filter(
            client=invoice.client,
            status=Opportunity.Status.CLOSED_WON,
        ).first()
        if opp:
            seller = opp.assigned_to

    if not seller or seller.commission_rate <= 0:
        return None

    amount = (
        invoice.total * seller.commission_rate / Decimal("100")
    ).quantize(Decimal("0.01"))

    commission = Commission.objects.create(
        invoice=invoice,
        user_seller=seller,
        amount=amount,
        paid=False,
    )
    return commission


@transaction.atomic
def close_opportunity_won(opportunity):
    """
    # (4) Pipeline de Ventas
    Al pasar a CLOSED_WON, dispara creación de Proyecto (11).
    La factura se genera cuando haya un Quotation APPROVED vinculado.
    """
    if opportunity.status == Opportunity.Status.CLOSED_WON:
        raise ValueError("Esta oportunidad ya está cerrada como ganada.")

    opportunity.status = Opportunity.Status.CLOSED_WON
    opportunity.save(update_fields=["status", "updated_at"])

    # (11) Crear proyecto automáticamente
    project = Project.objects.create(
        client=opportunity.client,
        opportunity=opportunity,
        name=f"Proyecto: {opportunity.product_description[:80]} - {opportunity.client.business_name}",
        status=Project.Status.PLANNING,
    )

    # Si tiene un presupuesto aprobado, generar factura
    invoice = None
    quotation = opportunity.quotations.filter(
        validation_status=Quotation.ValidationStatus.APPROVED
    ).first()
    if quotation:
        invoice = create_invoice_from_quotation(quotation)

    return {"opportunity": opportunity, "project": project, "invoice": invoice}


def get_team_workload():
    """
    # (7) Panel de Seguimiento
    Devuelve la carga de trabajo de cada comercial:
    - nombre, oportunidades_abiertas, tareas_vencidas, carga_estimada_horas
    """
    from django.db.models import Q, Count, Sum as DSum
    from .models import Milestone, TimeEntry

    today = date.today()
    sellers = User.objects.filter(role=User.Role.SALES)
    result = []

    for seller in sellers:
        open_opps = seller.opportunities.filter(
            status__in=[Opportunity.Status.LEAD, Opportunity.Status.QUOTATION]
        ).count()

        # Hitos vencidos en proyectos de sus oportunidades
        overdue_milestones = Milestone.objects.filter(
            project__opportunity__assigned_to=seller,
            due_date__lt=today,
            status=Milestone.Status.PENDING,
        ).count()

        # Horas registradas en los últimos 30 días
        hours_last_30 = (
            TimeEntry.objects.filter(
                user=seller,
                date__gte=today - __import__("datetime").timedelta(days=30),
            )
            .aggregate(total=DSum("hours"))["total"]
        ) or Decimal("0.00")

        result.append({
            "id": str(seller.id),
            "nombre": seller.get_full_name() or seller.username,
            "email": seller.email,
            "oportunidades_abiertas": open_opps,
            "tareas_vencidas": overdue_milestones,
            "carga_estimada_horas_30d": str(hours_last_30),
        })

    return result
