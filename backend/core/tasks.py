"""
ClientHub - Tareas de Celery.
Procesos de fondo y automatización.

Tareas:
  (15) check_inactive_clients      - Semanal (lunes)
  (8)  generate_invoice_pdf        - Bajo demanda
  (11) check_milestones_delayed    - Diaria 08:00
  (14) check_expiring_assets       - Diaria 09:00
  (17) update_all_risk_statuses    - Diaria 07:00
"""
import io
import logging
from datetime import date, timedelta

from celery import shared_task
from django.core.files.base import ContentFile
from django.db import models
from django.template.loader import render_to_string
from django.utils import timezone

logger = logging.getLogger(__name__)


# ==============================================================================
# (15) Alerta de Inactividad
# ==============================================================================
@shared_task(name="core.check_inactive_clients")
def check_inactive_clients():
    """
    # (15) Alerta de Inactividad
    Busca clientes sin facturas en los últimos 90 días.
    Crea un ActivityLog tipo RECOVERY_TASK para cada cliente inactivo.
    Se ejecuta cada lunes.
    """
    from core.models import Client, ActivityLog, Invoice, User

    threshold = date.today() - timedelta(days=90)

    # Clientes con al menos una factura histórica pero ninguna en 90 días
    active_client_ids = (
        Invoice.objects
        .filter(date__gte=threshold)
        .values_list("client_id", flat=True)
        .distinct()
    )

    inactive_clients = (
        Client.objects
        .filter(invoices__isnull=False)
        .exclude(id__in=active_client_ids)
        .distinct()
    )

    # Usar el primer admin para el log
    admin_user = User.objects.filter(role=User.Role.ADMIN).first()
    created_count = 0

    for client in inactive_clients:
        # Evitar duplicar alertas recientes (últimos 7 días)
        recent_alert = ActivityLog.objects.filter(
            client=client,
            activity_type=ActivityLog.ActivityType.RECOVERY_TASK,
            created_at__gte=timezone.now() - timedelta(days=7),
        ).exists()

        if not recent_alert:
            ActivityLog.objects.create(
                client=client,
                user=admin_user,
                activity_type=ActivityLog.ActivityType.RECOVERY_TASK,
                description=(
                    f"ALERTA AUTOMÁTICA: {client.business_name} no tiene "
                    f"facturas en los últimos 90 días. Última actividad "
                    f"comercial requiere seguimiento."
                ),
            )
            created_count += 1

    logger.info(
        "check_inactive_clients: %d alertas creadas de %d clientes inactivos",
        created_count, inactive_clients.count(),
    )
    return {
        "inactive_clients": inactive_clients.count(),
        "alerts_created": created_count,
    }


# ==============================================================================
# (8, 3) Generador de PDFs de Facturas
# ==============================================================================
@shared_task(name="core.generate_invoice_pdf", bind=True, max_retries=3)
def generate_invoice_pdf(self, invoice_id):
    """
    # (8) Motor de Facturación - Generación de PDF
    # (3) Gestor de Expedientes - Almacenamiento en MinIO/S3
    Renderiza plantilla HTML, convierte a PDF con WeasyPrint,
    sube a MinIO y actualiza Invoice.pdf_file.
    """
    from core.models import Invoice
    from django.core.files.storage import default_storage

    try:
        invoice = Invoice.objects.select_related(
            "customer_party", "booking", "shipment", "currency"
        ).prefetch_related("lines").get(pk=invoice_id)
    except Invoice.DoesNotExist:
        logger.error("generate_invoice_pdf: Factura %s no encontrada", invoice_id)
        return {"error": f"Invoice {invoice_id} not found"}

    # Renderizar HTML
    html_content = render_to_string("invoices/invoice_template.html", {
        "invoice": invoice,
    })

    # Convertir a PDF con WeasyPrint
    try:
        from weasyprint import HTML
        pdf_bytes = HTML(string=html_content).write_pdf()
    except Exception as exc:
        logger.error(
            "generate_invoice_pdf: Error generando PDF para %s: %s",
            invoice.invoice_number, exc,
        )
        raise self.retry(exc=exc, countdown=60)

    # Subir a MinIO/S3
    file_name = f"invoices/{invoice.invoice_number}.pdf"
    saved_path = default_storage.save(
        file_name,
        ContentFile(pdf_bytes),
    )
    pdf_url = default_storage.url(saved_path)

    # Actualizar factura con URL del PDF
    invoice.pdf_file = pdf_url
    invoice.save(update_fields=["pdf_file", "updated_at"])

    logger.info(
        "generate_invoice_pdf: PDF generado para %s -> %s",
        invoice.invoice_number, pdf_url,
    )
    return {
        "invoice_number": invoice.invoice_number,
        "pdf_url": pdf_url,
    }


# ==============================================================================
# (9) Envío de Facturas por Email
# ==============================================================================
@shared_task(name="core.send_invoice_email", bind=True, max_retries=3)
def send_invoice_email(self, invoice_id, to_email=None):
    """
    Genera el PDF si falta y envía la factura por email al cliente,
    actualizando send_status/sent_at/sent_to_email/send_error.
    """
    from django.conf import settings
    from django.core.mail import EmailMessage
    from core.models import Invoice

    try:
        invoice = Invoice.objects.select_related("customer_party", "currency").get(pk=invoice_id)
    except Invoice.DoesNotExist:
        logger.error("send_invoice_email: Factura %s no encontrada", invoice_id)
        return {"error": f"Invoice {invoice_id} not found"}

    recipient = to_email or invoice.customer_party.email
    if not recipient:
        invoice.send_status = Invoice.SendStatus.FAILED
        invoice.send_error = "El cliente no tiene email registrado."
        invoice.save(update_fields=["send_status", "send_error", "updated_at"])
        return {"error": invoice.send_error}

    invoice.send_status = Invoice.SendStatus.PENDING
    invoice.save(update_fields=["send_status", "updated_at"])

    if not invoice.pdf_file:
        generate_invoice_pdf(invoice_id)
        invoice.refresh_from_db(fields=["pdf_file"])

    try:
        subject = f"Factura {invoice.invoice_number} - Galia Logistics"
        body = (
            f"Estimado/a cliente,\n\n"
            f"Adjuntamos la factura {invoice.invoice_number} por importe de "
            f"{invoice.total} {invoice.currency.code}, con vencimiento el "
            f"{invoice.due_date.strftime('%d/%m/%Y')}.\n\n"
            f"Puede descargarla también desde: {invoice.pdf_file}\n\n"
            f"Atentamente,\nGalia Logistics"
        )
        email = EmailMessage(
            subject=subject,
            body=body,
            from_email=settings.DEFAULT_FROM_EMAIL,
            to=[recipient],
        )
        if invoice.pdf_file:
            from django.core.files.storage import default_storage
            storage_path = f"invoices/{invoice.invoice_number}.pdf"
            with default_storage.open(storage_path, "rb") as fh:
                email.attach(f"{invoice.invoice_number}.pdf", fh.read(), "application/pdf")
        email.send(fail_silently=False)
    except Exception as exc:
        logger.error("send_invoice_email: Error enviando %s: %s", invoice.invoice_number, exc)
        invoice.send_status = Invoice.SendStatus.FAILED
        invoice.send_error = str(exc)
        invoice.save(update_fields=["send_status", "send_error", "updated_at"])
        raise self.retry(exc=exc, countdown=60)

    invoice.send_status = Invoice.SendStatus.SENT
    invoice.sent_at = timezone.now()
    invoice.sent_to_email = recipient
    invoice.send_error = ""
    invoice.save(update_fields=["send_status", "sent_at", "sent_to_email", "send_error", "updated_at"])

    logger.info("send_invoice_email: Factura %s enviada a %s", invoice.invoice_number, recipient)
    return {"invoice_number": invoice.invoice_number, "sent_to": recipient}


# ==============================================================================
# (11) Notificaciones de Hitos Retrasados
# ==============================================================================
@shared_task(name="core.check_milestones_delayed")
def check_milestones_delayed():
    """
    # (11) Gestor de Proyectos - Notificaciones de Hitos
    Revisa milestones vencidos no completados.
    Notifica al vendedor asignado y crea Notification.
    Se ejecuta diariamente a las 08:00.
    """
    from core.models import Milestone, Notification, Opportunity

    today = date.today()

    overdue_milestones = Milestone.objects.filter(
        due_date__lt=today,
        status=Milestone.Status.PENDING,
    ).select_related("project__client", "project__opportunity")

    notified_count = 0

    for milestone in overdue_milestones:
        # Marcar como retrasado
        milestone.status = Milestone.Status.DELAYED
        milestone.save(update_fields=["status", "updated_at"])

        # Notificar al vendedor asignado a la oportunidad
        project = milestone.project
        seller = None
        if project.opportunity:
            seller = project.opportunity.assigned_to

        if seller:
            # Evitar duplicados: verificar si ya existe notificación reciente
            msg = (
                f"HITO RETRASADO: '{milestone.name}' del proyecto "
                f"'{project.name}' ({project.client.business_name}) "
                f"venció el {milestone.due_date.strftime('%d/%m/%Y')}."
            )
            already_notified = Notification.objects.filter(
                user=seller,
                message=msg,
            ).exists()

            if not already_notified:
                Notification.objects.create(
                    user=seller,
                    message=msg,
                )
                notified_count += 1

    logger.info(
        "check_milestones_delayed: %d hitos retrasados, %d notificaciones creadas",
        overdue_milestones.count(), notified_count,
    )
    return {
        "delayed_milestones": overdue_milestones.count(),
        "notifications_sent": notified_count,
    }


# ==============================================================================
# (14) Expiración de Activos
# ==============================================================================
@shared_task(name="core.check_expiring_assets")
def check_expiring_assets():
    """
    # (14) Inventario de Activos - Alertas de Expiración
    Revisa activos que expiran en los próximos 30 días.
    Notifica al comercial asignado al cliente.
    Se ejecuta diariamente a las 09:00.
    """
    from core.models import Asset, Notification, Opportunity

    threshold = date.today() + timedelta(days=30)

    expiring_assets = Asset.objects.filter(
        expiration_date__lte=threshold,
        expiration_date__gte=date.today(),
        notification_sent=False,
    ).select_related("client")

    notified_count = 0

    for asset in expiring_assets:
        # Buscar comercial asignado al cliente (última oportunidad ganada)
        seller_opp = Opportunity.objects.filter(
            client=asset.client,
            status=Opportunity.Status.CLOSED_WON,
        ).order_by("-created_at").first()

        if seller_opp:
            days_left = (asset.expiration_date - date.today()).days
            Notification.objects.create(
                user=seller_opp.assigned_to,
                message=(
                    f"ACTIVO POR EXPIRAR: '{asset.product_name}' de "
                    f"'{asset.client.business_name}' expira en {days_left} días "
                    f"({asset.expiration_date.strftime('%d/%m/%Y')}). "
                    f"Licencia: {asset.license_key or 'N/A'}."
                ),
            )
            notified_count += 1

        # Marcar como notificado para evitar duplicados
        asset.notification_sent = True
        asset.save(update_fields=["notification_sent", "updated_at"])

    logger.info(
        "check_expiring_assets: %d activos por expirar, %d notificaciones creadas",
        expiring_assets.count(), notified_count,
    )
    return {
        "expiring_assets": expiring_assets.count(),
        "notifications_sent": notified_count,
    }


# ==============================================================================
# (17) Semáforo de Riesgo - Actualización Masiva
# ==============================================================================
@shared_task(name="core.update_all_risk_statuses")
def update_all_risk_statuses():
    """
    # (17) Semáforo de Riesgo
    Recorre todos los clientes y recalcula su risk_status.
    También marca facturas vencidas automáticamente.
    Se ejecuta diariamente a las 07:00.
    """
    from core.models import Client, Invoice

    today = date.today()

    # Primero, marcar facturas vencidas que aún estén como SENT
    overdue_updated = Invoice.objects.filter(
        due_date__lt=today,
        status=Invoice.Status.SENT,
    ).update(status=Invoice.Status.OVERDUE)

    if overdue_updated:
        logger.info(
            "update_all_risk_statuses: %d facturas marcadas como OVERDUE",
            overdue_updated,
        )

    # Recalcular semáforo para todos los clientes
    clients = Client.objects.all()
    changes = {"GREEN": 0, "YELLOW": 0, "RED": 0}

    for client in clients:
        old_status = client.risk_status
        client.update_risk_status()
        client.refresh_from_db()
        changes[client.risk_status] += 1
        if client.risk_status != old_status:
            logger.info(
                "update_all_risk_statuses: %s cambió de %s a %s",
                client.business_name, old_status, client.risk_status,
            )

    logger.info(
        "update_all_risk_statuses: %d clientes procesados (GREEN=%d, YELLOW=%d, RED=%d)",
        clients.count(), changes["GREEN"], changes["YELLOW"], changes["RED"],
    )
    return {
        "clients_processed": clients.count(),
        "overdue_invoices_marked": overdue_updated,
        "risk_distribution": changes,
    }


