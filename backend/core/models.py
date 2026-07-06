"""
ClientHub - Modelos de Datos
============================
Esquema completo basado en las 20 funcionalidades del documento
"Gestión de Clientes - Funcionalidades".

Reglas de arquitectura:
- UUID como primary key en todos los modelos
- Inmutabilidad financiera: facturas no se editan, se crean notas de crédito
- Propagación de datos: datos fiscales congelados al crear factura
- Auditoría automática vía signals (ver signals.py)
"""
import uuid
from decimal import Decimal
from django.conf import settings
from django.contrib.auth.models import AbstractUser
from django.core.exceptions import ValidationError
from django.db import models
from django.utils import timezone


# ==============================================================================
# Base abstracto con UUID
# ==============================================================================
class UUIDModel(models.Model):
    """Base abstracta: UUID como PK + timestamps."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


# ==============================================================================
# Sucursal / Oficina (multi-branch, franquicias)
# ==============================================================================
class Branch(UUIDModel):
    """
    Oficina o franquicia de la empresa (Valencia, Barcelona, agente en destino...).
    Los usuarios pertenecen a una sucursal y los expedientes/operaciones se
    escopan por la sucursal que los origina.
    """
    code = models.CharField(max_length=10, unique=True, db_index=True, verbose_name="Código")
    name = models.CharField(max_length=120, verbose_name="Nombre")
    city = models.CharField(max_length=100, blank=True, default="", verbose_name="Ciudad")
    country = models.CharField(max_length=2, blank=True, default="", verbose_name="País (ISO-2)")
    unlocode = models.CharField(max_length=5, blank=True, default="", verbose_name="UN/LOCODE")
    is_active = models.BooleanField(default=True, verbose_name="Activa")

    class Meta:
        db_table = "branch"
        ordering = ["code"]
        verbose_name_plural = "Branches"

    def __str__(self):
        return f"{self.code} — {self.name}"


# ==============================================================================
# Usuario Personalizado
# ==============================================================================
class User(AbstractUser):
    """
    Usuario del sistema con roles diferenciados.
    Extiende AbstractUser para añadir role, sucursal y departamento.
    """

    class Role(models.TextChoices):
        ADMIN = "ADMIN", "Administrador"
        COMMERCIAL = "COMMERCIAL", "Comercial"
        OPERATIONS = "OPERATIONS", "Operaciones"
        DOCUMENTATION = "DOCUMENTATION", "Documentación"
        READ_ONLY = "READ_ONLY", "Solo lectura"
        SALES = "SALES", "Comercial"
        SUPPORT = "SUPPORT", "Soporte"
        FINANCE = "FINANCE", "Financiero"
        CUSTOMS = "CUSTOMS", "Aduanas"

    class Department(models.TextChoices):
        IMPORT = "IMPORT", "Importación"
        EXPORT = "EXPORT", "Exportación"
        TRANSSHIPMENT = "TRANSSHIPMENT", "Transhipping"
        PRICING = "PRICING", "Pricing"
        DOCUMENTATION = "DOCUMENTATION", "Documentación"
        COMMERCIAL = "COMMERCIAL", "Comercial"
        FINANCE = "FINANCE", "Financiero"
        CUSTOMS = "CUSTOMS", "Aduanas"
        OPERATIONS = "OPERATIONS", "Operaciones"
        ADMIN = "ADMIN", "Dirección"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    role = models.CharField(
        max_length=15, choices=Role.choices, default=Role.COMMERCIAL, db_index=True
    )
    branch = models.ForeignKey(
        Branch, on_delete=models.SET_NULL, related_name="users",
        null=True, blank=True, verbose_name="Sucursal"
    )
    department = models.CharField(
        max_length=20, choices=Department.choices, blank=True, default="",
        db_index=True, verbose_name="Departamento"
    )
    commission_rate = models.DecimalField(
        max_digits=5, decimal_places=2, default=Decimal("0.00"),
        help_text="Porcentaje de comisión (ej: 10.00 = 10%)"
    )
    # EPIC-11: i18n - User language preference
    preferred_language = models.CharField(
        max_length=5, choices=[('es', 'Español'), ('en', 'English')],
        default='es', verbose_name="Idioma preferido"
    )

    class Meta:
        db_table = "clienthub_user"

    def __str__(self):
        return f"{self.get_full_name() or self.username} ({self.role})"


# ==============================================================================
# (1) Ficha Maestra 360°
# ==============================================================================
class Client(UUIDModel):
    """
    # (1) Ficha Maestra 360°
    Base de datos centralizada con perfiles, sedes y datos fiscales.
    Al actualizar un dato aquí, NO se modifican facturas históricas
    (los datos fiscales se congelan en el momento de facturar).
    """

    class RiskStatus(models.TextChoices):
        GREEN = "GREEN", "Verde - Sin riesgo"
        YELLOW = "YELLOW", "Amarillo - Riesgo moderado"
        RED = "RED", "Rojo - Riesgo alto"

    business_name = models.CharField(max_length=255, verbose_name="Razón social")
    tax_id = models.CharField(
        max_length=20, unique=True, db_index=True, verbose_name="NIF/CIF"
    )
    address = models.TextField(blank=True, verbose_name="Dirección")
    phone = models.CharField(max_length=30, blank=True, verbose_name="Teléfono")
    email = models.EmailField(blank=True, db_index=True, verbose_name="Email")
    risk_status = models.CharField(
        max_length=10, choices=RiskStatus.choices, default=RiskStatus.GREEN,
        db_index=True, verbose_name="Semáforo de riesgo"
    )
    # (13) Wiki de Cuenta
    wiki_notes = models.TextField(
        blank=True,
        help_text="Manual de procedimientos específicos para atender a este cliente."
    )
    is_complex = models.BooleanField(
        default=False,
        help_text="Si True, muestra aviso emergente al abrir la ficha."
    )
    account_manager = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL,
        related_name="managed_clients", null=True, blank=True,
        verbose_name="Responsable comercial"
    )

    class Meta:
        db_table = "client"
        ordering = ["business_name"]

    def __str__(self):
        return f"{self.business_name} ({self.tax_id})"

    def update_risk_status(self):
        """
        # (17) Semáforo de Riesgo
        Evalúa facturas vencidas para determinar el nivel de riesgo.
        Se ejecuta desde el Conciliador de Cobros.
        """
        overdue_invoices = self.invoices.filter(
            status=Invoice.Status.OVERDUE
        )
        overdue_count = overdue_invoices.count()
        overdue_total = overdue_invoices.aggregate(
            total=models.Sum("total")
        )["total"] or Decimal("0.00")

        if overdue_count >= 3 or overdue_total >= Decimal("10000.00"):
            self.risk_status = self.RiskStatus.RED
        elif overdue_count >= 1 or overdue_total >= Decimal("3000.00"):
            self.risk_status = self.RiskStatus.YELLOW
        else:
            self.risk_status = self.RiskStatus.GREEN
        self.save(update_fields=["risk_status", "updated_at"])


class ClientContact(UUIDModel):
    """
    # (1) Ficha Maestra 360° - Contactos
    Contactos asociados a un cliente.
    """
    client = models.ForeignKey(
        Client, on_delete=models.CASCADE, related_name="contacts"
    )
    name = models.CharField(max_length=255, verbose_name="Nombre")
    role = models.CharField(max_length=100, blank=True, verbose_name="Cargo")
    email = models.EmailField(blank=True, db_index=True)
    phone = models.CharField(max_length=30, blank=True)
    is_primary = models.BooleanField(default=False)

    class Meta:
        db_table = "client_contact"
        ordering = ["-is_primary", "name"]

    def __str__(self):
        return f"{self.name} ({self.client.business_name})"


# ==============================================================================
# Producto
# ==============================================================================
class Product(UUIDModel):
    """Catálogo de productos/servicios ofrecidos."""
    name = models.CharField(max_length=255, verbose_name="Nombre")
    description = models.TextField(blank=True, verbose_name="Descripción")
    default_price = models.DecimalField(
        max_digits=12, decimal_places=2, default=Decimal("0.00"),
        verbose_name="Precio base"
    )

    class Meta:
        db_table = "product"
        ordering = ["name"]

    def __str__(self):
        return self.name


# ==============================================================================
# (10) Matriz de Tarifas
# ==============================================================================
class ClientPriceList(UUIDModel):
    """
    # (10) Matriz de Tarifas
    Tabla de precios, descuentos y condiciones pactadas por cliente.
    El Pipeline (4) consulta esta tabla para evitar errores de precio.
    """
    client = models.ForeignKey(
        Client, on_delete=models.CASCADE, related_name="price_lists"
    )
    product = models.ForeignKey(
        Product, on_delete=models.PROTECT, related_name="client_prices"
    )
    unit_price = models.DecimalField(
        max_digits=12, decimal_places=2, verbose_name="Precio unitario"
    )

    class Meta:
        db_table = "client_price_list"
        unique_together = ("client", "product")

    def __str__(self):
        return f"{self.client.business_name} - {self.product.name}: {self.unit_price}"


# ==============================================================================
# (4) Pipeline de Ventas
# ==============================================================================
class Opportunity(UUIDModel):
    """
    # (4) Pipeline de Ventas
    Embudo visual de oportunidades y presupuestos pendientes.
    Al pasar a CLOSED_WON, dispara creación de Proyecto (11) y Factura (8).
    """

    class Status(models.TextChoices):
        LEAD = "LEAD", "Lead"
        QUOTATION = "QUOTATION", "Presupuesto"
        CLOSED_WON = "CLOSED_WON", "Cerrado Ganado"
        CLOSED_LOST = "CLOSED_LOST", "Cerrado Perdido"

    client = models.ForeignKey(
        Client, on_delete=models.CASCADE, related_name="opportunities"
    )
    product_description = models.CharField(
        max_length=500, verbose_name="Descripcion del producto/servicio",
        default=""
    )
    value = models.DecimalField(
        max_digits=14, decimal_places=2, verbose_name="Valor"
    )
    status = models.CharField(
        max_length=15, choices=Status.choices, default=Status.LEAD, db_index=True
    )
    assigned_to = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL,
        related_name="opportunities", null=True, blank=True
    )
    expected_close_date = models.DateField(
        null=True, blank=True, verbose_name="Fecha esperada de cierre"
    )

    class Meta:
        db_table = "opportunity"
        verbose_name_plural = "Opportunities"
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.client.business_name} - {self.product_description[:50]} ({self.status})"


# ==============================================================================
# (5) Presupuestos y Firmas (Validador de Firmas)
# ==============================================================================
class Quotation(UUIDModel):
    """
    # (5) Validador de Firmas / Presupuestos
    Herramienta para verificar que el cliente aceptó el presupuesto.
    Bloquea la facturación si el documento no está "Validado".
    """

    class ValidationStatus(models.TextChoices):
        PENDING = "PENDING", "Pendiente"
        APPROVED = "APPROVED", "Aprobado"
        REJECTED = "REJECTED", "Rechazado"

    class Status(models.TextChoices):
        DRAFT = "draft", "Draft"
        SENT = "sent", "Sent"
        ACCEPTED = "accepted", "Accepted"
        REJECTED = "rejected", "Rejected"
        EXPIRED = "expired", "Expired"

    class Mode(models.TextChoices):
        SEA = "SEA", "Sea"
        AIR = "AIR", "Air"
        ROAD = "ROAD", "Road"
        RAIL = "RAIL", "Rail"
        CABOTAGE = "CABOTAGE", "Cabotage"
        MULTIMODAL = "MULTIMODAL", "Multimodal"

    class Direction(models.TextChoices):
        EXPORT = "EXPORT", "Export"
        IMPORT = "IMPORT", "Import"
        CROSS_TRADE = "CROSS_TRADE", "Cross-trade"

    class Transport(models.TextChoices):
        FCL = "FCL", "Full Container Load"
        LCL = "LCL", "Less than Container Load"
        AIR_PALLET = "AIR_PALLET", "Air Pallet"
        AIR_CARGO = "AIR_CARGO", "Air Cargo"
        ROAD_FTL = "ROAD_FTL", "Road FTL"
        ROAD_LTL = "ROAD_LTL", "Road LTL"
        RAIL_CONTAINER = "RAIL_CONTAINER", "Rail Container"
        RAIL_BULK = "RAIL_BULK", "Rail Bulk"
        CABOTAGE_FERRY = "CABOTAGE_FERRY", "Cabotage Ferry"
        PROJECT = "PROJECT", "Project Cargo"

    class ServiceScope(models.TextChoices):
        DOOR_DOOR = "door_door", "Door-Door"
        DOOR_PORT = "door_port", "Door-Port"
        PORT_PORT = "port_port", "Port-Port"
        PORT_DOOR = "port_door", "Port-Door"

    quotation_number = models.CharField(
        max_length=50, blank=True, default="", db_index=True,
        verbose_name="Quotation number"
    )
    # Deprecated CRM relation — freight quotations use customer_party (Party)
    client = models.ForeignKey(
        Client, on_delete=models.SET_NULL, related_name="quotations",
        null=True, blank=True
    )
    customer_party = models.ForeignKey(
        "Party", on_delete=models.PROTECT, related_name="quotations",
        null=True, blank=True, verbose_name="Customer party"
    )
    route = models.ForeignKey(
        "Route", on_delete=models.PROTECT, related_name="quotations",
        null=True, blank=True, verbose_name="Route"
    )
    currency = models.ForeignKey(
        "Currency", on_delete=models.PROTECT, related_name="quotations",
        null=True, blank=True, verbose_name="Currency"
    )
    opportunity = models.ForeignKey(
        Opportunity, on_delete=models.PROTECT, related_name="quotations",
        null=True, blank=True
    )
    title = models.CharField(max_length=255, default="", verbose_name="Titulo")
    notes = models.TextField(blank=True, default="", verbose_name="Notas / condiciones")
    value = models.DecimalField(
        max_digits=14, decimal_places=2, verbose_name="Valor total", default=0
    )
    signed_document = models.FileField(
        upload_to="quotations/signed/", blank=True, null=True,
        verbose_name="Documento firmado"
    )
    validation_status = models.CharField(
        max_length=10, choices=ValidationStatus.choices,
        default=ValidationStatus.PENDING, db_index=True
    )
    validity_date = models.DateField(
        null=True, blank=True, db_index=True, verbose_name="Validity date"
    )
    status = models.CharField(
        max_length=10, choices=Status.choices,
        default=Status.DRAFT, db_index=True, verbose_name="Status"
    )
    # T4.1 EPIC-13: Transactional Mode/Direction/Transport/ServiceScope
    branch = models.ForeignKey(
        "Branch", on_delete=models.SET_NULL, related_name="%(class)ss",
        null=True, blank=True, verbose_name="Sucursal"
    )
    mode = models.CharField(
        max_length=20, choices=Mode.choices, default=Mode.SEA,
        verbose_name="Transport Mode"
    )
    operation_direction = models.CharField(
        max_length=20, choices=Direction.choices, blank=True, default="",
        verbose_name="Operation Direction (auto-detected from route)"
    )
    transport = models.CharField(
        max_length=30, choices=Transport.choices, default=Transport.FCL,
        verbose_name="Transport Type"
    )
    service_scope = models.CharField(
        max_length=20, choices=ServiceScope.choices, default=ServiceScope.PORT_PORT,
        verbose_name="Service Scope"
    )
    # T4.1: NVOCC Maritime fields
    incoterm = models.CharField(
        max_length=3, blank=True, default="",
        help_text="Incoterms 2020 code (EXW, FCA, CPT, CIP, DAP, DAT, DDP, etc)",
        verbose_name="Incoterm"
    )
    origin_location = models.ForeignKey(
        "Location", on_delete=models.PROTECT, related_name="+",
        null=True, blank=True, verbose_name="Origin location (POR)"
    )
    destination_location = models.ForeignKey(
        "Location", on_delete=models.PROTECT, related_name="+",
        null=True, blank=True, verbose_name="Final destination (PLOD)"
    )
    pol_location = models.ForeignKey(
        "Location", on_delete=models.PROTECT, related_name="+",
        null=True, blank=True, verbose_name="Port of Loading"
    )
    pod_location = models.ForeignKey(
        "Location", on_delete=models.PROTECT, related_name="+",
        null=True, blank=True, verbose_name="Port of Discharge"
    )
    cargo_type = models.CharField(
        max_length=20, choices=[("FCL", "Full Container Load"), ("LCL", "Less than Container Load")],
        blank=True, default="", verbose_name="Cargo type"
    )
    packages_count = models.IntegerField(
        null=True, blank=True, help_text="Number of packages", verbose_name="Packages"
    )
    gross_weight_kg = models.DecimalField(
        max_digits=12, decimal_places=2, null=True, blank=True,
        verbose_name="Gross weight (kg)"
    )
    volume_cbm = models.DecimalField(
        max_digits=12, decimal_places=4, null=True, blank=True,
        verbose_name="Volume (CBM)"
    )
    schedule = models.ForeignKey(
        "Schedule", on_delete=models.SET_NULL,
        related_name="+", null=True, blank=True, verbose_name="Schedule"
    )
    # T4.3: Link to booking once accepted
    booking = models.OneToOneField(
        "Booking", on_delete=models.SET_NULL,
        related_name="source_quotation", null=True, blank=True, verbose_name="Generated booking"
    )

    class Meta:
        db_table = "quotation"
        ordering = ["-created_at"]

    def __str__(self):
        return f"Presupuesto: {self.title or self.id} - {self.client.business_name}"

    @classmethod
    def allowed_status_transitions(cls):
        return {
            cls.Status.DRAFT: {cls.Status.SENT, cls.Status.ACCEPTED, cls.Status.REJECTED, cls.Status.EXPIRED},
            cls.Status.SENT: {cls.Status.ACCEPTED, cls.Status.REJECTED, cls.Status.EXPIRED},
            cls.Status.ACCEPTED: set(),
            cls.Status.REJECTED: set(),
            cls.Status.EXPIRED: set(),
        }

    def validate_status_transition(self, previous_status):
        if not previous_status or previous_status == self.status:
            return
        allowed = self.allowed_status_transitions().get(previous_status, set())
        if self.status not in allowed:
            raise ValidationError({
                "status": f"Invalid quotation status transition from {previous_status} to {self.status}."
            })

    def clean(self):
        super().clean()
        if self.pk:
            previous_status = type(self).objects.filter(pk=self.pk).values_list("status", flat=True).first()
            self.validate_status_transition(previous_status)

    def save(self, *args, **kwargs):
        # EPIC-13: derive mode/direction from route when not explicitly set
        if self.route_id and not self.operation_direction:
            self.operation_direction = self.route.operation_direction
        if self.route_id and self.route.mode and self.mode == self.Mode.SEA and self.route.mode != self.Mode.SEA:
            self.mode = self.route.mode
        super().save(*args, **kwargs)

    def recalculate_total(self):
        """T4.2: Recalculate total from all lines."""
        total = sum(line.line_total for line in self.lines.all())
        self.value = total
        self.save(update_fields=["value", "updated_at"])

    def get_cost_and_sell(self):
        """T4.2: Get separated cost lines and sell lines."""
        cost_total = sum(
            line.line_total for line in self.lines.filter(line_type=QuotationLine.LineType.COST)
        )
        sell_total = sum(
            line.line_total for line in self.lines.filter(line_type=QuotationLine.LineType.SALE)
        )
        margin = sell_total - cost_total if sell_total else Decimal('0.00')
        margin_pct = (margin / sell_total * 100) if sell_total else Decimal('0.00')
        return {
            'cost_total': Decimal(str(cost_total)),
            'sell_total': Decimal(str(sell_total)),
            'margin': margin,
            'margin_pct': margin_pct,
        }

    def create_booking_from_quotation(self):
        """T4.3: Convert accepted quotation to booking."""
        from django.utils.text import slugify
        if self.status != self.Status.ACCEPTED:
            raise ValidationError("Only accepted quotations can be converted to bookings")

        if self.booking:
            return self.booking

        # Generate booking number
        booking_num = f"BK-{self.quotation_number or self.id.hex[:8]}".upper()

        booking = Booking.objects.create(
            booking_number=booking_num,
            customer_party=self.customer_party,
            quotation=self,
            route=self.route,
            schedule=self.schedule,
            origin_location=self.origin_location,
            destination_location=self.destination_location,
            pol_location=self.pol_location,
            pod_location=self.pod_location,
            incoterm=self.incoterm,
            cargo_type=self.cargo_type,
            packages_count=self.packages_count,
            gross_weight_kg=self.gross_weight_kg,
            volume_cbm=self.volume_cbm,
            mode=self.mode,
            operation_direction=self.operation_direction,
            transport=self.transport,
            service_scope=self.service_scope,
            status=Booking.Status.DRAFT,
        )
        self.booking = booking
        self.save(update_fields=["booking", "updated_at"])
        return booking


class QuotationLine(UUIDModel):
    """Linea de detalle de un presupuesto."""

    class LineType(models.TextChoices):
        SALE = "SALE", "Venta"
        COST = "COST", "Coste"

    class ChargeUnit(models.TextChoices):
        FIXED = "fixed", "Fixed"
        WM = "wm", "W/M"
        KG = "kg", "kg"
        TON = "ton", "ton"
        CBM = "cbm", "cbm"
        CONTAINER = "container", "container"
        DOCUMENT = "document", "document"
        SHIPMENT = "shipment", "shipment"
        BL = "bl", "B/L"
        PACKAGE = "package", "package"

    quotation = models.ForeignKey(
        Quotation, on_delete=models.CASCADE, related_name="lines"
    )
    source_tariff = models.ForeignKey(
        "Tariff",
        on_delete=models.SET_NULL,
        related_name="quotation_lines",
        null=True,
        blank=True,
        verbose_name="Source tariff",
    )
    source_tariff_line = models.ForeignKey(
        "TariffLine",
        on_delete=models.SET_NULL,
        related_name="quotation_lines",
        null=True,
        blank=True,
        verbose_name="Source tariff line",
    )
    rate_concept = models.ForeignKey(
        "RateConcept", on_delete=models.PROTECT, related_name="quotation_lines",
        null=True, blank=True, verbose_name="Rate concept"
    )
    description = models.CharField(max_length=500, verbose_name="Concepto")
    charge_unit = models.CharField(
        max_length=20, choices=ChargeUnit.choices, default=ChargeUnit.FIXED,
        verbose_name="Charge unit"
    )
    quantity = models.DecimalField(max_digits=10, decimal_places=2, default=1)
    unit_price = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    total_amount = models.DecimalField(
        max_digits=14, decimal_places=2, default=0, verbose_name="Total amount"
    )
    currency = models.ForeignKey(
        "Currency", on_delete=models.PROTECT, related_name="quotation_lines",
        null=True, blank=True, verbose_name="Currency"
    )
    discount_pct = models.DecimalField(max_digits=5, decimal_places=2, default=0)
    is_manual_override = models.BooleanField(default=False, db_index=True, verbose_name="Manual override")
    line_type = models.CharField(
        max_length=4, choices=LineType.choices, default=LineType.SALE,
        verbose_name="Tipo de línea"
    )
    notes = models.TextField(blank=True, default="", verbose_name="Notes")

    class Meta:
        db_table = "quotation_line"
        ordering = ["created_at"]

    @property
    def line_total(self):
        if self.total_amount:
            return self.total_amount
        subtotal = self.quantity * self.unit_price
        return subtotal * (1 - self.discount_pct / 100)

    def save(self, *args, **kwargs):
        if not self.total_amount:
            self.total_amount = self.quantity * self.unit_price
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.description} x{self.quantity}"


class Booking(UUIDModel):
    """Freight Forwarder booking created manually or from an accepted quotation."""

    class Status(models.TextChoices):
        DRAFT = "draft", "Draft"
        REQUESTED = "requested", "Requested"
        CONFIRMED = "confirmed", "Confirmed"
        CANCELLED = "cancelled", "Cancelled"
        COMPLETED = "completed", "Completed"

    class Mode(models.TextChoices):
        SEA = "SEA", "Sea"
        AIR = "AIR", "Air"
        ROAD = "ROAD", "Road"
        RAIL = "RAIL", "Rail"
        CABOTAGE = "CABOTAGE", "Cabotage"
        MULTIMODAL = "MULTIMODAL", "Multimodal"

    class Direction(models.TextChoices):
        EXPORT = "EXPORT", "Export"
        IMPORT = "IMPORT", "Import"
        CROSS_TRADE = "CROSS_TRADE", "Cross-trade"

    class Transport(models.TextChoices):
        FCL = "FCL", "Full Container Load"
        LCL = "LCL", "Less than Container Load"
        AIR_PALLET = "AIR_PALLET", "Air Pallet"
        AIR_CARGO = "AIR_CARGO", "Air Cargo"
        ROAD_FTL = "ROAD_FTL", "Road FTL"
        ROAD_LTL = "ROAD_LTL", "Road LTL"
        RAIL_CONTAINER = "RAIL_CONTAINER", "Rail Container"
        RAIL_BULK = "RAIL_BULK", "Rail Bulk"
        CABOTAGE_FERRY = "CABOTAGE_FERRY", "Cabotage Ferry"
        PROJECT = "PROJECT", "Project Cargo"

    class ServiceScope(models.TextChoices):
        DOOR_DOOR = "door_door", "Door-Door"
        DOOR_PORT = "door_port", "Door-Port"
        PORT_PORT = "port_port", "Port-Port"
        PORT_DOOR = "port_door", "Port-Door"

    booking_number = models.CharField(
        max_length=50, unique=True, db_index=True, verbose_name="Booking number"
    )
    file = models.ForeignKey(
        "File", on_delete=models.SET_NULL, related_name="bookings",
        null=True, blank=True, verbose_name="File / Expediente"
    )
    customer_party = models.ForeignKey(
        "Party", on_delete=models.PROTECT, related_name="bookings",
        verbose_name="Customer party"
    )
    quotation = models.ForeignKey(
        Quotation, on_delete=models.PROTECT, related_name="bookings",
        null=True, blank=True, verbose_name="Quotation reference"
    )
    route = models.ForeignKey(
        "Route", on_delete=models.PROTECT, related_name="bookings",
        null=True, blank=True, verbose_name="Route"
    )
    status = models.CharField(
        max_length=20, choices=Status.choices, default=Status.DRAFT,
        db_index=True, verbose_name="Status"
    )
    # T5.1 EPIC-13: Transactional Mode/Direction/Transport/ServiceScope
    branch = models.ForeignKey(
        "Branch", on_delete=models.SET_NULL, related_name="%(class)ss",
        null=True, blank=True, verbose_name="Sucursal"
    )
    mode = models.CharField(
        max_length=20, choices=Mode.choices, default=Mode.SEA,
        verbose_name="Transport Mode"
    )
    operation_direction = models.CharField(
        max_length=20, choices=Direction.choices, blank=True, default="",
        verbose_name="Operation Direction (auto-detected from route)"
    )
    transport = models.CharField(
        max_length=30, choices=Transport.choices, default=Transport.FCL,
        verbose_name="Transport Type"
    )
    service_scope = models.CharField(
        max_length=20, choices=ServiceScope.choices, default=ServiceScope.PORT_PORT,
        verbose_name="Service Scope"
    )
    notes = models.TextField(blank=True, default="", verbose_name="Notes")
    # T5.1: NVOCC Maritime fields (from quotation or manual entry)
    incoterm = models.CharField(
        max_length=3, blank=True, default="",
        help_text="Incoterms 2020 code", verbose_name="Incoterm"
    )
    origin_location = models.ForeignKey(
        "Location", on_delete=models.PROTECT, related_name="+",
        null=True, blank=True, verbose_name="Origin location (POR)"
    )
    destination_location = models.ForeignKey(
        "Location", on_delete=models.PROTECT, related_name="+",
        null=True, blank=True, verbose_name="Final destination (PLOD)"
    )
    pol_location = models.ForeignKey(
        "Location", on_delete=models.PROTECT, related_name="+",
        null=True, blank=True, verbose_name="Port of Loading"
    )
    pod_location = models.ForeignKey(
        "Location", on_delete=models.PROTECT, related_name="+",
        null=True, blank=True, verbose_name="Port of Discharge"
    )
    cargo_type = models.CharField(
        max_length=20, choices=[("FCL", "Full Container Load"), ("LCL", "Less than Container Load")],
        blank=True, default="", verbose_name="Cargo type"
    )
    packages_count = models.IntegerField(
        null=True, blank=True, help_text="Number of packages", verbose_name="Packages"
    )
    gross_weight_kg = models.DecimalField(
        max_digits=12, decimal_places=2, null=True, blank=True,
        verbose_name="Gross weight (kg)"
    )
    volume_cbm = models.DecimalField(
        max_digits=12, decimal_places=4, null=True, blank=True,
        verbose_name="Volume (CBM)"
    )
    schedule = models.ForeignKey(
        "Schedule", on_delete=models.SET_NULL,
        related_name="+", null=True, blank=True, verbose_name="Schedule"
    )
    # Parties involved in booking (T5.1)
    shipper = models.ForeignKey(
        "Party", on_delete=models.PROTECT, related_name="+",
        null=True, blank=True, verbose_name="Shipper"
    )
    consignee = models.ForeignKey(
        "Party", on_delete=models.PROTECT, related_name="+",
        null=True, blank=True, verbose_name="Consignee"
    )
    notify_party = models.ForeignKey(
        "Party", on_delete=models.PROTECT, related_name="+",
        null=True, blank=True, verbose_name="Notify Party"
    )

    class Meta:
        db_table = "booking"
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.booking_number} - {self.customer_party.name}"

    @classmethod
    def allowed_status_transitions(cls):
        return {
            cls.Status.DRAFT: {cls.Status.REQUESTED, cls.Status.CONFIRMED, cls.Status.CANCELLED},
            cls.Status.REQUESTED: {cls.Status.CONFIRMED, cls.Status.CANCELLED},
            cls.Status.CONFIRMED: {cls.Status.COMPLETED, cls.Status.CANCELLED},
            cls.Status.COMPLETED: set(),
            cls.Status.CANCELLED: set(),
        }

    def validate_status_transition(self, previous_status):
        if not previous_status or previous_status == self.status:
            return
        allowed = self.allowed_status_transitions().get(previous_status, set())
        if self.status not in allowed:
            raise ValidationError({
                "status": f"Invalid booking status transition from {previous_status} to {self.status}."
            })

    def clean(self):
        super().clean()
        if self.pk:
            previous_status = type(self).objects.filter(pk=self.pk).values_list("status", flat=True).first()
            self.validate_status_transition(previous_status)

    def save(self, *args, **kwargs):
        # EPIC-13: derive mode/direction from route when not explicitly set
        if self.route_id and not self.operation_direction:
            self.operation_direction = self.route.operation_direction
        if self.route_id and self.route.mode and self.mode == self.Mode.SEA and self.route.mode != self.Mode.SEA:
            self.mode = self.route.mode
        super().save(*args, **kwargs)

class DangerousGoodsProfile(UUIDModel):
    """Dangerous Goods classification and restrictions for bookings."""

    booking = models.OneToOneField(
        Booking, on_delete=models.CASCADE, related_name="dg_profile",
        verbose_name="Booking"
    )
    dg_class = models.CharField(
        max_length=10, blank=True, default="",
        verbose_name="DG Class (1-9)"
    )
    un_number = models.CharField(
        max_length=10, blank=True, default="",
        verbose_name="UN Number"
    )
    hs_code = models.CharField(
        max_length=20, blank=True, default="",
        verbose_name="HS/Tariff Code"
    )

    class Meta:
        db_table = "dangerous_goods_profile"

    def __str__(self):
        return f"DG {self.dg_class} (UN{self.un_number}) - {self.booking.booking_number}"


class Shipment(UUIDModel):
    """Operational shipment/consolidation root for Freight Forwarder operations."""

    class OperationType(models.TextChoices):
        FCL = "FCL", "FCL"
        LCL = "LCL", "LCL"

    class Status(models.TextChoices):
        DRAFT = "draft", "Draft"
        PLANNED = "planned", "Planned"
        BOOKED = "booked", "Booked"
        IN_TRANSIT = "in_transit", "In transit"
        ARRIVED = "arrived", "Arrived"
        COMPLETED = "completed", "Completed"
        CANCELLED = "cancelled", "Cancelled"

    class Mode(models.TextChoices):
        SEA = "SEA", "Sea"
        AIR = "AIR", "Air"
        ROAD = "ROAD", "Road"
        RAIL = "RAIL", "Rail"
        CABOTAGE = "CABOTAGE", "Cabotage"
        MULTIMODAL = "MULTIMODAL", "Multimodal"

    class Direction(models.TextChoices):
        EXPORT = "EXPORT", "Export"
        IMPORT = "IMPORT", "Import"
        CROSS_TRADE = "CROSS_TRADE", "Cross-trade"

    class Transport(models.TextChoices):
        FCL = "FCL", "Full Container Load"
        LCL = "LCL", "Less than Container Load"
        AIR_PALLET = "AIR_PALLET", "Air Pallet"
        AIR_CARGO = "AIR_CARGO", "Air Cargo"
        ROAD_FTL = "ROAD_FTL", "Road FTL"
        ROAD_LTL = "ROAD_LTL", "Road LTL"
        RAIL_CONTAINER = "RAIL_CONTAINER", "Rail Container"
        RAIL_BULK = "RAIL_BULK", "Rail Bulk"
        CABOTAGE_FERRY = "CABOTAGE_FERRY", "Cabotage Ferry"
        PROJECT = "PROJECT", "Project Cargo"

    class ServiceScope(models.TextChoices):
        DOOR_DOOR = "door_door", "Door-Door"
        DOOR_PORT = "door_port", "Door-Port"
        PORT_PORT = "port_port", "Port-Port"
        PORT_DOOR = "port_door", "Port-Door"

    shipment_number = models.CharField(
        max_length=50, unique=True, db_index=True, verbose_name="Shipment number"
    )
    file = models.ForeignKey(
        "File", on_delete=models.SET_NULL, related_name="shipments",
        null=True, blank=True, verbose_name="File / Expediente"
    )
    operation_type = models.CharField(
        max_length=3, choices=OperationType.choices, default=OperationType.LCL,
        db_index=True, verbose_name="Operation type"
    )
    customer_party = models.ForeignKey(
        "Party", on_delete=models.PROTECT, related_name="shipments",
        null=True, blank=True, verbose_name="Customer party"
    )
    route = models.ForeignKey(
        "Route", on_delete=models.PROTECT, related_name="shipments",
        null=True, blank=True, verbose_name="Route"
    )
    bookings = models.ManyToManyField(
        "Booking", related_name="shipments", blank=True, verbose_name="Bookings"
    )
    status = models.CharField(
        max_length=20, choices=Status.choices, default=Status.DRAFT,
        db_index=True, verbose_name="Status"
    )
    # T6.1 EPIC-13: Transactional Mode/Direction/Transport/ServiceScope
    branch = models.ForeignKey(
        "Branch", on_delete=models.SET_NULL, related_name="%(class)ss",
        null=True, blank=True, verbose_name="Sucursal"
    )
    mode = models.CharField(
        max_length=20, choices=Mode.choices, default=Mode.SEA,
        verbose_name="Transport Mode"
    )
    operation_direction = models.CharField(
        max_length=20, choices=Direction.choices, blank=True, default="",
        verbose_name="Operation Direction (auto-detected from route)"
    )
    transport = models.CharField(
        max_length=30, choices=Transport.choices, default=Transport.FCL,
        verbose_name="Transport Type"
    )
    service_scope = models.CharField(
        max_length=20, choices=ServiceScope.choices, default=ServiceScope.PORT_PORT,
        verbose_name="Service Scope"
    )
    vessel = models.CharField(max_length=100, blank=True, default="", verbose_name="Vessel")
    voyage = models.CharField(max_length=50, blank=True, default="", verbose_name="Voyage")
    # T6.1: POL/POD locations
    pol_location = models.ForeignKey(
        "Location", on_delete=models.PROTECT, related_name="+",
        null=True, blank=True, verbose_name="Port of Loading"
    )
    pod_location = models.ForeignKey(
        "Location", on_delete=models.PROTECT, related_name="+",
        null=True, blank=True, verbose_name="Port of Discharge"
    )
    # T6.1: Additional fields
    bl_number = models.CharField(
        max_length=50, blank=True, default="",
        verbose_name="Bill of Lading number"
    )
    carrier = models.ForeignKey(
        "Party", on_delete=models.SET_NULL, related_name="+",
        null=True, blank=True, verbose_name="Carrier"
    )
    closing_date = models.DateField(null=True, blank=True, verbose_name="Closing date")
    etd = models.DateField(null=True, blank=True, verbose_name="ETD")
    eta = models.DateField(null=True, blank=True, verbose_name="ETA")
    notes = models.TextField(blank=True, default="", verbose_name="Notes")

    class Meta:
        db_table = "shipment"
        ordering = ["-created_at"]

    def __str__(self):
        return self.shipment_number

    @classmethod
    def allowed_status_transitions(cls):
        return {
            cls.Status.DRAFT: {cls.Status.PLANNED, cls.Status.CANCELLED},
            cls.Status.PLANNED: {cls.Status.BOOKED, cls.Status.IN_TRANSIT, cls.Status.CANCELLED},
            cls.Status.BOOKED: {cls.Status.IN_TRANSIT, cls.Status.CANCELLED},
            cls.Status.IN_TRANSIT: {cls.Status.ARRIVED, cls.Status.CANCELLED},
            cls.Status.ARRIVED: {cls.Status.COMPLETED, cls.Status.CANCELLED},
            cls.Status.COMPLETED: set(),
            cls.Status.CANCELLED: set(),
        }

    def validate_status_transition(self, previous_status):
        if not previous_status or previous_status == self.status:
            return
        allowed = self.allowed_status_transitions().get(previous_status, set())
        if self.status not in allowed:
            raise ValidationError({
                "status": f"Invalid shipment status transition from {previous_status} to {self.status}."
            })

    def clean(self):
        super().clean()
        if self.pk:
            previous_status = type(self).objects.filter(pk=self.pk).values_list("status", flat=True).first()
            self.validate_status_transition(previous_status)

    def save(self, *args, **kwargs):
        # EPIC-13: derive mode/direction from route when not explicitly set
        if self.route_id and not self.operation_direction:
            self.operation_direction = self.route.operation_direction
        if self.route_id and self.route.mode and self.mode == self.Mode.SEA and self.route.mode != self.Mode.SEA:
            self.mode = self.route.mode
        # IFS expediente pattern: shipment number derives from its file as {file_number}/{NN}
        if not self.shipment_number and self.file_id:
            sub = Shipment.objects.filter(file_id=self.file_id).count() + 1
            self.shipment_number = f"{self.file.file_number}/{sub}"
        super().save(*args, **kwargs)
        self.queue_edi_transmissions()

    def queue_edi_transmissions(self):
        """EPIC-18: AMS/ISF are mandatory (non-optional cost) for ocean cargo bound to/from the US."""
        if self.mode != self.Mode.SEA:
            return
        us_bound = bool(
            (self.pod_location_id and self.pod_location.country == "US")
            or (self.pol_location_id and self.pol_location.country == "US")
        )
        if not us_bound:
            return
        for transmission_type, fee_amount in (
            (EDITransmissionLog.TransmissionType.AMS, Decimal("35.00")),
            (EDITransmissionLog.TransmissionType.ISF, Decimal("30.00")),
        ):
            EDITransmissionLog.objects.get_or_create(
                shipment=self,
                transmission_type=transmission_type,
                defaults={
                    "status": EDITransmissionLog.Status.QUEUED,
                    "is_mandatory_cost": True,
                    "fee_amount": fee_amount,
                    "fee_currency": "USD",
                },
            )


class Container(UUIDModel):
    """Container assigned to an Freight Forwarder shipment."""

    class Status(models.TextChoices):
        PLANNED = "planned", "Planned"
        EMPTY_RELEASED = "empty_released", "Empty released"
        LOADED = "loaded", "Loaded"
        GATED_IN = "gated_in", "Gated in"
        ON_BOARD = "on_board", "On board"
        DISCHARGED = "discharged", "Discharged"
        DELIVERED = "delivered", "Delivered"
        RETURNED = "returned", "Returned"
        CANCELLED = "cancelled", "Cancelled"

    container_number = models.CharField(
        max_length=20, unique=True, db_index=True, verbose_name="Container number"
    )
    file = models.ForeignKey(
        "File", on_delete=models.SET_NULL, related_name="containers",
        null=True, blank=True, verbose_name="File / Expediente"
    )
    container_type = models.CharField(
        max_length=20, db_index=True, verbose_name="Container type"
    )
    seal_number = models.CharField(
        max_length=50, blank=True, default="", verbose_name="Seal number"
    )
    shipment = models.ForeignKey(
        Shipment, on_delete=models.PROTECT, related_name="containers",
        null=True, blank=True, verbose_name="Shipment"
    )
    status = models.CharField(
        max_length=20, choices=Status.choices, default=Status.PLANNED,
        db_index=True, verbose_name="Status"
    )
    notes = models.TextField(blank=True, default="", verbose_name="Notes")

    class Meta:
        db_table = "container"
        ordering = ["container_number"]

    def __str__(self):
        return self.container_number


class EventTracking(UUIDModel):
    """Operational tracking event for an Freight Forwarder shipment timeline."""

    class EventType(models.TextChoices):
        OPERATIONAL = "operational", "Operational"
        DOCUMENT = "document", "Document"
        CUSTOMS = "customs", "Customs"
        CARRIER = "carrier", "Carrier"
        WAREHOUSE = "warehouse", "Warehouse"
        EXCEPTION = "exception", "Exception"

    shipment = models.ForeignKey(
        Shipment, on_delete=models.PROTECT, related_name="event_trackings",
        verbose_name="Shipment"
    )
    booking = models.ForeignKey(
        Booking, on_delete=models.PROTECT, related_name="event_trackings",
        null=True, blank=True, verbose_name="Booking"
    )
    container = models.ForeignKey(
        Container, on_delete=models.PROTECT, related_name="event_trackings",
        null=True, blank=True, verbose_name="Container"
    )
    milestone = models.ForeignKey(
        "Milestone", on_delete=models.PROTECT, related_name="event_trackings",
        null=True, blank=True, verbose_name="Milestone"
    )
    event_code = models.CharField(
        max_length=50, db_index=True, verbose_name="Event code"
    )
    event_type = models.CharField(
        max_length=20, choices=EventType.choices, default=EventType.OPERATIONAL,
        db_index=True, verbose_name="Event type"
    )
    event_timestamp = models.DateTimeField(db_index=True, verbose_name="Event timestamp")
    location = models.CharField(
        max_length=255, blank=True, default="", verbose_name="Location"
    )
    source = models.CharField(max_length=100, db_index=True, verbose_name="Source")
    notes = models.TextField(blank=True, default="", verbose_name="Notes")

    class Meta:
        db_table = "event_tracking"
        ordering = ["-event_timestamp", "-created_at"]

    def __str__(self):
        return f"{self.event_code} - {self.shipment.shipment_number}"


class ShipmentContainer(UUIDModel):
    """Container assignment and load summary for an Freight Forwarder shipment."""

    class Role(models.TextChoices):
        MAIN = "main", "Main"
        TRANSSHIPMENT = "transshipment", "Transshipment"
        EMPTY_POSITIONING = "empty_positioning", "Empty positioning"

    class Status(models.TextChoices):
        PLANNED = "planned", "Planned"
        ASSIGNED = "assigned", "Assigned"
        LOADED = "loaded", "Loaded"
        GATED_IN = "gated_in", "Gated in"
        ON_BOARD = "on_board", "On board"
        DISCHARGED = "discharged", "Discharged"
        DELIVERED = "delivered", "Delivered"
        CANCELLED = "cancelled", "Cancelled"

    shipment = models.ForeignKey(
        Shipment, on_delete=models.PROTECT, related_name="shipment_containers",
        verbose_name="Shipment"
    )
    container = models.ForeignKey(
        Container, on_delete=models.PROTECT, related_name="shipment_containers",
        verbose_name="Container"
    )
    role = models.CharField(
        max_length=30, choices=Role.choices, default=Role.MAIN,
        db_index=True, verbose_name="Role"
    )
    status = models.CharField(
        max_length=20, choices=Status.choices, default=Status.PLANNED,
        db_index=True, verbose_name="Status"
    )
    gross_weight = models.DecimalField(
        max_digits=12, decimal_places=3, null=True, blank=True,
        verbose_name="Gross weight"
    )
    seal_number = models.CharField(
        max_length=50, blank=True, default="", verbose_name="Seal number"
    )
    package_count = models.PositiveIntegerField(
        null=True, blank=True, verbose_name="Package count"
    )
    notes = models.TextField(blank=True, default="", verbose_name="Notes")

    class Meta:
        db_table = "shipment_container"
        ordering = ["shipment__shipment_number", "container__container_number"]
        constraints = [
            models.UniqueConstraint(
                fields=["shipment", "container"],
                name="unique_shipment_container_assignment",
            )
        ]

    def __str__(self):
        return f"{self.shipment} - {self.container}"


class Cargo(UUIDModel):
    """Cargo details linked to an Freight Forwarder shipment."""

    shipment = models.ForeignKey(
        Shipment, on_delete=models.PROTECT, related_name="cargo_items",
        verbose_name="Shipment"
    )
    description = models.TextField(verbose_name="Cargo description")
    hs_code = models.CharField(max_length=20, blank=True, default="", verbose_name="HS code")
    weight = models.DecimalField(
        max_digits=12, decimal_places=3, default=Decimal("0.000"),
        verbose_name="Weight"
    )
    volume = models.DecimalField(
        max_digits=12, decimal_places=3, default=Decimal("0.000"),
        verbose_name="Volume"
    )
    packages = models.PositiveIntegerField(default=0, verbose_name="Packages")
    commodity = models.CharField(max_length=255, blank=True, default="", verbose_name="Commodity")
    is_dangerous_goods = models.BooleanField(default=False, verbose_name="Dangerous goods")
    is_temperature_controlled = models.BooleanField(default=False, verbose_name="Temperature controlled")
    notes = models.TextField(blank=True, default="", verbose_name="Notes")

    class Meta:
        db_table = "cargo"
        ordering = ["shipment", "commodity", "created_at"]
        verbose_name_plural = "Cargo"

    def __str__(self):
        return f"{self.shipment.shipment_number} - {self.commodity or self.description[:40]}"


class Package(UUIDModel):
    """Physical package linked to cargo."""

    cargo = models.ForeignKey(
        Cargo, on_delete=models.PROTECT, related_name="packages_detail",
        verbose_name="Cargo"
    )
    marks_and_numbers = models.TextField(blank=True, default="", verbose_name="Marks and numbers")
    quantity = models.PositiveIntegerField(default=1, verbose_name="Quantity")
    package_type = models.CharField(max_length=50, db_index=True, verbose_name="Package type")
    weight = models.DecimalField(
        max_digits=12, decimal_places=3, default=Decimal("0.000"),
        verbose_name="Weight"
    )
    volume = models.DecimalField(
        max_digits=12, decimal_places=3, default=Decimal("0.000"),
        verbose_name="Volume"
    )
    length = models.DecimalField(
        max_digits=10, decimal_places=3, null=True, blank=True,
        verbose_name="Length"
    )
    width = models.DecimalField(
        max_digits=10, decimal_places=3, null=True, blank=True,
        verbose_name="Width"
    )
    height = models.DecimalField(
        max_digits=10, decimal_places=3, null=True, blank=True,
        verbose_name="Height"
    )
    dimension_unit = models.CharField(max_length=10, blank=True, default="cm", verbose_name="Dimension unit")
    notes = models.TextField(blank=True, default="", verbose_name="Notes")

    class Meta:
        db_table = "package"
        ordering = ["cargo", "package_type", "created_at"]

    def __str__(self):
        return f"{self.quantity} x {self.package_type}"


class BillOfLading(UUIDModel):
    """Bill of Lading linked to an operational shipment and its parties."""

    class BLType(models.TextChoices):
        HBL = "HBL", "House Bill of Lading"
        MBL = "MBL", "Master Bill of Lading"
        SWB = "SWB", "Sea Waybill"

    class ReleaseStatus(models.TextChoices):
        DRAFT = "draft", "Draft"
        ORIGINAL_PENDING = "original_pending", "Original pending"
        ORIGINAL_RELEASED = "original_released", "Original released"
        SURRENDERED = "surrendered", "Surrendered"
        TELEX_RELEASED = "telex_released", "Telex released"
        SEA_WAYBILL = "sea_waybill", "Sea waybill"
        CANCELLED = "cancelled", "Cancelled"

    bl_number = models.CharField(
        max_length=50, unique=True, db_index=True, verbose_name="BL number"
    )
    file = models.ForeignKey(
        "File", on_delete=models.SET_NULL, related_name="bills_of_lading",
        null=True, blank=True, verbose_name="File / Expediente"
    )
    bl_type = models.CharField(
        max_length=3, choices=BLType.choices, default=BLType.HBL,
        db_index=True, verbose_name="BL type"
    )
    release_status = models.CharField(
        max_length=30, choices=ReleaseStatus.choices, default=ReleaseStatus.DRAFT,
        db_index=True, verbose_name="Release status"
    )
    shipment = models.ForeignKey(
        Shipment, on_delete=models.PROTECT, related_name="bills_of_lading",
        null=True, blank=True, verbose_name="Shipment"
    )
    origin_location = models.ForeignKey(
        "Location", on_delete=models.SET_NULL, related_name="origin_bills_of_lading",
        null=True, blank=True, verbose_name="Origin location"
    )
    destination_location = models.ForeignKey(
        "Location", on_delete=models.SET_NULL, related_name="destination_bills_of_lading",
        null=True, blank=True, verbose_name="Destination location"
    )
    loading_location = models.ForeignKey(
        "Location", on_delete=models.SET_NULL, related_name="loading_bills_of_lading",
        null=True, blank=True, verbose_name="Loading location"
    )
    delivery_location = models.ForeignKey(
        "Location", on_delete=models.SET_NULL, related_name="delivery_bills_of_lading",
        null=True, blank=True, verbose_name="Delivery location"
    )
    customer_party = models.ForeignKey(
        "Party", on_delete=models.PROTECT, related_name="customer_bills_of_lading",
        null=True, blank=True, verbose_name="Customer party"
    )
    shipper_party = models.ForeignKey(
        "Party", on_delete=models.PROTECT, related_name="shipper_bills_of_lading",
        null=True, blank=True, verbose_name="Shipper party"
    )
    consignee_party = models.ForeignKey(
        "Party", on_delete=models.PROTECT, related_name="consignee_bills_of_lading",
        null=True, blank=True, verbose_name="Consignee party"
    )
    notify_party = models.ForeignKey(
        "Party", on_delete=models.PROTECT, related_name="notify_bills_of_lading",
        null=True, blank=True, verbose_name="Notify party"
    )
    vessel = models.CharField(max_length=100, blank=True, default="", verbose_name="Vessel")
    voyage = models.CharField(max_length=100, blank=True, default="", verbose_name="Voyage / service")
    freight_terms = models.CharField(max_length=30, blank=True, default="", verbose_name="Freight terms")
    package_count = models.PositiveIntegerField(null=True, blank=True, verbose_name="Package count")
    gross_weight = models.DecimalField(max_digits=12, decimal_places=3, null=True, blank=True, verbose_name="Gross weight")
    volume = models.DecimalField(max_digits=12, decimal_places=3, null=True, blank=True, verbose_name="Volume")
    hs_codes = models.TextField(blank=True, default="", verbose_name="HS codes")
    seal_numbers = models.TextField(blank=True, default="", verbose_name="Seal numbers")
    containers = models.ManyToManyField(
        Container, related_name="bills_of_lading", blank=True, verbose_name="Containers"
    )
    issue_date = models.DateField(null=True, blank=True, verbose_name="Issue date")
    notes = models.TextField(blank=True, default="", verbose_name="Notes")

    class Meta:
        db_table = "bill_of_lading"
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.bl_number} ({self.bl_type})"


class ShippingInstruction(UUIDModel):
    """Shipping instructions linked to a shipment and optional transport documents."""

    class Status(models.TextChoices):
        DRAFT = "draft", "Draft"
        PENDING = "pending", "Pending"
        SENT = "sent", "Sent"
        RECEIVED = "received", "Received"
        UNDER_REVIEW = "under_review", "Under review"
        SUBMITTED = "submitted", "Submitted"
        ACCEPTED = "accepted", "Accepted"
        CANCELLED = "cancelled", "Cancelled"

    si_number = models.CharField(
        max_length=50, unique=True, db_index=True, verbose_name="SI number", default=""
    )
    instruction_number = models.CharField(
        max_length=50, unique=True, db_index=True, verbose_name="Instruction number"
    )
    file = models.ForeignKey(
        "File", on_delete=models.SET_NULL, related_name="shipping_instructions",
        null=True, blank=True, verbose_name="File / Expediente"
    )
    booking = models.ForeignKey(
        "Booking", on_delete=models.PROTECT, related_name="shipping_instructions",
        null=True, blank=True, verbose_name="Booking"
    )
    shipment = models.ForeignKey(
        Shipment, on_delete=models.PROTECT, related_name="shipping_instructions",
        verbose_name="Shipment"
    )
    bill_of_lading = models.ForeignKey(
        BillOfLading, on_delete=models.PROTECT, related_name="shipping_instructions",
        null=True, blank=True, verbose_name="Bill of Lading"
    )
    shipper_party = models.ForeignKey(
        "Party", on_delete=models.PROTECT, related_name="shipper_shipping_instructions",
        null=True, blank=True, verbose_name="Shipper party"
    )
    consignee_party = models.ForeignKey(
        "Party", on_delete=models.PROTECT, related_name="consignee_shipping_instructions",
        null=True, blank=True, verbose_name="Consignee party"
    )
    notify_party = models.ForeignKey(
        "Party", on_delete=models.PROTECT, related_name="notify_shipping_instructions",
        null=True, blank=True, verbose_name="Notify party"
    )
    cargo_description = models.TextField(blank=True, default="", verbose_name="Cargo description")
    marks_and_numbers = models.TextField(blank=True, default="", verbose_name="Marks and numbers")
    packages_count = models.IntegerField(null=True, blank=True, verbose_name="Packages count")
    gross_weight_kg = models.DecimalField(
        max_digits=10, decimal_places=2, null=True, blank=True, verbose_name="Gross weight (kg)"
    )
    volume_cbm = models.DecimalField(
        max_digits=10, decimal_places=3, null=True, blank=True, verbose_name="Volume (m³)"
    )
    special_instructions = models.TextField(blank=True, default="", verbose_name="Special instructions")
    status = models.CharField(
        max_length=20, choices=Status.choices, default=Status.DRAFT,
        db_index=True, verbose_name="Status"
    )
    sent_at = models.DateTimeField(null=True, blank=True, verbose_name="Sent at")
    notes = models.TextField(blank=True, default="", verbose_name="Notes")

    class Meta:
        db_table = "shipping_instruction"
        ordering = ["-created_at"]

    def __str__(self):
        return self.instruction_number


class TransportDocument(UUIDModel):
    """Semantic transport document linked to file, shipment, booking or container."""

    class DocType(models.TextChoices):
        COMMERCIAL_INVOICE = "commercial_invoice", "Commercial invoice"
        PACKING_LIST = "packing_list", "Packing list"
        CUSTOMS_AUTHORIZATION = "customs_authorization", "Customs authorization"
        CR_RECEIPT = "cr_receipt", "CR / warehouse receipt"
        HBL = "HBL", "House BL"
        MBL = "MBL", "Master BL"
        SHIPPING_INSTRUCTION = "shipping_instruction", "Shipping instruction"
        RELEASE_EMAIL = "release_email", "Release email"
        AGENT_PACKET = "agent_packet", "Agent packet"
        INVOICE = "invoice", "Invoice"
        CREDIT_NOTE = "credit_note", "Credit note"
        OTHER = "other", "Other"

    class Status(models.TextChoices):
        DRAFT = "draft", "Draft"
        SENT = "sent", "Sent"
        RECEIVED = "received", "Received"
        UNDER_REVIEW = "under_review", "Under review"
        APPROVED = "approved", "Approved"
        REJECTED = "rejected", "Rejected"
        RELEASED = "released", "Released"
        ARCHIVED = "archived", "Archived"

    doc_number = models.CharField(max_length=100, unique=True, db_index=True, verbose_name="Document number")
    file = models.ForeignKey(
        "File", on_delete=models.SET_NULL, related_name="transport_documents",
        null=True, blank=True, verbose_name="File / Expediente"
    )
    booking = models.ForeignKey(
        Booking, on_delete=models.SET_NULL, related_name="transport_documents",
        null=True, blank=True, verbose_name="Booking"
    )
    shipment = models.ForeignKey(
        Shipment, on_delete=models.SET_NULL, related_name="transport_documents",
        null=True, blank=True, verbose_name="Shipment"
    )
    container = models.ForeignKey(
        Container, on_delete=models.SET_NULL, related_name="transport_documents",
        null=True, blank=True, verbose_name="Container"
    )
    bill_of_lading = models.ForeignKey(
        "BillOfLading", on_delete=models.SET_NULL, related_name="transport_documents",
        null=True, blank=True, verbose_name="Bill of Lading"
    )
    shipping_instruction = models.ForeignKey(
        "ShippingInstruction", on_delete=models.SET_NULL, related_name="transport_documents",
        null=True, blank=True, verbose_name="Shipping Instruction"
    )
    doc_type = models.CharField(max_length=40, choices=DocType.choices, default=DocType.OTHER, db_index=True, verbose_name="Document type")
    version = models.PositiveIntegerField(default=1, verbose_name="Version")
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.DRAFT, db_index=True, verbose_name="Status")
    release_status = models.CharField(max_length=20, choices=Status.choices, default=Status.DRAFT, db_index=True, verbose_name="Release status")
    file_name = models.CharField(max_length=255, blank=True, default="", verbose_name="File name")
    notes = models.TextField(blank=True, default="", verbose_name="Notes")

    class Meta:
        db_table = "transport_document"
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.doc_number} - {self.get_doc_type_display()}"


class AirWaybill(UUIDModel):
    """Air Waybill (AWB) — IATA-style consignment note for AIR mode shipments."""

    class AWBType(models.TextChoices):
        MAWB = "MAWB", "Master Air Waybill"
        HAWB = "HAWB", "House Air Waybill"

    class Charges(models.TextChoices):
        PREPAID = "PP", "Prepaid"
        COLLECT = "CC", "Collect"

    awb_number = models.CharField(max_length=50, unique=True, db_index=True, verbose_name="AWB number")
    awb_type = models.CharField(max_length=4, choices=AWBType.choices, default=AWBType.HAWB, db_index=True, verbose_name="AWB type")
    file = models.ForeignKey(
        "File", on_delete=models.SET_NULL, related_name="air_waybills",
        null=True, blank=True, verbose_name="File / Expediente"
    )
    shipment = models.ForeignKey(
        Shipment, on_delete=models.PROTECT, related_name="air_waybills",
        null=True, blank=True, verbose_name="Shipment"
    )
    issuing_carrier_party = models.ForeignKey(
        "Party", on_delete=models.SET_NULL, related_name="carrier_air_waybills",
        null=True, blank=True, verbose_name="Issuing carrier"
    )
    issuing_agent_party = models.ForeignKey(
        "Party", on_delete=models.SET_NULL, related_name="agent_air_waybills",
        null=True, blank=True, verbose_name="Issuing agent"
    )
    shipper_party = models.ForeignKey(
        "Party", on_delete=models.PROTECT, related_name="shipper_air_waybills",
        null=True, blank=True, verbose_name="Shipper party"
    )
    consignee_party = models.ForeignKey(
        "Party", on_delete=models.PROTECT, related_name="consignee_air_waybills",
        null=True, blank=True, verbose_name="Consignee party"
    )
    notify_party = models.ForeignKey(
        "Party", on_delete=models.SET_NULL, related_name="notify_air_waybills",
        null=True, blank=True, verbose_name="Notify party"
    )
    airport_of_departure = models.ForeignKey(
        "Location", on_delete=models.SET_NULL, related_name="departure_air_waybills",
        null=True, blank=True, verbose_name="Airport of departure"
    )
    airport_of_destination = models.ForeignKey(
        "Location", on_delete=models.SET_NULL, related_name="destination_air_waybills",
        null=True, blank=True, verbose_name="Airport of destination"
    )
    flight_number = models.CharField(max_length=20, blank=True, default="", verbose_name="Flight number")
    flight_date = models.DateField(null=True, blank=True, verbose_name="Flight date")
    pieces = models.PositiveIntegerField(null=True, blank=True, verbose_name="Pieces")
    gross_weight = models.DecimalField(max_digits=12, decimal_places=3, null=True, blank=True, verbose_name="Gross weight (kg)")
    chargeable_weight = models.DecimalField(max_digits=12, decimal_places=3, null=True, blank=True, verbose_name="Chargeable weight (kg)")
    volume = models.DecimalField(max_digits=12, decimal_places=3, null=True, blank=True, verbose_name="Volume (m3)")
    rate_class = models.CharField(max_length=2, blank=True, default="", verbose_name="Rate class")
    commodity_description = models.TextField(blank=True, default="", verbose_name="Commodity description")
    declared_value_carriage = models.DecimalField(max_digits=14, decimal_places=2, null=True, blank=True, verbose_name="Declared value for carriage")
    declared_value_customs = models.DecimalField(max_digits=14, decimal_places=2, null=True, blank=True, verbose_name="Declared value for customs")
    charges_code = models.CharField(max_length=2, choices=Charges.choices, default=Charges.PREPAID, verbose_name="Charges code")
    freight_charges = models.DecimalField(max_digits=14, decimal_places=2, null=True, blank=True, verbose_name="Freight charges")
    other_charges = models.DecimalField(max_digits=14, decimal_places=2, null=True, blank=True, verbose_name="Other charges")
    issue_date = models.DateField(null=True, blank=True, verbose_name="Issue date")
    notes = models.TextField(blank=True, default="", verbose_name="Notes")

    class Meta:
        db_table = "air_waybill"
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.awb_number} ({self.awb_type})"


class RoadConsignmentNote(UUIDModel):
    """CMR — international road consignment note (Convention on the Contract for the International Carriage of Goods by Road)."""

    cmr_number = models.CharField(max_length=50, unique=True, db_index=True, verbose_name="CMR number")
    file = models.ForeignKey(
        "File", on_delete=models.SET_NULL, related_name="road_consignment_notes",
        null=True, blank=True, verbose_name="File / Expediente"
    )
    shipment = models.ForeignKey(
        Shipment, on_delete=models.PROTECT, related_name="road_consignment_notes",
        null=True, blank=True, verbose_name="Shipment"
    )
    carrier_party = models.ForeignKey(
        "Party", on_delete=models.SET_NULL, related_name="carrier_road_consignment_notes",
        null=True, blank=True, verbose_name="Carrier"
    )
    sender_party = models.ForeignKey(
        "Party", on_delete=models.PROTECT, related_name="sender_road_consignment_notes",
        null=True, blank=True, verbose_name="Sender (consignor)"
    )
    consignee_party = models.ForeignKey(
        "Party", on_delete=models.PROTECT, related_name="consignee_road_consignment_notes",
        null=True, blank=True, verbose_name="Consignee"
    )
    place_of_taking_over = models.CharField(max_length=150, blank=True, default="", verbose_name="Place of taking over the goods")
    taking_over_date = models.DateField(null=True, blank=True, verbose_name="Date of taking over")
    place_of_delivery = models.CharField(max_length=150, blank=True, default="", verbose_name="Place designated for delivery")
    vehicle_registration = models.CharField(max_length=30, blank=True, default="", verbose_name="Vehicle registration")
    successive_carriers = models.TextField(blank=True, default="", verbose_name="Successive carriers")
    package_count = models.PositiveIntegerField(null=True, blank=True, verbose_name="Package count")
    gross_weight = models.DecimalField(max_digits=12, decimal_places=3, null=True, blank=True, verbose_name="Gross weight (kg)")
    volume = models.DecimalField(max_digits=12, decimal_places=3, null=True, blank=True, verbose_name="Volume (m3)")
    goods_description = models.TextField(blank=True, default="", verbose_name="Nature of the goods")
    carrier_instructions = models.TextField(blank=True, default="", verbose_name="Sender's instructions")
    special_agreements = models.TextField(blank=True, default="", verbose_name="Special agreements")
    issue_date = models.DateField(null=True, blank=True, verbose_name="Issue date")
    notes = models.TextField(blank=True, default="", verbose_name="Notes")

    class Meta:
        db_table = "road_consignment_note"
        ordering = ["-created_at"]

    def __str__(self):
        return f"CMR {self.cmr_number}"


class RailConsignmentNote(UUIDModel):
    """CIM — international rail consignment note (Convention concerning International Carriage by Rail)."""

    cim_number = models.CharField(max_length=50, unique=True, db_index=True, verbose_name="CIM number")
    file = models.ForeignKey(
        "File", on_delete=models.SET_NULL, related_name="rail_consignment_notes",
        null=True, blank=True, verbose_name="File / Expediente"
    )
    shipment = models.ForeignKey(
        Shipment, on_delete=models.PROTECT, related_name="rail_consignment_notes",
        null=True, blank=True, verbose_name="Shipment"
    )
    carrier_party = models.ForeignKey(
        "Party", on_delete=models.SET_NULL, related_name="carrier_rail_consignment_notes",
        null=True, blank=True, verbose_name="Carrier"
    )
    consignor_party = models.ForeignKey(
        "Party", on_delete=models.PROTECT, related_name="consignor_rail_consignment_notes",
        null=True, blank=True, verbose_name="Consignor"
    )
    consignee_party = models.ForeignKey(
        "Party", on_delete=models.PROTECT, related_name="consignee_rail_consignment_notes",
        null=True, blank=True, verbose_name="Consignee"
    )
    forwarding_station = models.CharField(max_length=150, blank=True, default="", verbose_name="Forwarding station")
    destination_station = models.CharField(max_length=150, blank=True, default="", verbose_name="Destination station")
    wagon_number = models.CharField(max_length=30, blank=True, default="", verbose_name="Wagon number")
    tare_weight = models.DecimalField(max_digits=12, decimal_places=3, null=True, blank=True, verbose_name="Tare weight (kg)")
    gross_weight = models.DecimalField(max_digits=12, decimal_places=3, null=True, blank=True, verbose_name="Gross weight (kg)")
    volume = models.DecimalField(max_digits=12, decimal_places=3, null=True, blank=True, verbose_name="Volume (m3)")
    goods_description = models.TextField(blank=True, default="", verbose_name="Nature of the goods")
    issue_date = models.DateField(null=True, blank=True, verbose_name="Issue date")
    notes = models.TextField(blank=True, default="", verbose_name="Notes")

    class Meta:
        db_table = "rail_consignment_note"
        ordering = ["-created_at"]

    def __str__(self):
        return f"CIM {self.cim_number}"


class PackingList(UUIDModel):
    """Packing list header for a shipment/booking — lines are the shipment's existing Package records."""

    pl_number = models.CharField(max_length=50, unique=True, db_index=True, verbose_name="Packing list number")
    file = models.ForeignKey(
        "File", on_delete=models.SET_NULL, related_name="packing_lists",
        null=True, blank=True, verbose_name="File / Expediente"
    )
    booking = models.ForeignKey(
        Booking, on_delete=models.SET_NULL, related_name="packing_lists",
        null=True, blank=True, verbose_name="Booking"
    )
    shipment = models.ForeignKey(
        Shipment, on_delete=models.PROTECT, related_name="packing_lists",
        null=True, blank=True, verbose_name="Shipment"
    )
    shipper_party = models.ForeignKey(
        "Party", on_delete=models.SET_NULL, related_name="shipper_packing_lists",
        null=True, blank=True, verbose_name="Shipper party"
    )
    consignee_party = models.ForeignKey(
        "Party", on_delete=models.SET_NULL, related_name="consignee_packing_lists",
        null=True, blank=True, verbose_name="Consignee party"
    )
    issue_date = models.DateField(null=True, blank=True, verbose_name="Issue date")
    total_packages = models.PositiveIntegerField(null=True, blank=True, verbose_name="Total packages")
    total_gross_weight = models.DecimalField(max_digits=12, decimal_places=3, null=True, blank=True, verbose_name="Total gross weight (kg)")
    total_net_weight = models.DecimalField(max_digits=12, decimal_places=3, null=True, blank=True, verbose_name="Total net weight (kg)")
    total_volume = models.DecimalField(max_digits=12, decimal_places=3, null=True, blank=True, verbose_name="Total volume (m3)")
    notes = models.TextField(blank=True, default="", verbose_name="Notes")

    class Meta:
        db_table = "packing_list"
        ordering = ["-created_at"]

    def __str__(self):
        return f"PL {self.pl_number}"

    def recalculate_totals(self):
        """Aggregate totals from the shipment's Cargo -> Package chain and persist them."""
        if not self.shipment_id:
            return
        packages = Package.objects.filter(cargo__shipment_id=self.shipment_id)
        agg = packages.aggregate(
            total_packages=models.Sum("quantity"),
            total_gross_weight=models.Sum("weight"),
            total_volume=models.Sum("volume"),
        )
        self.total_packages = agg["total_packages"] or 0
        self.total_gross_weight = agg["total_gross_weight"] or Decimal("0.000")
        self.total_volume = agg["total_volume"] or Decimal("0.000")
        self.save(update_fields=["total_packages", "total_gross_weight", "total_volume", "updated_at"])