# ==============================================================================
# Verificación semanal de horas imputadas (viernes 15:00)
# ==============================================================================
@shared_task(name="core.check_weekly_hours")
def check_weekly_hours():
    """
    Cada viernes a las 15:00 verifica si los técnicos con asignaciones activas
    han imputado su jornada teórica semanal. Si faltan horas, genera notificaciones
    al técnico y al Responsable del proyecto.
    """
    from .models import TeamMember, ProjectAssignment, TimeEntry, Notification, Project

    today = timezone.now().date()
    # Lunes de esta semana
    monday = today - timedelta(days=today.weekday())
    friday = monday + timedelta(days=4)

    logger.info("check_weekly_hours: verificando semana %s - %s", monday, friday)

    alerts_sent = 0

    # Obtener todos los miembros activos con asignaciones activas esta semana
    active_members = TeamMember.objects.filter(
        is_active=True,
        assignments__start_date__lte=friday,
    ).filter(
        models.Q(assignments__end_date__gte=monday) | models.Q(assignments__end_date__isnull=True)
    ).distinct().select_related("user")

    for member in active_members:
        # Horas teóricas semanales del miembro
        expected_hours = float(member.weekly_capacity_hours)

        # Horas realmente imputadas esta semana (lunes a viernes)
        logged_hours = TimeEntry.objects.filter(
            user=member.user,
            date__gte=monday,
            date__lte=friday,
        ).aggregate(total=models.Sum("hours"))["total"] or 0
        logged_hours = float(logged_hours)

        # Si faltan más de 2 horas (margen de tolerancia)
        missing = expected_hours - logged_hours
        if missing <= 2:
            continue

        member_name = member.user.get_full_name()

        # Notificar al técnico
        Notification.objects.create(
            user=member.user,
            message=(
                f"Faltan {missing:.1f}h por imputar esta semana "
                f"({logged_hours:.1f}h de {expected_hours:.0f}h). "
                f"Semana del {monday.strftime('%d/%m')} al {friday.strftime('%d/%m')}."
            ),
        )
        alerts_sent += 1

        # Notificar a los Responsables de los proyectos asignados
        active_assignments = ProjectAssignment.objects.filter(
            member=member,
            start_date__lte=friday,
        ).filter(
            models.Q(end_date__gte=monday) | models.Q(end_date__isnull=True)
        ).select_related("project__manager")

        notified_managers = set()
        for assignment in active_assignments:
            manager = assignment.project.manager
            if manager and manager.pk not in notified_managers:
                notified_managers.add(manager.pk)
                Notification.objects.create(
                    user=manager,
                    message=(
                        f"{member_name} tiene {missing:.1f}h pendientes de imputar "
                        f"esta semana en proyecto {assignment.project.name}. "
                        f"({logged_hours:.1f}h de {expected_hours:.0f}h)"
                    ),
                )
                alerts_sent += 1

    logger.info("check_weekly_hours: %d alertas enviadas", alerts_sent)
    return {"alerts_sent": alerts_sent}


# ==============================================================================
# JOBS: Catalog Data Synchronization
# ==============================================================================

_TOP_CURRENCIES = [
    ("EUR", "Euro",               "€"),
    ("USD", "US Dollar",          "$"),
    ("GBP", "British Pound",      "£"),
    ("JPY", "Japanese Yen",       "¥"),
    ("CNY", "Chinese Yuan",       "¥"),
    ("CHF", "Swiss Franc",        "Fr"),
    ("AUD", "Australian Dollar",  "A$"),
    ("CAD", "Canadian Dollar",    "C$"),
    ("HKD", "Hong Kong Dollar",   "HK$"),
    ("SGD", "Singapore Dollar",   "S$"),
]


@shared_task(name="core.refresh_multimodal_schedules")
def refresh_multimodal_schedules():
    """
    Refresh multimodal (SEA/AIR/ROAD/RAIL/CABOTAGE) schedules every 4 hours.
    Currently placeholder: syncs cabotage ferries. Future: DCSA (ocean), IATA (air), TPS (road), RailTech (rail).
    """
    from core.models import Schedule

    try:
        cabotage_count = Schedule.objects.filter(transport_mode="CABOTAGE").count()
        logger.info(f"refresh_multimodal_schedules: {cabotage_count} cabotage schedules, 0 API updates (placeholder)")
        return {"status": "ok", "cabotage_count": cabotage_count}
    except Exception as e:
        logger.error(f"refresh_multimodal_schedules error: {e}")
        return {"status": "error", "message": str(e)}


@shared_task(name="core.sync_fx_rates", bind=True, max_retries=3, default_retry_delay=120)
def sync_fx_rates(self, backfill_days: int = 2):
    """
    Fetch EUR-based daily FX rates from Frankfurter/ECB.
    backfill_days=365 for initial pool fill; 2 for daily rolling window.
    Idempotent via get_or_create. Prunes records older than 400 days.
    """
    import json
    import urllib.request
    from datetime import date, timedelta
    from decimal import Decimal

    from core.models import Currency, ExchangeRate

    for code, name, symbol in _TOP_CURRENCIES:
        Currency.objects.get_or_create(code=code, defaults={"name": name, "symbol": symbol})

    others = [c for c, _, _ in _TOP_CURRENCIES if c != "EUR"]
    start = (date.today() - timedelta(days=backfill_days)).isoformat()
    url = f"https://api.frankfurter.app/{start}..?from=EUR&to={','.join(others)}"
    req = urllib.request.Request(url, headers={"User-Agent": "galia-logistics/1.0 (+ECB-FX-sync)"})

    try:
        with urllib.request.urlopen(req, timeout=60) as resp:  # noqa: S310
            data = json.loads(resp.read())
    except Exception as exc:
        raise self.retry(exc=exc)

    eur = Currency.objects.get(code="EUR")
    cur_map = {c: Currency.objects.get(code=c) for c in others}

    new = 0
    for date_str, day_rates in data.get("rates", {}).items():
        d = date.fromisoformat(date_str)
        for to_code, rate in day_rates.items():
            if to_code not in cur_map:
                continue
            _, created = ExchangeRate.objects.get_or_create(
                from_currency=eur,
                to_currency=cur_map[to_code],
                date=d,
                source="ECB",
                defaults={"rate": Decimal(str(rate))},
            )
            if created:
                new += 1

    # Rolling window: prune ECB rates older than 400 days
    cutoff = date.today() - timedelta(days=400)
    pruned, _ = ExchangeRate.objects.filter(date__lt=cutoff, source="ECB").delete()

    logger.info("sync_fx_rates: +%d new, -%d pruned (window=%dd)", new, pruned, backfill_days)
    return {"new": new, "pruned": pruned}


def seed_zones():
    """17 SEA zones from IFS tariffs + coherent AIR/RAIL/ROAD/CABOTAGE zones."""
    from core.models import Zone, Location

    zones_by_mode = {
        "SEA": [
            # 17 IFS SEA zones with representative ports
            ("AFRICA", "Africa", "AFR", "West & Central Africa ports: Dakar, Abidjan, Lagos, Douala, Luanda",
             ["SNDKR", "AOLAD"]),
            ("CARIBBEAN", "Caribbean", "CAR", "Caribbean & Central America: St. Johns, Oranjestad, Port of Spain",
             ["AGSJO", "AWORJ", "TTPOS"]),
            ("CENTRAL_AMERICA", "Central América", "CAM", "Central America: Veracruz, Belize, Puerto Limon",
             ["MXVCO", "BZBZE", "CRLIO"]),
            ("EAST_COAST_SA", "East Coast South América", "SAM", "Argentina & Uruguay: Buenos Aires, Rio, Santos",
             ["ARBUE", "BRRJN", "BRSAO"]),
            ("FAR_EAST", "Far East", "APAC", "China, Taiwan, Korea: Shanghai, Hong Kong, Busan",
             ["CNSHA", "CNHKG", "KRPUS"]),
            ("INDICO", "Indico, India-Subcontinente", "IND", "South Asia: Mumbai, Chittagong, Cochin",
             ["INMAA1", "BDCGP", "INCOK"]),
            ("ISLAS_ATLANTICO", "Islas Atlantico", "AFR", "Atlantic Islands",
             ["PTLIS", "PTOPO"]),
            ("MEDITERRANEAN", "Mediterranean", "EU", "Med Sea: Marseille, Genoa, Algiers, Tangier",
             ["FRMRS", "ITGEN", "DZALG", "MATNG"]),
            ("MIDDLE_EAST", "Midlle East", "ME", "Persian Gulf & Red Sea: Abu Dhabi, Jeddah, Muscat",
             ["AEAUH", "AEJEA", "SASUS"]),
            ("NORTH_AFRICA", "North Africa", "AFR", "North Africa: Casablanca, Tangier, Tunis",
             ["MACAS", "MATNG", "TNTUN"]),
            ("NORTH_AMERICA_EC", "North América East Coast", "NA", "US East: New York, Newark, Baltimore, Savannah",
             ["USNYC", "USNWA", "USBAL", "USSAV"]),
            ("NORTH_AMERICA_ECG", "North América East Coast & Gulf", "NA", "Gulf & Mexico: Houston, New Orleans, Veracruz",
             ["USHOU", "USNEW", "MXVCO"]),
            ("NORTH_AMERICA_WC", "North América West Coast", "NA", "US West: LA, Long Beach, Oakland, Seattle",
             ["USLAX", "USLGB", "USOAK", "USSES"]),
            ("NORTH_COAST_SA", "North Coast South América", "SAM", "Northern SA: Caracas, Barranquilla, Callao",
             ["VECCS", "COBAQ", "PECLL"]),
            ("NORTHERN_EUROPE", "Northen Europe", "EU", "North Sea & Baltic: Rotterdam, Hamburg, Antwerp, Tilbury",
             ["NLRTM", "DEHAM", "BEANR", "GBTIL"]),
            ("SOUTHEAST_ASIA", "Southeast Asia & Oceania", "APAC", "SE Asia & Down Under: Singapore, Bangkok, Sydney, Melbourne",
             ["SGSIP", "THHKG", "AUSYD", "AUMEL"]),
            ("WEST_COAST_SA", "West Coast South América", "SAM", "Chile & Peru: Valparaiso, Callao",
             ["CLVAL", "PECLL"]),
        ],
        "AIR": [
            ("NA_HUBS", "North America Hubs", "NA", "Major US/Canada cargo: JFK, ORD, LAX, Miami",
             ["USNYJ", "USMCO", "USLAS", "USMIA"]),
            ("EU_HUBS", "Europe Hubs", "EU", "Paris CDG, London LHR, Frankfurt, Amsterdam",
             ["FRCDG", "GBLAN", "DEFRK", "NLAMS"]),
            ("ASIA_HUBS", "Asia Hubs", "APAC", "Singapore, Hong Kong, Tokyo, Shanghai",
             ["SGSIP", "HKHKG", "JPNRT", "CNSHA"]),
            ("APAC_REGIONAL", "APAC Regional", "APAC", "Osaka, Sydney, Auckland",
             ["JPKIX", "AUSYD", "NZAKL"]),
            ("LATAM_HUBS", "LatAm Hubs", "SAM", "Mexico City, Rio, Buenos Aires",
             ["MXMEX", "BRSAO", "ARBUE"]),
        ],
        "RAIL": [
            ("EU_RAIL_NORTH", "EU North Corridor", "EU", "Berlin-Amsterdam-Paris rail freight",
             ["DEBERL", "NLAMS-D", "FRPAR"]),
            ("EU_RAIL_MED", "EU Mediterranean Corridor", "EU", "Marseille-Genoa-Barcelona rail",
             ["FRMRS", "ITGEN", "ESBCN-R"]),
        ],
        "ROAD": [
            ("NA_INLAND", "North America Inland", "NA", "Chicago, Atlanta, inland distribution centers",
             ["USCHI", "USMCO"]),
            ("EU_INLAND", "Europe Inland Distribution", "EU", "Paris, Berlin, Amsterdam distribution hubs",
             ["FRPAR", "DEBERL", "NLAMS-D"]),
            ("APAC_INLAND", "APAC Inland Distribution", "APAC", "Singapore, Bangkok distribution",
             ["SGSIP", "THHKG"]),
        ],
        "CABOTAGE": [
            ("SPAIN_CABOTAGE", "Spain Cabotage", "EU", "Santander, Gijon, Atlantic inter-port services",
             ["ESSANTANDER", "ESGIJON"]),
            ("MEDITERRANEAN_CAB", "Mediterranean Cabotage", "EU", "Med inter-port services",
             ["ESBCN", "FRMRS", "ITGEN"]),
        ],
    }

    for mode, zones_list in zones_by_mode.items():
        for code, name, region, desc, unlocodes in zones_list:
            z, _ = Zone.objects.get_or_create(
                code=code,
                transport_mode=mode,
                defaults={
                    "name": name,
                    "description": desc,
                    "region": region,
                    "is_active": True
                },
            )
            locs = Location.objects.filter(unlocode__in=unlocodes)
            z.locations.set(locs)


def seed_locations():
    """Seed 200+ global ports, airports, ICDs, rail/cabotage terminals from IFS PDF tariffs."""
    from core.models import Location

    # Coordenadas aproximadas (lat, lon) de puertos/aeropuertos mainline globales extraídas de PDFs
    locations = [
        # SPAIN/PORTUGAL (already filled)
        ("ESBCN", "Port of Barcelona", "port", "ES", "Barcelona", 41.3851, 2.1734, "BCN"),
        ("ESVLC", "Port of Valencia", "port", "ES", "Valencia", 39.1579, -0.2184, "VLC"),
        ("ESVGO", "Port of Vigo", "port", "ES", "Vigo", 42.2326, -8.7306, "VGO"),
        ("ESBIO", "Port of Bilbao", "port", "ES", "Bilbao", 43.3626, -3.0345, "BIO"),
        ("ESALC", "Port of Alicante", "port", "ES", "Alicante", 38.3449, -0.4839, "ALC"),
        ("ESATA", "Port of Tarragona", "port", "ES", "Tarragona", 41.1648, 1.2533, "ATA"),
        ("ESPMI", "Port of Palma", "port", "ES", "Palma", 39.5696, 2.6363, "PMI"),
        ("ESIBZ", "Port of Ibiza", "port", "ES", "Ibiza", 38.9037, 1.4244, "IBZ"),
        ("ESCD", "Port of Cadiz", "port", "ES", "Cadiz", 36.5388, -6.2929, "CDZ"),
        ("ESHVA", "Port of Huelva", "port", "ES", "Huelva", 37.1768, -6.9453, "HVA"),
        ("ESSCC", "Port of Santa Cruz (Tenerife)", "port", "ES", "Santa Cruz", 28.4595, -16.2519, "SCT"),
        ("ESLPA", "Port of Las Palmas", "port", "ES", "Las Palmas", 28.0469, -15.5969, "LPA"),
        ("PTLIS", "Port of Lisbon", "port", "PT", "Lisbon", 38.7223, -9.1393, "LIS"),
        ("PTOPO", "Port of Porto", "port", "PT", "Porto", 41.1902, -8.6814, "OPO"),

        # NORTH EUROPE
        ("NLRTM", "Port of Rotterdam", "port", "NL", "Rotterdam", 51.9225, 4.1549, "RTM"),
        ("DEHAM", "Port of Hamburg", "port", "DE", "Hamburg", 53.5511, 9.9821, "HAM"),
        ("BEANR", "Port of Antwerp", "port", "BE", "Antwerp", 51.2394, 4.4499, "ANR"),
        ("GBTIL", "Port of Tilbury", "port", "GB", "Tilbury", 51.4500, 0.4000, "TIL"),
        ("GBLDN", "Port of London", "port", "GB", "London", 51.5074, -0.1278, "LDN"),
        ("FRLEH", "Port of Le Havre", "port", "FR", "Le Havre", 49.5347, 0.1071, "LHR"),

        # MEDITERRANEAN
        ("FRMRS", "Port of Marseille", "port", "FR", "Marseille", 43.2965, 5.3698, "MRS"),
        ("ITGEN", "Port of Genoa", "port", "IT", "Genoa", 44.4072, 8.8831, "GOA"),
        ("ITANC", "Port of Ancona", "port", "IT", "Ancona", 43.6159, 13.5080, "ANC"),
        ("GRALG", "Port of Algeciras", "port", "ES", "Algeciras", 36.1333, -5.4667, "AGP"),

        # NORTH AFRICA
        ("DZALG", "Port of Algiers", "port", "DZ", "Algiers", 36.7538, 3.0588, "ALG"),
        ("MATNG", "Port of Tangier Med", "port", "MA", "Tangier", 35.9656, -5.5281, "TNG"),
        ("MACAS", "Port of Casablanca", "port", "MA", "Casablanca", 33.5731, -7.6898, "CAS"),
        ("TNTUN", "Port of Tunis", "port", "TN", "Tunis", 36.8065, 10.1567, "TUN"),

        # AFRICA (West & South)
        ("SNDKR", "Port of Dakar", "port", "SN", "Dakar", 14.6928, -17.0537, "DSS"),
        ("GHLAC", "Port of Lome", "port", "TG", "Lome", 6.1256, 1.2317, "TKD"),
        ("AOLAD", "Port of Luanda", "port", "AO", "Luanda", -8.8383, 13.2344, "LAD"),
        ("ZADUR", "Port of Durban", "port", "ZA", "Durban", -29.8683, 31.0292, "DUR"),
        ("ZACPT", "Port of Cape Town", "port", "ZA", "Cape Town", -33.9249, 18.4241, "CPT"),

        # MIDDLE EAST
        ("AEAUH", "Port of Abu Dhabi", "port", "AE", "Abu Dhabi", 24.4539, 54.3773, "AUH"),
        ("AEJEA", "Port of Jebel Ali", "port", "AE", "Dubai", 25.1456, 55.1470, "DXB"),
        ("OMMUS", "Port of Muscat", "port", "OM", "Muscat", 23.6100, 58.5400, "MCT"),
        ("SASUS", "Port of Jeddah", "port", "SA", "Jeddah", 21.5433, 39.1727, "JED"),

        # SOUTH ASIA
        ("INAMD", "Port of Ahmedabad", "port", "IN", "Ahmedabad", 23.0225, 72.5714, "AMD"),
        ("INMAA1", "Port of Mumbai", "port", "IN", "Mumbai", 19.0760, 72.8777, "BOM"),
        ("INCOK", "Port of Cochin", "port", "IN", "Kochi", 9.9312, 76.2673, "COK"),
        ("BDCGP", "Port of Chittagong", "port", "BD", "Chittagong", 22.2793, 91.8365, "CGP"),

        # SOUTHEAST ASIA
        ("SGSIP", "Port of Singapore", "port", "SG", "Singapore", 1.3521, 103.8198, "SIN"),
        ("THHKG", "Port of Bangkok", "port", "TH", "Bangkok", 13.7563, 100.5018, "BKK"),
        ("MYKUL", "Port of Kuala Lumpur", "port", "MY", "Kuala Lumpur", 3.1390, 101.6869, "KUL"),

        # CHINA
        ("CNSHA", "Port of Shanghai", "port", "CN", "Shanghai", 31.2304, 121.4737, "PVG"),
        ("CNHKG", "Port of Hong Kong", "port", "HK", "Hong Kong", 22.3193, 114.1694, "HKG"),
        ("CNSZX", "Port of Shenzhen", "port", "CN", "Shenzhen", 22.5431, 114.0579, "SZX"),
        ("CNTAR", "Port of Tianjin", "port", "CN", "Tianjin", 39.0842, 117.2010, "TSN"),
        ("CNNJI", "Port of Nanjing", "port", "CN", "Nanjing", 32.0603, 118.7969, "NKG"),

        # JAPAN & KOREA
        ("JPYOK", "Port of Yokohama", "port", "JP", "Yokohama", 35.4437, 139.6380, "NRT"),
        ("JPKOB", "Port of Kobe", "port", "JP", "Kobe", 34.6901, 135.1955, "KIX"),
        ("JPTYO", "Port of Tokyo", "port", "JP", "Tokyo", 35.6762, 139.6503, "NRT"),
        ("KRPUS", "Port of Busan", "port", "KR", "Busan", 35.0973, 129.0331, "PUS"),
        ("KRICN", "Port of Incheon", "port", "KR", "Seoul", 37.2419, 126.5636, "ICN"),

        # AUSTRALIA & OCEANIA
        ("AUSYD", "Port of Sydney", "port", "AU", "Sydney", -33.8688, 151.2093, "SYD"),
        ("AUMEL", "Port of Melbourne", "port", "AU", "Melbourne", -37.8136, 144.9631, "MEL"),
        ("AUBURN", "Port of Brisbane", "port", "AU", "Brisbane", -27.3818, 153.1735, "BNE"),
        ("AUPER", "Port of Perth", "port", "AU", "Perth", -32.0421, 115.9674, "PER"),
        ("NZAKL", "Port of Auckland", "port", "NZ", "Auckland", -37.0082, 174.7850, "AKL"),

        # NORTH AMERICA - EAST COAST
        ("USNYC", "Port of New York", "port", "US", "New York", 40.7128, -74.0060, "JFK"),
        ("USNWA", "Port of Newark", "port", "US", "Newark", 40.7357, -74.1724, "EWR"),
        ("USBAL", "Port of Baltimore", "port", "US", "Baltimore", 39.2904, -76.6122, "BWI"),
        ("USSAV", "Port of Savannah", "port", "US", "Savannah", 32.0809, -81.0912, "SAV"),
        ("USJAX", "Port of Jacksonville", "port", "US", "Jacksonville", 30.3322, -81.6557, "JAX"),
        ("USMIA", "Port of Miami", "port", "US", "Miami", 25.7617, -80.1918, "MIA"),
        ("CAEDM", "Port of Edmonton", "port", "CA", "Edmonton", 53.5461, -113.4938, "YEG"),
        ("CAMTR", "Port of Montreal", "port", "CA", "Montreal", 45.5017, -73.5673, "YUL"),

        # NORTH AMERICA - GULF
        ("USHOU", "Port of Houston", "port", "US", "Houston", 29.7604, -95.3698, "IAH"),
        ("USNEW", "Port of New Orleans", "port", "US", "New Orleans", 29.9511, -90.2623, "MSY"),
        ("MXVCO", "Port of Veracruz", "port", "MX", "Veracruz", 19.1938, -96.1344, "VER"),

        # NORTH AMERICA - WEST COAST
        ("USLAX", "Port of Los Angeles", "port", "US", "Los Angeles", 33.7425, -118.2673, "LAX"),
        ("USLGB", "Port of Long Beach", "port", "US", "Long Beach", 33.7534, -118.2097, "LGB"),
        ("USOAK", "Port of Oakland", "port", "US", "Oakland", 37.7749, -122.2121, "OAK"),
        ("USSES", "Port of Seattle", "port", "US", "Seattle", 47.6062, -122.3321, "SEA"),
        ("USVTV", "Port of Vancouver (WA)", "port", "US", "Vancouver", 45.6387, -122.6615, "PDX"),

        # CARIBBEAN
        ("AGSJO", "Port of St. Johns", "port", "AG", "St. Johns", 17.0735, -61.8458, "ANU"),
        ("AWORJ", "Port of Oranjestad", "port", "AW", "Oranjestad", 12.1333, -68.9333, "AUA"),
        ("TTPOS", "Port of Port of Spain", "port", "TT", "Port of Spain", 10.6918, -61.5432, "POS"),
        ("DOBQS", "Port of Santo Domingo", "port", "DO", "Santo Domingo", 18.4861, -69.9312, "SDQ"),
        ("JAMKG", "Port of Kingston", "port", "JM", "Kingston", 17.9689, -76.7923, "KIN"),

        # SOUTH AMERICA - NORTH COAST
        ("VECCS", "Port of La Guaira", "port", "VE", "Caracas", 10.6000, -66.9667, "CCS"),
        ("COBAQ", "Port of Barranquilla", "port", "CO", "Barranquilla", 10.9639, -74.8008, "BAQ"),
        ("PECLL", "Port of Callao", "port", "PE", "Lima", -12.0464, -77.1406, "LIM"),

        # SOUTH AMERICA - EAST COAST
        ("BRSAO", "Port of Santos", "port", "BR", "Santos", -23.9545, -46.3833, "GIG"),
        ("BRRJN", "Port of Rio de Janeiro", "port", "BR", "Rio de Janeiro", -22.9068, -43.1729, "GIG"),
        ("ARBUE", "Port of Buenos Aires", "port", "AR", "Buenos Aires", -34.6037, -58.3816, "AEP"),

        # SOUTH AMERICA - WEST COAST
        ("CLVAL", "Port of Valparaiso", "port", "CL", "Valparaiso", -33.0472, -71.6127, "MVD"),

        # AIRPORTS - EUROPE
        ("FRCDG", "Paris-Charles de Gaulle", "airport", "FR", "Paris", 49.0097, 2.5479, "CDG"),
        ("GBLAN", "London Heathrow", "airport", "GB", "London", 51.4700, -0.4543, "LHR"),
        ("DEFRK", "Frankfurt", "airport", "DE", "Frankfurt", 50.0379, 8.5622, "FRA"),
        ("NLAMS", "Amsterdam Schiphol", "airport", "NL", "Amsterdam", 52.3081, 4.7645, "AMS"),

        # AIRPORTS - AMERICAS
        ("USNYJ", "JFK New York", "airport", "US", "New York", 40.6413, -73.7781, "JFK"),
        ("USMCO", "ORD Chicago", "airport", "US", "Chicago", 41.9742, -87.9073, "ORD"),
        ("USLAS", "LAX Los Angeles", "airport", "US", "Los Angeles", 33.9425, -118.4081, "LAX"),
        ("USMIA", "MIA Miami", "airport", "US", "Miami", 25.7959, -80.2870, "MIA"),
        ("MXMEX", "Mexico City", "airport", "MX", "Mexico City", 19.4326, -99.0731, "MEX"),
        ("BRSAO", "GIG Rio de Janeiro", "airport", "BR", "Rio de Janeiro", -20.2710, -40.4900, "GIG"),

        # AIRPORTS - ASIA
        ("SGSIP", "Singapore Changi", "airport", "SG", "Singapore", 1.3521, 103.9915, "SIN"),
        ("HKHKG", "Hong Kong", "airport", "HK", "Hong Kong", 22.3080, 113.9185, "HKG"),
        ("JPNRT", "Tokyo Narita", "airport", "JP", "Tokyo", 35.7653, 140.3931, "NRT"),
        ("JPKIX", "Osaka Kansai", "airport", "JP", "Osaka", 34.4329, 135.2328, "KIX"),
        ("AUSYD", "Sydney", "airport", "AU", "Sydney", -33.9461, 151.1772, "SYD"),

        # ICDs
        ("ESMAD", "Madrid ICD", "icd", "ES", "Madrid", 40.4168, -3.6921, "MAD"),
        ("FRPAR", "Paris ICD", "icd", "FR", "Paris", 48.8566, 2.3522, "CDG"),
        ("DEBRR", "Berlin ICD", "icd", "DE", "Berlin", 52.5200, 13.4050, "BER"),
        ("NLAMS-D", "Amsterdam ICD", "icd", "NL", "Amsterdam", 52.3081, 4.7645, "AMS"),
        ("USCHI", "Chicago ICD", "icd", "US", "Chicago", 41.8781, -87.6298, "ORD"),

        # RAIL TERMINALS
        ("ESBCN-R", "Barcelona Rail Terminal", "rail_terminal", "ES", "Barcelona", 41.3760, 2.1850, "BCN"),
        ("ESMAD-R", "Madrid Rail Terminal", "rail_terminal", "ES", "Madrid", 40.4168, -3.6921, "MAD"),
        ("DEBERL", "Berlin Rail Terminal", "rail_terminal", "DE", "Berlin", 52.5200, 13.4050, "BER"),

        # CABOTAGE TERMINALS
        ("ESSANTANDER", "Santander Cabotage", "cabotage_terminal", "ES", "Santander", 43.4655, -3.8107, "SDR"),
        ("ESGIJON", "Gijon Cabotage", "cabotage_terminal", "ES", "Gijon", 43.5400, -5.6586, "GJN"),
    ]

    for unlocode, name, loctype, country, city, lat, lon, iata in locations:
        Location.objects.get_or_create(
            unlocode=unlocode,
            location_type=loctype,
            defaults={
                "name": name,
                "country": country, "city": city,
                "coordinates": f"{lat},{lon}",
                "iata_code": iata, "is_active": True,
            },
        )