class CustomsAuthorization(UUIDModel):
    """Customs release/authorization for a shipment's declared regime."""

    class Status(models.TextChoices):
        DRAFT = "draft", "Draft"
        REQUESTED = "requested", "Requested"
        APPROVED = "approved", "Approved"
        REJECTED = "rejected", "Rejected"
        EXPIRED = "expired", "Expired"

    authorization_number = models.CharField(max_length=50, unique=True, db_index=True, verbose_name="Authorization number")
    file = models.ForeignKey(
        "File", on_delete=models.SET_NULL, related_name="customs_authorizations",
        null=True, blank=True, verbose_name="File / Expediente"
    )
    booking = models.ForeignKey(
        Booking, on_delete=models.SET_NULL, related_name="customs_authorizations",
        null=True, blank=True, verbose_name="Booking"
    )
    shipment = models.ForeignKey(
        Shipment, on_delete=models.PROTECT, related_name="customs_authorizations",
        null=True, blank=True, verbose_name="Shipment"
    )
    customs_regime = models.ForeignKey(
        "CustomsRegime", on_delete=models.SET_NULL, related_name="customs_authorizations",
        null=True, blank=True, verbose_name="Customs regime"
    )
    broker_party = models.ForeignKey(
        "Party", on_delete=models.SET_NULL, related_name="broker_customs_authorizations",
        null=True, blank=True, verbose_name="Customs broker"
    )
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.DRAFT, db_index=True, verbose_name="Status")
    valid_from = models.DateField(null=True, blank=True, verbose_name="Valid from")
    valid_to = models.DateField(null=True, blank=True, verbose_name="Valid to")
    notes = models.TextField(blank=True, default="", verbose_name="Notes")

    class Meta:
        db_table = "customs_authorization"
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.authorization_number} ({self.status})"