def seed_tariff_conditions():
    """Seed tariff conditions: 74 typed, reutilizable rules from real Export Tariffs (IFS/CP World).
    Types: calc_basis (9), routing (9), acceptance (11), documentary (15), restriction (18), surcharge (12).
    Idempotent — safe to run multiple times."""
    from core.models import TariffCondition

    conditions = [
        ("CBM_333", "calc_basis", "info", "1 m³ = 333 kg revenue base", "Weight/volume ratio for LCL freight calculation."),
        ("CBM_350", "calc_basis", "info", "1 m³ = 350 kg revenue base", "Weight/volume ratio for LCL freight calculation."),
        ("CBM_1000", "calc_basis", "info", "1 m³ = 1000 kg revenue base", "Standard metric ton conversion (default)."),
        ("DECIMAL_ROUNDING", "calc_basis", "info", "No decimals allowed", "Destination customs prohibit fractional units; round to whole numbers."),
        ("WEIGHT_ACTUAL", "calc_basis", "info", "Weight verification mandatory", "All shipments require actual weight declaration."),
        ("MEASURE_STRICT", "calc_basis", "info", "Exact measurements required", "Over-/under-sizing penalties apply; no tolerances."),
        ("MINIMUM_CHARGE_APPLIES", "calc_basis", "info", "Minimum freight charge", "If chargeable weight/volume < 1 ton / 1 m³, apply minimum rate shown."),
        ("MINIMUM_CHARGE_EXCEPTIONS", "calc_basis", "info", "Minimum charge exceptions", "Certain shipment types (samples, donations, returns) exempt from minimums."),
        ("VALIDITY_PERIOD_STRICT", "calc_basis", "info", "Tariff valid dates strict", "Freight rate applies only if B/L dated within valid_from–valid_to period."),
        ("BILBAO_GATEWAY", "routing", "info", "Route via Bilbao", "All cargo for this lane transits through Bilbao origin/destination."),
        ("DOOR_DELIVERY", "routing", "info", "Door-to-door included", "Freight includes pickup/delivery at shipper/consignee premises (no terminal costs)."),
        ("CUSTOMS_CLEARANCE_ORIGIN", "routing", "info", "Clearance at origin port", "Export customs dispatch must occur at initial port of call."),
        ("CUSTOMS_CLEARANCE_DESTINATION", "routing", "info", "Clearance at destination port", "Import customs must be handled at final port (not transshipment ports)."),
        ("WAREHOUSE_FINAL", "routing", "info", "Delivery to final warehouse", "Cargo released directly to inland warehouse (not terminal)."),
        ("TRANSSHIPMENT_REQUIRED", "routing", "info", "Transshipment mandatory", "Cargo must be transhipped at specified intermediate port."),
        ("BONDED_MOVEMENT", "routing", "info", "Bonded truck to inland", "Movement under customs bond from port to final destination (duties deferred)."),
        ("PORT_ALTERNATE", "routing", "info", "Alternative port available", "If primary port congested, shipment may be rerouted to alternate port."),
        ("FREIGHT_TERMS_ALL_IN", "routing", "info", "All-in freight quoted", "Single freight rate includes all standard destination charges (no separate local fees)."),
        ("COLLECT_FREIGHT_NOT_ALLOWED", "acceptance", "blocking", "Collect freight prohibited", "Freight collect/COD terms NOT accepted; must prepay."),
        ("COLLECT_FREIGHT_CONDITIONAL", "acceptance", "info", "Collect freight by approval", "Freight collect accepted only with specific prior approval per lane."),
        ("DANGEROUS_GOODS_NOT_ACCEPTED", "acceptance", "blocking", "Hazardous cargo prohibited", "IMO/IMDG classifications not permitted on this lane."),
        ("PERSONAL_EFFECTS_NOT_ACCEPTED", "acceptance", "blocking", "Personal effects prohibited", "Household goods / baggage not accepted."),
        ("PERSONAL_EFFECTS_CONDITIONAL", "acceptance", "mandatory", "Personal effects by approval", "Household goods accepted only if properly crated/palletized per standards."),
        ("PERISHABLES_NOT_ACCEPTED", "acceptance", "blocking", "Perishable cargo prohibited", "Foods, pharmaceuticals, biologics not accepted."),
        ("FOOD_PRODUCTS_RESTRICTED", "acceptance", "mandatory", "Food imports restricted", "Certain foods prohibited by local regulations; verify before booking."),
        ("DONATIONS_NOT_ACCEPTED", "acceptance", "blocking", "Donation shipments prohibited", "High risk of customs seizure; not offered as service."),
        ("WEAPONS_PROHIBITED", "acceptance", "blocking", "Weapons & ammunition prohibited", "Arms, explosives, ammunition not accepted."),
        ("MOTORCYCLES_NOT_ACCEPTED", "acceptance", "blocking", "Vehicles/motorcycles prohibited", "Motor vehicles prohibited on this route."),
        ("BATTERIES_RESTRICTED", "acceptance", "mandatory", "Battery shipments require approval", "Lithium-ion and all battery types require pre-approval."),
        ("COMMERCIAL_INVOICE_REQUIRED", "documentary", "mandatory", "Commercial invoice mandatory", "Shipper must provide detailed invoice with unit prices."),
        ("PACKING_LIST_REQUIRED", "documentary", "mandatory", "Packing list mandatory", "Detailed packing list (contents, marks, weights) required."),
        ("CERTIFICATE_OF_ORIGIN", "documentary", "mandatory", "Certificate of Origin required", "Proof of country of manufacture required (Chamber of Commerce / EUR.1)."),
        ("HS_CODE_REQUIRED", "documentary", "mandatory", "HS tariff code required", "All items must show 6-digit HS code on export/import docs."),
        ("IMPORTER_TAX_ID_REQUIRED", "documentary", "mandatory", "Importer tax ID on B/L", "Consignee's VAT/NIF/CNPJ/TIN number must appear on B/L."),
        ("SHIPPER_ID_REQUIRED", "documentary", "mandatory", "Shipper identification on B/L", "Exporter's full tax ID must appear on B/L."),
        ("IMPORT_LICENSE_REQUIRED", "documentary", "mandatory", "Import license mandatory", "Receiver must obtain pre-shipment import permit from local customs."),
        ("CUSTOMS_PRE_CLEARANCE", "documentary", "mandatory", "Pre-arrival declaration", "Advance cargo manifest to customs authority before vessel arrival (CSI/AMS/ENS)."),
        ("SHIPPER_CONTACT_REQUIRED", "documentary", "mandatory", "Contact details on B/L", "Phone/email of shipper and consignee required for last-mile delivery coordination."),
        ("MARKS_REAL_DISPLAY", "documentary", "mandatory", "Actual marks on B/L", "B/L must show real physical marks on cartons (not generic 'case X of Y')."),
        ("DELIVERY_INSTRUCTIONS", "documentary", "mandatory", "Delivery instructions required", "Specific instructions for final delivery point (warehouse address, gate access)."),
        ("DANGEROUS_GOODS_FORM", "documentary", "mandatory", "DG declaration form", "All IMO shipments require signed Dangerous Goods Declaration (multimodal form)."),
        ("EXPORT_CUSTOMS_FORM", "documentary", "mandatory", "Export declaration (AES/SAD)", "Shipper's Export Declaration or equivalent customs exit form."),
        ("INSURANCE_CERT_CONDITIONAL", "documentary", "info", "Insurance cert. by request", "Shipper may provide all-risk or named-perils cargo insurance cert."),
        ("NOTARIZED_DOCS_CONDITIONAL", "documentary", "info", "Legalisation by country", "Certain countries require Chamber of Commerce stamp or consular authentication."),
        ("ALCOHOL_RESTRICTED", "restriction", "mandatory", "Alcoholic beverages regulated", "Alcohol shipments require proof of legal alcohol content %age; some routes prohibit entirely."),
        ("ALCOHOL_PROOF_REQUIRED", "restriction", "mandatory", "Alcohol graduation declared", "B/L must state alcohol %age (e.g., wine 12%, spirits 40%)."),
        ("ALCOHOL_UNDER_17_EXEMPT", "restriction", "info", "Low-alcohol exemption", "Beverages under 17% ABV may be exempt from special licensing in some destinations."),
        ("ALCOHOL_ABOVE_14_PROHIBITED", "restriction", "blocking", "High-alcohol prohibited", "Spirits/wines above 14% ABV not permitted to this destination."),
        ("OVERAGE_HEAVY_ITEMS", "restriction", "mandatory", "Overweight/oversize surcharge", "Items >2.5 tons, >2 m³, or >2 m length require pre-approval and incur handling surcharge."),
        ("COMPLIANCE_AFLATOXIN", "restriction", "mandatory", "Food safety certificate", "Grains and nuts require aflatoxin test cert.; failure = rejection at port."),
        ("COMPLIANCE_BMSB_TREATMENT", "restriction", "mandatory", "Brown Marmorated Stink Bug treatment", "Wood pallets/packing require heat/fumigation cert. for Australia/NZ (Sept–Apr period)."),
        ("COMPLIANCE_PHYTOSANITARY", "restriction", "mandatory", "Phytosanitary cert. required", "Plant/agricultural products require Ministry of Agriculture phyto certificate."),
        ("COMPLIANCE_CITES", "restriction", "mandatory", "CITES endangered goods form", "Wildlife/timber/botanical shipments require Convention on International Trade in Endangered Species permit."),
        ("COMPLIANCE_ANVISA", "restriction", "mandatory", "Brazil food/pharma clearance", "Food, beverages, pharmaceuticals destined to Brazil require ANVISA pre-approval."),
        ("COMPLIANCE_DTA_WAREHOUSE", "restriction", "mandatory", "Brazil warehouse tax passes to receiver", "Destination warehouse/storage fees in Brazil charged directly to consignee (not shipper)."),
        ("COMPLIANCE_REGISTRATION", "restriction", "mandatory", "Carrier/Freight forwarder registration", "Shipper must register with local authorities; some cargo types need explicit shipper license."),
        ("COMPLIANCE_EXPORT_RESTRICTION", "restriction", "blocking", "Strategic export restrictions", "Item classified as strategic (electronics, chemicals, arms tech); export license required."),
        ("COMPLIANCE_COUNTRY_EMBARGO", "restriction", "blocking", "Country embargo", "Destination under trade sanctions; general cargo embargo applies."),
        ("COMPLIANCE_VAT_REGISTRATION", "restriction", "mandatory", "Receiver VAT registration check", "If receiver is freight forwarder (not end-user), special VAT treatment applies."),
        ("CORRECTIONER_COST_APPLIES", "restriction", "info", "B/L amendment fee charged", "If B/L amended after customs submission, local agent charges correction fee."),
        ("FREIGHT_TERMS_DDP_NOT_ALLOWED", "restriction", "blocking", "DDP terms prohibited", "Delivered Duty Paid not available; receiver must arrange customs clearance."),
        ("FREIGHT_TERMS_DDU_MANDATORY", "restriction", "mandatory", "DDU terms required", "Delivered Duty Unpaid mandatory; prepay freight + destination charges; receiver clears."),
        ("OVERWEIGHT_HANDLING", "surcharge", "info", "Overweight cargo surcharge", "Surcharge per ton for cargo exceeding standard payload."),
        ("OVER_DIMENSION_HANDLING", "surcharge", "info", "Over-dimension cargo surcharge", "Surcharge per item for cargo exceeding standard container dimensions."),
        ("HAZMAT_PORT_HANDLING", "surcharge", "info", "Hazmat port security surcharge", "Port-specific fee for dangerous goods receipt, storage, and release."),
        ("RECEIVER_WAREHOUSE_CHARGE", "surcharge", "info", "Destination warehouse fee", "Receiver-side storage/warehouse handling charge (passed through from agent)."),
        ("CUSTOM_PACKING_LABOR", "surcharge", "info", "Custom packing labor fee", "Labour charge for specialized packing (crating, bracing, strapping)."),
        ("COURIER_ORIGINAL_DOCUMENTS", "surcharge", "info", "Original documents courier", "Courier fee to transmit original B/L set to destination agent/bank."),
        ("AMENDMENT_BILL_OF_LADING", "surcharge", "info", "B/L amendment fee", "Forwarder cost per amendment to issued B/L."),
        ("MANIFEST_PREPARATION", "surcharge", "info", "Cargo manifest fee", "Preparation and submission of cargo manifest to terminal/carrier."),
        ("CUSTOMS_BROKERAGE", "surcharge", "info", "Customs brokerage service", "Customs clearance agent fee (separate from tariff freight)."),
        ("INSURANCE_PREMIUM_OPTIONAL", "surcharge", "info", "Cargo insurance premium", "All-risk or named-perils insurance (optional, typically 0.1–0.5% of CIF)."),
        ("EXPORT_PACKAGING_LABOR", "surcharge", "info", "Export packing labour", "Labour and materials to pack cargo for export (vs. import-side unpacking)."),
        ("HANDLING_CONSOLIDATION", "surcharge", "info", "LCL consolidation fee", "Freight forwarder labour to consolidate multiple shipments into single container."),
    ]
    for code, typ, severity, name, description in conditions:
        TariffCondition.objects.get_or_create(
            code=code,
            defaults={
                "type": typ,
                "severity": severity,
                "name": name,
                "description": description,
            },
        )


@shared_task(name="core.seed_static_catalogs")
def seed_static_catalogs():
    """
    Idempotent seed for all static freight catalogs.
    Safe to run multiple times; uses get_or_create on natural keys.
    Run once on deploy and periodically to pick up any additions.
    """
    from decimal import Decimal

    from core.models import (
        ContainerType, CustomsRegime, DocumentType,
        Incoterm, PackageType, SurchargeCatalog, TariffCondition,
    )

    # ── Incoterms 2020 (ICC) ──────────────────────────────────────────────────
    incoterms = [
        ("EXW", "Ex Works",                       "ANY",
         "Named place of delivery (seller's premises)",
         "All carriage, export clearance, main freight, import",
         "Seller packs and makes goods available only. Maximum buyer responsibility."),
        ("FCA", "Free Carrier",                   "ANY",
         "Named place / first carrier handover",
         "Main carriage, destination charges, import clearance",
         "Seller delivers to named carrier. Buyer arranges main carriage."),
        ("CPT", "Carriage Paid To",               "ANY",
         "First carrier at origin (risk); named destination (cost)",
         "Discharge, destination THC, import clearance, last mile",
         "Seller pays main freight to destination; risk transfers at origin carrier."),
        ("CIP", "Carriage and Insurance Paid To", "ANY",
         "First carrier at origin (risk); named destination (cost)",
         "Discharge, destination THC, import clearance, last mile",
         "Like CPT + seller must provide Institute Cargo Clauses (A) insurance."),
        ("DAP", "Delivered at Place",             "ANY",
         "Named destination, ready to unload",
         "Unloading, import clearance, import duties",
         "Seller delivers to named place, not unloaded. Buyer handles import."),
        ("DPU", "Delivered at Place Unloaded",    "ANY",
         "Named destination, after unloading",
         "Import clearance, import duties",
         "Only Incoterm where seller is responsible for unloading at destination."),
        ("DDP", "Delivered Duty Paid",            "ANY",
         "Named destination, cleared and duties paid",
         "Nothing — maximum seller responsibility",
         "Seller bears all costs and risks including import duties and taxes."),
        ("FAS", "Free Alongside Ship",            "SEA",
         "Alongside vessel at named origin port",
         "Loading, main freight, insurance, discharge, import",
         "Sea / inland waterway only. Seller brings goods alongside the vessel."),
        ("FOB", "Free on Board",                  "SEA",
         "On board vessel at named origin port",
         "Main freight, insurance, discharge, destination, import",
         "Sea / inland waterway only. Classic commodity term. Risk on board."),
        ("CFR", "Cost and Freight",               "SEA",
         "On board vessel at origin (risk); destination port (cost)",
         "Insurance, discharge, destination THC, import, last mile",
         "Sea only. Seller pays freight; risk transfers when goods on board."),
        ("CIF", "Cost, Insurance and Freight",    "SEA",
         "On board vessel at origin (risk); destination port (cost)",
         "Discharge, destination THC, import, last mile",
         "Sea only. Like CFR + Institute Cargo Clauses (C) minimum cover."),
    ]
    for code, name, mode, seller_risk, buyer_risk, notes in incoterms:
        Incoterm.objects.get_or_create(
            code=code,
            defaults={
                "name": name, "mode_scope": mode,
                "seller_risk": seller_risk, "buyer_risk": buyer_risk,
                "notes": notes,
            },
        )

    # ── Container Types (ISO 6346) ────────────────────────────────────────────
    containers = [
        # iso_code, name, teu, reefer, special, payload_kg, vol_m3, notes
        ("20GP", "20' General Purpose",       "1.00", False, False, 28180, 33.2,
         "Most common dry cargo box. ISO type 22G1. 5.9 m usable length."),
        ("40GP", "40' General Purpose",       "2.00", False, False, 26680, 67.7,
         "Standard 40-footer. ISO type 42G1. Dominant on deep-sea lanes."),
        ("40HC", "40' High Cube",             "2.00", False, False, 26480, 76.4,
         "Extra 30 cm height (2.7 m int.). ISO type 45G1. Preferred for voluminous cargo."),
        ("45HC", "45' High Cube",             "2.25", False, False, 27700, 86.0,
         "European pallet-wide standard. ISO type L5G1. Not accepted everywhere."),
        ("20RF", "20' Reefer",                "1.00", True,  False, 27700, 28.3,
         "Integrated refrigeration unit. -25 °C to +25 °C range. ISO type 22R1."),
        ("40RF", "40' Reefer",                "2.00", True,  False, 29700, 59.3,
         "40-foot reefer. Most used for frozen food, pharma. ISO type 42R1."),
        ("40RFHC", "40' Reefer High Cube",    "2.00", True,  False, 29520, 67.6,
         "High-cube reefer for bulky perishables (e.g. bananas, flowers)."),
        ("20OT", "20' Open Top",              "1.00", False, True,  28100, 32.7,
         "Removable roof for crane-loaded heavy/tall cargo. ISO type 22U1."),
        ("40OT", "40' Open Top",              "2.00", False, True,  26520, 65.7,
         "40-foot open top. Steel coils, machinery, timber. ISO type 42U1."),
        ("20FR", "20' Flat Rack",             "1.00", False, True,  27900,  0.0,
         "Collapsible ends for OOG cargo. Vehicles, pipes, project cargo. ISO 22P1."),
        ("40FR", "40' Flat Rack",             "2.00", False, True,  39000,  0.0,
         "40-foot flat rack. Transformers, yachts, heavy plant. ISO 42P1."),
        ("20TK", "20' Tank",                  "1.00", False, True,  26000, 21.0,
         "Stainless/carbon steel tank for liquids, gases, chemicals (IMDG)."),
        ("40TK", "40' Tank",                  "2.00", False, True,  26000, 40.0,
         "Larger tank container. T11–T75 UN portable tank types."),
        ("20PW", "20' Pallet Wide",           "1.00", False, False, 27680, 33.0,
         "Euro-pallet optimised width (2.44 m int.). Common in intra-EU road."),
        ("LCL",  "LCL / Groupage",            "0.00", False, False,     0,  0.0,
         "Less-than-container-load. Consolidated with other shippers' cargo."),
        ("BCK",  "Bulk / Break-bulk",         "0.00", False, True,      0,  0.0,
         "Non-containerised bulk or break-bulk shipment."),
    ]
    for iso, name, teu, reefer, special, payload, vol, notes in containers:
        ContainerType.objects.get_or_create(
            iso_code=iso,
            defaults={
                "name": name, "teu_equivalent": Decimal(teu),
                "is_reefer": reefer, "is_special": special,
                "max_payload_kg": payload or None,
                "internal_volume_m3": Decimal(str(vol)) if vol else None,
                "notes": notes,
            },
        )

    # ── Package Types (UN/CEFACT Rec 21 codes) ───────────────────────────────
    packages = [
        # code, name, stackable, dg_ok, description
        ("AE",  "Aerosol",                True,  False, "Pressurised aerosol can. IMDG Class 2."),
        ("AM",  "Ampoule (non-protected)", True,  False, "Glass or plastic ampoule, pharma/chemical."),
        ("AP",  "Ampoule (protected)",    True,  False, "Ampoule packed in protective outer packaging."),
        ("AT",  "Atomiser",               True,  False, "Trigger-spray bottle."),
        ("BA",  "Barrel",                 False, True,  "Wooden barrel for bulk liquids (wine, spirits)."),
        ("BG",  "Bag",                    True,  True,  "Flexible woven/paper/plastic bag. Grain, flour, fertiliser."),
        ("BK",  "Basket / Wickerwork",    True,  False, "Wickerwork or open-weave basket."),
        ("BL",  "Bale (compressed)",      False, False, "Press-baled fibre: cotton, wool, paper, scrap."),
        ("BO",  "Bottle",                 False, True,  "Glass or plastic bottle."),
        ("BX",  "Box",                    True,  True,  "Generic rigid box (wood, plastic, fibreboard)."),
        ("BY",  "Board (flat)",           True,  False, "Flat board or sheet stacked in a unit."),
        ("CA",  "Can (rectangular)",      True,  True,  "Rectangular metal tin. Preserved food, paint, chemicals."),
        ("CB",  "Beer crate",             True,  False, "Returnable open crate for bottles."),
        ("CI",  "Canister",               True,  True,  "Small sealed metal container. Paint, adhesives."),
        ("CJ",  "Coffin",                 False, False, "Human remains coffin — special handling required."),
        ("CK",  "Cask",                   False, True,  "Wooden or metal cask for bulk liquids."),
        ("CL",  "Coil",                   False, False, "Steel wire, rope or cable coil."),
        ("CO",  "Carboy (non-protected)", False, True,  "Large glass/plastic carboy for chemicals (unprotected)."),
        ("CP",  "Carboy (protected)",     True,  True,  "Large glass/plastic carboy in protective basket."),
        ("CR",  "Crate",                  True,  True,  "Open wooden or plastic crate."),
        ("CS",  "Case",                   True,  True,  "Closed rigid container for packaged goods."),
        ("CT",  "Carton",                 True,  True,  "Corrugated or solid fibreboard carton. Most common export unit."),
        ("CX",  "Can (cylindrical)",      True,  True,  "Cylindrical metal tin (aerosol-shaped, non-pressurised)."),
        ("CY",  "Cylinder",               False, True,  "Pressure cylinder. Industrial gases, fire extinguishers."),
        ("DP",  "Demijohn (protected)",   True,  True,  "Large glass bottle in protective jacket."),
        ("DR",  "Drum",                   False, True,  "Steel or plastic drum 10–220 L. Chemicals, lubricants, food."),
        ("EN",  "Envelope",               True,  False, "Paper or padded envelope for documents."),
        ("FC",  "Fruit crate",            True,  False, "Ventilated wooden or plastic crate for fresh produce."),
        ("FD",  "Framed crate",           True,  False, "Heavy timber framed crate for machinery."),
        ("FL",  "Flask",                  False, True,  "Narrow-neck glass flask, pharma or lab use."),
        ("FP",  "Filmpack",               True,  False, "Stretch- or shrink-film wrapped pack."),
        ("GI",  "Girder",                 False, False, "Single structural steel beam or girder."),
        ("GZ",  "Gunny sack",             True,  True,  "Jute or hessian sack for grain, coffee, cocoa."),
        ("HR",  "Hamper",                 True,  False, "Wicker hamper or rigid-sided basket."),
        ("IH",  "IBC",                    False, True,  "Intermediate Bulk Container ≥ 450 L. Liquids/powders."),
        ("IN",  "Ingot",                  False, False, "Cast metal ingot: aluminium, copper, zinc."),
        ("IZ",  "Ingots (bundled)",       False, False, "Multiple ingots strapped into a bundle."),
        ("JC",  "Jerrican (rectangular)", True,  True,  "Rectangular plastic jerrican (fuel, chemicals, water)."),
        ("JG",  "Jug",                    True,  False, "Plastic or glass jug."),
        ("JT",  "Jutebag",                True,  True,  "Woven jute bag for agri-bulk."),
        ("JY",  "Jerrican (cylindrical)", True,  True,  "Round-profile plastic jerrican."),
        ("KG",  "Keg",                    False, True,  "Small metal or plastic keg ≤ 50 L."),
        ("LG",  "Log",                    False, False, "Single timber log — special stowage required."),
        ("LT",  "Lot",                    True,  False, "Miscellaneous items grouped as one lot."),
        ("LZ",  "Logs (bundled)",         False, False, "Timber logs strapped into a bundle."),
        ("MB",  "Multiply bag",           True,  True,  "Multi-wall paper or PE bag (cement, flour, chemicals)."),
        ("MC",  "Milk crate",             True,  False, "Returnable plastic crate for milk bottles."),
        ("MR",  "Receptacle (metal)",     True,  True,  "Generic metal container."),
        ("MT",  "Mat",                    True,  False, "Flat mat or sheet of flexible material."),
        ("MW",  "Receptacle (wooden)",    True,  False, "Open wooden container."),
        ("NE",  "Unpacked / unpackaged",  True,  False, "Article shipped without packaging."),
        ("NS",  "Nest",                   True,  False, "Articles nested together for compactness."),
        ("NT",  "Net",                    True,  False, "Net bag (onions, oranges, shellfish)."),
        ("PA",  "Packet",                 True,  True,  "Small bundle of articles, e.g. cigarette carton."),
        ("PC",  "Piece",                  True,  True,  "Individual unit / loose piece."),
        ("PG",  "Plate",                  False, False, "Single flat plate (glass, metal, stone)."),
        ("PH",  "Pitcher",                True,  False, "Ceramic or glass pitcher."),
        ("PI",  "Pipe",                   False, False, "Single pipe or tube."),
        ("PK",  "Package",                True,  True,  "Generic package — use specific code when possible."),
        ("PL",  "Pail",                   True,  True,  "Straight-sided bucket 1–25 L (paint, grease, honey)."),
        ("PN",  "Plank",                  False, False, "Single timber plank."),
        ("PO",  "Pouch",                  True,  True,  "Small flexible pouch (coffee, spices, pet food)."),
        ("PT",  "Pot",                    True,  False, "Ceramic, glass or plastic pot."),
        ("PU",  "Tray / Tray pack",       True,  True,  "Open tray for primary food packaging."),
        ("PX",  "Pallet (including lid)", True,  True,  "Palletised unit including top lid or cap."),
        ("PY",  "Plates (bundled)",       False, False, "Multiple plates banded together."),
        ("PZ",  "Pipes (bundled)",        False, False, "Multiple pipes strapped into a bundle."),
        ("RD",  "Rod",                    False, False, "Single metal rod or bar."),
        ("RG",  "Ring",                   True,  False, "Metal ring or gasket — packaged individually."),
        ("RJ",  "Rack (clothing)",        True,  False, "Garment rack on wheels."),
        ("RK",  "Rack",                   True,  False, "Open metal or wooden rack."),
        ("RL",  "Reel",                   False, False, "Film, wire or tape wound on a reel."),
        ("RO",  "Roll",                   False, True,  "Carpet, paper, fabric, film wound into a roll."),
        ("RT",  "Rednet",                 True,  False, "Red mesh bag (citrus, potatoes)."),
        ("RZ",  "Rods (bundled)",         False, False, "Multiple rods banded together."),
        ("SA",  "Sack",                   True,  True,  "Heavy-duty woven sack (50–100 kg). Sugar, rice, cement."),
        ("SB",  "Slab",                   False, False, "Stone, marble or concrete slab."),
        ("SC",  "Shallow crate",          True,  False, "Shallow open crate for small parts or bakery goods."),
        ("SE",  "Sea-chest",              True,  False, "Heavy wooden chest for marine hardware."),
        ("SH",  "Sachet",                 True,  False, "Small sealed sachet (sugar, ketchup, medicine)."),
        ("SK",  "Skeleton case",          True,  False, "Open timber framework for machinery."),
        ("SL",  "Slipsheet",              True,  False, "Cardboard slipsheet alternative to pallet."),
        ("SM",  "Sheeting",               True,  False, "Flat sheet material (metal, plastic, rubber)."),
        ("SO",  "Spool",                  False, False, "Spool of wire, thread or tape."),
        ("SP",  "Sheet (plastic wrapping)", True, False, "Shrink- or stretch-wrap sheet."),
        ("SS",  "Case (steel)",           True,  True,  "Sealed steel case for tools, instruments."),
        ("ST",  "Sheet metal",            False, False, "Individual sheet of metal (steel, aluminium, copper)."),
        ("SU",  "Suitcase",               True,  False, "Hard-shell or soft suitcase — courier/personal effects."),
        ("SW",  "Shrink wrap",            True,  True,  "Goods unitised by shrink-wrap only."),
        ("SX",  "Set",                    True,  False, "Multiple different items sold/shipped as a matched set."),
        ("SY",  "Sleeve",                 True,  False, "Cardboard or plastic sleeve around primary pack."),
        ("TB",  "Tub",                    True,  True,  "Plastic or wooden tub (margarine, dairy, chemicals)."),
        ("TC",  "Tea-chest",              True,  True,  "Zinc-lined wooden chest for tea or fragile goods."),
        ("TD",  "Tube (collapsible)",     True,  False, "Metal or plastic collapsible tube (toothpaste, paint)."),
        ("TE",  "Tyre",                   False, False, "Single loose tyre — stacked or on pallet."),
        ("TI",  "Tierce",                 False, True,  "1/3 pipe barrel for wine or spirits."),
        ("TK",  "Tank (rectangular)",     False, True,  "Rectangular tank for transport of liquids."),
        ("TN",  "Tin",                    True,  True,  "Small sealed tin can for food or paint."),
        ("TO",  "Tun",                    False, True,  "Large barrel 252 gallons — wine trade only."),
        ("TR",  "Trunk",                  True,  False, "Large rigid trunk — personal effects."),
        ("TS",  "Truss",                  False, False, "Structural roof truss — project cargo."),
        ("TU",  "Tube",                   False, True,  "Rigid tube (HDPE pipe, aluminium tube)."),
        ("TY",  "Tank (cylindrical)",     False, True,  "Round-profile tank for liquids/gases."),
        ("UC",  "Uncaged",                True,  False, "Live animal shipped without a cage."),
        ("UN",  "Unit",                   True,  True,  "A single undefined unit — last resort."),
        ("VA",  "Vat",                    False, True,  "Large container for liquids — brewing, chemicals."),
        ("VG",  "Bulk, gas",              False, True,  "Gaseous cargo in bulk (ISO tank or gas carrier)."),
        ("VI",  "Vial",                   True,  True,  "Small glass vial — pharma, diagnostics."),
        ("VK",  "Vanpack",                True,  False, "Flat-packed furniture or panel goods."),
        ("VL",  "Bulk, liquid",           False, True,  "Liquid cargo in bulk (tanker or flexibag)."),
        ("VO",  "Bulk, solid, fine",      True,  True,  "Fine powders or granules in bulk."),
        ("VP",  "Vacuum-packed",          True,  True,  "Goods sealed in vacuum film (meat, coffee, cheese)."),
        ("VQ",  "Bulk, solid, granular",  True,  True,  "Granular solids in bulk (grain, sugar, salt)."),
        ("VR",  "Bulk, solid, large",     False, False, "Large-grain or lump bulk (coal, ore, stone)."),
        ("VS",  "Bulk, solid, nodular",   False, False, "Nodular/pelletised bulk solids."),
        ("VY",  "Bulk, solid, powder",    True,  True,  "Bulk powder commodity (cement, flour, chemicals)."),
        ("WA",  "Intermediate container", True,  True,  "Medium-size rigid container between retail and drum."),
        ("WB",  "Wickerwork carboy",      True,  False, "Traditional wicker-wrapped glass demijohn."),
        ("WJ",  "Jerrican (wooden)",      True,  True,  "Wooden jerry can — heritage / craft spirits."),
        ("WK",  "Pallet / Skid",         True,  True,  "Standard EUR/ISO pallet. 800×1200 or 1000×1200 mm."),
        ("WL",  "Trunk (wooden)",         True,  False, "Heavy wooden trunk."),
        ("WR",  "Wrapper",                True,  True,  "Wrapping material (paper, film, foil) as a unit."),
        ("YD",  "Composite packaging",    True,  True,  "Glass inner + corrugated fibreboard outer."),
        ("ZB",  "Bag (large)",            True,  True,  "FIBC / Big Bag / Jumbo Bag ≥ 500 kg."),
        ("ZU",  "Mutually defined",       True,  False, "Trade-partner specific packaging type."),
    ]
    for code, name, stackable, dg, desc in packages:
        PackageType.objects.get_or_create(
            code=code,
            defaults={
                "name": name, "is_stackable": stackable,
                "is_dangerous_compatible": dg, "description": desc,
            },
        )

    # ── Surcharge Catalog ─────────────────────────────────────────────────────
    surcharges = [
        # code, name, mode, unit, mandatory, description
        # ── SEA ──
        ("THC",    "Terminal Handling Charge",          "SEA", "per_container", True,
         "Port terminal handling at origin or destination. Assessed by terminal operator."),
        ("BAF",    "Bunker Adjustment Factor",          "SEA", "per_container", True,
         "Fuel surcharge linked to bunker fuel price index. Published monthly by carriers."),
        ("CAF",    "Currency Adjustment Factor",        "SEA", "per_container", False,
         "Compensates for exchange-rate fluctuations against carrier billing currency."),
        ("EBS",    "Emergency Bunker Surcharge",        "SEA", "per_container", False,
         "Ad-hoc bunker levy applied during rapid fuel price spikes."),
        ("ISPS",   "ISPS Security Surcharge",           "SEA", "per_container", True,
         "International Ship & Port Facility Security Code (SOLAS Chapter XI-2) fee."),
        ("VGM",    "Verified Gross Mass",               "SEA", "per_container", True,
         "Mandatory weight verification under SOLAS 2016 amendment."),
        ("WRS",    "War Risk Surcharge",                "SEA", "per_container", False,
         "Red Sea / Strait of Hormuz / Black Sea geopolitical risk premium."),
        ("PSS",    "Peak Season Surcharge",             "SEA", "per_container", False,
         "Applied by carriers during high-demand periods (typically Q3/Q4)."),
        ("OWS",    "Overweight Surcharge",              "SEA", "per_container", False,
         "Containers exceeding standard payload or axle-weight limits."),
        ("LS",     "Low Sulphur / IMO 2020 Surcharge",  "SEA", "per_container", True,
         "Carrier cost to comply with IMO 0.5 % sulphur cap in force since 2020."),
        ("PCS",    "Port Congestion Surcharge",         "SEA", "per_container", False,
         "Applied when destination port dwell times exceed threshold."),
        ("AMS",    "Automated Manifest System",         "SEA", "per_bl",        True,
         "US CBP advance cargo filing fee (24-hour rule). USD 25–50 per B/L."),
        ("ENS",    "Entry Summary Declaration (ICS2)",  "SEA", "per_bl",        True,
         "EU advance cargo security filing introduced January 2023."),
        ("AFR",    "Advance Filing Rules (Japan)",      "SEA", "per_bl",        True,
         "Japan customs advance manifest filing (24-hour rule)."),
        ("BL",     "Bill of Lading Fee",                "SEA", "per_bl",        True,
         "Documentation fee for issuing House or Master B/L."),
        ("OMBL",   "Original MBL Fee",                 "SEA", "per_bl",        False,
         "Courier fee for sending original master B/L to destination agent."),
        ("SWITCH", "Switch B/L Fee",                   "SEA", "per_bl",        False,
         "Issuing a replacement B/L to change shipper/consignee details."),
        ("REEFER", "Reefer Surcharge",                  "SEA", "per_container", False,
         "Power plug, pre-trip inspection and temperature monitoring for reefer boxes."),
        ("OOG",    "Out of Gauge Surcharge",            "SEA", "per_container", False,
         "Oversized cargo requiring flat rack, open top or special stowage."),
        ("DAN",    "Dangerous Goods Sea Surcharge",     "SEA", "per_container", False,
         "IMDG dangerous goods declaration and special stowage surcharge."),
        ("CFS",    "Container Freight Station",         "SEA", "per_cbm",       False,
         "LCL stuffing / de-stuffing charge at origin or destination CFS."),
        ("SEAL",   "Container Seal Fee",               "SEA", "per_container", False,
         "High-security bolt seal (ISO 17712 H) applied at origin."),
        ("DEST_THC", "Destination THC",               "SEA", "per_container", True,
         "Terminal handling charge levied at destination port by the carrier."),
        # ── AIR ──
        ("FSC",    "Fuel Surcharge (Air)",              "AIR", "per_kg",        True,
         "IATA fuel surcharge revised weekly. Varies by airline and origin–destination."),
        ("SSC",    "Security Surcharge (Air)",          "AIR", "per_kg",        True,
         "IATA mandatory security surcharge applied per kg."),
        ("SCC",    "Screening / Handling (Air)",        "AIR", "per_kg",        False,
         "X-ray, physical inspection and secure supply chain surcharge."),
        ("AWC",    "Airline War Risk (Air)",            "AIR", "per_kg",        False,
         "Air carrier war-risk insurance surcharge on affected routes."),
        ("XRAY",   "X-Ray Charge",                     "AIR", "per_kg",        False,
         "Individual X-ray surcharge charged by some airports and handlers."),
        # ── ROAD ──
        ("TOLL",   "Road Toll / Vignette",              "ROAD", "flat",         False,
         "Highway tolls and motorway vignette passes (A7/A9 Europe, UK bridge tolls)."),
        ("FUEL_RD","Road Fuel Surcharge",               "ROAD", "per_cbm",      True,
         "Weekly diesel price adjustment for road transport (TT-Club / UETR index)."),
        ("WAIT",   "Waiting Time",                      "ROAD", "flat",         False,
         "Driver detention charges beyond free loading/unloading time (usually 2 h)."),
        ("HAZARD_RD","ADR Road Dangerous Goods",        "ROAD", "flat",         False,
         "ADR kit, extra training and restricted routing surcharge."),
        # ── RAIL ──
        ("RFS",    "Rail Fuel Surcharge",               "RAIL", "per_container", True,
         "Fuel / energy adjustment applied by rail operators."),
        ("RAD",    "Rail Dangerous Goods",              "RAIL", "per_container", False,
         "RID dangerous goods supplementary charges on rail."),
        # ── ALL MODES ──
        ("ADR",    "Dangerous Goods (general)",         "",    "per_container", False,
         "ADR/IMDG/IATA dangerous goods documentation and handling fee."),
        ("CUST",   "Customs Clearance",                 "",    "per_bl",        False,
         "Customs agent fee for import/export DUA — may include bond fee."),
        ("INS",    "Cargo Insurance Premium",           "",    "percent",       False,
         "All-risk or named-perils cargo insurance. Typically 0.1–0.5 % of CIF value."),
        ("COD",    "Cash on Delivery Fee",              "",    "flat",          False,
         "Collection of payment at destination on behalf of shipper."),
        ("STORAGE","Storage / Demurrage",               "",    "per_container", False,
         "Warehouse storage or container demurrage after free days are exhausted."),
        ("CARTAGE","Cartage / Drayage",                 "",    "per_container", False,
         "Short-haul truck movement (port gate to warehouse or vice versa)."),
        ("LASHING","Lashing & Securing",                "",    "flat",          False,
         "Labour and materials to lash and secure cargo inside container."),
        ("FUMIG",  "Fumigation Surcharge",              "",    "per_container", False,
         "Methyl bromide or heat treatment per ISPM 15. Mandatory for certain destinations."),
        ("REBATE", "Volume Rebate / Freight Refund",    "",    "percent",       False,
         "Contractual rebate on freight for achieving volume commitment."),
        # ── Added from Export Tariffs analysis (Jun 2026) ──
        # Container time charges (the two biggest forwarder line items, distinct from STORAGE)
        ("DEM",    "Demurrage",                          "SEA", "per_container", False,
         "Container time charge at port/terminal after free days are exhausted (carrier-owned box)."),
        ("DET",    "Detention",                          "SEA", "per_container", False,
         "Container time charge while the box is outside the terminal (at shipper/consignee) beyond free days."),
        # Documentation / B/L
        ("HBL",    "House B/L Issuance Fee",             "SEA", "per_bl",        True,
         "Forwarder fee for issuing the House Bill of Lading to the shipper."),
        ("EBL",    "Express / Telex Release",            "SEA", "per_bl",        False,
         "Electronic surrender of the original B/L (Telex release / Sea Waybill) for destination release."),
        ("DOC",    "Documentation Fee",                  "",    "per_bl",        True,
         "Handling and issuance of shipment documents (generic documentation fee)."),
        ("AMND",   "B/L Amendment Fee",                  "SEA", "per_bl",        False,
         "Correction or amendment of an issued B/L (shipper, consignee, marks, weights)."),
        ("MANIF",  "Manifest Fee",                       "SEA", "per_bl",        False,
         "Cargo manifest preparation and submission to carrier/terminal."),
        # Customs / advance filing / certificates
        ("ISF",    "Importer Security Filing (10+2)",    "SEA", "per_bl",        False,
         "US CBP advance import security filing (ISF 10+2) prior to vessel loading."),
        ("ACI",    "Advance Cargo Information",          "SEA", "per_bl",        False,
         "Advance cargo manifest filing for Canada (ACI) and similar regimes."),
        ("SED",    "Export Declaration / AES Filing",    "",    "per_bl",        False,
         "Shipper's export declaration / AES (US) or equivalent export customs filing."),
        ("T2L",    "T2L / T2 Union Status Document",     "",    "per_bl",        False,
         "Proof of EU customs status (T2L/T2LF) issuance and validation."),
        ("COO",    "Certificate of Origin",              "",    "flat",          False,
         "Issuance/legalisation of certificate of origin (Chamber of Commerce / EUR.1)."),
        ("PHYTO",  "Phytosanitary Certificate",          "",    "flat",          False,
         "Phytosanitary certificate issuance (distinct from FUMIG treatment)."),
        ("DGD",    "Dangerous Goods Declaration",        "",    "per_bl",        False,
         "Preparation of the DG declaration / multimodal DG form (distinct from DG surcharge)."),
        # Handling
        ("PAL",    "Palletizing Fee",                    "",    "flat",          False,
         "Labour and materials to palletize cargo at origin."),
        ("PACK",   "Packing / Re-packing",               "",    "flat",          False,
         "Export packing, crating or re-packing of cargo."),
    ]
    for code, name, mode, unit, mandatory, desc in surcharges:
        SurchargeCatalog.objects.get_or_create(
            code=code,
            defaults={
                "name": name, "mode": mode, "unit": unit,
                "is_mandatory": mandatory, "description": desc,
            },
        )

    # ── Document Types ────────────────────────────────────────────────────────
    doc_types = [
        # code, name, mode, req_exp, req_imp, validity_days, authority, description
        # ── Sea transport ──
        ("HBL",    "House Bill of Lading",               "SEA", True,  True,  None, "NVOCC / Freight forwarder",
         "Negotiable transport document issued by NVOCC to shipper. Controls title."),
        ("MBL",    "Master Bill of Lading",              "SEA", True,  True,  None, "Ocean carrier / shipping line",
         "Contract of carriage between carrier and NVOCC. Not released to shipper."),
        ("SWB",    "Sea Waybill",                        "SEA", False, False, None, "Ocean carrier",
         "Non-negotiable equivalent of B/L. Consignee receives goods without original. Faster release."),
        ("TELEX",  "Telex Release / Express Release",    "SEA", False, False, None, "Carrier / NVOCC",
         "Electronic surrender of original B/L at origin for release at destination."),
        ("EBLADING","Electronic Bill of Lading (e-B/L)", "SEA", False, False, None, "BOLERO / ESSDOCS / WAVE / TradeLens",
         "Digital negotiable B/L under MLETR/UNCITRAL rules."),
        ("HWB",    "Hague-Visby / Rotterdam Rules B/L",  "SEA", False, False, None, "Carrier",
         "B/L issued under international carriage conventions."),
        # ── Air transport ──
        ("MAWB",   "Master Air Waybill",                 "AIR", True,  True,  None, "IATA airline / GSSA",
         "Air carrier contract. MAWB number (3 digits airline + 8 digits)."),
        ("HAWB",   "House Air Waybill",                  "AIR", True,  True,  None, "Air freight forwarder",
         "Issued by freight forwarder. Must reference MAWB. IATA Res. 600a."),
        # ── Road transport ──
        ("CMR",    "CMR Consignment Note",               "ROAD", True, True,  None, "Road carrier",
         "International road carriage document under CMR Convention 1956."),
        ("TIR",    "TIR Carnet",                         "ROAD", False, False, None, "IRU",
         "TIR Convention transit document. Guarantees customs duties through 58 countries."),
        # ── Rail transport ──
        ("CIM",    "CIM Rail Consignment Note",          "RAIL", True, True,  None, "Rail operator (CIT member)",
         "International rail carriage contract under COTIF/CIM Convention."),
        ("SMGS",   "SMGS Consignment Note",              "RAIL", False, False, None, "OSJD member railway",
         "Rail consignment note for CIS/China rail. Used on Trans-Siberian / China-Europe rail."),
        # ── Commercial documents ──
        ("CI",     "Commercial Invoice",                 "",    True,  True,  None, "Shipper / exporter",
         "Primary commercial document. Must state HS code, value, Incoterm, country of origin."),
        ("PACKING","Packing List",                       "",    True,  True,  None, "Shipper",
         "Line-level detail of each package: qty, weight, dimensions, marks."),
        ("PO",     "Purchase Order",                     "",    False, False, None, "Buyer",
         "Buyer's order document. Reference for all trade documents."),
        # ── Customs documents ──
        ("DUA",    "DUA / SAD (Single Admin. Document)", "",    False, True,  None, "EU Customs authority",
         "EU import declaration (CN22/CN23 for postal, SAD for commercial)."),
        ("EX1",    "Export Declaration (EX1)",           "",    True,  False, None, "Customs / exporter",
         "EU export customs declaration. Generates MRN for exit proof."),
        ("T1",     "T1 Transit Declaration",             "",    False, False, None, "NCTS / Customs",
         "Community / Common Transit for non-EU goods moving across EU territory."),
        ("T2",     "T2 Transit Declaration",             "",    False, False, None, "NCTS / Customs",
         "Community goods transiting third country (e.g. Switzerland, Serbia)."),
        ("ISF",    "Importer Security Filing (10+2)",    "SEA", False, True,  None, "US CBP / importer",
         "US mandatory advance data filing. Due 24 h before vessel loading."),
        ("AMS_DECL","AMS Cargo Declaration",             "SEA", False, True,  None, "US CBP / carrier",
         "US automated manifest 24 h advance cargo declaration per vessel manifest."),
        # ── Origin / preferential ──
        ("COO",    "Certificate of Origin (generic)",    "",    True,  True,  12,   "Chamber of commerce",
         "Non-preferential COO stating country where goods were manufactured."),
        ("EUR1",   "EUR.1 Movement Certificate",         "",    True,  True,  12,   "Customs authority / chamber of commerce",
         "Preferential origin proof for EU trade agreements (EEA, GSP, UK, etc.)."),
        ("ATR",    "A.TR Movement Certificate",          "",    True,  True,  12,   "Customs authority (Turkey-EU)",
         "Free circulation certificate for goods in EU-Turkey Customs Union."),
        ("FORM_A", "GSP Form A",                         "",    True,  True,  12,   "Customs authority (developing country)",
         "Generalised System of Preferences origin declaration for duty reduction."),
        ("REX",    "REX Declaration of Origin",          "",    True,  True,  None, "Registered Exporter (REX system)",
         "Self-certification of origin under EU GSP/CETA/EPA agreements."),
        # ── Phytosanitary / health ──
        ("PHYTO",  "Phytosanitary Certificate",          "",    True,  True,  30,   "National plant protection authority",
         "IPPC certificate for plants and plant products. Required by most countries."),
        ("VET",    "Veterinary Health Certificate",      "",    True,  True,  30,   "Veterinary authority / SENASA",
         "Official vet certificate for animals and products of animal origin."),
        ("FUMIG",  "Fumigation Certificate",             "",    False, True,  60,   "Certified fumigation company",
         "ISPM 15 compliance proof for wood packaging material."),
        ("HEALTH", "Health Certificate",                 "",    False, True,  30,   "Competent authority",
         "Required for food, feed and products of animal origin. Country-specific."),
        # ── Dangerous goods ──
        ("DGD",    "Dangerous Goods Declaration",        "",    True,  True,  None, "Shipper / DG agent",
         "IMDG/IATA/ADR/RID shipper declaration. Must reference UN number and packing group."),
        ("MSDS",   "Safety Data Sheet (SDS)",            "",    True,  True,  None, "Manufacturer / supplier",
         "GHS-compliant 16-section SDS. Required for all classified hazardous substances."),
        ("DG_MANIFEST","Dangerous Goods Manifest",       "",    False, False, None, "Carrier / agent",
         "Summary of all DG consignments on a vessel, aircraft or vehicle."),
        # ── Finance / insurance ──
        ("LC",     "Letter of Credit",                   "",    False, True,  None, "Issuing bank",
         "Documentary L/C under UCP 600. Guarantees payment against compliant documents."),
        ("BG",     "Bank Guarantee",                     "",    False, False, None, "Bank",
         "Financial guarantee issued by bank on behalf of applicant."),
        ("CARGO_INS","Cargo Insurance Certificate",      "",    False, False, None, "Insurer / broker",
         "Proof of cargo insurance coverage. Required under CIF/CIP and L/C terms."),
        # ── Inspection / quality ──
        ("CERT_ANAL","Certificate of Analysis",          "",    False, True,  None, "Laboratory / manufacturer",
         "QC test results confirming product specification compliance."),
        ("INSP",   "Inspection Certificate",             "",    False, True,  None, "SGS / BV / Intertek / COTECNA",
         "Independent third-party inspection of quantity and quality before shipment."),
        ("WEIGHT", "Weight Certificate",                 "",    False, False, None, "Weighing company / port authority",
         "Official weight note from certified weighbridge or port scale."),
        # ── Miscellaneous ──
        ("ARRIVAL","Arrival Notice / D/O",               "SEA", False, True,  None, "Destination agent / NVOCC",
         "Pre-arrival notification to consignee. Triggers delivery order issuance."),
        ("LR",     "Letter of Release / LOI",            "",    False, False, None, "NVOCC / Bank",
         "Letter of Indemnity for release without original B/L. Bank-backed preferred."),
        ("MASTER_POD","Master POD",                      "",    False, False, None, "Carrier",
         "Proof of delivery signed by consignee. Closes carrier's liability."),
        ("AWB_POD","Air Cargo POD",                      "AIR", False, False, None, "Airline / GHA",
         "Delivery confirmation from ground handling agent at destination airport."),
    ]
    for row in doc_types:
        code, name, mode, req_exp, req_imp, validity, authority, desc = row
        DocumentType.objects.get_or_create(
            code=code,
            defaults={
                "name": name, "mode": mode,
                "is_required_export": req_exp, "is_required_import": req_imp,
                "validity_days": validity, "issuing_authority": authority,
                "description": desc,
            },
        )

    # ── Customs Regimes ───────────────────────────────────────────────────────
    regimes = [
        # code, name, dua_code, direction, guarantee, fumig, description
        ("IMP",    "Standard Import — Free Circulation",      "4000", "IMPORT", False, False,
         "Full import into EU free circulation with payment of duties and VAT (DUA Box 1 = 40)."),
        ("EXP",    "Standard Export Clearance",               "1000", "EXPORT", False, False,
         "Standard export declaration from EU. Generates MRN / ECS exit confirmation."),
        ("T1",     "External Community Transit (T1)",         "T1",   "BOTH",   True,  False,
         "Non-EU goods move under duty suspense across EU/EFTA territory without paying at each border."),
        ("T2",     "Internal Community Transit (T2)",         "T2",   "BOTH",   False, False,
         "Community-status goods transiting a non-EU country (Switzerland, Serbia, UK post-Brexit)."),
        ("TF",     "T2F — Fiscal Territories",               "T2F",  "BOTH",   False, False,
         "EU fiscal territory transit (Canary Islands, Channel Islands, Ceuta, Melilla, etc.)."),
        ("ATA",    "ATA Carnet — Temporary Admission",        "5300", "BOTH",   True,  False,
         "Temporary import of professional equipment, trade fair goods and commercial samples."),
        ("IPR",    "Inward Processing Relief (suspension)",   "5100", "IMPORT", True,  False,
         "Import raw materials or semi-manufactured goods duty-free for processing and re-export."),
        ("IPR_D",  "Inward Processing — Drawback",           "5121", "IMPORT", False, False,
         "Pay duties on import; claim drawback after processing and re-export."),
        ("OPR",    "Outward Processing Relief",               "2100", "EXPORT", False, False,
         "Temporary export for processing abroad; compensating products re-imported at reduced duty."),
        ("CW_C",   "Customs Warehouse Type C (public)",       "7100", "IMPORT", False, False,
         "Public warehouse operator responsible for compliance. Goods in duty suspense."),
        ("CW_D",   "Customs Warehouse Type D (private)",      "7121", "IMPORT", False, False,
         "Owner responsible; goods declared under global assessment at home port rules."),
        ("CW_E",   "Customs Warehouse Type E (authorised)",   "7100", "IMPORT", False, False,
         "AEO-level warehouse with goods kept at declarant's own premises."),
        ("FZ",     "Free Zone / Special Economic Zone",       "FZ",   "BOTH",   False, False,
         "EU free zone: no import duties, simplified VAT. Goods in international status."),
        ("RGR",    "Returned Goods Relief",                   "6110", "IMPORT", False, False,
         "Re-import of EU goods originally exported within 3 years with full duty exemption."),
        ("EU_USE", "End-Use Relief",                          "4451", "IMPORT", False, False,
         "Reduced or zero duty for goods used for a specific approved end-use purpose."),
        ("TPA",    "Temporary Admission — Partial Relief",    "5300", "IMPORT", True,  False,
         "Partial relief from import duties for equipment not eligible for full ATA Carnet."),
        ("AEO_SIMP","AEO Simplified Customs Procedure",       "AEO",  "BOTH",   False, False,
         "Simplified declaration for Authorised Economic Operators (Article 166 UCC)."),
        ("REIMP",  "Re-importation after OPR",               "6121", "IMPORT", False, False,
         "Import of compensating products under OPR with partial duty relief."),
        ("PHYTO_REQ","Fumigation / Phytosanitary Required",   "—",    "IMPORT", False, True,
         "Wood packaging (ISPM 15), timber and plant material for AU, NZ, US, ASEAN, Brazil."),
        ("EXCISE", "Excise Duty Suspension (EMCS)",           "3100", "BOTH",   True,  False,
         "Movement of excise goods (alcohol, tobacco, energy) under EMCS duty suspension."),
    ]
    for code, name, dua, direction, guarantee, fumig, desc in regimes:
        CustomsRegime.objects.get_or_create(
            code=code,
            defaults={
                "name": name, "dua_code": dua, "direction": direction,
                "requires_guarantee": guarantee, "requires_fumigation": fumig,
                "description": desc,
            },
        )

    # Mirror surcharges into Cost Concepts (RateConcept) as read-only system concepts,
    # so they're available as tariff pricing lines. Idempotent.
    from django.core.management import call_command
    call_command("sync_surcharge_concepts")

    # Seed locations (67 ports, airports, depots, terminals)
    seed_locations()

    # Seed zones (15 zones grouping locations for tariff simplification)
    seed_zones()

    # Seed tariff conditions (74 typed, reutilizable rules from real tarifarios)
    seed_tariff_conditions()

    logger.info(
        "seed_static_catalogs: incoterms=%d containers=%d packages=%d "
        "surcharges=%d docs=%d regimes=%d conditions=%d",
        Incoterm.objects.count(),
        ContainerType.objects.count(),
        PackageType.objects.count(),
        SurchargeCatalog.objects.count(),
        DocumentType.objects.count(),
        CustomsRegime.objects.count(),
        TariffCondition.objects.count(),
    )
    return "done"