class EDITransmissionLog(UUIDModel):
    """EPIC-18: EDI transmission record for mandatory customs filings (AMS, ISF)."""

    class TransmissionType(models.TextChoices):
        AMS = "AMS", "Automated Manifest System"
        ISF = "ISF", "Importer Security Filing (10+2)"
        OTHER = "OTHER", "Other"

    class Status(models.TextChoices):
        QUEUED = "QUEUED", "Queued"
        SENT = "SENT", "Sent"
        ACKNOWLEDGED = "ACKNOWLEDGED", "Acknowledged"
        REJECTED = "REJECTED", "Rejected"
        FAILED = "FAILED", "Failed"

    shipment = models.ForeignKey(
        "Shipment", on_delete=models.CASCADE, related_name="edi_transmissions",
    )
    transmission_type = models.CharField(max_length=10, choices=TransmissionType.choices)
    status = models.CharField(max_length=15, choices=Status.choices, default=Status.QUEUED)
    payload = models.JSONField(default=dict, blank=True)
    response = models.TextField(blank=True, default="")
    sent_at = models.DateTimeField(null=True, blank=True)
    acknowledged_at = models.DateTimeField(null=True, blank=True)
    error_message = models.TextField(blank=True, default="")
    retry_count = models.PositiveIntegerField(default=0)
    is_mandatory_cost = models.BooleanField(default=False)
    fee_amount = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    fee_currency = models.CharField(max_length=3, blank=True, default="")

    class Meta:
        db_table = "edi_transmission_log"
        unique_together = [("shipment", "transmission_type")]

    def __str__(self):
        return f"{self.transmission_type} - {self.shipment_id} ({self.status})"