@shared_task(name="core.sync_hs_codes", bind=True, max_retries=3, default_retry_delay=300)
def sync_hs_codes(self):
    """
    Sync HS codes from the harmonized-system GitHub dataset (WCO HS 2022).
    Loads 4-digit headings and 6-digit subheadings. Idempotent — safe to run 4x/day.
    Source: https://github.com/datasets/harmonized-system
    """
    import csv
    import io
    import urllib.request

    from core.models import HSCode

    # Chapters with IMDG-relevant goods (DG flag heuristic)
    _DG_CHAPTERS = {"28", "29", "36", "38", "06", "01", "02", "03", "31"}

    url = (
        "https://raw.githubusercontent.com/datasets/harmonized-system"
        "/main/data/harmonized-system.csv"
    )
    req = urllib.request.Request(url, headers={"User-Agent": "galia-logistics/1.0 (+HS-codes-sync)"})
    try:
        with urllib.request.urlopen(req, timeout=60) as resp:  # noqa: S310
            content = resp.read().decode("utf-8-sig")
    except Exception as exc:
        raise self.retry(exc=exc)

    reader = csv.DictReader(io.StringIO(content))
    # Dataset columns: section, hscode, description, parent, level
    # level 4 = 4-digit heading; level 6 = 6-digit subheading
    code_col = "hscode"
    desc_col = "description"

    if code_col not in (reader.fieldnames or []):
        logger.error("sync_hs_codes: unexpected CSV headers: %s", reader.fieldnames)
        return {"error": "unexpected headers"}

    new_objs, upd_objs, new, updated = [], [], 0, 0
    existing = {obj.code: obj for obj in HSCode.objects.all()}

    def _flush():
        if new_objs:
            HSCode.objects.bulk_create(new_objs, ignore_conflicts=True)
            new_objs.clear()
        if upd_objs:
            HSCode.objects.bulk_update(upd_objs, ["description", "dg_related", "chapter", "heading"])
            upd_objs.clear()

    for row in reader:
        raw_code = (row.get(code_col) or "").strip()
        if len(raw_code) not in (4, 6):  # headings and subheadings only
            continue
        desc = (row.get(desc_col) or "").strip()
        if not desc:
            continue
        chapter = raw_code[:2]
        heading = raw_code[:4]
        dg = chapter in _DG_CHAPTERS

        if raw_code in existing:
            obj = existing[raw_code]
            if obj.description != desc:
                obj.description = desc
                obj.dg_related = dg
                obj.chapter = chapter
                obj.heading = heading
                upd_objs.append(obj)
                updated += 1
        else:
            new_objs.append(HSCode(
                code=raw_code, chapter=chapter, heading=heading,
                description=desc, dg_related=dg,
            ))
            new += 1

        if len(new_objs) + len(upd_objs) >= 500:
            _flush()

    _flush()

    logger.info("sync_hs_codes: +%d new, ~%d updated", new, updated)
    return {"new": new, "updated": updated}


# ==============================================================================
# EPIC-3: Pricing Calculator Tasks (T3.3)
# ==============================================================================

@shared_task(bind=True, max_retries=3)
def calculate_shipment_quote(self, booking_id):
    """Generate quote for shipment asynchronously (T3.3)."""
    from .models import Booking
    from .pricing_calculator import PricingCalculator

    try:
        booking = Booking.objects.get(id=booking_id)
        calculator = PricingCalculator(booking)
        quote = calculator.calculate_quote()
        
        return {
            'status': 'success',
            'booking_id': str(booking_id),
            'quote': quote,
            'timestamp': str(timezone.now()),
        }
    except Exception as exc:
        raise self.retry(exc=exc, countdown=60)


@shared_task(bind=True)
def validate_pricing_matrix(self):
    """Validate tariff matrix integrity."""
    from .models import TariffMatrix, TariffMatrixLine
    from django.utils import timezone

    today = timezone.now().date()
    matrices = TariffMatrix.objects.filter(is_active=True)

    issues = []
    for matrix in matrices:
        line_count = TariffMatrixLine.objects.filter(matrix=matrix).count()
        if line_count == 0:
            issues.append(f"Matrix {matrix.code} has no rate lines")

    return {
        'status': 'ok' if not issues else 'issues_found',
        'matrices_checked': matrices.count(),
        'issues': issues,
        'timestamp': str(timezone.now()),
    }