class AgentCommunicationPacket(UUIDModel):
    """Bundle of communications and documents exchanged with an agent."""

    file = models.ForeignKey(
        "File", on_delete=models.SET_NULL, related_name="agent_packets",
        null=True, blank=True, verbose_name="File / Expediente"
    )
    origin_agent = models.ForeignKey(
        "Party", on_delete=models.PROTECT, related_name="origin_agent_packets",
        null=True, blank=True, verbose_name="Origin agent",
        limit_choices_to={"roles__code": "freight_forwarder"},
    )
    destination_agent = models.ForeignKey(
        "Party", on_delete=models.PROTECT, related_name="destination_agent_packets",
        null=True, blank=True, verbose_name="Destination agent",
        limit_choices_to={"roles__code": "freight_forwarder"},
    )
    invoice = models.ForeignKey(
        "Invoice", on_delete=models.SET_NULL, related_name="agent_packets",
        null=True, blank=True, verbose_name="Invoice"
    )
    credit_note = models.ForeignKey(
        "CreditNote", on_delete=models.SET_NULL, related_name="agent_packets",
        null=True, blank=True, verbose_name="Credit note"
    )
    packet_number = models.CharField(max_length=100, unique=True, db_index=True, verbose_name="Packet number")
    subject = models.CharField(max_length=255, blank=True, default="", verbose_name="Subject")
    status = models.CharField(max_length=20, default="draft", db_index=True, verbose_name="Status")
    notes = models.TextField(blank=True, default="", verbose_name="Notes")

    class Meta:
        db_table = "agent_communication_packet"
        ordering = ["-created_at"]

    def __str__(self):
        return self.packet_number


class OperationalBlocker(UUIDModel):
    """Simple operational blocker list for dashboard and workflow gating."""

    class BlockerType(models.TextChoices):
        MISSING_TARIFF = "missing_tariff", "Missing tariff"
        MISSING_ROUTE = "missing_route", "Missing route"
        MISSING_SCHEDULE = "missing_schedule", "Missing schedule"
        MISSING_COMMERCIAL_LINES = "missing_commercial_lines", "Missing commercial lines"
        MISSING_WAREHOUSE_RECEPTION = "missing_warehouse_reception", "Missing warehouse reception"
        CARGO_DISCREPANCY = "cargo_discrepancy", "Cargo discrepancy"
        MISSING_CUSTOMS_DOC = "missing_customs_doc", "Missing customs/HS/IMO document"
        MISSING_SEAL = "missing_seal", "Missing seal"
        MISSING_BL = "missing_bl", "Missing HBL/MBL"
        RELEASE_NOT_AUTHORIZED = "release_not_authorized", "Release not authorized"

    blocker_type = models.CharField(max_length=40, choices=BlockerType.choices, db_index=True)
    file = models.ForeignKey(
        "File", on_delete=models.SET_NULL, related_name="operational_blockers",
        null=True, blank=True, verbose_name="File / Expediente"
    )
    booking = models.ForeignKey(
        Booking, on_delete=models.SET_NULL, related_name="operational_blockers",
        null=True, blank=True, verbose_name="Booking"
    )
    shipment = models.ForeignKey(
        Shipment, on_delete=models.SET_NULL, related_name="operational_blockers",
        null=True, blank=True, verbose_name="Shipment"
    )
    container = models.ForeignKey(
        Container, on_delete=models.SET_NULL, related_name="operational_blockers",
        null=True, blank=True, verbose_name="Container"
    )
    transport_document = models.ForeignKey(
        "TransportDocument", on_delete=models.SET_NULL, related_name="operational_blockers",
        null=True, blank=True, verbose_name="Transport document"
    )
    message = models.CharField(max_length=255, verbose_name="Message")
    status = models.CharField(max_length=20, default="open", db_index=True, verbose_name="Status")
    is_active = models.BooleanField(default=True, db_index=True, verbose_name="Is active")

    class Meta:
        db_table = "operational_blocker"
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.get_blocker_type_display()} - {self.message}"


class FinanceExportLine(UUIDModel):
    """Exportable commercial line for the external finance system."""

    class SourceType(models.TextChoices):
        QUOTATION = "quotation", "Quotation"
        BOOKING = "booking", "Booking"
        SHIPMENT = "shipment", "Shipment"
        FILE = "file", "File"

    source_type = models.CharField(max_length=20, choices=SourceType.choices, db_index=True, verbose_name="Source type")
    quotation = models.ForeignKey(
        "Quotation", on_delete=models.SET_NULL, related_name="finance_export_lines",
        null=True, blank=True, verbose_name="Quotation"
    )
    quotation_line = models.ForeignKey(
        "QuotationLine", on_delete=models.SET_NULL, related_name="finance_export_lines",
        null=True, blank=True, verbose_name="Quotation line"
    )
    booking = models.ForeignKey(
        Booking, on_delete=models.SET_NULL, related_name="finance_export_lines",
        null=True, blank=True, verbose_name="Booking"
    )
    shipment = models.ForeignKey(
        Shipment, on_delete=models.SET_NULL, related_name="finance_export_lines",
        null=True, blank=True, verbose_name="Shipment"
    )
    file = models.ForeignKey(
        "File", on_delete=models.SET_NULL, related_name="finance_export_lines",
        null=True, blank=True, verbose_name="File / Expediente"
    )
    customer_party = models.ForeignKey(
        "Party", on_delete=models.PROTECT, related_name="finance_export_lines",
        null=True, blank=True, verbose_name="Customer party"
    )
    currency = models.ForeignKey(
        "Currency", on_delete=models.PROTECT, related_name="finance_export_lines",
        null=True, blank=True, verbose_name="Currency"
    )
    cost_amount = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"), verbose_name="Cost amount")
    sell_amount = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"), verbose_name="Sell amount")
    roe_rate = models.DecimalField(max_digits=8, decimal_places=4, default=Decimal("1.0000"), verbose_name="ROE")
    tax_amount = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"), verbose_name="Tax amount")
    reference = models.CharField(max_length=100, blank=True, default="", verbose_name="Reference")
    description = models.CharField(max_length=255, blank=True, default="", verbose_name="Description")
    amount = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"), verbose_name="Amount")
    exported = models.BooleanField(default=False, db_index=True, verbose_name="Exported")
    export_batch_id = models.CharField(max_length=100, blank=True, default="", db_index=True, verbose_name="Export batch id")
    notes = models.TextField(blank=True, default="", verbose_name="Notes")

    class Meta:
        db_table = "finance_export_line"
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["source_type", "exported"]),
            models.Index(fields=["export_batch_id"]),
        ]

    def clean(self):
        super().clean()
        links = [bool(self.quotation), bool(self.quotation_line), bool(self.booking), bool(self.shipment), bool(self.file)]
        if sum(links) != 1:
            raise ValidationError({"source_type": "Exactly one source must be linked."})

    def __str__(self):
        return f"{self.get_source_type_display()} {self.reference} {self.amount}"


class FinanceExportBatch(UUIDModel):
    """Batch wrapper for exported commercial lines."""

    class ExportFormat(models.TextChoices):
        CSV = "csv", "CSV"
        XLSX = "xlsx", "XLSX"
        JSON = "json", "JSON"

    class Status(models.TextChoices):
        DRAFT = "draft", "Draft"
        READY = "ready", "Ready"
        EXPORTED = "exported", "Exported"
        FAILED = "failed", "Failed"

    batch_id = models.CharField(max_length=100, unique=True, db_index=True, verbose_name="Batch id")
    export_format = models.CharField(max_length=10, choices=ExportFormat.choices, default=ExportFormat.JSON, db_index=True, verbose_name="Export format")
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.DRAFT, db_index=True, verbose_name="Status")
    exported_at = models.DateTimeField(null=True, blank=True, db_index=True, verbose_name="Exported at")
    notes = models.TextField(blank=True, default="", verbose_name="Notes")

    class Meta:
        db_table = "finance_export_batch"
        ordering = ["-created_at"]

    def __str__(self):
        return self.batch_id


# ==============================================================================
# (8) Facturación (Motor de Facturación)
# ==============================================================================
class Invoice(UUIDModel):
    """
    # (8) Motor de Facturación
    Factura real del ERP freight-forwarder: emitida contra un Party (cliente real,
    no CRM legacy) y trazable a la Quotation/Booking/Shipment que la origina.
    INMUTABILIDAD: Una vez emitida (status != DRAFT), NO se edita.
    Los datos fiscales del cliente se congelan en los campos *_frozen.
    """

    class Status(models.TextChoices):
        DRAFT = "DRAFT", "Borrador"
        SENT = "SENT", "Enviada"
        PAID = "PAID", "Pagada"
        OVERDUE = "OVERDUE", "Vencida"
        CANCELLED = "CANCELLED", "Anulada"

    class SendStatus(models.TextChoices):
        NOT_SENT = "NOT_SENT", "No enviada"
        PENDING = "PENDING", "Enviando"
        SENT = "SENT", "Enviada"
        FAILED = "FAILED", "Fallo de envío"

    customer_party = models.ForeignKey(
        "Party", on_delete=models.PROTECT, related_name="invoices",
        verbose_name="Cliente",
    )
    quotation = models.ForeignKey(
        Quotation, on_delete=models.SET_NULL, related_name="invoices",
        null=True, blank=True
    )
    booking = models.ForeignKey(
        "Booking", on_delete=models.SET_NULL, related_name="invoices",
        null=True, blank=True, verbose_name="Booking"
    )
    shipment = models.ForeignKey(
        "Shipment", on_delete=models.SET_NULL, related_name="invoices",
        null=True, blank=True, verbose_name="Shipment"
    )
    currency = models.ForeignKey(
        "Currency", on_delete=models.PROTECT, related_name="invoices",
        verbose_name="Divisa"
    )
    invoice_number = models.CharField(
        max_length=20, unique=True, db_index=True, blank=True, verbose_name="Nº Factura"
    )
    date = models.DateField(verbose_name="Fecha de emisión")
    due_date = models.DateField(verbose_name="Fecha de vencimiento")

    # Datos fiscales congelados en el momento de emisión (Propagación de Datos)
    customer_name_frozen = models.CharField(
        max_length=255, blank=True, default="", verbose_name="Razón social (congelada)"
    )
    customer_tax_id_frozen = models.CharField(
        max_length=50, blank=True, default="", verbose_name="NIF/CIF (congelado)"
    )
    customer_address_frozen = models.TextField(
        blank=True, default="", verbose_name="Dirección fiscal (congelada)"
    )

    subtotal = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    tax = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    total = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    status = models.CharField(
        max_length=12, choices=Status.choices, default=Status.DRAFT, db_index=True
    )
    notes = models.TextField(blank=True, default="", verbose_name="Notas / Condiciones de pago")
    pdf_file = models.URLField(
        blank=True, verbose_name="URL del PDF",
        help_text="URL al PDF almacenado en MinIO/S3"
    )

    # Trazabilidad de envío (EPIC-17/18: entrega ejemplar del documento)
    send_status = models.CharField(
        max_length=10, choices=SendStatus.choices, default=SendStatus.NOT_SENT, db_index=True,
        verbose_name="Estado de envío"
    )
    sent_at = models.DateTimeField(null=True, blank=True, verbose_name="Enviada el")
    sent_to_email = models.EmailField(blank=True, default="", verbose_name="Enviada a")
    send_error = models.TextField(blank=True, default="", verbose_name="Error de envío")

    class Meta:
        db_table = "invoice"
        ordering = ["-date"]

    def __str__(self):
        return f"Factura {self.invoice_number} - {self.customer_name_frozen}"

    def _generate_invoice_number(self):
        period = timezone.now().strftime("%Y%m")
        prefix = f"INV-{period}-"
        last = (
            Invoice.objects.filter(invoice_number__startswith=prefix)
            .order_by("-invoice_number")
            .values_list("invoice_number", flat=True)
            .first()
        )
        seq = int(last.rsplit("-", 1)[-1]) + 1 if last else 1
        return f"{prefix}{seq:04d}"

    def recalculate_total(self):
        lines_subtotal = self.lines.aggregate(s=models.Sum("line_total"))["s"] or Decimal("0.00")
        self.subtotal = lines_subtotal
        self.total = (self.subtotal + self.tax).quantize(Decimal("0.01"))
        self.save(update_fields=["subtotal", "total", "updated_at"])

    def save(self, *args, **kwargs):
        """
        Congela datos fiscales del cliente en el momento de creación.
        Impide edición si la factura ya fue emitida (inmutabilidad financiera).
        """
        if not self._state.adding and self.status != self.Status.DRAFT:
            allowed_fields = kwargs.get("update_fields")
            mutable_fields = {
                "status", "pdf_file", "updated_at",
                "send_status", "sent_at", "sent_to_email", "send_error",
                "subtotal", "total",
            }
            if allowed_fields and set(allowed_fields) <= mutable_fields:
                pass  # Permitir cambios de estado, PDF y trazabilidad de envío
            else:
                raise ValueError(
                    "Las facturas emitidas son inmutables. "
                    "Cree una nota de crédito para corregir errores."
                )
        if self._state.adding:
            if not self.invoice_number:
                self.invoice_number = self._generate_invoice_number()
            if self.customer_party_id:
                self.customer_name_frozen = self.customer_party.legal_name or self.customer_party.name
                self.customer_tax_id_frozen = self.customer_party.tax_id
                self.customer_address_frozen = self.customer_party.address
        super().save(*args, **kwargs)


# ==============================================================================
# (9) Pagos y Conciliación (Conciliador de Cobros)
# ==============================================================================
class Payment(UUIDModel):
    """
    # (9) Conciliador de Cobros
    Herramienta para marcar facturas pagadas y detectar impagos.
    Si una factura vence, cambia el Semáforo de Riesgo (17) a rojo.
    """

    class Method(models.TextChoices):
        TRANSFER = "TRANSFER", "Transferencia"
        CASH = "CASH", "Efectivo"
        CARD = "CARD", "Tarjeta"

    class Status(models.TextChoices):
        PENDING = "PENDING", "Pendiente"
        COMPLETED = "COMPLETED", "Completado"
        FAILED = "FAILED", "Fallido"

    invoice = models.ForeignKey(
        Invoice, on_delete=models.PROTECT, related_name="payments"
    )
    amount = models.DecimalField(max_digits=14, decimal_places=2)
    date = models.DateField()
    method = models.CharField(max_length=10, choices=Method.choices)
    reference = models.CharField(
        max_length=100, blank=True, default="",
        verbose_name="Referencia",
        help_text="Referencia del pago (nº transferencia, recibo, etc.)"
    )
    status = models.CharField(
        max_length=10, choices=Status.choices, default=Status.PENDING, db_index=True
    )

    class Meta:
        db_table = "payment"
        ordering = ["-date"]

    def __str__(self):
        return f"Pago {self.amount}€ - Factura {self.invoice.invoice_number}"


# ==============================================================================
# (19) Control de Comisiones
# ==============================================================================
class Commission(UUIDModel):
    """
    # (19) Control de Comisiones
    Calculador de incentivos para el equipo de ventas según cobros.
    Solo liquida la comisión cuando el Conciliador (9) marca la factura como cobrada.
    """
    invoice = models.ForeignKey(
        Invoice, on_delete=models.PROTECT, related_name="commissions"
    )
    user_seller = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT,
        related_name="commissions"
    )
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    paid = models.BooleanField(default=False)
    paid_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "commission"
        ordering = ["-created_at"]

    def __str__(self):
        return f"Comisión {self.amount}€ - {self.user_seller}"


# ==============================================================================
# Centro de Costes
# ==============================================================================
class CostCenter(UUIDModel):
    """Centro de costes / unidad de negocio para análisis financiero dimensional."""
    name = models.CharField(max_length=255, verbose_name="Nombre")
    code = models.CharField(max_length=20, unique=True, verbose_name="Código")
    description = models.TextField(blank=True, verbose_name="Descripción")
    manager = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL,
        related_name="managed_cost_centers", null=True, blank=True,
        verbose_name="Responsable"
    )
    is_active = models.BooleanField(default=True, verbose_name="Activo")

    class Meta:
        db_table = "cost_center"
        ordering = ["code"]

    def __str__(self):
        return f"{self.code} - {self.name}"


# ==============================================================================
# (11) Gestor de Proyectos
# ==============================================================================
class Project(UUIDModel):
    """
    # (11) Gestor de Proyectos
    Planificador de tareas y servicios vendidos al cliente.
    Notifica a ventas si un hito se retrasa.
    """

    class Status(models.TextChoices):
        PLANNING = "PLANNING", "Planificación"
        IN_PROGRESS = "IN_PROGRESS", "En progreso"
        COMPLETED = "COMPLETED", "Completado"
        CANCELLED = "CANCELLED", "Cancelado"

    client = models.ForeignKey(
        Client, on_delete=models.CASCADE, related_name="projects"
    )
    opportunity = models.ForeignKey(
        Opportunity, on_delete=models.SET_NULL, related_name="projects",
        null=True, blank=True
    )
    quotation = models.ForeignKey(
        'Quotation', on_delete=models.SET_NULL, related_name="projects",
        null=True, blank=True,
        verbose_name="Presupuesto de origen"
    )
    name = models.CharField(max_length=255, verbose_name="Nombre del proyecto")
    status = models.CharField(
        max_length=15, choices=Status.choices, default=Status.PLANNING, db_index=True
    )
    contracted_amount = models.DecimalField(
        max_digits=14, decimal_places=2, null=True, blank=True,
        verbose_name="Importe contratado"
    )
    target_margin_pct = models.DecimalField(
        max_digits=5, decimal_places=2, null=True, blank=True,
        verbose_name="Margen objetivo (%)"
    )
    start_date = models.DateField(
        null=True, blank=True, verbose_name="Fecha de inicio"
    )
    end_date_planned = models.DateField(
        null=True, blank=True, verbose_name="Fecha fin prevista"
    )
    manager = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL,
        related_name="managed_projects", null=True, blank=True,
        verbose_name="Responsable"
    )
    cost_center = models.ForeignKey(
        CostCenter, on_delete=models.SET_NULL, related_name="projects",
        null=True, blank=True, verbose_name="Centro de costes"
    )

    class Meta:
        db_table = "project"
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.name} - {self.client.business_name}"


class Milestone(UUIDModel):
    """
    # (11) Gestor de Proyectos - Hitos
    Hitos del proyecto con seguimiento de estado.
    """

    class Status(models.TextChoices):
        PENDING = "PENDING", "Pendiente"
        COMPLETED = "COMPLETED", "Completado"
        DELAYED = "DELAYED", "Retrasado"

    project = models.ForeignKey(
        Project, on_delete=models.CASCADE, related_name="milestones",
        null=True, blank=True
    )
    shipment = models.ForeignKey(
        Shipment, on_delete=models.PROTECT, related_name="milestones",
        null=True, blank=True, verbose_name="Shipment"
    )
    booking = models.ForeignKey(
        Booking, on_delete=models.PROTECT, related_name="milestones",
        null=True, blank=True, verbose_name="Booking"
    )
    container = models.ForeignKey(
        Container, on_delete=models.PROTECT, related_name="milestones",
        null=True, blank=True, verbose_name="Container"
    )
    code = models.CharField(
        max_length=50, blank=True, default="", db_index=True,
        verbose_name="Milestone code"
    )
    name = models.CharField(max_length=255)
    due_date = models.DateField(verbose_name="Fecha límite")
    planned_date = models.DateField(
        null=True, blank=True, db_index=True, verbose_name="Planned date"
    )
    actual_date = models.DateField(
        null=True, blank=True, db_index=True, verbose_name="Actual date"
    )
    status = models.CharField(
        max_length=10, choices=Status.choices, default=Status.PENDING, db_index=True
    )
    location = models.CharField(
        max_length=255, blank=True, default="", verbose_name="Location"
    )
    notes = models.TextField(
        blank=True, default="",
        verbose_name="Notas / observaciones"
    )
    estimated_hours = models.DecimalField(
        max_digits=8, decimal_places=2, null=True, blank=True,
        verbose_name="Estimación de horas de dedicación"
    )
    assigned_members = models.ManyToManyField(
        'TeamMember', blank=True, related_name="milestones",
        verbose_name="Personal asignado"
    )

    class Meta:
        db_table = "milestone"
        ordering = ["due_date"]

    def __str__(self):
        reference = self.project or self.shipment or self.booking or self.container
        return f"{self.name} ({reference})"


# ==============================================================================
# Planificación Económica del Proyecto
# ==============================================================================
class ProjectBudgetLine(UUIDModel):
    """
    Línea económica del presupuesto interno del proyecto.
    Permite planificar ingresos y costes previstos.
    """

    class LineType(models.TextChoices):
        INCOME = "INCOME", "Ingreso"
        COST = "COST", "Coste"

    CATEGORY_CHOICES = [
        ("personal", "Personal"),
        ("subcontratacion", "Subcontratación"),
        ("materiales", "Materiales"),
        ("gastos_directos", "Gastos directos"),
        ("licencias", "Licencias y software"),
        ("viajes", "Viajes y desplazamientos"),
        ("otros", "Otros"),
    ]

    project = models.ForeignKey(
        Project, on_delete=models.CASCADE, related_name="budget_lines"
    )
    line_type = models.CharField(
        max_length=6, choices=LineType.choices, db_index=True,
        verbose_name="Tipo"
    )
    category = models.CharField(
        max_length=50, choices=CATEGORY_CHOICES, default="otros",
        verbose_name="Categoría"
    )
    concept = models.CharField(
        max_length=255, verbose_name="Concepto"
    )
    planned_amount = models.DecimalField(
        max_digits=14, decimal_places=2, verbose_name="Importe previsto"
    )
    month = models.DateField(
        null=True, blank=True, verbose_name="Mes",
        help_text="Primer día del mes al que corresponde (opcional)"
    )
    phase = models.CharField(
        max_length=100, blank=True, default="",
        verbose_name="Fase"
    )

    class Meta:
        db_table = "project_budget_line"
        ordering = ["line_type", "category", "created_at"]

    def __str__(self):
        return f"{self.get_line_type_display()}: {self.concept} ({self.planned_amount}€)"


# ==============================================================================
# (12) Control de Horas
# ==============================================================================
class TimeEntry(UUIDModel):
    """
    # (12) Control de Horas
    Registro del tiempo que los empleados dedican a cada gestión.
    Cruza coste/hora del empleado con ingresos de la Factura (8).
    """
    client = models.ForeignKey(
        Client, on_delete=models.CASCADE, related_name="time_entries"
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT,
        related_name="time_entries"
    )
    project = models.ForeignKey(
        Project, on_delete=models.PROTECT, related_name="time_entries",
        null=True, blank=True
    )
    date = models.DateField(db_index=True)
    hours = models.DecimalField(max_digits=6, decimal_places=2)
    description = models.TextField(blank=True)
    hourly_rate = models.DecimalField(max_digits=10, decimal_places=2)
    total_cost = models.DecimalField(max_digits=12, decimal_places=2)

    class Meta:
        db_table = "time_entry"
        verbose_name_plural = "Time entries"
        ordering = ["-date"]

    def save(self, *args, **kwargs):
        self.total_cost = self.hours * self.hourly_rate
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.user} - {self.hours}h ({self.date})"


# ==============================================================================
# (18) Gestor de Gastos
# ==============================================================================
class Expense(UUIDModel):
    """
    # (18) Gestor de Gastos
    Registro de gastos externos (viajes, materiales) imputados al cliente.
    Sugiere añadir estos importes como conceptos extra en la próxima Factura (8).
    """
    client = models.ForeignKey(
        Client, on_delete=models.CASCADE, related_name="expenses"
    )
    project = models.ForeignKey(
        'Project', on_delete=models.SET_NULL, related_name="expenses",
        null=True, blank=True, verbose_name="Proyecto"
    )
    date = models.DateField(db_index=True)
    description = models.TextField()
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    billable = models.BooleanField(
        default=True, help_text="¿Facturable al cliente?"
    )
    receipt = models.FileField(
        upload_to="expenses/receipts/", blank=True, null=True,
        verbose_name="Justificante"
    )

    class Meta:
        db_table = "expense"
        ordering = ["-date"]

    def __str__(self):
        return f"Gasto {self.amount}€ - {self.client.business_name} ({self.date})"


# ==============================================================================
# (14) Inventario de Activos
# ==============================================================================
class Asset(UUIDModel):
    """
    # (14) Inventario de Activos
    Registro de productos o licencias que el cliente ya tiene contratados.
    Informa al comercial en el Pipeline (4) si necesita renovación.
    """
    client = models.ForeignKey(
        Client, on_delete=models.CASCADE, related_name="assets"
    )
    product_name = models.CharField(max_length=255, verbose_name="Nombre del producto")
    license_key = models.CharField(
        max_length=255, blank=True, verbose_name="Clave de licencia"
    )
    expiration_date = models.DateField(
        null=True, blank=True, db_index=True, verbose_name="Fecha de expiración"
    )
    notification_sent = models.BooleanField(
        default=False, help_text="¿Se ha notificado la proximidad de vencimiento?"
    )

    class Meta:
        db_table = "asset"
        ordering = ["expiration_date"]

    def __str__(self):
        return f"{self.product_name} - {self.client.business_name}"


# ==============================================================================
# (2) Log de Gestión Interna
# ==============================================================================
class ActivityLog(UUIDModel):
    """
    # (2) Log de Gestión Interna
    Diario de a bordo donde el equipo anota acuerdos, hitos y estados.
    Notifica al responsable si se anota una incidencia crítica en la Ficha (1).
    """

    class ActivityType(models.TextChoices):
        CALL = "CALL", "Llamada"
        MEETING = "MEETING", "Reunión"
        EMAIL = "EMAIL", "Email"
        NOTE = "NOTE", "Nota"
        RECOVERY_TASK = "RECOVERY_TASK", "Tarea de recuperación"

    client = models.ForeignKey(
        Client, on_delete=models.CASCADE, related_name="activity_logs"
    )
    opportunity = models.ForeignKey(
        'Opportunity', on_delete=models.CASCADE, related_name="activity_logs",
        null=True, blank=True
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT,
        related_name="activity_logs"
    )
    activity_type = models.CharField(
        max_length=15, choices=ActivityType.choices, db_index=True
    )
    description = models.TextField()

    class Meta:
        db_table = "activity_log"
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.activity_type} - {self.client.business_name} ({self.created_at})"


# ==============================================================================
# (16) Archivo de Auditoría
# ==============================================================================
class AuditLog(UUIDModel):
    """
    # (16) Archivo de Auditoría
    Registro inmutable de quién cambió qué dato (precios, contactos, etc.).
    Permite revertir cambios erróneos y auditar fugas de información.
    Registra cambios en: Client, ClientPriceList, Quotation, Invoice.
    """

    class Action(models.TextChoices):
        CREATE = "CREATE", "Creación"
        UPDATE = "UPDATE", "Actualización"
        DELETE = "DELETE", "Eliminación"

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT,
        related_name="audit_logs", null=True, blank=True
    )
    action = models.CharField(max_length=10, choices=Action.choices, db_index=True)
    model_name = models.CharField(max_length=100, db_index=True)
    object_id = models.CharField(max_length=40, db_index=True)
    old_value = models.JSONField(null=True, blank=True)
    new_value = models.JSONField(null=True, blank=True)
    timestamp = models.DateTimeField(default=timezone.now, db_index=True)

    class Meta:
        db_table = "audit_log"
        ordering = ["-timestamp"]

    def __str__(self):
        return f"{self.action} {self.model_name} ({self.object_id}) por {self.user}"


# ==============================================================================
# Notificaciones
# ==============================================================================
class Notification(UUIDModel):
    """
    Sistema de notificaciones para usuarios.
    Usado por: Log (2), Proyectos (11), Alertas de Inactividad (15).
    """
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE,
        related_name="notifications"
    )
    message = models.TextField()
    read = models.BooleanField(default=False, db_index=True)

    class Meta:
        db_table = "notification"
        ordering = ["-created_at"]

    def __str__(self):
        return f"Notificación para {self.user} - {'Leída' if self.read else 'No leída'}"


# ==============================================================================
# (3) Gestor de Expedientes
# ==============================================================================
def document_upload_path(instance, filename):
    """Genera ruta: clienthub-documents/{client_id}/{filename}"""
    return f"documents/{instance.client_id}/{filename}"


class Document(UUIDModel):
    """
    # (3) Gestor de Expedientes
    Repositorio estructurado de documentos (PDFs, planos, contratos).
    Vincula automáticamente los documentos firmados por la Firma (5)
    a la carpeta del cliente. Almacenado en MinIO/S3.
    """
    client = models.ForeignKey(
        Client, on_delete=models.CASCADE, related_name="documents"
    )
    file = models.FileField(
        upload_to=document_upload_path,
        verbose_name="Archivo"
    )
    name = models.CharField(max_length=255, verbose_name="Nombre del documento")
    uploaded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT,
        related_name="uploaded_documents"
    )
    is_signed = models.BooleanField(
        default=False, db_index=True,
        help_text="Indica si el documento está firmado."
    )

    class Meta:
        db_table = "document"
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.name} - {self.client.business_name}"


# ==============================================================================
# (4.2) Lineas de Factura
# ==============================================================================
class InvoiceLine(UUIDModel):
    """Lineas de detalle de una factura, trazables al concepto tarifario y a la línea de cotización de origen."""
    invoice = models.ForeignKey(
        Invoice, on_delete=models.CASCADE, related_name="lines"
    )
    rate_concept = models.ForeignKey(
        "RateConcept", on_delete=models.SET_NULL, related_name="invoice_lines",
        null=True, blank=True, verbose_name="Concepto tarifario"
    )
    source_quotation_line = models.ForeignKey(
        "QuotationLine", on_delete=models.SET_NULL, related_name="invoice_lines",
        null=True, blank=True, verbose_name="Línea de cotización de origen"
    )
    description = models.CharField(max_length=500, verbose_name="Concepto")
    quantity = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal("1.00"))
    unit_price = models.DecimalField(max_digits=12, decimal_places=2)
    discount_pct = models.DecimalField(
        max_digits=5, decimal_places=2, default=Decimal("0.00"),
        verbose_name="Descuento %"
    )
    line_total = models.DecimalField(max_digits=14, decimal_places=2)

    class Meta:
        db_table = "invoice_line"
        ordering = ["created_at"]

    def save(self, *args, **kwargs):
        discount = self.quantity * self.unit_price * self.discount_pct / 100
        self.line_total = (self.quantity * self.unit_price - discount).quantize(Decimal("0.01"))
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.description} x{self.quantity} - {self.line_total}"


# ==============================================================================
# (4.1) Notas de Credito
# ==============================================================================
class CreditNote(UUIDModel):
    """Nota de credito vinculada a una factura. La factura original permanece inmutable."""

    class Status(models.TextChoices):
        DRAFT = "DRAFT", "Borrador"
        ISSUED = "ISSUED", "Emitida"
        APPLIED = "APPLIED", "Aplicada"

    invoice = models.ForeignKey(
        Invoice, on_delete=models.PROTECT, related_name="credit_notes"
    )
    credit_note_number = models.CharField(
        max_length=20, unique=True, db_index=True, verbose_name="Nº Nota Crédito"
    )
    date = models.DateField()
    reason = models.TextField(verbose_name="Motivo")
    amount = models.DecimalField(max_digits=14, decimal_places=2)
    status = models.CharField(
        max_length=10, choices=Status.choices, default=Status.DRAFT, db_index=True
    )

    class Meta:
        db_table = "credit_note"
        ordering = ["-date"]

    def __str__(self):
        return f"NC-{self.credit_note_number} -> {self.invoice.invoice_number}"


# ==============================================================================
# (4.7) Contratos
# ==============================================================================
class Contract(UUIDModel):
    """Contrato con cliente, fechas de vigencia, valor y renovacion automatica."""

    class Status(models.TextChoices):
        DRAFT = "DRAFT", "Borrador"
        ACTIVE = "ACTIVE", "Activo"
        EXPIRED = "EXPIRED", "Expirado"
        CANCELLED = "CANCELLED", "Cancelado"
        RENEWED = "RENEWED", "Renovado"

    client = models.ForeignKey(
        Client, on_delete=models.CASCADE, related_name="contracts"
    )
    customer_party = models.ForeignKey("Party", on_delete=models.SET_NULL, null=True, blank=True, related_name="contracts_direct")
    opportunity = models.ForeignKey(
        Opportunity, on_delete=models.SET_NULL, related_name="contracts",
        null=True, blank=True
    )
    contract_number = models.CharField(
        max_length=20, unique=True, db_index=True, verbose_name="Nº Contrato"
    )
    title = models.CharField(max_length=255, verbose_name="Título")
    start_date = models.DateField(verbose_name="Fecha inicio")
    end_date = models.DateField(verbose_name="Fecha fin", db_index=True)
    value = models.DecimalField(max_digits=14, decimal_places=2)
    auto_renew = models.BooleanField(default=False, verbose_name="Renovación automática")
    conditions = models.TextField(blank=True, verbose_name="Condiciones")
    status = models.CharField(
        max_length=10, choices=Status.choices, default=Status.DRAFT, db_index=True
    )

    class Meta:
        db_table = "contract"
        ordering = ["-start_date"]

    def __str__(self):
        return f"{self.contract_number} - {self.title}"


# ==============================================================================
# MODULO DE OPERACIONES - Capacity Planning & Skill Matrix
# ==============================================================================

class Skill(UUIDModel):
    """Competencia tecnica o de dominio."""
    class Category(models.TextChoices):
        TECH = "TECH", "Tecnologia"
        TOOL = "TOOL", "Herramienta"
        LANG = "LANG", "Idioma"

    name = models.CharField(max_length=100, unique=True)
    category = models.CharField(max_length=10, choices=Category.choices, default=Category.TECH, db_index=True)

    class Meta:
        db_table = "skill"
        ordering = ["category", "name"]

    def __str__(self):
        return f"{self.name} ({self.get_category_display()})"


class TeamMember(UUIDModel):
    """Perfil operativo: seniority, skills, capacidad semanal."""
    class Seniority(models.TextChoices):
        JUNIOR = "JUNIOR", "Junior"
        MIDDLE = "MIDDLE", "Middle"
        SENIOR = "SENIOR", "Senior"
        LEAD = "LEAD", "Lead"
        ARCHITECT = "ARCHITECT", "Arquitecto"
        RESPONSABLE = "RESPONSABLE", "Responsable"

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="team_profile"
    )
    seniority = models.CharField(max_length=12, choices=Seniority.choices, default=Seniority.MIDDLE, db_index=True)
    weekly_capacity_hours = models.DecimalField(max_digits=5, decimal_places=2, default=Decimal("40.00"))
    hourly_cost = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal("50.00"))
    skills = models.ManyToManyField('Skill', blank=True, related_name="team_members")
    domain_experience = models.TextField(blank=True)
    max_concurrent_projects = models.IntegerField(default=3)
    is_active = models.BooleanField(default=True, db_index=True)

    class Meta:
        db_table = "team_member"

    def __str__(self):
        return f"{self.user.get_full_name()} ({self.get_seniority_display()})"


class TeamMemberSkillLevel(UUIDModel):
    """Nivel de maestria en una skill."""
    class Level(models.TextChoices):
        BASIC = "BASIC", "Basico"
        INTERMEDIATE = "INTERMEDIATE", "Intermedio"
        ADVANCED = "ADVANCED", "Avanzado"
        EXPERT = "EXPERT", "Experto"

    member = models.ForeignKey(TeamMember, on_delete=models.CASCADE, related_name="skill_levels")
    skill = models.ForeignKey(Skill, on_delete=models.CASCADE, related_name="member_levels")
    level = models.CharField(max_length=15, choices=Level.choices, default=Level.INTERMEDIATE)

    class Meta:
        db_table = "team_member_skill_level"
        unique_together = ("member", "skill")


class Absence(UUIDModel):
    """Ausencias: vacaciones, festivos, bajas."""
    class AbsenceType(models.TextChoices):
        VACATION = "VACATION", "Vacaciones"
        SICK = "SICK", "Baja medica"
        HOLIDAY = "HOLIDAY", "Festivo"
        PERSONAL = "PERSONAL", "Asunto personal"
        TRAINING = "TRAINING", "Formacion"

    class Status(models.TextChoices):
        PENDING = "PENDING", "Pendiente"
        APPROVED = "APPROVED", "Aprobada"
        REJECTED = "REJECTED", "Rechazada"

    member = models.ForeignKey(TeamMember, on_delete=models.CASCADE, related_name="absences")
    absence_type = models.CharField(max_length=10, choices=AbsenceType.choices, db_index=True)
    start_date = models.DateField(db_index=True)
    end_date = models.DateField()
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.PENDING, db_index=True)
    notes = models.TextField(blank=True)

    class Meta:
        db_table = "absence"
        ordering = ["-start_date"]

    @property
    def days(self):
        return (self.end_date - self.start_date).days + 1


class ProjectAssignment(UUIDModel):
    """Asignacion de miembro a proyecto con % dedicacion y tecnologias."""
    member = models.ForeignKey(TeamMember, on_delete=models.CASCADE, related_name="assignments")
    project = models.ForeignKey('Project', on_delete=models.CASCADE, related_name="assignments")
    role_in_project = models.CharField(max_length=100)
    allocation_pct = models.IntegerField(default=100, help_text="% de la capacidad semanal")
    start_date = models.DateField()
    end_date = models.DateField(null=True, blank=True)
    is_billable = models.BooleanField(default=True)
    estimated_hours = models.DecimalField(max_digits=8, decimal_places=2, null=True, blank=True)
    technologies = models.ManyToManyField(
        'Skill', blank=True, related_name="project_assignments",
        verbose_name="Tecnologías en el proyecto",
        help_text="Tecnologías que utiliza el recurso en este proyecto (para ML de staffing)"
    )
    notes = models.TextField(blank=True)

    class Meta:
        db_table = "project_assignment"
        ordering = ["-start_date"]

    def __str__(self):
        return f"{self.member} -> {self.project.name} ({self.allocation_pct}%)"


# ==============================================================================
# Comunicación de Facturación (Comunicar a Eugenia)
# ==============================================================================
class BillingCommunication(UUIDModel):
    """
    Registro mensual de comunicación de facturación por proyecto.
    Permite reportar el % de avance y el importe a facturar cada mes,
    manteniendo un histórico de trazabilidad del flujo de caja.
    """
    project = models.ForeignKey(
        'Project', on_delete=models.CASCADE, related_name="billing_communications",
        verbose_name="Proyecto"
    )
    month = models.DateField(
        verbose_name="Mes",
        help_text="Primer día del mes al que corresponde (ej: 2026-04-01)"
    )
    advance_pct = models.DecimalField(
        max_digits=5, decimal_places=2,
        verbose_name="% de avance del proyecto"
    )
    amount_to_bill = models.DecimalField(
        max_digits=14, decimal_places=2,
        verbose_name="Importe a facturar"
    )
    communicated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT,
        related_name="billing_communications",
        verbose_name="Comunicado por"
    )
    notes = models.TextField(
        blank=True, default="",
        verbose_name="Observaciones"
    )

    class Meta:
        db_table = "billing_communication"
        ordering = ["-month", "-created_at"]
        unique_together = ("project", "month")

    def __str__(self):
        return f"{self.project.name} - {self.month.strftime('%Y-%m')}: {self.amount_to_bill}€ ({self.advance_pct}%)"


# ==============================================================================
# RRHH - Empleados
# ==============================================================================
class Employee(UUIDModel):
    """
    Ficha completa de empleado para el módulo de RRHH.
    Cubre identificación, datos laborales, contratación y seguro de salud.
    Al dar de alta, se puede vincular a un TeamMember para asignarlo a proyectos.
    """

    class Sex(models.TextChoices):
        MALE = "M", "Hombre"
        FEMALE = "F", "Mujer"
        OTHER = "O", "Otro"

    class ContractType(models.TextChoices):
        INDEFINIDO = "INDEFINIDO", "Indefinido"
        PARCIAL = "PARCIAL", "Tiempo parcial"
        TEMPORAL = "TEMPORAL", "Temporal"
        PRACTICAS = "PRACTICAS", "Prácticas"

    class InsurancePayer(models.TextChoices):
        MINDDEN = "MINDDEN", "Mindden"
        TRABAJADOR = "TRABAJADOR", "Trabajador"

    class Status(models.TextChoices):
        ACTIVE = "ACTIVE", "Activo"
        INACTIVE = "INACTIVE", "Baja"

    # --- Identificación ---
    first_name = models.CharField(max_length=100, verbose_name="Nombre")
    last_name = models.CharField(max_length=100, verbose_name="Apellidos")
    dni = models.CharField(max_length=20, unique=True, verbose_name="DNI/NIE")
    sex = models.CharField(max_length=1, choices=Sex.choices, verbose_name="Sexo")
    birth_date = models.DateField(verbose_name="Fecha de nacimiento")
    address = models.TextField(blank=True, default="", verbose_name="Dirección")
    phone = models.CharField(max_length=30, blank=True, default="", verbose_name="Teléfono")

    # --- Contacto ---
    email_mindden = models.EmailField(verbose_name="Email Mindden")
    email_personal = models.EmailField(blank=True, default="", verbose_name="Email personal")

    # --- Laboral ---
    social_security_number = models.CharField(
        max_length=30, blank=True, default="",
        verbose_name="Número Seguridad Social"
    )
    team = models.CharField(
        max_length=100, blank=True, default="",
        verbose_name="Equipo",
        help_text="Equipo o departamento al que está asignado"
    )
    professional_group = models.CharField(
        max_length=100, blank=True, default="",
        verbose_name="Grupo profesional"
    )
    is_freelance = models.BooleanField(
        default=False, verbose_name="Autónomo"
    )

    # --- Contratación ---
    start_date = models.DateField(verbose_name="Fecha de alta")
    end_date = models.DateField(
        null=True, blank=True, verbose_name="Fecha de baja"
    )
    contract_type = models.CharField(
        max_length=12, choices=ContractType.choices,
        default=ContractType.INDEFINIDO, verbose_name="Tipo de contrato"
    )
    is_subsidized = models.BooleanField(
        default=False, verbose_name="Perfil bonificado"
    )
    contract_signed = models.BooleanField(
        default=False, verbose_name="Contrato firmado"
    )
    rgpd_signed = models.BooleanField(
        default=False, verbose_name="RGPD firmado"
    )

    # --- Seguro de salud (condicional) ---
    has_health_insurance = models.BooleanField(
        default=False, verbose_name="Seguro de salud"
    )
    insurance_insured_count = models.IntegerField(
        null=True, blank=True,
        verbose_name="Número de asegurados"
    )
    insurance_payer = models.CharField(
        max_length=12, choices=InsurancePayer.choices,
        blank=True, default="",
        verbose_name="Pagador del seguro"
    )

    # --- Estado ---
    status = models.CharField(
        max_length=10, choices=Status.choices,
        default=Status.ACTIVE, db_index=True,
        verbose_name="Estado"
    )

    # --- Vínculo con TeamMember (opcional) ---
    team_member = models.OneToOneField(
        'TeamMember', on_delete=models.SET_NULL,
        null=True, blank=True, related_name="employee",
        verbose_name="Perfil operativo",
        help_text="Vincula con TeamMember para asignar a proyectos"
    )

    class Meta:
        db_table = "employee"
        ordering = ["last_name", "first_name"]

    def __str__(self):
        return f"{self.first_name} {self.last_name} ({self.dni})"

    @property
    def full_name(self):
        return f"{self.first_name} {self.last_name}"


# ==============================================================================
# EPIC-02 Domain foundation - Party & PartyRole
# ==============================================================================
class PartyRole(UUIDModel):
    """
    PartyRole representa un rol logístico de una parte (ej: shipper, consignee).
    """

    code = models.SlugField(max_length=50, unique=True, db_index=True)
    name = models.CharField(max_length=100)
    description = models.TextField(blank=True, default="")
    is_active = models.BooleanField(default=True, db_index=True)

    class Meta:
        db_table = "party_role"
        ordering = ["code"]

    def __str__(self):
        return f"{self.code} - {self.name}"


class Party(UUIDModel):
    """
    Party es una entidad (empresa/persona) reutilizable en operaciones Freight Forwarder.
    Puede tener múltiples roles (PartyRole) mediante asignaciones.
    PROD-01: Canonical master data con campos legales, taxonomía, validaciones.
    """

    class EntityType(models.TextChoices):
        COMPANY = "COMPANY", "Company"
        PERSON = "PERSON", "Person"

    class BillingProfile(models.TextChoices):
        STANDARD = "STANDARD", "Standard"
        PREPAID = "PREPAID", "Prepaid"
        COLLECT = "COLLECT", "Collect"
        THIRD_PARTY = "THIRD_PARTY", "Third party"
        CONSOLIDATED = "CONSOLIDATED", "Consolidated"

    class RoleTaxonomy(models.TextChoices):
        CUSTOMER = "customer", "Customer"
        SHIPPER = "shipper", "Shipper"
        CONSIGNEE = "consignee", "Consignee"
        AGENT = "agent", "Agent/Forwarder"
        CARRIER = "carrier", "Carrier"
        WAREHOUSE = "warehouse", "Warehouse"
        CUSTOMS_BROKER = "customs_broker", "Customs Broker"
        SUPPLIER = "supplier", "Supplier"
        PORT_AUTHORITY = "port_authority", "Port Authority"
        AIRPORT_AUTHORITY = "airport_authority", "Airport Authority"
        CUSTOMS_AUTHORITY = "customs_authority", "Customs Authority"
        OTHER = "other", "Other"

    class CustomerTier(models.TextChoices):
        GOLD = "GOLD", "Gold"
        REGULAR = "REGULAR", "Regular"
        BRONZE = "BRONZE", "Bronze"

    customer_tier = models.CharField(
        max_length=10, choices=CustomerTier.choices, default=CustomerTier.REGULAR, db_index=True,
        verbose_name="Customer tier",
        help_text="Base margin tier: Gold 15% (-2% si >100 TEU/mes), Regular 12%, Bronze 8%+prepago 50%.",
    )

    parent_party = models.ForeignKey(
        "self", on_delete=models.SET_NULL, related_name="branch_parties",
        null=True, blank=True, verbose_name="Parent party"
    )
    entity_type = models.CharField(
        max_length=20, choices=EntityType.choices, default=EntityType.COMPANY, db_index=True
    )
    name = models.CharField(max_length=255, db_index=True)
    legal_name = models.CharField(max_length=255, blank=True, default="")
    trade_name = models.CharField(max_length=255, blank=True, default="", db_index=True)
    tax_id = models.CharField(max_length=50, blank=True, default="", db_index=True)
    vat_number = models.CharField(max_length=50, blank=True, default="")
    eori = models.CharField(max_length=50, blank=True, default="")
    scac = models.CharField(max_length=20, blank=True, default="")
    iata_code = models.CharField(max_length=20, blank=True, default="")
    website = models.URLField(blank=True, default="")
    phone = models.CharField(max_length=30, blank=True, default="")
    email = models.EmailField(blank=True, default="", db_index=True)
    country = models.CharField(max_length=2, blank=True, default="", db_index=True)
    state_province = models.CharField(max_length=255, blank=True, default="")
    city = models.CharField(max_length=255, blank=True, default="")
    postal_code = models.CharField(max_length=20, blank=True, default="")
    address = models.TextField(blank=True, default="")
    billing_profile = models.CharField(
        max_length=20, choices=BillingProfile.choices, default=BillingProfile.STANDARD, db_index=True
    )
    is_branch = models.BooleanField(default=False, db_index=True)
    notes = models.TextField(blank=True, default="")
    is_active = models.BooleanField(default=True, db_index=True)
    role_taxonomy = models.CharField(
        max_length=20, choices=RoleTaxonomy.choices, default=RoleTaxonomy.OTHER,
        db_index=True, verbose_name="Operational role category"
    )

    roles = models.ManyToManyField(
        PartyRole,
        through="PartyRoleAssignment",
        related_name="parties",
        blank=True,
    )

    class Meta:
        db_table = "party"
        ordering = ["name"]
        indexes = [
            models.Index(fields=["is_active", "name"], name="party_active_name_idx"),
            models.Index(fields=["is_active", "is_branch"], name="party_active_branch_idx"),
            models.Index(fields=["parent_party", "name"], name="party_parent_name_idx"),
            models.Index(fields=["country", "city"], name="party_country_city_idx"),
            models.Index(fields=["billing_profile", "is_active"], name="party_billing_active_idx"),
            models.Index(fields=["role_taxonomy", "is_active"], name="party_role_tax_active_idx"),
        ]
        constraints = [
            models.UniqueConstraint(
                fields=["tax_id", "country"],
                condition=models.Q(tax_id__isnull=False) & models.Q(tax_id__gt=""),
                name="party_tax_id_country_unique"
            ),
        ]

    def clean(self):
        """Validar reglas de negocio: parent único, tax_id único por país."""
        from django.core.exceptions import ValidationError

        # Regla: single-parent (una rama solo puede tener un padre)
        if self.parent_party and self.parent_party.parent_party:
            raise ValidationError("Branch parties cannot be parents of other branches (single-parent rule)")

        # Regla: no circular references
        if self.parent_party and self.parent_party.id == self.id:
            raise ValidationError("A party cannot be its own parent")

    def get_family(self):
        """Retorna root parent y todas las ramas."""
        root = self.parent_party or self
        family = [root]
        family.extend(root.branch_parties.all())
        return family

    def __str__(self):
        return self.name