# ==============================================================================
# EPIC-9: Tracking & Operational Status (T10.7)
# ==============================================================================
@shared_task(name="core.detect_operational_blockers")
def detect_operational_blockers():
    """
    T10.7: Auto-detect operational blockers for all active shipments.
    Runs hourly to identify blocking issues.
    """
    from core.models import Shipment
    from core.tracking_service import OperationalBlockerService

    # Get shipments in progress (not completed/cancelled)
    shipments = Shipment.objects.filter(
        status__in=['LOADED', 'TRANSITING', 'ARRIVED_POD']
    )

    blocker_count = 0
    for shipment in shipments:
        blockers = OperationalBlockerService.detect_blockers_for_shipment(shipment)
        blocker_count += len(blockers)

    logger.info(f"Blocker detection completed: {blocker_count} blockers detected for {shipments.count()} shipments")

    return {
        'status': 'completed',
        'shipments_checked': shipments.count(),
        'blockers_detected': blocker_count,
        'timestamp': str(timezone.now()),
    }


# ==============================================================================
# EPIC-10: Finance & Export (T11.1-T11.5)
# ==============================================================================
@shared_task(name="core.generate_export_batch")
def generate_export_batch(source_type=None, export_format="json"):
    """
    T11.1: Generate finance export batch asynchronously.
    Prepares data for external finance system export.
    """
    from core.finance_export_service import FinanceExportService

    try:
        batch = FinanceExportService.generate_export_batch(
            source_type=source_type,
            export_format=export_format
        )

        if not batch:
            return {
                'status': 'no_data',
                'message': 'No lines to export',
                'timestamp': str(timezone.now()),
            }

        return {
            'status': 'success',
            'batch_id': batch.batch_id,
            'format': export_format,
            'timestamp': str(timezone.now()),
        }
    except Exception as exc:
        logger.error(f"Error generating export batch: {exc}")
        return {
            'status': 'error',
            'error': str(exc),
            'timestamp': str(timezone.now()),
        }


@shared_task(name="core.export_batch_to_format")
def export_batch_to_format(batch_id, target_format):
    """
    T11.2: Export batch to specific format (CSV, XLSX, JSON).
    Runs asynchronously for large exports.
    """
    from core.models import FinanceExportBatch
    from core.finance_export_service import FinanceExportService

    try:
        batch = FinanceExportBatch.objects.get(batch_id=batch_id)

        if target_format == "csv":
            export_data = FinanceExportService.export_batch_to_csv(batch)
            content_type = "text/csv"
        elif target_format == "xlsx":
            export_data = FinanceExportService.export_batch_to_xlsx(batch)
            content_type = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        elif target_format == "json":
            export_data = FinanceExportService.export_batch_to_json(batch)
            content_type = "application/json"
        else:
            return {
                'status': 'error',
                'error': f'Unsupported format: {target_format}',
                'timestamp': str(timezone.now()),
            }

        FinanceExportService.mark_batch_exported(batch)

        return {
            'status': 'success',
            'batch_id': batch_id,
            'format': target_format,
            'size_bytes': len(export_data),
            'timestamp': str(timezone.now()),
        }
    except FinanceExportBatch.DoesNotExist:
        logger.error(f"Batch {batch_id} not found")
        return {
            'status': 'error',
            'error': 'Batch not found',
            'timestamp': str(timezone.now()),
        }
    except Exception as exc:
        logger.error(f"Error exporting batch to {target_format}: {exc}")
        return {
            'status': 'error',
            'error': str(exc),
            'timestamp': str(timezone.now()),
        }


@shared_task(name="core.reconcile_finance_export_lines")
def reconcile_finance_export_lines():
    """
    T11.3: Auto-reconcile finance export lines with transaction status.
    Runs hourly to ensure consistency.
    """
    from core.models import FinanceExportLine, Quotation, Booking, Shipment

    try:
        reconciled = 0
        skipped = 0

        # Check quotation-based lines
        for line in FinanceExportLine.objects.filter(source_type='quotation', exported=False):
            if line.quotation and line.quotation.status == 'cancelled':
                line.delete()
                reconciled += 1
            else:
                skipped += 1

        # Check booking-based lines
        for line in FinanceExportLine.objects.filter(source_type='booking', exported=False):
            if line.booking and line.booking.status in ['cancelled', 'rejected']:
                line.delete()
                reconciled += 1
            else:
                skipped += 1

        logger.info(f"Finance export reconciliation: {reconciled} deleted, {skipped} kept")

        return {
            'status': 'completed',
            'reconciled': reconciled,
            'skipped': skipped,
            'timestamp': str(timezone.now()),
        }
    except Exception as exc:
        logger.error(f"Error reconciling finance export lines: {exc}")
        return {
            'status': 'error',
            'error': str(exc),
            'timestamp': str(timezone.now()),
        }