class PartyContact(UUIDModel):
    class ContactScope(models.TextChoices):
        PARENT_ONLY = "parent_only", "Parent only"
        BRANCH_ONLY = "branch_only", "Branch only"
        SHARED = "shared", "Shared within family"

    party = models.ForeignKey(Party, on_delete=models.CASCADE, related_name="contacts")
    name = models.CharField(max_length=255)
    contact_scope = models.CharField(
        max_length=20, choices=ContactScope.choices, default=ContactScope.PARENT_ONLY,
        db_index=True, verbose_name="Contact assignment scope"
    )

    class Position(models.TextChoices):
        IMPORT = "IMPORT", "Import"
        EXPORT = "EXPORT", "Export"
        DOCUMENTATION = "DOCUMENTATION", "Documentation"
        PRICING = "PRICING", "Pricing"
        COMMERCIAL = "COMMERCIAL", "Commercial"
        MANAGEMENT = "MANAGEMENT", "Management"
        DIRECTOR = "DIRECTOR", "Director / CEO"
        MARKETING = "MARKETING", "Marketing"
        IT = "IT", "IT"
        OPERATIONS = "OPERATIONS", "Operations"
        CUSTOMER_SERVICE = "CUSTOMER_SERVICE", "Customer service"
        FINANCE = "FINANCE", "Finance"
        CUSTOMS = "CUSTOMS", "Customs"
        LEGAL = "LEGAL", "Legal"
        PURCHASING = "PURCHASING", "Purchasing"
        SALES = "SALES", "Sales"
        QUALITY = "QUALITY", "Quality"
        LOGISTICS = "LOGISTICS", "Logistics"
        WAREHOUSE = "WAREHOUSE", "Warehouse"
        TRACKING = "TRACKING", "Tracking / Tracing"

    position = models.CharField(
        max_length=255,
        blank=True,
        default="",
        choices=Position.choices,
    )
    shared_parties = models.ManyToManyField(
        Party,
        blank=True,
        related_name="shared_contacts",
    )
    email = models.EmailField(blank=True, default="", db_index=True)
    phone = models.CharField(max_length=30, blank=True, default="")
    mobile = models.CharField(max_length=30, blank=True, default="")
    address = models.TextField(blank=True, default="")
    notes = models.TextField(blank=True, default="")
    is_primary = models.BooleanField(default=False, db_index=True)

    class Meta:
        db_table = "party_contact"
        ordering = ["-is_primary", "name"]
        indexes = [
            models.Index(fields=["party", "name"], name="party_contact_party_name_idx"),
            models.Index(fields=["party", "is_primary"], name="party_ct_p_primary_idx"),
            models.Index(fields=["position", "name"], name="party_contact_pos_name_idx"),
        ]
        constraints = [
            # Un email no puede repetirse dentro de la misma empresa
            models.UniqueConstraint(
                fields=["party", "email"],
                condition=models.Q(email__gt=""),
                name="party_contact_party_email_unique",
            ),
        ]

    def __str__(self):
        return f"{self.name} ({self.party.name})"

    def family_root(self):
        return self.party.parent_party or self.party


class PartyRoleAssignment(UUIDModel):
    party = models.ForeignKey(Party, on_delete=models.CASCADE, related_name="role_assignments")
    role = models.ForeignKey(PartyRole, on_delete=models.PROTECT, related_name="party_assignments")

    class Meta:
        db_table = "party_role_assignment"
        unique_together = ("party", "role")
        ordering = ["created_at"]

    def __str__(self):
        return f"{self.party.name} - {self.role.code}"

# ==============================================================================
# EPIC-02 Master Data - Port, Location, Route
# ==============================================================================


class Location(UUIDModel):
    """
    # Location
    Multimodal operational place master: ports, airports, terminals, CFS, depots, hubs and delivery points.
    """
    class Mode(models.TextChoices):
        SEA = "SEA", "Sea"
        AIR = "AIR", "Air"
        ROAD = "ROAD", "Road"
        RAIL = "RAIL", "Rail"
        CABOTAGE = "CABOTAGE", "Cabotage"
        MULTIMODAL = "MULTIMODAL", "Multimodal"

    class LocationType(models.TextChoices):
        PORT = "PORT", "Port"
        AIRPORT = "AIRPORT", "Airport"
        SEAPORT_TERMINAL = "SEAPORT_TERMINAL", "Sea Port Terminal"
        AIR_CARGO_TERMINAL = "AIR_CARGO_TERMINAL", "Air Cargo Terminal"
        CFS = "CFS", "CFS / Consolidation Center"
        WAREHOUSE = "WAREHOUSE", "Warehouse"
        DEPOT = "DEPOT", "Depot"
        YARD = "YARD", "Container Yard"
        ROAD_HUB = "ROAD_HUB", "Road Hub"
        RAIL_TERMINAL = "RAIL_TERMINAL", "Rail Terminal"
        DRY_PORT = "DRY_PORT", "Dry Port"
        BORDER_CROSSING = "BORDER_CROSSING", "Border Crossing"
        CUSTOMS_OFFICE = "CUSTOMS_OFFICE", "Customs Office"
        PICKUP_POINT = "PICKUP_POINT", "Pickup Point"
        DELIVERY_POINT = "DELIVERY_POINT", "Delivery Point"
        DISTRIBUTION_CENTER = "DISTRIBUTION_CENTER", "Distribution Center"
        INLAND = "INLAND", "Inland"
        FERRY_TERMINAL = "FERRY_TERMINAL", "Ferry Terminal / Ro-Ro"
        INTERMODAL_HUB = "INTERMODAL_HUB", "Intermodal Hub"
        BARGE_TERMINAL = "BARGE_TERMINAL", "Barge / Inland Waterway Terminal"
        OTHER = "OTHER", "Other"

    name = models.CharField(max_length=255, db_index=True, verbose_name="Name")
    mode = models.CharField(max_length=20, choices=Mode.choices, default=Mode.MULTIMODAL, db_index=True, verbose_name="Mode")
    parent_location = models.ForeignKey(
        "self",
        on_delete=models.PROTECT,
        related_name="child_locations",
        null=True,
        blank=True,
        verbose_name="Parent Location",
    )
    operator_party = models.ForeignKey(
        "Party",
        on_delete=models.PROTECT,
        related_name="operated_locations",
        null=True,
        blank=True,
        verbose_name="Operator Party",
    )
    operator_name = models.CharField(max_length=255, blank=True, default="", verbose_name="Operator Name")
    contact_name = models.CharField(max_length=255, blank=True, default="", verbose_name="Contact Name")
    contact_email = models.EmailField(blank=True, default="", verbose_name="Contact Email")
    contact_phone = models.CharField(max_length=100, blank=True, default="", verbose_name="Contact Phone")
    website = models.URLField(blank=True, default="", verbose_name="Website")
    country = models.CharField(max_length=2, db_index=True, verbose_name="Country (ISO)")
    state_province = models.CharField(max_length=100, blank=True, default="", db_index=True, verbose_name="State / Province")
    city = models.CharField(max_length=255, db_index=True, verbose_name="City")
    coordinates = models.CharField(max_length=32, blank=True, default="", db_index=True, verbose_name="Coordinates")
    postal_code = models.CharField(max_length=20, blank=True, default="", verbose_name="Postal Code")
    address = models.TextField(blank=True, default="", verbose_name="Address")
    unlocode = models.CharField(max_length=5, blank=True, default="", db_index=True, verbose_name="UN/LOCODE")
    iata_code = models.CharField(max_length=3, blank=True, default="", db_index=True, verbose_name="IATA Code")
    scac_code = models.CharField(max_length=4, blank=True, default="", db_index=True, verbose_name="SCAC Code")
    terminal_code = models.CharField(max_length=50, blank=True, default="", db_index=True, verbose_name="Terminal Code")
    location_type = models.CharField(
        max_length=20, choices=LocationType.choices, default=LocationType.OTHER, db_index=True, verbose_name="Location Type"
    )
    is_active = models.BooleanField(default=True, db_index=True, verbose_name="Is Active")
    notes = models.TextField(blank=True, default="", verbose_name="Notes")

    class Meta:
        db_table = "location"
        ordering = ["name"]
        indexes = [
            models.Index(fields=["is_active", "name"], name="location_active_name_idx"),
            models.Index(fields=["mode", "location_type"], name="location_mode_type_idx"),
            models.Index(fields=["country", "city"], name="location_country_city_idx"),
            models.Index(fields=["parent_location", "name"], name="location_parent_name_idx"),
            models.Index(fields=["unlocode", "terminal_code"], name="location_codes_idx"),
            models.Index(fields=["is_active", "location_type", "country"], name="location_type_country_idx"),
        ]
        constraints = [
            # Dos ubicaciones del mismo tipo no pueden compartir UNLOCODE (ej: dos PORT ESVLC)
            models.UniqueConstraint(
                fields=["unlocode", "location_type"],
                condition=models.Q(unlocode__gt=""),
                name="location_unlocode_type_unique",
            ),
        ]

    def clean(self):
        """Validar reglas: puertos/aeropuertos deben tener UN/LOCODE, terminals con parent."""
        from django.core.exceptions import ValidationError

        # PROD-0113: Port/Airport debe tener UN/LOCODE
        requires_locode = [self.LocationType.PORT, self.LocationType.AIRPORT, self.LocationType.DRY_PORT]
        if self.location_type in requires_locode:
            has_locode = bool(self.unlocode or (self.parent_location and self.parent_location.unlocode))
            if not has_locode:
                raise ValidationError(f"Location type {self.get_location_type_display()} requires UN/LOCODE or parent with UN/LOCODE")

        # PROD-0114: Terminal no puede ser parent de otro terminal
        if self.parent_location and self.location_type in ["SEAPORT_TERMINAL", "AIR_CARGO_TERMINAL", "RAIL_TERMINAL"]:
            if self.parent_location.location_type in ["SEAPORT_TERMINAL", "AIR_CARGO_TERMINAL", "RAIL_TERMINAL"]:
                raise ValidationError("Terminal cannot have another terminal as parent")

    def normalize_unlocode(self):
        """PROD-0111: Normalizar UN/LOCODE a formato estándar."""
        if self.unlocode:
            self.unlocode = self.unlocode.upper()[:5]

    def save(self, *args, **kwargs):
        self.normalize_unlocode()
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name


class Route(UUIDModel):
    """
    # Route (TradeLane)
    Commercial/operational lane. PROD-02: Route & Schedule Network.
    """
    class Mode(models.TextChoices):
        SEA = "SEA", "Sea"
        AIR = "AIR", "Air"
        ROAD = "ROAD", "Road"
        RAIL = "RAIL", "Rail"
        CABOTAGE = "CABOTAGE", "Cabotage / Short sea"
        MULTIMODAL = "MULTIMODAL", "Multimodal"

    class Direction(models.TextChoices):
        EXPORT = "EXPORT", "Export"
        IMPORT = "IMPORT", "Import"
        CROSS_TRADE = "CROSS_TRADE", "Cross Trade"

    class Transport(models.TextChoices):
        FCL = "FCL", "FCL"
        LCL = "LCL", "LCL"
        AIR_PALLET = "AIR_PALLET", "Air pallet"
        AIR_CARGO = "AIR_CARGO", "Air cargo"
        ROAD_FTL = "ROAD_FTL", "Road FTL"
        ROAD_LTL = "ROAD_LTL", "Road LTL"
        RAIL_CONTAINER = "RAIL_CONTAINER", "Rail container"
        RAIL_BULK = "RAIL_BULK", "Rail bulk"
        CABOTAGE_FERRY = "CABOTAGE_FERRY", "Cabotage ferry"
        PROJECT = "PROJECT", "Project cargo"

    class ServiceScope(models.TextChoices):
        DOOR_DOOR = "door_door", "Door to door"
        DOOR_PORT = "door_port", "Door to port"
        PORT_PORT = "port_port", "Port to port"
        PORT_DOOR = "port_door", "Port to door"

    origin_location = models.ForeignKey(
        'Location', on_delete=models.PROTECT, related_name="routes_origin", null=True, blank=True, verbose_name="Origin Location",
    )
    destination_location = models.ForeignKey(
        'Location', on_delete=models.PROTECT, related_name="routes_destination", null=True, blank=True, verbose_name="Destination Location",
    )
    origin_country = models.CharField(max_length=2, db_index=True, verbose_name="Origin Country (ISO)")
    destination_country = models.CharField(max_length=2, db_index=True, verbose_name="Destination Country (ISO)")
    mode = models.CharField(
        max_length=10, choices=Mode.choices, default=Mode.SEA, db_index=True, verbose_name="Mode"
    )
    operation_direction = models.CharField(
        max_length=15, choices=Direction.choices, default=Direction.EXPORT, db_index=True, verbose_name="Direction"
    )
    transport = models.CharField(max_length=30, choices=Transport.choices, default=Transport.FCL, db_index=True, verbose_name="Transport")
    service_scope = models.CharField(
        max_length=20, choices=ServiceScope.choices, default=ServiceScope.PORT_PORT,
        db_index=True, verbose_name="Service scope"
    )
    notes = models.TextField(blank=True, default="", verbose_name="Notes")
    restrictions = models.TextField(blank=True, default="", verbose_name="Operational restrictions")
    is_active = models.BooleanField(default=True, db_index=True, verbose_name="Is Active")
    preferred_correspondent = models.ForeignKey(
        'Party', on_delete=models.SET_NULL, related_name="routes_as_correspondent",
        null=True, blank=True, verbose_name="Preferred correspondent",
    )

    # Tipos de location válidos por modo
    _MODE_LOCATION_TYPES = {
        "SEA": {"PORT", "SEAPORT_TERMINAL", "DRY_PORT", "FERRY_TERMINAL", "BARGE_TERMINAL"},
        "AIR": {"AIRPORT", "AIR_CARGO_TERMINAL"},
        "RAIL": {"RAIL_TERMINAL", "DRY_PORT", "INTERMODAL_HUB"},
        "ROAD": {"ROAD_HUB", "WAREHOUSE", "DEPOT", "PICKUP_POINT", "DELIVERY_POINT",
                 "DISTRIBUTION_CENTER", "INTERMODAL_HUB", "BORDER_CROSSING"},
        "CABOTAGE": {"PORT", "SEAPORT_TERMINAL", "FERRY_TERMINAL"},
        "MULTIMODAL": None,  # sin restricción — acepta cualquier tipo
    }

    def save(self, *args, **kwargs):
        # Auto-popula países desde las locations para no depender de entrada manual
        if self.origin_location_id and not self.origin_country:
            self.origin_country = self.origin_location.country
        if self.destination_location_id and not self.destination_country:
            self.destination_country = self.destination_location.country
        super().save(*args, **kwargs)

    def clean(self):
        from django.core.exceptions import ValidationError
        if not (self.origin_location and self.destination_location):
            return
        allowed = self._MODE_LOCATION_TYPES.get(self.mode)
        if allowed is None:
            return  # MULTIMODAL no restringe
        for label, loc in [("origin", self.origin_location), ("destination", self.destination_location)]:
            if loc.location_type not in allowed:
                raise ValidationError(
                    f"{label.capitalize()} location type '{loc.get_location_type_display()}' "
                    f"is not valid for {self.get_mode_display()} mode. "
                    f"Expected one of: {', '.join(sorted(allowed))}."
                )

    class Meta:
        db_table = "route"
        ordering = ["origin_country", "destination_country", "mode"]
        indexes = [
            models.Index(
                fields=["origin_location", "destination_location", "mode", "is_active"],
                name="route_lane_lookup_idx",
            ),
            models.Index(
                fields=["mode", "operation_direction", "is_active"],
                name="route_mode_dir_idx",
            ),
        ]
        constraints = [
            # Mismo corredor (origen+destino+modo+transporte+dirección) no puede duplicarse
            models.UniqueConstraint(
                fields=["origin_location", "destination_location", "mode", "transport", "operation_direction"],
                condition=models.Q(origin_location__isnull=False) & models.Q(destination_location__isnull=False),
                name="route_lane_unique",
            ),
        ]

    def __str__(self):
        return f"{self.origin_location} → {self.destination_location} ({self.mode})"


class Schedule(UUIDModel):
    """Carrier call / offer over a pre-existing route."""

    class Status(models.TextChoices):
        DRAFT = "draft", "Draft"
        PUBLISHED = "published", "Published"
        ACTIVE = "active", "Active"
        CLOSED = "closed", "Closed"
        CANCELLED = "cancelled", "Cancelled"
        EXPIRED = "expired", "Expired"

    class TransportUnit(models.TextChoices):
        VESSEL = "VESSEL", "Vessel"
        FLIGHT = "FLIGHT", "Flight"
        TRAIN = "TRAIN", "Train"
        TRUCK = "TRUCK", "Truck"
        FERRY = "FERRY", "Ferry"
        BARGE = "BARGE", "Barge"
        MULTIMODAL = "MULTIMODAL", "Multimodal (multiple legs)"

    schedule_number = models.CharField(max_length=50, unique=True, db_index=True, verbose_name="Schedule number")
    parent_schedule = models.ForeignKey(
        "self", on_delete=models.CASCADE, related_name="legs",
        null=True, blank=True, verbose_name="Parent schedule (multimodal leg)",
    )
    route = models.ForeignKey(
        Route, on_delete=models.PROTECT, related_name="schedules", verbose_name="Route"
    )
    carrier = models.ForeignKey(
        "Party", on_delete=models.PROTECT, related_name="schedules_carried", verbose_name="Carrier"
    )
    status = models.CharField(
        max_length=20, choices=Status.choices, default=Status.DRAFT, db_index=True, verbose_name="Status"
    )
    transport_unit = models.CharField(
        max_length=20, choices=TransportUnit.choices, verbose_name="Transport unit"
    )
    service_name = models.CharField(max_length=255, blank=True, default="", verbose_name="Service name")
    voyage = models.CharField(max_length=100, blank=True, default="", verbose_name="Voyage / service")
    etd = models.DateField(null=True, blank=True, db_index=True, verbose_name="ETD")
    eta = models.DateField(null=True, blank=True, db_index=True, verbose_name="ETA")
    closing_date = models.DateField(null=True, blank=True, db_index=True, verbose_name="Closing date")
    transit_time_days = models.PositiveIntegerField(null=True, blank=True, verbose_name="Transit time (days)")
    dangerous_goods_allowed = models.BooleanField(default=False, verbose_name="Dangerous goods allowed")
    capacity_notes = models.TextField(blank=True, default="", verbose_name="Capacity and cut-off notes")
    import_source = models.CharField(
        max_length=50, blank=True, default="", verbose_name="Import source", help_text="Source system for schedule data"
    )
    notes = models.TextField(blank=True, default="", verbose_name="Notes")

    class Meta:
        db_table = "schedule"
        ordering = ["etd", "route"]
        indexes = [
            # Consulta más frecuente: schedules de una ruta, por estado y fecha
            models.Index(fields=["route", "status", "etd"], name="sch_route_status_etd_idx"),
            models.Index(fields=["carrier", "status", "etd"], name="sch_carrier_status_etd_idx"),
            models.Index(fields=["status", "etd"], name="sch_status_etd_idx"),
            models.Index(fields=["status", "closing_date"], name="sch_status_closing_idx"),
        ]
        constraints = [
            models.UniqueConstraint(
                fields=["carrier", "route", "voyage", "etd"],
                name="schedule_voyage_uniqueness",
                condition=models.Q(voyage__isnull=False) & models.Q(voyage__gt="")
            ),
        ]

    def __str__(self):
        return f"{self.schedule_number} - {self.route} - {self.carrier}"

    def save(self, *args, **kwargs):
        if not self.schedule_number:
            stamp = timezone.now().strftime("%Y%m%d")
            route_code = "GEN"
            if self.route_id and self.route:
                origin_code = self.route.origin_location.unlocode if self.route.origin_location and self.route.origin_location.unlocode else (self.route.origin_location.terminal_code if self.route.origin_location else "ORI")
                destination_code = self.route.destination_location.unlocode if self.route.destination_location and self.route.destination_location.unlocode else (self.route.destination_location.terminal_code if self.route.destination_location else "DES")
                route_code = f"{origin_code[:3]}{destination_code[:3]}"
            base = f"SCH-{route_code}-{stamp}"
            candidate = base
            suffix = 1
            while type(self).objects.filter(schedule_number=candidate).exclude(pk=self.pk).exists():
                suffix += 1
                candidate = f"{base}-{suffix}"
            self.schedule_number = candidate
        super().save(*args, **kwargs)

    def clean(self):
        super().clean()
        if self.etd and self.closing_date and self.closing_date > self.etd:
            raise ValidationError({"closing_date": "Closing date cannot be after ETD."})
        if self.etd and self.eta and self.eta < self.etd:
            raise ValidationError({"eta": "ETA cannot be earlier than ETD."})
        if self.parent_schedule_id and self.parent_schedule_id == self.pk:
            raise ValidationError({"parent_schedule": "A schedule cannot be its own parent."})
        # Validación de rol de carrier — solo si tiene roles asignados (no bloquea carriers sin roles)
        if self.carrier_id and self.route_id:
            carrier_roles = set(self.carrier.roles.values_list("code", flat=True))
            if carrier_roles:  # solo valida si el carrier tiene roles definidos
                mode = self.route.mode if self.route else None
                allowed_roles = {
                    "SEA": {"ocean_carrier", "shipping_company", "feeder", "carrier", "nvocc"},
                    "AIR": {"air_cargo_carrier", "airline", "carrier"},
                    "RAIL": {"rail_operator", "carrier"},
                    "ROAD": {"road_carrier", "trucker", "carrier"},
                    "CABOTAGE": {"ocean_carrier", "shipping_company", "carrier", "ferry_operator"},
                    "MULTIMODAL": {"carrier", "freight_forwarder", "nvocc", "ocean_carrier"},
                }
                if mode in allowed_roles and not carrier_roles.intersection(allowed_roles[mode]):
                    raise ValidationError({"carrier": f"Carrier must match the selected route mode ({mode})."})


class CorrespondentAgreement(UUIDModel):
    """
    Acuerdo comercial con un agente corresponsal (FF de confianza en origen/destino).
    Resuelve por especificidad: route > location > country > region > global.
    """

    class Scope(models.TextChoices):
        ROUTE    = "route",    "Ruta específica"
        LOCATION = "location", "Ubicación (UNLOCODE)"
        COUNTRY  = "country",  "País"
        REGION   = "region",   "Región / zona"
        GLOBAL   = "global",   "Global"

    class Direction(models.TextChoices):
        EXPORT      = "EXPORT",      "Export"
        IMPORT      = "IMPORT",      "Import"
        CROSS_TRADE = "CROSS_TRADE", "Cross trade"
        BOTH        = "BOTH",        "Both directions"

    correspondent = models.ForeignKey(
        "Party", on_delete=models.PROTECT,
        related_name="correspondent_agreements",
        verbose_name="Corresponsal",
        limit_choices_to={"role_taxonomy__in": ["agent", "customs_broker"]},
    )
    direction = models.CharField(
        max_length=15, choices=Direction.choices, default=Direction.EXPORT,
        db_index=True, verbose_name="Dirección operativa",
    )
    mode = models.CharField(
        max_length=15, choices=Route.Mode.choices, blank=True, default="",
        db_index=True, verbose_name="Modo (vacío = todos)",
    )
    scope = models.CharField(
        max_length=15, choices=Scope.choices, default=Scope.COUNTRY,
        db_index=True, verbose_name="Ámbito",
    )
    # Solo uno activo según scope
    route = models.ForeignKey(
        Route, on_delete=models.PROTECT, null=True, blank=True,
        related_name="correspondent_agreements", verbose_name="Ruta",
    )
    location = models.ForeignKey(
        Location, on_delete=models.PROTECT, null=True, blank=True,
        related_name="correspondent_agreements", verbose_name="Ubicación",
    )
    country = models.CharField(max_length=2, blank=True, default="", db_index=True, verbose_name="País (ISO)")
    region  = models.CharField(max_length=50, blank=True, default="", db_index=True,
                               verbose_name="Región", help_text="Ej: ASEAN, MENA, EU, LATAM, GCC")
    # Prioridad: menor número = más específico (route=1, location=5, country=10, region=20, global=50)
    priority     = models.PositiveSmallIntegerField(default=10, db_index=True, verbose_name="Prioridad")
    valid_from   = models.DateField(null=True, blank=True, verbose_name="Válido desde")
    valid_to     = models.DateField(null=True, blank=True, verbose_name="Válido hasta")
    contract_ref = models.CharField(max_length=100, blank=True, default="", verbose_name="Ref. contrato")
    is_active    = models.BooleanField(default=True, db_index=True, verbose_name="Activo")
    notes        = models.TextField(blank=True, default="", verbose_name="Notas")

    class Meta:
        db_table = "correspondent_agreement"
        ordering = ["priority", "direction", "country"]
        indexes = [
            models.Index(fields=["country", "mode", "direction", "is_active"], name="ca_country_mode_dir_idx"),
            models.Index(fields=["priority", "is_active"], name="ca_priority_idx"),
        ]

    def __str__(self):
        scope_val = self.route or self.location or self.country or self.region or "global"
        return f"{self.correspondent} | {self.get_direction_display()} | {scope_val}"

    def clean(self):
        from django.core.exceptions import ValidationError
        scope_fields = {
            self.Scope.ROUTE:    self.route,
            self.Scope.LOCATION: self.location,
            self.Scope.COUNTRY:  self.country,
            self.Scope.REGION:   self.region,
            self.Scope.GLOBAL:   True,
        }
        if not scope_fields.get(self.scope):
            raise ValidationError(
                {self.scope: f"Scope '{self.scope}' requires the corresponding field to be filled."}
            )
        if self.valid_from and self.valid_to and self.valid_to < self.valid_from:
            raise ValidationError({"valid_to": "valid_to cannot be before valid_from."})

    @classmethod
    def resolve(cls, *, direction, country="", mode="", location=None, route=None, today=None):
        """
        Devuelve el acuerdo vigente de mayor especificidad para los parámetros dados.
        Busca en orden: route → location → country → region → global.
        """
        from django.utils import timezone as tz
        today = today or tz.now().date()

        qs = cls.objects.filter(
            is_active=True,
            direction__in=[direction, cls.Direction.BOTH],
        ).filter(
            models.Q(valid_from__isnull=True) | models.Q(valid_from__lte=today)
        ).filter(
            models.Q(valid_to__isnull=True) | models.Q(valid_to__gte=today)
        )
        if mode:
            qs = qs.filter(models.Q(mode="") | models.Q(mode=mode))

        if route:
            match = qs.filter(scope=cls.Scope.ROUTE, route=route).order_by("priority").first()
            if match:
                return match
        if location:
            match = qs.filter(scope=cls.Scope.LOCATION, location=location).order_by("priority").first()
            if match:
                return match
        if country:
            match = qs.filter(scope=cls.Scope.COUNTRY, country=country).order_by("priority").first()
            if match:
                return match
        # region: buscamos si algún acuerdo de región cubre el country
        match = qs.filter(scope=cls.Scope.REGION).order_by("priority").first()
        if match:
            return match
        return qs.filter(scope=cls.Scope.GLOBAL).order_by("priority").first()


class WarehouseReception(UUIDModel):
    """Warehouse reception / CR separate from booking and cargo declaration."""

    booking = models.ForeignKey(
        Booking, on_delete=models.PROTECT, related_name="warehouse_receptions", verbose_name="Booking"
    )
    warehouse_party = models.ForeignKey(
        "Party", on_delete=models.PROTECT, related_name="warehouse_receptions",
        verbose_name="Warehouse party",
        limit_choices_to={"roles__code__in": ["warehouse", "consolidator"]},
    )
    warehouse_location = models.ForeignKey(
        "Location", on_delete=models.PROTECT, related_name="warehouse_receptions",
        null=True, blank=True, verbose_name="Warehouse location"
    )
    receipt_number = models.CharField(max_length=100, blank=True, default="", db_index=True, verbose_name="Receipt number")
    received_at = models.DateTimeField(null=True, blank=True, db_index=True, verbose_name="Received at")
    package_count = models.PositiveIntegerField(default=0, verbose_name="Package count")
    pallet_type = models.CharField(max_length=100, blank=True, default="", verbose_name="Pallet / package type")
    length = models.DecimalField(max_digits=10, decimal_places=3, null=True, blank=True, verbose_name="Length")
    width = models.DecimalField(max_digits=10, decimal_places=3, null=True, blank=True, verbose_name="Width")
    height = models.DecimalField(max_digits=10, decimal_places=3, null=True, blank=True, verbose_name="Height")
    volume = models.DecimalField(max_digits=12, decimal_places=3, default=Decimal("0.000"), verbose_name="Volume")
    gross_weight = models.DecimalField(max_digits=12, decimal_places=3, default=Decimal("0.000"), verbose_name="Gross weight")
    verified_weight = models.DecimalField(max_digits=12, decimal_places=3, null=True, blank=True, verbose_name="Verified weight")
    declared_vs_received_notes = models.TextField(blank=True, default="", verbose_name="Declared vs received notes")
    discrepancy_notes = models.TextField(blank=True, default="", verbose_name="Discrepancy notes")
    large_bundle = models.BooleanField(default=False, verbose_name="Large bundle")
    packing_ok = models.BooleanField(default=True, verbose_name="Packing OK")
    notes = models.TextField(blank=True, default="", verbose_name="Notes")

    class Meta:
        db_table = "warehouse_reception"
        ordering = ["-received_at", "-created_at"]

    def __str__(self):
        return f"{self.booking.booking_number} - {self.receipt_number or self.id}"

    def clean(self):
        super().clean()
        if self.verified_weight is not None and self.verified_weight < 0:
            raise ValidationError({"verified_weight": "Verified weight must be non-negative."})
        if self.volume < 0 or self.gross_weight < 0:
            raise ValidationError({"volume": "Measures must be non-negative."})


class File(UUIDModel):
    """Operational file / expediente wrapping bookings, shipments and documents."""

    class Status(models.TextChoices):
        OPEN = "open", "Open"
        IN_PROGRESS = "in_progress", "In progress"
        AWAITING_DOCS = "awaiting_docs", "Awaiting docs"
        CLOSED = "closed", "Closed"
        ARCHIVED = "archived", "Archived"

    file_number = models.CharField(max_length=50, unique=True, db_index=True, verbose_name="File number")
    customer_party = models.ForeignKey(
        "Party", on_delete=models.PROTECT, related_name="files",
        verbose_name="Customer party",
    )
    agent_party = models.ForeignKey(
        "Party", on_delete=models.PROTECT, related_name="agent_files",
        null=True, blank=True, verbose_name="Agent party",
        limit_choices_to={"roles__code": "freight_forwarder"},
    )
    route = models.ForeignKey(
        "Route", on_delete=models.PROTECT, related_name="files",
        null=True, blank=True, verbose_name="Route",
    )
    operation_direction = models.CharField(
        max_length=15, choices=Route.Direction.choices, default=Route.Direction.EXPORT, db_index=True, verbose_name="Direction"
    )
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.OPEN, db_index=True, verbose_name="Status")
    title = models.CharField(max_length=255, blank=True, default="", verbose_name="Title")
    notes = models.TextField(blank=True, default="", verbose_name="Notes")
    branch = models.ForeignKey(
        "Branch", on_delete=models.SET_NULL, related_name="files",
        null=True, blank=True, verbose_name="Sucursal"
    )

    class Meta:
        db_table = "file_case"
        ordering = ["-created_at"]

    def __str__(self):
        return self.file_number

    def save(self, *args, **kwargs):
        if not self.file_number:
            stamp = timezone.now().strftime("%Y%m%d")
            base = f"FIL-{stamp}"
            candidate = base
            suffix = 1
            while type(self).objects.filter(file_number=candidate).exclude(pk=self.pk).exists():
                suffix += 1
                candidate = f"{base}-{suffix}"
            self.file_number = candidate
        super().save(*args, **kwargs)


class Tariff(UUIDModel):
    """Commercial tariff for a single route and carrier within a validity period."""

    class Status(models.TextChoices):
        DRAFT = "draft", "Draft"
        ACTIVE = "active", "Active"
        INACTIVE = "inactive", "Inactive"
        EXPIRED = "expired", "Expired"

    class ScopeMode(models.TextChoices):
        GENERAL = "general", "General"
        PARENT_ONLY = "parent_only", "Parent only"
        SELECTED_BRANCHES = "selected_branches", "Selected branches"

    tariff_number = models.CharField(max_length=50, unique=True, db_index=True, verbose_name="Tariff number")
    route = models.ForeignKey(
        Route, on_delete=models.PROTECT, related_name="tariffs", verbose_name="Route"
    )
    carrier = models.ForeignKey(
        "Party", on_delete=models.PROTECT, related_name="tariffs_carried", verbose_name="Carrier",
        limit_choices_to={"roles__code__in": ["ocean_carrier", "air_cargo_carrier", "rail_operator", "road_carrier", "feeder", "shipping_company", "airline", "carrier", "trucker"]},
    )
    currency = models.ForeignKey(
        "Currency", on_delete=models.PROTECT, related_name="tariffs", null=True, blank=True, verbose_name="Currency"
    )
    customer_party = models.ForeignKey(
        "Party", on_delete=models.PROTECT, related_name="tariffs_customer", null=True, blank=True, verbose_name="Commercial party"
    )
    scope_mode = models.CharField(max_length=20, choices=ScopeMode.choices, default=ScopeMode.GENERAL, db_index=True, verbose_name="Scope mode")
    valid_from = models.DateField(db_index=True, verbose_name="Valid from")
    valid_to = models.DateField(db_index=True, verbose_name="Valid to")
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.DRAFT, db_index=True, verbose_name="Status")
    is_active = models.BooleanField(default=True, db_index=True, verbose_name="Is Active")
    notes = models.TextField(blank=True, default="", verbose_name="Notes")
    applicable_parties = models.ManyToManyField(
        "Party", related_name="tariffs_applicable", blank=True, verbose_name="Selected parties"
    )

    class Meta:
        db_table = "tariff"
        ordering = ["-created_at"]

    def __str__(self):
        return self.tariff_number

    def save(self, *args, **kwargs):
        if not self.tariff_number:
            stamp = timezone.now().strftime("%Y%m")
            base = f"TAR-{stamp}"
            candidate = base
            suffix = 1
            while type(self).objects.filter(tariff_number=candidate).exclude(pk=self.pk).exists():
                suffix += 1
                candidate = f"{base}-{suffix}"
            self.tariff_number = candidate
        super().save(*args, **kwargs)

    def clean(self):
        super().clean()
        if self.valid_from and self.valid_to and self.valid_to < self.valid_from:
            raise ValidationError({"valid_to": "Valid to cannot be earlier than valid from."})


class RouteLeg(UUIDModel):
    """Leg of a multi-leg shipment journey: origin → transshipment → destination."""
    class Mode(models.TextChoices):
        SEA = "SEA", "Sea"
        AIR = "AIR", "Air"
        ROAD = "ROAD", "Road"
        RAIL = "RAIL", "Rail"
        CABOTAGE = "CABOTAGE", "Cabotage"

    route = models.ForeignKey(Route, on_delete=models.CASCADE, related_name="legs", verbose_name="Route")
    leg_number = models.PositiveIntegerField(verbose_name="Leg sequence")
    mode = models.CharField(max_length=10, choices=Mode.choices, verbose_name="Transport mode")
    origin = models.ForeignKey(
        Location, on_delete=models.PROTECT, related_name="legs_origin", verbose_name="Origin location"
    )
    destination = models.ForeignKey(
        Location, on_delete=models.PROTECT, related_name="legs_destination", verbose_name="Destination location"
    )
    transit_days = models.PositiveIntegerField(verbose_name="Estimated transit time (days)")
    carrier_party = models.ForeignKey(
        Party, on_delete=models.SET_NULL, null=True, blank=True, related_name="route_legs",
        verbose_name="Carrier", limit_choices_to={"roles__code__in": ["ocean_carrier", "air_cargo_carrier", "rail_operator", "road_carrier", "shipping_company", "airline"]}
    )
    notes = models.TextField(blank=True, default="", verbose_name="Notes")
    is_active = models.BooleanField(default=True, db_index=True, verbose_name="Is Active")

    class Meta:
        db_table = "route_leg"
        ordering = ["route", "leg_number"]
        constraints = [
            models.UniqueConstraint(fields=["route", "leg_number"], name="route_leg_unique")
        ]

    def __str__(self):
        return f"{self.route} - Leg {self.leg_number} ({self.mode})"


class Zone(UUIDModel):
    """Zone grouping locations by transport mode (SEA/AIR/RAIL/ROAD/CABOTAGE). Each mode has its own zone geography."""

    class TransportMode(models.TextChoices):
        SEA = "SEA", "Sea"
        AIR = "AIR", "Air"
        RAIL = "RAIL", "Rail"
        ROAD = "ROAD", "Road"
        CABOTAGE = "CABOTAGE", "Cabotage / Ferry"

    code = models.CharField(max_length=30, db_index=True, verbose_name="Zone code")
    transport_mode = models.CharField(
        max_length=10, choices=TransportMode.choices, default=TransportMode.SEA, db_index=True,
        verbose_name="Transport mode"
    )
    name = models.CharField(max_length=100, verbose_name="Zone name")
    region = models.CharField(max_length=100, blank=True, default="", db_index=True, verbose_name="Region")
    country = models.CharField(max_length=2, blank=True, default="", db_index=True, verbose_name="Country (ISO)")
    transport_mode = models.CharField(max_length=20, blank=True, default="", db_index=True, verbose_name="Transport mode")
    description = models.TextField(blank=True, default="", verbose_name="Description")
    region = models.CharField(
        max_length=50, blank=True, default="", db_index=True,
        verbose_name="Region (continent/area)", help_text="e.g., EU, ASIA, AMERICAS, AFRICA"
    )
    locations = models.ManyToManyField(
        Location, related_name="zones", blank=True, verbose_name="Locations in this zone"
    )
    is_active = models.BooleanField(default=True, db_index=True, verbose_name="Is Active")

    class Meta:
        db_table = "zone"
        ordering = ["transport_mode", "code"]
        constraints = [
            models.UniqueConstraint(
                fields=["code", "transport_mode"], name="zone_code_mode_unique"
            )
        ]
        indexes = [
            models.Index(fields=["transport_mode", "is_active"]),
            models.Index(fields=["region", "transport_mode"]),
        ]

    def __str__(self):
        return f"[{self.get_transport_mode_display()}] {self.code} - {self.name}"


class ZoneCountry(UUIDModel):
    """Maps country → zone per transport mode. One country can only be in one zone per mode."""
    zone = models.ForeignKey(Zone, on_delete=models.CASCADE, related_name="zone_countries")
    country = models.CharField(max_length=2, db_index=True, verbose_name="ISO Country Code")

    class Meta:
        db_table = "zone_country"
        unique_together = [("zone", "country")]
        verbose_name_plural = "Zone Countries"

    def __str__(self):
        return f"{self.country} → {self.zone.code} [{self.zone.transport_mode}]"


class TariffCondition(UUIDModel):
    """Tariff conditions: typed, reutilizable rules (documentary, restrictions, acceptance, calc basis, routing)."""

    class Type(models.TextChoices):
        SURCHARGE = "surcharge", "Surcharge"
        DOCUMENTARY = "documentary", "Documentary requirement"
        RESTRICTION = "restriction", "Trade restriction"
        CALC_BASIS = "calc_basis", "Calculation basis"
        ROUTING = "routing", "Routing rule"
        ACCEPTANCE = "acceptance", "Acceptance rule"

    class Severity(models.TextChoices):
        INFO = "info", "Informational"
        MANDATORY = "mandatory", "Mandatory"
        BLOCKING = "blocking", "Blocking (cannot proceed)"

    code = models.CharField(max_length=40, unique=True, db_index=True, verbose_name="Condition code")
    type = models.CharField(max_length=20, choices=Type.choices, verbose_name="Type")
    severity = models.CharField(max_length=20, choices=Severity.choices, default=Severity.INFO, verbose_name="Severity")
    name = models.CharField(max_length=150, verbose_name="Display name")
    description = models.TextField(verbose_name="Full description")
    linked_concept = models.ForeignKey(
        "RateConcept", on_delete=models.SET_NULL, null=True, blank=True, related_name="tariff_conditions",
        verbose_name="Linked surcharge concept", help_text="If type=surcharge, link to RateConcept for pricing."
    )
    is_active = models.BooleanField(default=True, db_index=True, verbose_name="Is Active")

    class Meta:
        db_table = "tariff_condition"
        ordering = ["type", "code"]
        indexes = [models.Index(fields=["type", "is_active"])]

    def __str__(self):
        return f"{self.code} ({self.get_type_display()})"


class TariffLine(UUIDModel):
    """Commercial tariff line for a rate concept, with conditions and W/M ratio."""

    class CalcMethod(models.TextChoices):
        FIXED = "fixed", "Fixed"
        W_M = "wm", "W/M"
        PER_UNIT = "per_unit", "Per unit"
        PERCENTAGE = "percentage", "Percentage"
        PER_CONTAINER = "per_container", "Per container"

    class AppliesTo(models.TextChoices):
        ALL = "ALL", "All"
        ORIGIN = "ORIGIN", "Origin"
        DESTINATION = "DESTINATION", "Destination"
        FREIGHT = "FREIGHT", "Freight"
        DOCUMENTATION = "DOCUMENTATION", "Documentation"
        HANDLING = "HANDLING", "Handling"
        CUSTOMS = "CUSTOMS", "Customs"
        WAREHOUSE = "WAREHOUSE", "Warehouse"
        PORT_CHARGES = "PORT_CHARGES", "Port charges"
        AIRPORT_CHARGES = "AIRPORT_CHARGES", "Airport charges"
        RAIL_TERMINAL = "RAIL_TERMINAL", "Rail terminal"
        ROAD_LEG = "ROAD_LEG", "Road leg"
        CABOTAGE = "CABOTAGE", "Cabotage"
        SURCHARGE = "SURCHARGE", "Surcharge"
        DISCOUNT = "DISCOUNT", "Discount"

    class FreightTerms(models.TextChoices):
        PREPAID = "prepaid", "Prepaid"
        COLLECT = "collect", "Collect"
        DDU = "ddu", "Delivered Duty Unpaid"
        DDP = "ddp", "Delivered Duty Paid"

    tariff = models.ForeignKey(
        Tariff, on_delete=models.CASCADE, related_name="lines", verbose_name="Tariff"
    )
    rate_concept = models.ForeignKey(
        "RateConcept", on_delete=models.PROTECT, related_name="tariff_lines", verbose_name="Rate concept"
    )
    zone = models.ForeignKey(
        "Zone", on_delete=models.SET_NULL, related_name="tariff_lines", null=True, blank=True,
        verbose_name="Zone", help_text="If set, this line applies to all locations in the zone."
    )
    unit = models.CharField(max_length=20, default="fixed", verbose_name="Unit")
    calc_method = models.CharField(max_length=20, choices=CalcMethod.choices, default=CalcMethod.FIXED, verbose_name="Calculation method")
    cost = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"), verbose_name="Cost")
    sell = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"), verbose_name="Sell")
    currency = models.ForeignKey(
        "Currency", on_delete=models.PROTECT, related_name="tariff_lines", null=True, blank=True, verbose_name="Currency"
    )
    minimum_amount = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"), verbose_name="Minimum amount")
    included = models.BooleanField(default=False, verbose_name="Included")
    applies_to = models.CharField(max_length=30, choices=AppliesTo.choices, default=AppliesTo.ALL, verbose_name="Applies to")
    wm_ratio_kg_per_cbm = models.IntegerField(default=1000, verbose_name="W/M ratio (kg per m³)",
                                               help_text="For LCL: 1 m³ = N kg. Common: 1000 (default), 333, 350.")
    freight_terms = models.CharField(max_length=10, choices=FreightTerms.choices, default=FreightTerms.PREPAID,
                                      verbose_name="Freight terms", help_text="Default freight payment terms for this lane.")
    conditions = models.ManyToManyField(
        TariffCondition, related_name="tariff_lines", blank=True, verbose_name="Conditions",
        help_text="Documentary, routing, restriction, and acceptance conditions for this lane."
    )
    notes = models.TextField(blank=True, default="", verbose_name="Notes")
    is_active = models.BooleanField(default=True, db_index=True, verbose_name="Is Active")

    class Meta:
        db_table = "tariff_line"
        ordering = ["tariff__created_at", "rate_concept__code"]

    def __str__(self):
        return f"{self.tariff} - {self.rate_concept}"

    def clean(self):
        super().clean()
        if self.cost < 0 or self.sell < 0 or self.minimum_amount < 0:
            raise ValidationError({"cost": "Amounts must be non-negative."})
        if self.wm_ratio_kg_per_cbm <= 0:
            raise ValidationError({"wm_ratio_kg_per_cbm": "W/M ratio must be positive."})
        # Validate acceptance rules: if conditions include "blocking" acceptance rules, enforce them
        blocking_conds = self.conditions.filter(type="acceptance", severity="blocking")
        if blocking_conds.exists():
            codes = set(blocking_conds.values_list("code", flat=True))
            if "DANGEROUS_GOODS_NOT_ACCEPTED" in codes and self.rate_concept.code in ["DAN", "HAZARD_RD"]:
                raise ValidationError({"conditions": "Cannot apply dangerous goods surcharge when acceptance rule forbids it."})
            if "PERSONAL_EFFECTS_NOT_ACCEPTED" in codes and "EFFECT" in self.rate_concept.code.upper():
                raise ValidationError({"conditions": "Personal effects not accepted for this lane."})
            if "PERISHABLES_NOT_ACCEPTED" in codes and "REEFER" in self.rate_concept.code.upper():
                raise ValidationError({"conditions": "Perishable cargo not accepted for this lane."})


class Currency(UUIDModel):
    """
    Currency master data for Freight Forwarder commercial documents.
    """

    code = models.CharField(max_length=3, unique=True, db_index=True)
    name = models.CharField(max_length=100)
    symbol = models.CharField(max_length=10, blank=True, default="")
    is_active = models.BooleanField(default=True, db_index=True)

    class Meta:
        db_table = "currency"
        ordering = ["code"]

    def __str__(self):
        return self.code


class ExchangeRate(UUIDModel):
    """Snapshot diario del tipo de cambio entre dos monedas."""
    from_currency = models.ForeignKey(Currency, on_delete=models.PROTECT, related_name="rates_from")
    to_currency   = models.ForeignKey(Currency, on_delete=models.PROTECT, related_name="rates_to")
    rate          = models.DecimalField(max_digits=18, decimal_places=8)
    date          = models.DateField(db_index=True)
    source        = models.CharField(max_length=50, blank=True, default="manual",
                                     help_text="manual / ECB / Fixer / custom")

    class Meta:
        db_table = "exchange_rate"
        ordering = ["-date", "from_currency"]
        constraints = [
            models.UniqueConstraint(
                fields=["from_currency", "to_currency", "date", "source"],
                name="exchange_rate_unique"
            )
        ]

    def __str__(self):
        return f"{self.from_currency}/{self.to_currency} {self.rate} ({self.date})"


class Incoterm(UUIDModel):
    """Incoterms 2020 — catálogo inmutable, semilla oficial ICC."""
    class ModeScope(models.TextChoices):
        ANY = "ANY", "Any mode"
        SEA = "SEA", "Sea / inland waterway only"

    code        = models.CharField(max_length=3, unique=True, db_index=True)
    name        = models.CharField(max_length=100)
    mode_scope  = models.CharField(max_length=5, choices=ModeScope.choices, default=ModeScope.ANY)
    seller_risk = models.CharField(max_length=255, blank=True, default="",
                                   verbose_name="Seller risk ends at")
    buyer_risk  = models.CharField(max_length=255, blank=True, default="",
                                   verbose_name="Buyer risk starts at")
    seller_pays = models.TextField(blank=True, default="", verbose_name="Seller pays")
    notes       = models.TextField(blank=True, default="")
    is_active   = models.BooleanField(default=True, db_index=True)

    class Meta:
        db_table = "incoterm"
        ordering = ["code"]

    def __str__(self):
        return f"{self.code} – {self.name}"


class PackageType(UUIDModel):
    """Tipos de embalaje para declaración de carga."""
    code                    = models.CharField(max_length=20, unique=True, db_index=True)
    name                    = models.CharField(max_length=100)
    is_stackable            = models.BooleanField(default=True)
    is_dangerous_compatible = models.BooleanField(default=True)
    description             = models.TextField(blank=True, default="")
    is_active               = models.BooleanField(default=True, db_index=True)

    class Meta:
        db_table = "package_type"
        ordering = ["name"]

    def __str__(self):
        return f"{self.code} – {self.name}"


class ContainerType(UUIDModel):
    """Tipos de contenedor ISO — catálogo de referencia."""
    iso_code          = models.CharField(max_length=10, unique=True, db_index=True,
                                         verbose_name="ISO code")
    name              = models.CharField(max_length=100)
    teu_equivalent    = models.DecimalField(max_digits=4, decimal_places=2, default=Decimal("1.00"),
                                            verbose_name="TEU equivalent")
    is_reefer         = models.BooleanField(default=False)
    is_special        = models.BooleanField(default=False, help_text="OT, FR, TK, etc.")
    max_payload_kg    = models.PositiveIntegerField(null=True, blank=True)
    internal_volume_m3 = models.DecimalField(max_digits=8, decimal_places=2, null=True, blank=True)
    notes             = models.TextField(blank=True, default="")
    is_active         = models.BooleanField(default=True, db_index=True)

    class Meta:
        db_table = "container_type"
        ordering = ["iso_code"]

    def __str__(self):
        return f"{self.iso_code} – {self.name}"


class SurchargeCatalog(UUIDModel):
    """Catálogo de recargos y sobretasas estándar de la industria."""
    class Unit(models.TextChoices):
        PER_BL        = "per_bl",        "Per B/L"
        PER_CONTAINER = "per_container", "Per container"
        PER_TEU       = "per_teu",       "Per TEU"
        PER_KG        = "per_kg",        "Per kg"
        PER_CBM       = "per_cbm",       "Per CBM"
        FLAT          = "flat",          "Flat"
        PERCENT       = "percent",       "% of freight"

    code         = models.CharField(max_length=20, unique=True, db_index=True)
    name         = models.CharField(max_length=100)
    mode         = models.CharField(max_length=15, blank=True, default="",
                                    help_text="SEA / AIR / ROAD / RAIL / vacío = todos")
    unit         = models.CharField(max_length=15, choices=Unit.choices, default=Unit.PER_CONTAINER)
    is_mandatory = models.BooleanField(default=False)
    description  = models.TextField(blank=True, default="")
    is_active    = models.BooleanField(default=True, db_index=True)

    class Meta:
        db_table = "surcharge_catalog"
        ordering = ["code"]

    def __str__(self):
        return f"{self.code} – {self.name}"


class DocumentType(UUIDModel):
    """Catálogo de tipos de documento de transporte y comercio exterior."""
    code                = models.CharField(max_length=20, unique=True, db_index=True)
    name                = models.CharField(max_length=150)
    mode                = models.CharField(max_length=15, blank=True, default="",
                                           help_text="SEA/AIR/ROAD/RAIL/vacío=todos")
    is_required_export  = models.BooleanField(default=False)
    is_required_import  = models.BooleanField(default=False)
    validity_days       = models.PositiveSmallIntegerField(null=True, blank=True,
                                                           verbose_name="Validity (days)")
    issuing_authority   = models.CharField(max_length=100, blank=True, default="")
    description         = models.TextField(blank=True, default="")
    is_active           = models.BooleanField(default=True, db_index=True)

    class Meta:
        db_table = "document_type"
        ordering = ["name"]

    def __str__(self):
        return f"{self.code} – {self.name}"


class CustomsRegime(UUIDModel):
    """Regímenes aduaneros (código DUA/EU) aplicables a importación/exportación."""
    class Direction(models.TextChoices):
        IMPORT = "IMPORT", "Import"
        EXPORT = "EXPORT", "Export"
        BOTH   = "BOTH",   "Both"

    code               = models.CharField(max_length=10, unique=True, db_index=True)
    name               = models.CharField(max_length=150)
    dua_code           = models.CharField(max_length=10, blank=True, default="",
                                           verbose_name="DUA / EU procedure code")
    direction          = models.CharField(max_length=10, choices=Direction.choices,
                                          default=Direction.BOTH, db_index=True)
    requires_guarantee = models.BooleanField(default=False)
    requires_fumigation = models.BooleanField(default=False,
                                              verbose_name="Fumigation / phytosanitary required")
    description        = models.TextField(blank=True, default="")
    is_active          = models.BooleanField(default=True, db_index=True)

    class Meta:
        db_table = "customs_regime"
        ordering = ["direction", "code"]

    def __str__(self):
        return f"{self.code} – {self.name}"


class HSCode(UUIDModel):
    """Nomenclatura del Sistema Armonizado (HS/NC). Busqueda por código o descripción."""
    code        = models.CharField(max_length=10, unique=True, db_index=True,
                                   verbose_name="HS code")
    chapter     = models.CharField(max_length=2, db_index=True)
    heading     = models.CharField(max_length=4, db_index=True)
    description = models.TextField()
    dg_related  = models.BooleanField(default=False, db_index=True,
                                       verbose_name="DG / IMDG related")
    restriction_notes = models.TextField(blank=True, default="")
    is_active   = models.BooleanField(default=True, db_index=True)
    is_high_risk = models.BooleanField(default=False, db_index=True,
                                        verbose_name="High customs risk")

    class Meta:
        db_table = "hs_code"
        ordering = ["code"]
        indexes = [
            models.Index(fields=["chapter", "heading"], name="hs_chapter_heading_idx"),
        ]

    def __str__(self):
        return f"{self.code} – {self.description[:60]}"


# EPIC-05 Commercial: Quotations and Rates
# ==============================================================================
class RateConcept(UUIDModel):
    """
    # (05) RateConcept
    Define los conceptos de cargo (ej: Freight, THC, Pickup, etc.)
    que se utilizarán en las cotizaciones y tarifas.
    """
    class ChargeUnit(models.TextChoices):
        FIXED = "fixed", "Fixed"
        WM = "wm", "W/M"
        KG = "kg", "kg"
        TON = "ton", "ton"
        CBM = "cbm", "cbm"
        CONTAINER = "container", "container"
        DOCUMENT = "document", "document"
        SHIPMENT = "shipment", "shipment"
        BL = "bl", "B/L"
        PACKAGE = "package", "package"

    code = models.SlugField(max_length=50, unique=True, db_index=True)
    name = models.CharField(max_length=100)
    category = models.CharField(max_length=50, help_text="e.g., origin, freight, destination, customs, etc.")
    default_unit = models.CharField(max_length=20, choices=ChargeUnit.choices, default=ChargeUnit.FIXED)
    is_active = models.BooleanField(default=True, db_index=True)
    is_system = models.BooleanField(
        default=False, db_index=True,
        help_text="System concept mirrored from the surcharge catalog — read-only.",
    )
    notes = models.TextField(blank=True, default="")

    class Meta:
        db_table = "rate_concept"
        ordering = ["code"]

    def __str__(self):
        return f"{self.code} - {self.name}"


# ==============================================================================
# EPIC-3: Pricing and Tariffs (T3.1–T3.4)
# ==============================================================================

# T3.1: Tariff Matrix Model
class TariffMatrix(UUIDModel):
    """Master tariff matrix with versioning and validity periods."""
    code = models.CharField(max_length=50, unique=True, db_index=True)
    name = models.CharField(max_length=200)
    version = models.IntegerField(default=1)
    valid_from = models.DateField()
    valid_to = models.DateField(null=True, blank=True)
    currency = models.ForeignKey(Currency, on_delete=models.PROTECT)
    import_date = models.DateTimeField(auto_now_add=True)
    import_source = models.CharField(max_length=100, blank=True, help_text="e.g., 'CSV upload', 'API', 'manual'")
    is_active = models.BooleanField(default=True, db_index=True)
    notes = models.TextField(blank=True, default="")

    class Meta:
        db_table = "tariff_matrix"
        ordering = ["-valid_from"]

    def __str__(self):
        return f"{self.code} v{self.version} ({self.valid_from})"


class TariffMatrixLine(UUIDModel):
    """Individual tariff rate between origin and destination zones."""
    matrix = models.ForeignKey(TariffMatrix, on_delete=models.CASCADE, related_name="lines")
    origin_zone = models.ForeignKey(Zone, on_delete=models.PROTECT, related_name="+")
    dest_zone = models.ForeignKey(Zone, on_delete=models.PROTECT, related_name="+")
    base_rate = models.DecimalField(max_digits=12, decimal_places=2)
    min_charge = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    notes = models.TextField(blank=True, default="")

    class Meta:
        db_table = "tariff_matrix_line"
        unique_together = [["matrix", "origin_zone", "dest_zone"]]
        ordering = ["origin_zone", "dest_zone"]

    def __str__(self):
        return f"{self.matrix.code}: {self.origin_zone.code}→{self.dest_zone.code} = {self.base_rate}"


# T3.2: Charge Concept Catalog
class ChargeConcept(UUIDModel):
    """Catalog of charge types (freight, handling, documentation, etc.)."""
    code = models.CharField(max_length=50, unique=True, db_index=True)
    name = models.CharField(max_length=200)
    type = models.CharField(
        max_length=50,
        choices=[
            ('FREIGHT', 'Freight Charge'),
            ('HANDLING', 'Handling Charge'),
            ('DOCUMENTATION', 'Documentation'),
            ('INSURANCE', 'Insurance'),
            ('SURCHARGE', 'Surcharge'),
            ('DISCOUNT', 'Discount'),
            ('OTHER', 'Other'),
        ]
    )
    description = models.TextField(blank=True)
    default_amount = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    currency = models.ForeignKey(Currency, on_delete=models.SET_NULL, null=True, blank=True)
    is_active = models.BooleanField(default=True, db_index=True)

    class Meta:
        db_table = "charge_concept"
        ordering = ["code"]

    def __str__(self):
        return f"{self.code} - {self.name}"


# T3.4: Tariff Applicability by Customer Party
class TariffDiscount(UUIDModel):
    """Customer-specific tariff discounts and special rates."""
    party = models.ForeignKey(Party, on_delete=models.CASCADE, related_name="tariff_discounts")
    tariff_matrix = models.ForeignKey(TariffMatrix, on_delete=models.CASCADE, related_name="+")
    discount_pct = models.DecimalField(max_digits=5, decimal_places=2, help_text="Discount percentage (0-100)")
    valid_from = models.DateField()
    valid_to = models.DateField(null=True, blank=True)
    notes = models.TextField(blank=True, default="")

    class Meta:
        db_table = "tariff_discount"
        unique_together = [["party", "tariff_matrix", "valid_from"]]
        ordering = ["-valid_from"]

    def __str__(self):
        return f"{self.party.name} - {self.tariff_matrix.code}: {self.discount_pct}%"


# ==============================================================================
# EPIC-5: Bookings (T5.3 Documents)
# ==============================================================================

class BookingDocument(UUIDModel):
    """T5.3: Typed documents attached to bookings (BL, SI, invoices, etc)."""
    
    class DocType(models.TextChoices):
        BL = "BL", "Bill of Lading"
        SI = "SI", "Shipping Instruction"
        INVOICE = "INV", "Invoice"
        PACKING_LIST = "PL", "Packing List"
        CERTIFICATE = "CERT", "Certificate (COO, etc)"
        CUSTOMS = "CUSTOMS", "Customs Document"
        INSURANCE = "INS", "Insurance Certificate"
        OTHER = "OTHER", "Other"
    
    class DocStatus(models.TextChoices):
        DRAFT = "draft", "Draft"
        UPLOADED = "uploaded", "Uploaded"
        SENT = "sent", "Sent to party"
        ACCEPTED = "accepted", "Accepted"
        REJECTED = "rejected", "Rejected"
        REPLACED = "replaced", "Replaced"
    
    booking = models.ForeignKey(
        Booking, on_delete=models.CASCADE, related_name="documents",
        verbose_name="Booking"
    )
    doc_type = models.CharField(
        max_length=20, choices=DocType.choices,
        verbose_name="Document type"
    )
    status = models.CharField(
        max_length=20, choices=DocStatus.choices,
        default=DocStatus.DRAFT, db_index=True, verbose_name="Status"
    )
    file_path = models.CharField(
        max_length=500, blank=True, default="",
        help_text="S3 path or internal file reference", verbose_name="File path"
    )
    reference_number = models.CharField(
        max_length=100, blank=True, default="",
        help_text="BL number, SI reference, invoice number, etc",
        verbose_name="Reference number"
    )
    issued_date = models.DateField(
        null=True, blank=True, verbose_name="Issue date"
    )
    issued_by = models.ForeignKey(
        "Party", on_delete=models.SET_NULL,
        related_name="+", null=True, blank=True, verbose_name="Issued by"
    )
    notes = models.TextField(blank=True, default="", verbose_name="Notes")

    class Meta:
        db_table = "booking_document"
        ordering = ["doc_type", "-created_at"]
        unique_together = [["booking", "doc_type", "reference_number"]]

    def __str__(self):
        return f"{self.get_doc_type_display()}: {self.reference_number or self.id.hex[:8]}"


class CustomsDenylistEntry(UUIDModel):
    """Denylist interno de aduanas: parties, HS codes o países bloqueados/vigilados."""

    class EntryType(models.TextChoices):
        PARTY = "PARTY", "Party"
        HSCODE = "HSCODE", "HS Code"
        COUNTRY = "COUNTRY", "Country"

    entry_type = models.CharField(max_length=10, choices=EntryType.choices)
    value = models.CharField(max_length=255, db_index=True)
    reason = models.TextField(blank=True, default="")
    is_active = models.BooleanField(default=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "customs_denylist_entry"
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["entry_type", "value"], name="denylist_type_value_idx"),
        ]

    def __str__(self):
        return f"{self.get_entry_type_display()}: {self.value}"


class CustomsDeclaration(UUIDModel):
    """Declaración aduanera con líneas por HS code y resultado de canal (GREEN/RED)."""

    class Status(models.TextChoices):
        DRAFT = "DRAFT", "Draft"
        SUBMITTED = "SUBMITTED", "Submitted"
        GREEN_LANE = "GREEN_LANE", "Green lane"
        RED_LANE = "RED_LANE", "Red lane"
        CLEARED = "CLEARED", "Cleared"
        REJECTED = "REJECTED", "Rejected"

    class Lane(models.TextChoices):
        GREEN = "GREEN", "Green"
        RED = "RED", "Red"

    declaration_number = models.CharField(max_length=64, unique=True, db_index=True)
    file = models.ForeignKey("File", on_delete=models.SET_NULL, null=True, blank=True,
                              related_name="customs_declarations")
    booking = models.ForeignKey("Booking", on_delete=models.SET_NULL, null=True, blank=True,
                                 related_name="customs_declarations")
    shipment = models.ForeignKey("Shipment", on_delete=models.SET_NULL, null=True, blank=True,
                                  related_name="customs_declarations")
    customs_regime = models.ForeignKey("CustomsRegime", on_delete=models.SET_NULL, null=True, blank=True,
                                        related_name="customs_declarations")
    broker_party = models.ForeignKey("Party", on_delete=models.SET_NULL, null=True, blank=True,
                                      related_name="customs_declarations")
    status = models.CharField(max_length=12, choices=Status.choices, default=Status.DRAFT, db_index=True)
    lane_result = models.CharField(max_length=5, choices=Lane.choices, null=True, blank=True)
    lane_probability = models.DecimalField(max_digits=5, decimal_places=4, null=True, blank=True)
    lane_forced_by_denylist = models.BooleanField(default=False)
    submitted_at = models.DateTimeField(null=True, blank=True)
    cleared_at = models.DateTimeField(null=True, blank=True)
    total_customs_value = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0"))
    total_duties = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0"))
    notes = models.TextField(blank=True, default="")

    class Meta:
        db_table = "customs_declaration"
        ordering = ["-created_at"]

    def __str__(self):
        return self.declaration_number

    def compute_lane(self):
        """Heurística probabilística determinista (seed=UUID) para canal GREEN/RED.

        Simulación: no hay integración real con un motor de riesgo aduanero.
        """
        import random

        rng = random.Random(str(self.id))
        base_probability = 0.08
        forced = False

        denylist_by_type = {}
        for e in CustomsDenylistEntry.objects.filter(is_active=True):
            denylist_by_type.setdefault(e.entry_type, set()).add(e.value.strip().upper())

        party_denylist = denylist_by_type.get(CustomsDenylistEntry.EntryType.PARTY, set())
        hscode_denylist = denylist_by_type.get(CustomsDenylistEntry.EntryType.HSCODE, set())
        country_denylist = denylist_by_type.get(CustomsDenylistEntry.EntryType.COUNTRY, set())

        lines = list(self.lines.select_related("hs_code"))

        if self.broker_party and self.broker_party.name and self.broker_party.name.strip().upper() in party_denylist:
            forced = True
        for line in lines:
            if line.hs_code and line.hs_code.code.strip().upper() in hscode_denylist:
                forced = True
            if line.hs_code and line.hs_code.is_high_risk:
                base_probability += 0.25
            if line.country_of_origin and line.country_of_origin.strip().upper() in country_denylist:
                forced = True

        if self.total_customs_value and self.total_customs_value > Decimal("50000"):
            base_probability += 0.15

        probability = min(base_probability, 0.95)
        if forced:
            probability = 0.99

        is_red = True if forced else rng.random() < probability

        self.lane_probability = Decimal(str(round(probability, 4)))
        self.lane_result = self.Lane.RED if is_red else self.Lane.GREEN
        self.lane_forced_by_denylist = forced
        self.status = self.Status.RED_LANE if is_red else self.Status.GREEN_LANE
        self.save(update_fields=["lane_probability", "lane_result", "lane_forced_by_denylist", "status"])
        return self.lane_result


class CustomsDeclarationLine(UUIDModel):
    declaration = models.ForeignKey(CustomsDeclaration, on_delete=models.CASCADE, related_name="lines")
    hs_code = models.ForeignKey("HSCode", on_delete=models.SET_NULL, null=True, blank=True,
                                 related_name="customs_declaration_lines")
    description = models.CharField(max_length=255, blank=True, default="")
    quantity = models.DecimalField(max_digits=12, decimal_places=3, default=Decimal("0"))
    unit = models.CharField(max_length=20, blank=True, default="")
    customs_value = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0"))
    duty_rate = models.DecimalField(max_digits=5, decimal_places=2, default=Decimal("0"))
    duty_amount = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0"))
    country_of_origin = models.CharField(max_length=2, blank=True, default="")

    class Meta:
        db_table = "customs_declaration_line"
        ordering = ["created_at"]

    def save(self, *args, **kwargs):
        self.duty_amount = (self.customs_value * self.duty_rate / Decimal("100")).quantize(Decimal("0.01"))
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.declaration.declaration_number} - {self.hs_code_id or 'n/a'}"


# ==============================================================================
# Bitácora de Interacciones Comerciales
# ==============================================================================
class CommercialInteraction(UUIDModel):
    class ContactType(models.TextChoices):
        CALL = "CALL", "Llamada telefónica"
        EMAIL = "EMAIL", "Email"
        MEETING = "MEETING", "Reunión presencial"
        ON_SITE = "ON_SITE", "Visita in-situ"
        VIDEO = "VIDEO", "Videollamada"
        WHATSAPP = "WHATSAPP", "WhatsApp"
        OTHER = "OTHER", "Otro"

    class CounterpartType(models.TextChoices):
        CLIENT = "CLIENT", "Cliente"
        SUPPLIER = "SUPPLIER", "Proveedor"
        CARRIER = "CARRIER", "Carrier"
        CONSIGNEE = "CONSIGNEE", "Consignatario"
        PORT_AUTHORITY = "PORT_AUTHORITY", "Autoridad portuaria"
        AIRPORT_AUTHORITY = "AIRPORT_AUTHORITY", "Autoridad aeroportuaria"
        AGENT = "AGENT", "Agente"
        OTHER = "OTHER", "Otro"

    date = models.DateTimeField(db_index=True)
    contact_type = models.CharField(max_length=20, choices=ContactType.choices)
    counterpart_type = models.CharField(max_length=30, choices=CounterpartType.choices)
    counterpart_ref = models.ForeignKey(
        "Party", on_delete=models.SET_NULL, null=True, blank=True,
        related_name="commercial_interactions"
    )
    counterpart_name = models.CharField(max_length=255, blank=True)
    subject = models.CharField(max_length=500)
    notes = models.TextField(blank=True)
    affects_agreements = models.BooleanField(default=False, db_index=True)
    created_by = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, blank=True,
        related_name="commercial_interactions"
    )

    class Meta:
        db_table = "commercial_interaction"
        ordering = ["-date"]

    def __str__(self):
        return f"{self.get_contact_type_display()} – {self.counterpart_name or self.counterpart_ref} – {self.subject[:50]}"


# ==============================================================================
# RBAC: PERMISSIONS + ROLES
# ==============================================================================
class Permission(UUIDModel):
    """
    Sistema granular de permisos: recurso + acción.
    Ejemplos: quotation.view, booking.create, tariff.edit
    """
    RESOURCE_CHOICES = [
        ("quotation", "Quotation"),
        ("booking", "Booking"),
        ("shipment", "Shipment"),
        ("document", "Document"),
        ("tariff", "Tariff"),
        ("master_data", "Master Data"),
        ("users", "Users Management"),
        ("roles", "Roles Management"),
        ("audit", "Audit Log"),
    ]

    ACTION_CHOICES = [
        ("view", "View"),
        ("create", "Create"),
        ("edit", "Edit"),
        ("delete", "Delete"),
        ("export", "Export"),
        ("download", "Download"),
        ("approve", "Approve"),
        ("reject", "Reject"),
    ]

    resource = models.CharField(max_length=50, choices=RESOURCE_CHOICES, db_index=True)
    action = models.CharField(max_length=20, choices=ACTION_CHOICES, db_index=True)
    description = models.TextField(blank=True)
    is_active = models.BooleanField(default=True, db_index=True)

    class Meta:
        db_table = "permission"
        unique_together = ("resource", "action")
        ordering = ["resource", "action"]

    def __str__(self):
        return f"{self.resource}.{self.action}"


class Role(UUIDModel):
    """
    Roles con permisos asignados.
    Roles pre-definidos: ADMIN, IMPORT_OPERATOR, PRICING_SUPERVISOR, etc.
    """
    name = models.CharField(max_length=100, unique=True, db_index=True)
    description = models.TextField(blank=True)
    permissions = models.ManyToManyField(Permission, related_name="roles", blank=True)
    is_active = models.BooleanField(default=True, db_index=True)
    keycloak_role_id = models.CharField(
        max_length=255, blank=True, db_index=True,
        help_text="ID del rol en Keycloak (realm-roles)"
    )

    class Meta:
        db_table = "role"
        ordering = ["name"]

    def __str__(self):
        return self.name


class UserRole(UUIDModel):
    """
    Muchos-a-muchos entre User y Role (con auditoría).
    """
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="user_roles")
    role = models.ForeignKey(Role, on_delete=models.CASCADE, related_name="user_role_assignments")
    assigned_by = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, blank=True,
        related_name="assigned_user_roles"
    )
    assigned_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField(null=True, blank=True, help_text="Asignación temporal")
    notes = models.TextField(blank=True)

    class Meta:
        db_table = "user_role"
        unique_together = ("user", "role")
        ordering = ["-assigned_at"]

    def __str__(self):
        return f"{self.user.username} → {self.role.name}"


class Notification(UUIDModel):
    """
    Sistema de notificaciones: alertas en tiempo real.
    """
    class NotificationType(models.TextChoices):
        QUOTATION_CREATED = "quotation_created", "Nueva cotización"
        BOOKING_CREATED = "booking_created", "Nueva reserva"
        SHIPMENT_DEPARTED = "shipment_departed", "Envío despachado"
        DOCUMENT_READY = "document_ready", "Documento listo"
        BLOCKER_DETECTED = "blocker_detected", "Bloqueador detectado"
        TARIFF_UPDATED = "tariff_updated", "Tarifa actualizada"
        AUDIT_ALERT = "audit_alert", "Alerta de auditoría"
        SYSTEM_ALERT = "system_alert", "Alerta del sistema"

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="notifications")
    notification_type = models.CharField(max_length=50, choices=NotificationType.choices, db_index=True, default="system_alert")
    title = models.CharField(max_length=255, default="Notification")
    message = models.TextField(default="")
    resource_type = models.CharField(max_length=50, blank=True, default="", help_text="e.g., 'quotation', 'booking'")
    resource_id = models.UUIDField(null=True, blank=True, help_text="ID del recurso relacionado")
    related_user = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, blank=True,
        related_name="notifications_created_by",
        help_text="Usuario que causó la notificación"
    )
    read_at = models.DateTimeField(null=True, blank=True, db_index=True)
    is_critical = models.BooleanField(default=False, help_text="Rojo en UI")

    class Meta:
        db_table = "notification"
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["user", "-created_at"]),
            models.Index(fields=["user", "read_at"]),
        ]

    def __str__(self):
        return f"[{self.notification_type}] {self.title}"

    @property
    def is_unread(self):
        return self.read_at is None


class NotificationPreference(UUIDModel):
    """
    Preferencias de notificación por usuario.
    """
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="notification_preference")
    email_notifications = models.BooleanField(default=True)
    browser_notifications = models.BooleanField(default=True)
    disabled_types = models.JSONField(
        default=list, blank=True,
        help_text="Lista de tipos de notificación deshabilitadas"
    )

    class Meta:
        db_table = "notification_preference"

    def __str__(self):
        return f"{self.user.username} preferences"
