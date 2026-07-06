"""
ClientHub - Views (Django REST Framework ViewSets).
API endpoints with role-based permissions.
"""
from decimal import Decimal
import csv
from io import BytesIO
from zipfile import ZipFile

from rest_framework import viewsets, status, permissions
from rest_framework.decorators import action
from rest_framework.response import Response

from rest_framework.parsers import MultiPartParser, FormParser
from django.http import HttpResponse
from django.template.loader import render_to_string

from django.db import transaction
from django.db.models import Q, Sum, Count
from django.utils import timezone
from django.conf import settings

from .document_views import BillOfLadingViewSet as BillOfLadingViewSetEpic7
from .document_views import ShippingInstructionViewSet as ShippingInstructionViewSetEpic7
from .compliance_views import (
    ComplianceCheckViewSet,
    HSCodeViewSet,
    CustomsRegimeViewSet,
)
from .tracking_views import (
    EventTrackingViewSet,
    OperationalBlockerViewSet,
)
from .finance_export_views import (
    FinanceExportLineViewSet as FinanceExportLineViewSetEpic10,
    FinanceExportBatchViewSet as FinanceExportBatchViewSetEpic10,
)
from .i18n_views import I18nViewSet
from .security_views import PermissionViewSet, RoleViewSet
from .dashboard_views import DashboardViewSet

from .models import (
    Branch,
    User, Client, ClientContact, Product, ClientPriceList,
    Opportunity, Quotation, Invoice, Payment, Commission,
    Project, Milestone, TimeEntry, Expense, Asset,
    ActivityLog, AuditLog, Notification, Document,
    InvoiceLine, CreditNote, Contract, QuotationLine,
    Party, PartyContact, PartyRole, RateConcept, Booking, Shipment, Container, EventTracking, ShipmentContainer,
    Cargo, Package, BillOfLading, ShippingInstruction,
    TransportDocument,
    AgentCommunicationPacket,
    OperationalBlocker,
    FinanceExportLine,
    FinanceExportBatch,
    Location, Route, Schedule, Tariff, TariffLine, TariffCondition, Zone, ZoneCountry, Currency,
    WarehouseReception,
    File,
    Skill, TeamMember, TeamMemberSkillLevel, Absence, ProjectAssignment,
    ProjectBudgetLine, CostCenter, BillingCommunication, Employee,
    ExchangeRate, Incoterm, PackageType, ContainerType,
    SurchargeCatalog, DocumentType, CustomsRegime, HSCode,
    AirWaybill, RoadConsignmentNote, RailConsignmentNote, PackingList, CustomsAuthorization,
    EDITransmissionLog,
    CustomsDeclaration, CustomsDeclarationLine, CustomsDenylistEntry,
    CommercialInteraction,
)
from .tariff_rating_service import TariffRatingService, TariffRatingError
from .serializers import (
    BranchSerializer,
    UserSerializer, ClientSerializer, ClientContactSerializer,
    ProductSerializer, ClientPriceListSerializer,
    OpportunitySerializer, QuotationSerializer, QuotationLineSerializer,
    InvoiceSerializer, InvoiceCreateSerializer,
    PaymentSerializer, ReconcilePaymentSerializer,
    CommissionSerializer,
    ProjectSerializer, MilestoneSerializer,
    TimeEntrySerializer, ExpenseSerializer, AssetSerializer,
    ActivityLogSerializer, AuditLogSerializer, NotificationSerializer,
    DocumentSerializer,
    InvoiceLineSerializer, CreditNoteSerializer, ContractSerializer,
    PartySerializer, PartyListSerializer, PartyContactSerializer, PartyRoleSerializer, RateConceptSerializer, TariffSerializer, TariffLineSerializer, TariffConditionSerializer, ZoneSerializer, ZoneCountrySerializer, BookingSerializer,
    ShipmentSerializer, ContainerSerializer, EventTrackingSerializer, ShipmentContainerSerializer,
    CargoSerializer, PackageSerializer, BillOfLadingSerializer,
    ShippingInstructionSerializer, TransportDocumentSerializer,
    AgentCommunicationPacketSerializer,
    OperationalBlockerSerializer,
    FinanceExportLineSerializer,
    FinanceExportBatchSerializer,
    FileSerializer,
    SkillSerializer, TeamMemberSerializer, TeamMemberSkillLevelSerializer,
    AbsenceSerializer, ProjectAssignmentSerializer,
    ProjectBudgetLineSerializer, CostCenterSerializer,
    BillingCommunicationSerializer, EmployeeSerializer,
    LocationSerializer, RouteSerializer, ScheduleSerializer, TariffSerializer, TariffLineSerializer, CurrencySerializer,
    WarehouseReceptionSerializer,
    ExchangeRateSerializer, IncotermSerializer, PackageTypeSerializer,
    ContainerTypeSerializer, SurchargeCatalogSerializer,
    DocumentTypeSerializer, CustomsRegimeSerializer, HSCodeSerializer,
    AirWaybillSerializer, RoadConsignmentNoteSerializer, RailConsignmentNoteSerializer,
    PackingListSerializer, CustomsAuthorizationSerializer,
    EDITransmissionLogSerializer,
    CustomsDeclarationSerializer, CustomsDeclarationLineSerializer, CustomsDenylistEntrySerializer,
    CommercialInteractionSerializer,
)
from .permissions import IsAdmin, IsAdminOrSales, IsAdminOrReadOnly, IsAuthenticated, IsCommercial, IsOperations, IsDocumentation, PublicReadOnly, IsAdminOrFinance, IsAdminOrCustoms
from . import services


def _to_float(v):
    return float(v) if v else 0.0


def render_document_pdf(template_name, context, doc_prefix):
    from weasyprint import HTML
    html_content = render_to_string(template_name, context)
    pdf_bytes = HTML(string=html_content).write_pdf()
    response = HttpResponse(pdf_bytes, content_type="application/pdf")
    response["Content-Disposition"] = f'inline; filename="{doc_prefix}.pdf"'
    return response


# ==============================================================================
# User
# ==============================================================================
class BranchScopedMixin:
    """
    Multi-branch scoping: non-admin users only see records of their own branch
    (plus legacy records with no branch). New records default to the creator's
    branch. Admins see everything and may filter with ?branch=<id>.
    """

    def get_queryset(self):
        qs = super().get_queryset()
        user = self.request.user
        branch_param = self.request.query_params.get("branch")
        if getattr(user, "role", "") == "ADMIN":
            return qs.filter(branch_id=branch_param) if branch_param else qs
        if getattr(user, "branch_id", None):
            return qs.filter(Q(branch_id=user.branch_id) | Q(branch__isnull=True))
        return qs

    def perform_create(self, serializer):
        if not serializer.validated_data.get("branch") and getattr(self.request.user, "branch_id", None):
            serializer.save(branch_id=self.request.user.branch_id)
        else:
            serializer.save()


class RelatedBranchScopedMixin:
    """
    Multi-branch scoping for models with no local `branch` FK: the branch is
    inherited transitively through `branch_lookup` (e.g. "shipment__branch_id").
    Read-only scoping — no perform_create override, since the branch is
    derived from the related record, not stored on this model.
    """

    branch_lookup = "shipment__branch_id"

    def get_queryset(self):
        qs = super().get_queryset()
        user = self.request.user
        branch_param = self.request.query_params.get("branch")
        if getattr(user, "role", "") == "ADMIN":
            return qs.filter(**{self.branch_lookup: branch_param}) if branch_param else qs
        if getattr(user, "branch_id", None):
            return qs.filter(
                Q(**{self.branch_lookup: user.branch_id}) | Q(**{f"{self.branch_lookup}__isnull": True})
            )
        return qs


class BranchViewSet(viewsets.ModelViewSet):
    """Company branches/offices. ADMIN manages, everyone can read."""
    queryset = Branch.objects.all()
    serializer_class = BranchSerializer
    filterset_fields = ["is_active", "country"]
    search_fields = ["code", "name", "city"]

    def get_permissions(self):
        if self.action in ("list", "retrieve"):
            return [IsAuthenticated()]
        return [IsAdmin()]


class UserViewSet(viewsets.ModelViewSet):
    """User management. Only ADMIN can create/edit."""
    queryset = User.objects.all()
    serializer_class = UserSerializer
    permission_classes = [IsAdmin]

    @action(detail=False, methods=["get", "patch"], permission_classes=[IsAuthenticated])
    def me(self, request):
        """GET/PATCH /api/users/me/ - Authenticated user's profile."""
        if request.method == "PATCH":
            serializer = UserSerializer(request.user, data=request.data, partial=True)
            serializer.is_valid(raise_exception=True)
            serializer.save()
            return Response(serializer.data)
        return Response(UserSerializer(request.user).data)

    @action(detail=False, methods=["post"], url_path="change-password", permission_classes=[IsAuthenticated])
    def change_password(self, request):
        """POST /api/users/change-password/ - Change password."""
        if settings.DEMO_MODE:
            return Response({"error": "Password change is disabled in the demo environment."}, status=status.HTTP_403_FORBIDDEN)
        user = request.user
        current = request.data.get("current_password", "")
        new_pw = request.data.get("new_password", "")
        if not user.check_password(current):
            return Response({"error": "Current password is incorrect."}, status=status.HTTP_400_BAD_REQUEST)
        if len(new_pw) < 6:
            return Response({"error": "The new password must be at least 6 characters long."}, status=status.HTTP_400_BAD_REQUEST)
        user.set_password(new_pw)
        user.save()
        return Response({"message": "Password updated successfully."})


# ==============================================================================
# (1) 360° Master File
# ==============================================================================
class ClientViewSet(viewsets.ModelViewSet):
    """
    # (1) 360° Master File
    Client CRUD. ADMIN and SALES can create/edit.
    """
    queryset = Client.objects.prefetch_related("contacts").all()
    serializer_class = ClientSerializer
    permission_classes = [IsAdminOrSales]
    filterset_fields = ["risk_status", "is_complex"]
    search_fields = ["business_name", "tax_id", "email"]
    ordering_fields = ["business_name", "created_at", "risk_status"]

    @action(detail=True, methods=["get"])
    def margin(self, request, pk=None):
        """
        # (20) Margin Dashboard
        Net profitability report by client (Revenue vs Expenses).
        Consolidates data from Sales (8), Hours (12), and Expenses (18).
        """
        from django.db.models import Sum, Q
        from .models import Invoice, TimeEntry, Expense
        import datetime

        client = self.get_object()

        # Revenue: paid invoices — Invoice ya no cuelga del CRM Client legacy (EPIC-17), sin datos aquí.
        invoices = Invoice.objects.none()
        total_revenue = invoices.aggregate(total=Sum("total"))["total"] or Decimal("0.00")

        # Expenses: direct expenses related to the client
        expenses = Expense.objects.filter(
            client=client
        )
        total_expenses = expenses.aggregate(total=Sum("amount"))["total"] or Decimal("0.00")

        # Hours: team hours dedicated to the client
        time_entries = TimeEntry.objects.filter(
            client=client
        )
        total_labor_cost = time_entries.aggregate(total=Sum("amount"))["total"] or Decimal("0.00")

        gross_margin = total_revenue - total_expenses - total_labor_cost
        margin_percent = (gross_margin / total_revenue * 100) if total_revenue != 0 else Decimal("0.00")

        return Response({
            "total_revenue": float(total_revenue),
            "total_expenses": float(total_expenses),
            "total_labor_cost": float(total_labor_cost),
            "gross_margin": float(gross_margin),
            "margin_percent": float(margin_percent),
        })


# ==============================================================================
# (11) Dashboard
# ==============================================================================
class DashboardViewSet(viewsets.ViewSet):
    """
    GET /api/dashboard/
    Dashboard with key metrics: revenue, expenses, new clients, active projects, etc.
    """
    permission_classes = [IsAuthenticated]

    def list(self, request):
        from django.utils import timezone
        import datetime

        today = timezone.now().date()
        last_30_days = today - datetime.timedelta(days=30)

        # Revenue from the last 30 days
        revenue = Invoice.objects.filter(
            date__gte=last_30_days,
            status=Invoice.Status.PAID
        ).aggregate(total=Sum("total"))["total"] or Decimal("0.00")

        # New clients in the last 30 days
        new_clients_count = Client.objects.filter(
            created_at__gte=last_30_days
        ).count()

        # Active projects
        active_projects_count = Project.objects.filter(
            status=Project.Status.IN_PROGRESS
        ).count()

        # Open opportunities
        open_opportunities_count = Opportunity.objects.filter(
            status=Opportunity.Status.LEAD
        ).count()

        return Response({
            "revenue_30d": float(revenue),
            "new_clients_30d": new_clients_count,
            "active_projects": active_projects_count,
            "open_opportunities": open_opportunities_count,
        })


# ==============================================================================
# (12) Project Management
# ==============================================================================
class ProjectViewSet(viewsets.ModelViewSet):
    """Project CRUD."""
    queryset = Project.objects.select_related("client").all()
    serializer_class = ProjectSerializer
    permission_classes = [IsAdminOrSales]
    filterset_fields = ["client", "status"]
    search_fields = ["name"]

    @action(detail=True, methods=["get"])
    def budget(self, request, pk=None):
        """
        # (13) Project Budget
        Shows the breakdown of budget lines for a project.
        """
        project = self.get_object()
        lines = project.budget_lines.all()
        return Response([
            {
                "id": str(l.pk),
                "category": l.category,
                "concept": l.concept,
                "amount": float(l.planned_amount),
                "month": l.month,
                "phase": l.phase,
            }
            for l in lines
        ])


# ==============================================================================
# (13) Milestone Management
# ==============================================================================
class MilestoneViewSet(viewsets.ModelViewSet):
    """Project milestone CRUD."""
    queryset = Milestone.objects.select_related(
        "project", "shipment", "booking", "container"
    ).all()
    serializer_class = MilestoneSerializer
    permission_classes = [IsAdminOrSales]
    filterset_fields = ["project", "shipment", "booking", "container", "status"]
    search_fields = ["code", "name", "location"]


# ==============================================================================
# (14) Expense Management
# ==============================================================================
class ExpenseViewSet(viewsets.ModelViewSet):
    """Expense CRUD."""
    queryset = Expense.objects.select_related("client").all()
    serializer_class = ExpenseSerializer
    permission_classes = [IsAdminOrSales]
    filterset_fields = ["client", "project", "billable"]
    search_fields = ["description"]


# ==============================================================================
# (15) Asset Management
# ==============================================================================
class AssetViewSet(viewsets.ModelViewSet):
    """Asset CRUD."""
    queryset = Asset.objects.all()
    serializer_class = AssetSerializer
    permission_classes = [IsAdmin]
    search_fields = ["name", "serial_number"]


# ==============================================================================
# (16) Activity Log
# ==============================================================================
class ActivityLogViewSet(viewsets.ModelViewSet):
    """Activity log CRUD."""
    queryset = ActivityLog.objects.all()
    serializer_class = ActivityLogSerializer
    permission_classes = [IsAdmin]
    filterset_fields = ["user", "client", "activity_type"]
    search_fields = ["description"]


# ==============================================================================
# (17) Notifications
# ==============================================================================
class NotificationViewSet(viewsets.ModelViewSet):
    """Notification CRUD."""
    queryset = Notification.objects.all()
    serializer_class = NotificationSerializer
    permission_classes = [IsAuthenticated]
    filterset_fields = ["user", "read"]


# ==============================================================================
# (18) Document Management
# ==============================================================================
class DocumentViewSet(viewsets.ModelViewSet):
    """Document CRUD."""
    queryset = Document.objects.select_related("client", "uploaded_by").all()
    serializer_class = DocumentSerializer
    permission_classes = [IsAuthenticated]
    filterset_fields = ["client", "is_signed"]
    search_fields = ["name"]


# ==============================================================================
# (19) Invoice Lines
# ==============================================================================
class InvoiceLineViewSet(viewsets.ModelViewSet):
    """Invoice line CRUD."""
    queryset = InvoiceLine.objects.select_related("invoice", "product").all()
    serializer_class = InvoiceLineSerializer
    permission_classes = [IsAdminOrSales]
    filterset_fields = ["invoice"]


# ==============================================================================
# (20) Credit Notes
# ==============================================================================
class CreditNoteViewSet(viewsets.ModelViewSet):
    """Credit note CRUD."""
    queryset = CreditNote.objects.select_related("invoice").all()
    serializer_class = CreditNoteSerializer
    permission_classes = [IsAdminOrFinance]
    filterset_fields = ["invoice", "status"]
    search_fields = ["credit_note_number", "invoice__invoice_number", "reason"]


# ==============================================================================
# (21) Contracts
# ==============================================================================
class ContractViewSet(viewsets.ModelViewSet):
    """Contract CRUD."""
    queryset = Contract.objects.select_related("client", "opportunity").all()
    serializer_class = ContractSerializer
    permission_classes = [IsAdminOrFinance]
    filterset_fields = ["client", "status"]
    search_fields = ["title", "contract_number"]

    @action(detail=False, methods=["get"])
    def by_party(self, request, party_id=None):
        """
        GET /api/contracts/by_party/?party_id=<id>
        Filter contracts by party_id (client).
        """
        party_id = party_id or request.query_params.get("party_id")

        if not party_id:
            return Response(
                {"detail": "party_id is required as URL parameter or query param."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            queryset = self.get_queryset().filter(client_id=party_id)
            serializer = self.get_serializer(queryset, many=True)
            return Response(serializer.data)
        except Exception as e:
            return Response(
                {"detail": str(e)},
                status=status.HTTP_400_BAD_REQUEST,
            )


# ==============================================================================
# Global Search
# ==============================================================================
class GlobalSearchView(viewsets.ViewSet):
    """
    GET /api/search/?q=term
    Global operational search across NVOCC and legacy ERP domains.
    """
    permission_classes = [IsAuthenticated]

    def _result(self, obj, label, result_type, subtitle="", url=None):
        return {
            "id": str(obj.pk),
            "label": str(label or obj.pk),
            "type": result_type,
            "subtitle": str(subtitle or ""),
            "url": url,
        }

    def _limited(self, queryset, query_filter, q, max_results=5):
        return queryset.filter(query_filter).distinct()[:max_results]

    def list(self, request):
        q = request.query_params.get("q", "").strip()
        if not q:
            return Response({})

        max_results = 8
        parties = self._limited(
            Party.objects.prefetch_related("roles"),
            Q(name__icontains=q) | Q(tax_id__icontains=q) | Q(email__icontains=q) | Q(roles__name__icontains=q),
            q,
            max_results,
        )
        clients = self._limited(
            Client.objects.all(),
            Q(business_name__icontains=q) | Q(tax_id__icontains=q) | Q(email__icontains=q),
            q,
            max_results,
        )
        locations = self._limited(Location.objects.all(), Q(name__icontains=q) | Q(address__icontains=q) | Q(city__icontains=q) | Q(country__icontains=q), q, max_results)
        routes = self._limited(
            Route.objects.select_related("origin_location", "destination_location"),
            Q(origin_location__name__icontains=q) | Q(origin_location__unlocode__icontains=q) | Q(destination_location__name__icontains=q) | Q(destination_location__unlocode__icontains=q) | Q(origin_country__icontains=q) | Q(destination_country__icontains=q),
            q,
            max_results,
        )
        rate_concepts = self._limited(RateConcept.objects.all(), Q(code__icontains=q) | Q(name__icontains=q) | Q(category__icontains=q) | Q(notes__icontains=q), q, max_results)
        tariffs = self._limited(
            Quotation.objects.select_related("route", "customer_party", "currency"),
            Q(quotation_number__icontains=q) | Q(title__icontains=q) | Q(customer_party__name__icontains=q) | Q(route__origin_location__name__icontains=q) | Q(route__destination_location__name__icontains=q),
            q,
            max_results,
        )
        quotations = tariffs
        bookings = self._limited(Booking.objects.select_related("customer_party", "quotation"), Q(booking_number__icontains=q) | Q(customer_party__name__icontains=q) | Q(quotation__quotation_number__icontains=q) | Q(notes__icontains=q), q, max_results)
        shipments = self._limited(Shipment.objects.select_related("customer_party", "route"), Q(shipment_number__icontains=q) | Q(customer_party__name__icontains=q) | Q(vessel__icontains=q) | Q(voyage__icontains=q) | Q(notes__icontains=q), q, max_results)
        cargo = self._limited(Cargo.objects.select_related("shipment"), Q(description__icontains=q) | Q(commodity__icontains=q) | Q(hs_code__icontains=q) | Q(shipment__shipment_number__icontains=q), q, max_results)
        packages = self._limited(Package.objects.select_related("cargo"), Q(marks_and_numbers__icontains=q) | Q(package_type__icontains=q) | Q(cargo__description__icontains=q), q, max_results)
        containers = self._limited(Container.objects.select_related("shipment"), Q(container_number__icontains=q) | Q(seal_number__icontains=q) | Q(shipment__shipment_number__icontains=q), q, max_results)
        bills = self._limited(BillOfLading.objects.select_related("shipment", "customer_party"), Q(bl_number__icontains=q) | Q(shipment__shipment_number__icontains=q) | Q(customer_party__name__icontains=q), q, max_results)
        instructions = self._limited(ShippingInstruction.objects.select_related("shipment", "bill_of_lading"), Q(instruction_number__icontains=q) | Q(shipment__shipment_number__icontains=q) | Q(bill_of_lading__bl_number__icontains=q) | Q(cargo_description__icontains=q), q, max_results)
        milestones = self._limited(Milestone.objects.all(), Q(code__icontains=q) | Q(name__icontains=q) | Q(location__icontains=q) | Q(notes__icontains=q), q, max_results)
        events = self._limited(EventTracking.objects.select_related("shipment", "booking", "container", "milestone"), Q(event_code__icontains=q) | Q(event_type__icontains=q) | Q(location__icontains=q) | Q(source__icontains=q) | Q(notes__icontains=q) | Q(shipment__shipment_number__icontains=q) | Q(booking__booking_number__icontains=q) | Q(container__container_number__icontains=q), q, max_results)
        invoices = self._limited(Invoice.objects.select_related("customer_party"), Q(invoice_number__icontains=q) | Q(customer_party__name__icontains=q) | Q(customer_name_frozen__icontains=q), q, max_results)
        opportunities = self._limited(Opportunity.objects.select_related("client"), Q(client__business_name__icontains=q) | Q(product_description__icontains=q) | Q(status__icontains=q), q, max_results)
        contracts = self._limited(Contract.objects.select_related("client"), Q(title__icontains=q) | Q(contract_number__icontains=q) | Q(client__business_name__icontains=q), q, max_results)
        projects = self._limited(Project.objects.select_related("client"), Q(name__icontains=q) | Q(client__business_name__icontains=q), q, max_results)
        employees = self._limited(Employee.objects.all(), Q(first_name__icontains=q) | Q(last_name__icontains=q) | Q(email_mindden__icontains=q) | Q(email_personal__icontains=q) | Q(team__icontains=q), q, max_results)

        return Response({
            "parties": [
                self._result(p, p.name, "party", ", ".join(p.roles.values_list("name", flat=True)[:3]) or p.tax_id, "/parties")
                for p in parties
            ],
            "clients": [
                self._result(c, c.business_name, "client", c.tax_id, f"/clients/{c.pk}")
                for c in clients
            ],
            "locations": [self._result(l, l.name, "location", f"{l.city}, {l.country}", "/locations") for l in locations],
            "routes": [self._result(r, str(r), "route", r.operation_direction, "/routes") for r in routes],
            "rate_concepts": [self._result(rc, f"{rc.code} - {rc.name}", "rate_concept", rc.category, "/rate-concepts") for rc in rate_concepts],
            "tariffs": [self._result(t, t.title or t.quotation_number, "tariff", str(t.route) if t.route else t.quotation_number, f"/tariffs/{t.pk}") for t in tariffs],
            "quotations": [self._result(qt, qt.quotation_number, "quotation", qt.title, f"/quotations/{qt.pk}") for qt in quotations],
            "bookings": [self._result(b, b.booking_number, "booking", b.customer_party.name if b.customer_party_id else "", f"/bookings/{b.pk}") for b in bookings],
            "shipments": [self._result(s, s.shipment_number, "shipment", f"{s.operation_type} {s.vessel} {s.voyage}".strip(), f"/shipments/{s.pk}") for s in shipments],
            "cargo": [self._result(c, c.description, "cargo", c.shipment.shipment_number if c.shipment_id else c.commodity, f"/cargo/{c.pk}") for c in cargo],
            "packages": [self._result(p, p.marks_and_numbers or p.package_type, "package", p.cargo.description if p.cargo_id else p.package_type, f"/packages/{p.pk}") for p in packages],
            "containers": [self._result(c, c.container_number, "container", c.seal_number or (c.shipment.shipment_number if c.shipment_id else ""), f"/containers/{c.pk}") for c in containers],
            "bills_of_lading": [self._result(bl, bl.bl_number, "bill_of_lading", bl.shipment.shipment_number if bl.shipment_id else bl.bl_type, f"/bills-of-lading/{bl.pk}") for bl in bills],
            "shipping_instructions": [self._result(si, si.instruction_number, "shipping_instruction", si.shipment.shipment_number if si.shipment_id else si.status, f"/shipping-instructions/{si.pk}") for si in instructions],
            "milestones": [self._result(m, m.name, "milestone", m.code or m.location, f"/milestones/{m.pk}") for m in milestones],
            "event_tracking": [self._result(e, e.event_code, "event_tracking", e.location or e.event_type, f"/event-trackings/{e.pk}") for e in events],
            "invoices": [
                self._result(i, i.invoice_number, "invoice", i.customer_name_frozen, f"/finance?tab=invoices&id={i.pk}")
                for i in invoices
            ],
            "opportunities": [
                self._result(o, o.client.business_name, "opportunity", o.product_description or o.status, f"/opportunities/{o.pk}")
                for o in opportunities
            ],
            "contracts": [self._result(ct, ct.title, "contract", ct.contract_number, f"/contracts/{ct.pk}") for ct in contracts],
            "projects": [
                self._result(p, p.name, "project", str(p.client), f"/projects/{p.pk}")
                for p in projects
            ],
            "employees": [self._result(e, e.full_name, "employee", e.team, f"/hr/{e.pk}") for e in employees],
        })

# ==============================================================================
# EPIC-02 Master Data - Port, Location, Route
# ==============================================================================


class LocationViewSet(viewsets.ModelViewSet):
    """Operational location CRUD."""
    queryset = Location.objects.all()
    serializer_class = LocationSerializer
    permission_classes = [IsAdminOrSales]
    filterset_fields = ["mode", "location_type", "country", "state_province", "city", "is_active", "parent_location", "operator_party"]
    search_fields = ["name", "unlocode", "iata_code", "scac_code", "terminal_code", "address", "operator_name", "contact_name", "contact_email", "contact_phone"]

    def get_queryset(self):
        queryset = super().get_queryset().select_related(
            "parent_location", "operator_party"
        )
        has_unlocode = self.request.query_params.get("has_unlocode")
        mode = self.request.query_params.get("mode")
        if mode:
            queryset = queryset.filter(mode=mode)
        if has_unlocode is not None:
            has_unlocode = has_unlocode.lower() in {"1", "true", "yes", "on"}
            if has_unlocode:
                queryset = queryset.exclude(unlocode="").order_by("unlocode", "name")
            else:
                queryset = queryset.filter(unlocode="").order_by("name")
        else:
            queryset = queryset.order_by("country", "city", "parent_location__name", "location_type", "terminal_code", "name", "id")
        return queryset

    @action(detail=False, methods=["get"], url_path="unlocode-countries")
    def unlocode_countries(self, request):
        countries = (
            Location.objects.exclude(unlocode="")
            .order_by("country")
            .values_list("country", flat=True)
            .distinct()
        )
        return Response({"results": list(countries), "count": countries.count()})

    @action(detail=False, methods=["get"], url_path="sea-port-countries")
    def sea_port_countries(self, request):
        countries = (
            Location.objects.filter(
                Q(location_type=Location.LocationType.PORT)
                | Q(location_type=Location.LocationType.SEAPORT_TERMINAL)
            )
            .order_by("country")
            .values_list("country", flat=True)
            .distinct()
        )
        return Response({"results": list(countries), "count": countries.count()})

    @action(detail=False, methods=["get"], url_path="countries")
    def countries(self, request):
        countries = (
            Location.objects.exclude(country="")
            .order_by("country")
            .values_list("country", flat=True)
            .distinct()
        )
        return Response({"results": list(countries), "count": countries.count()})


class RouteViewSet(viewsets.ModelViewSet):
    """TradeLane CRUD."""
    serializer_class = RouteSerializer
    permission_classes = [IsAdminOrSales]
    filterset_fields = ["mode", "operation_direction", "origin_country", "destination_country"]
    search_fields = ["origin_location__name", "destination_location__name"]
    queryset = Route.objects.select_related(
        "origin_location", "destination_location", "preferred_correspondent"
    ).prefetch_related("legs")


class ScheduleViewSet(viewsets.ModelViewSet):
    """Carrier schedule / call CRUD."""
    queryset = Schedule.objects.select_related(
        "route",
        "route__origin_location",
        "route__destination_location",
        "carrier",
    ).prefetch_related("carrier__roles").all()
    serializer_class = ScheduleSerializer
    permission_classes = [IsAdminOrSales]
    filterset_fields = ["status", "transport_unit", "route", "carrier", "route__mode"]
    search_fields = [
        "schedule_number",
        "service_name",
        "voyage",
        "carrier__name",
        "route__origin_location__name",
        "route__destination_location__name",
    ]


class CurrencyViewSet(viewsets.ModelViewSet):
    """Currency CRUD — only top 10 for FX tracking."""
    TOP_CURRENCIES = {"EUR", "USD", "GBP", "JPY", "CNY", "CHF", "AUD", "CAD", "HKD", "SGD"}
    queryset = Currency.objects.filter(code__in=TOP_CURRENCIES, is_active=True).order_by("code")
    serializer_class = CurrencySerializer
    permission_classes = [PublicReadOnly]
    search_fields = ["code", "name"]


class ExchangeRateViewSet(viewsets.ModelViewSet):
    queryset = ExchangeRate.objects.select_related("from_currency", "to_currency").all()
    serializer_class = ExchangeRateSerializer
    permission_classes = [PublicReadOnly]
    filterset_fields = ["from_currency", "to_currency", "date", "source"]
    search_fields = ["from_currency__code", "to_currency__code"]

    @action(detail=False, methods=["get"], permission_classes=[])
    def timeseries(self, request):
        """
        GET /api/exchange-rates/timeseries/?from_currency=EUR&days=365
        Retorna tasas en formato Frankfurter-compatible: {date: {to_code: rate}}.
        Calcula cross-rates desde cualquier moneda (ej. GBP->USD).
        """
        from datetime import date, timedelta
        from decimal import Decimal

        from_code = request.query_params.get("from_currency", "EUR").upper()
        days = int(request.query_params.get("days", 7))

        try:
            from_curr = Currency.objects.get(code=from_code)
        except Currency.DoesNotExist:
            return Response({"error": f"Currency {from_code} not found"}, status=400)

        start_date = date.today() - timedelta(days=days)

        if from_code == "EUR":
            # Directo: tenemos EUR->X en la BD
            rates = (
                ExchangeRate.objects
                .filter(from_currency=from_curr, date__gte=start_date, source="ECB")
                .select_related("to_currency")
                .order_by("date")
            )
            result = {}
            for rate in rates:
                date_str = rate.date.isoformat()
                if date_str not in result:
                    result[date_str] = {}
                result[date_str][rate.to_currency.code] = float(rate.rate)
        else:
            # Cross-rate: necesitamos EUR->from_code y EUR->X, luego calcular from_code->X
            eur = Currency.objects.get(code="EUR")
            # Todas las tasas EUR->*
            eur_rates = (
                ExchangeRate.objects
                .filter(from_currency=eur, date__gte=start_date, source="ECB")
                .select_related("to_currency")
                .order_by("date")
            )

            result = {}
            for rate in eur_rates:
                date_str = rate.date.isoformat()
                if date_str not in result:
                    result[date_str] = {}

                if rate.to_currency.code == from_code:
                    # EUR->from_code rate found; use as pivot
                    continue

                # Calcular: from_code->to_code = 1 / (EUR->from_code) * (EUR->to_code)
                # Necesitamos la tasa EUR->from_code para este día
                pivot_rate = (
                    ExchangeRate.objects
                    .filter(
                        from_currency=eur,
                        to_currency__code=from_code,
                        date=rate.date,
                        source="ECB"
                    )
                    .values_list("rate", flat=True)
                    .first()
                )

                if pivot_rate and pivot_rate != 0:
                    cross_rate = float(rate.rate / Decimal(str(pivot_rate)))
                    result[date_str][rate.to_currency.code] = cross_rate

        return Response({
            "base": from_code,
            "rates": result,
            "date": (date.today()).isoformat(),
        })


class IncotermViewSet(viewsets.ModelViewSet):
    queryset = Incoterm.objects.all()
    serializer_class = IncotermSerializer
    permission_classes = [PublicReadOnly]
    filterset_fields = ["mode_scope", "is_active"]
    search_fields = ["code", "name"]


class PackageTypeViewSet(viewsets.ModelViewSet):
    queryset = PackageType.objects.filter(is_active=True)
    serializer_class = PackageTypeSerializer
    permission_classes = [PublicReadOnly]
    search_fields = ["code", "name"]


class ContainerTypeViewSet(viewsets.ModelViewSet):
    queryset = ContainerType.objects.filter(is_active=True)
    serializer_class = ContainerTypeSerializer
    permission_classes = [PublicReadOnly]
    filterset_fields = ["is_reefer", "is_special"]
    search_fields = ["iso_code", "name"]


class SurchargeCatalogViewSet(viewsets.ModelViewSet):
    queryset = SurchargeCatalog.objects.filter(is_active=True)
    serializer_class = SurchargeCatalogSerializer
    permission_classes = [PublicReadOnly]
    filterset_fields = ["mode", "unit", "is_mandatory"]
    search_fields = ["code", "name"]


class DocumentTypeViewSet(viewsets.ModelViewSet):
    queryset = DocumentType.objects.filter(is_active=True)
    serializer_class = DocumentTypeSerializer
    permission_classes = [PublicReadOnly]
    filterset_fields = ["mode", "is_required_export", "is_required_import"]
    search_fields = ["code", "name"]


class CustomsRegimeViewSet(viewsets.ModelViewSet):
    queryset = CustomsRegime.objects.filter(is_active=True)
    serializer_class = CustomsRegimeSerializer
    permission_classes = [PublicReadOnly]
    filterset_fields = ["direction", "requires_guarantee", "requires_fumigation"]
    search_fields = ["code", "name", "dua_code"]


class HSCodeViewSet(viewsets.ModelViewSet):
    queryset = HSCode.objects.filter(is_active=True)
    serializer_class = HSCodeSerializer
    permission_classes = [PublicReadOnly]
    filterset_fields = ["chapter", "dg_related"]
    search_fields = ["code", "description", "chapter", "heading"]


class QuotationViewSet(BranchScopedMixin, viewsets.ModelViewSet):
    """NVOCC Quotation CRUD."""
    queryset = Quotation.objects.select_related(
        "client", "customer_party", "route", "route__origin_location", "route__destination_location",
        "currency", "opportunity"
    ).all()
    serializer_class = QuotationSerializer
    permission_classes = [IsCommercial]
    filterset_fields = ["status", "customer_party", "route", "currency", "validity_date", "mode", "operation_direction", "transport", "service_scope"]
    search_fields = ["quotation_number", "title", "customer_party__name", "client__business_name"]

    def _pick_tariff(self, quotation: Quotation) -> Tariff | None:
        if not quotation.route_id:
            return None
        on_date = quotation.validity_date or timezone.now().date()
        tariffs = (
            Tariff.objects.select_related("route", "carrier", "currency")
            .prefetch_related("lines")
            .filter(
                route=quotation.route,
                is_active=True,
                status__in=[Tariff.Status.ACTIVE, Tariff.Status.DRAFT],
                valid_from__lte=on_date,
                valid_to__gte=on_date,
            )
            .order_by("-valid_from", "-created_at")
        )
        if quotation.customer_party_id:
            applicable = tariffs.filter(
                Q(scope_mode=Tariff.ScopeMode.GENERAL)
                | Q(scope_mode=Tariff.ScopeMode.PARENT_ONLY, customer_party=quotation.customer_party)
                | Q(scope_mode=Tariff.ScopeMode.SELECTED_BRANCHES, applicable_parties=quotation.customer_party)
            ).distinct()
            tariff = applicable.first()
            if tariff:
                return tariff
        return tariffs.first()

    @action(detail=True, methods=["post"], url_path="apply-tariff")
    def apply_tariff(self, request, pk=None):
        quotation = self.get_object()
        if not quotation.route_id:
            return Response({"detail": "Quotation needs a route before applying a tariff."}, status=status.HTTP_400_BAD_REQUEST)

        tariff = self._pick_tariff(quotation)
        if not tariff:
            return Response({"detail": "No active tariff found for this route and date."}, status=status.HTTP_404_NOT_FOUND)

        container_breakdown = request.data.get("containers") or []

        quotation.currency = quotation.currency or tariff.currency
        rating = TariffRatingService(quotation, tariff, container_breakdown=container_breakdown)
        try:
            rating.rate()
        except TariffRatingError as exc:
            return Response(
                {"detail": str(exc), "blocking": exc.blocking},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            created = rating.persist()
            quotation.save(update_fields=["currency", "updated_at"])
            quotation.recalculate_total()

        return Response(
            {
                "quotation": QuotationSerializer(quotation, context={"request": request}).data,
                "tariff": TariffSerializer(tariff, context={"request": request}).data,
                "lines_created": len(created),
                "warnings": rating.warnings,
                "margin_summary": rating.margin_summary(),
            },
            status=status.HTTP_200_OK,
        )

    @action(detail=True, methods=["post"], url_path="create-booking")
    def create_booking(self, request, pk=None):
        quotation = self.get_object()

        existing_booking = quotation.bookings.order_by("created_at").first()
        if existing_booking:
            serializer = BookingSerializer(existing_booking, context={"request": request})
            return Response(
                {
                    "booking": serializer.data,
                    "created": False,
                    "detail": "Booking already exists for this quotation.",
                },
                status=status.HTTP_200_OK,
            )

        if quotation.status != Quotation.Status.ACCEPTED:
            return Response(
                {"detail": "Only accepted quotations can be converted to bookings."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not quotation.customer_party_id:
            return Response(
                {"detail": "Quotation needs a customer party before creating a booking."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        reference = quotation.quotation_number or str(quotation.id)[:8].upper()
        booking_number = f"BKG-{reference}"
        suffix = 1
        while Booking.objects.filter(booking_number=booking_number).exists():
            suffix += 1
            booking_number = f"BKG-{reference}-{suffix}"

        notes = [f"Created from quotation {reference}."]
        if quotation.currency_id:
            notes.append(f"Quotation currency: {quotation.currency.code}.")
        if quotation.notes:
            notes.append(quotation.notes)

        with transaction.atomic():
            booking = Booking.objects.create(
                booking_number=booking_number,
                customer_party=quotation.customer_party,
                quotation=quotation,
                route=quotation.route,
                pol_location=quotation.pol_location,
                pod_location=quotation.pod_location,
                incoterm=quotation.incoterm,
                cargo_type=quotation.cargo_type,
                packages_count=quotation.packages_count,
                gross_weight_kg=quotation.gross_weight_kg,
                volume_cbm=quotation.volume_cbm,
                mode=quotation.mode,
                operation_direction=quotation.operation_direction,
                transport=quotation.transport,
                service_scope=quotation.service_scope,
                status=Booking.Status.REQUESTED,
                notes="\\n\\n".join(notes),
            )

        serializer = BookingSerializer(booking, context={"request": request})
        return Response(
            {"booking": serializer.data, "created": True},
            status=status.HTTP_201_CREATED,
        )


class QuotationLineViewSet(viewsets.ModelViewSet):
    """Quotation line CRUD."""
    queryset = QuotationLine.objects.select_related(
        "quotation", "rate_concept", "currency"
    ).all()
    serializer_class = QuotationLineSerializer
    permission_classes = [IsCommercial]
    filterset_fields = ["quotation", "line_type", "rate_concept", "charge_unit", "currency"]


class BookingViewSet(BranchScopedMixin, viewsets.ModelViewSet):
    """NVOCC Booking CRUD."""
    queryset = Booking.objects.select_related(
        "customer_party", "quotation", "route", "route__origin_location", "route__destination_location"
    ).all()
    serializer_class = BookingSerializer
    permission_classes = [IsAdminOrSales]
    filterset_fields = ["status", "customer_party", "quotation", "route", "route__origin_location", "route__destination_location", "mode", "operation_direction", "transport", "service_scope"]
    search_fields = ["booking_number", "customer_party__name", "quotation__quotation_number"]

    @action(detail=True, methods=["get"], url_path="overview")
    def overview(self, request, pk=None):
        booking = self.get_object()
        return Response({
            "booking": BookingSerializer(booking, context={"request": request}).data,
            "shipments": ShipmentSerializer(booking.shipments.select_related("customer_party", "route", "file").prefetch_related("bookings"), many=True, context={"request": request}).data,
            "transport_documents": TransportDocumentSerializer(booking.transport_documents.select_related("file", "booking", "shipment", "container", "bill_of_lading", "shipping_instruction"), many=True, context={"request": request}).data,
            "blockers": OperationalBlockerSerializer(booking.operational_blockers.select_related("file", "booking", "shipment", "container", "transport_document"), many=True, context={"request": request}).data,
        })

    @action(detail=True, methods=["get"], url_path="margin")
    def margin(self, request, pk=None):
        booking = self.get_object()
        lines = booking.finance_export_lines.all()
        sell_total = sum(line.sell_amount for line in lines)
        cost_total = sum(line.cost_amount for line in lines)
        margin = sell_total - cost_total
        return Response(
            {
                "booking": booking.booking_number,
                "sell_total": float(sell_total),
                "cost_total": float(cost_total),
                "margin": float(margin),
                "margin_pct": float((margin / sell_total * 100) if sell_total else 0),
            }
        )

    @action(detail=True, methods=["post"], url_path="create-shipment", permission_classes=[IsOperations])
    def create_shipment(self, request, pk=None):
        booking = self.get_object()

        existing_shipment = booking.shipments.order_by("created_at").first()
        if existing_shipment:
            serializer = ShipmentSerializer(existing_shipment, context={"request": request})
            return Response(
                {
                    "shipment": serializer.data,
                    "created": False,
                    "detail": "Shipment already exists for this booking.",
                },
                status=status.HTTP_200_OK,
            )

        if booking.status != Booking.Status.CONFIRMED:
            return Response(
                {"detail": "Only confirmed bookings can be converted to shipments."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        operation_type = request.data.get("operation_type") or Shipment.OperationType.LCL
        valid_operation_types = {choice[0] for choice in Shipment.OperationType.choices}
        if operation_type not in valid_operation_types:
            return Response(
                {"detail": "Invalid shipment operation type."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        reference = booking.booking_number or str(booking.id)[:8].upper()
        shipment_number = f"SHP-{reference}"
        suffix = 1
        while Shipment.objects.filter(shipment_number=shipment_number).exists():
            suffix += 1
            shipment_number = f"SHP-{reference}-{suffix}"

        notes = [f"Created from booking {reference}."]
        if booking.quotation_id:
            notes.append(f"Quotation reference: {booking.quotation.quotation_number}.")
        if booking.notes:
            notes.append(booking.notes)

        with transaction.atomic():
            shipment = Shipment.objects.create(
                shipment_number=shipment_number if not booking.file_id else "",
                operation_type=operation_type,
                customer_party=booking.customer_party,
                route=booking.route,
                file=booking.file,
                mode=booking.mode,
                operation_direction=booking.operation_direction,
                transport=booking.transport,
                service_scope=booking.service_scope,
                pol_location=booking.pol_location,
                pod_location=booking.pod_location,
                status=Shipment.Status.PLANNED,
                notes="\\n\\n".join(notes),
            )
            shipment.bookings.add(booking)

        serializer = ShipmentSerializer(shipment, context={"request": request})
        return Response(
            {"shipment": serializer.data, "created": True},
            status=status.HTTP_201_CREATED,
        )


class ShipmentViewSet(BranchScopedMixin, viewsets.ModelViewSet):
    """NVOCC Shipment/Consolidation CRUD."""
    queryset = Shipment.objects.select_related(
        "customer_party", "route", "route__origin_location", "route__destination_location"
    ).prefetch_related("bookings").all()
    serializer_class = ShipmentSerializer
    permission_classes = [IsAdminOrSales]
    filterset_fields = ["status", "operation_type", "customer_party", "route", "bookings", "mode", "operation_direction", "transport", "service_scope"]
    search_fields = [
        "shipment_number", "customer_party__name", "vessel", "voyage",
        "bookings__booking_number",
    ]

    @action(detail=True, methods=["get"], url_path="overview")
    def overview(self, request, pk=None):
        shipment = self.get_object()
        return Response({
            "shipment": ShipmentSerializer(shipment, context={"request": request}).data,
            "bookings": BookingSerializer(shipment.bookings.select_related("customer_party", "quotation", "route", "route__origin_location", "route__destination_location", "file"), many=True, context={"request": request}).data,
            "containers": ContainerSerializer(shipment.containers.select_related("shipment"), many=True, context={"request": request}).data,
            "transport_documents": TransportDocumentSerializer(shipment.transport_documents.select_related("file", "booking", "shipment", "container", "bill_of_lading", "shipping_instruction"), many=True, context={"request": request}).data,
            "blockers": OperationalBlockerSerializer(shipment.operational_blockers.select_related("file", "booking", "shipment", "container", "transport_document"), many=True, context={"request": request}).data,
        })

    @action(detail=True, methods=["get"], url_path="margin")
    def margin(self, request, pk=None):
        shipment = self.get_object()
        lines = shipment.finance_export_lines.all()
        sell_total = sum(line.sell_amount for line in lines)
        cost_total = sum(line.cost_amount for line in lines)
        margin = sell_total - cost_total
        return Response({
            "shipment": shipment.shipment_number,
            "sell_total": float(sell_total),
            "cost_total": float(cost_total),
            "margin": float(margin),
            "margin_pct": float((margin / sell_total * 100) if sell_total else 0),
        })


class ContainerViewSet(viewsets.ModelViewSet):
    """NVOCC Container CRUD."""
    queryset = Container.objects.select_related("shipment").all()
    serializer_class = ContainerSerializer
    permission_classes = [IsAdminOrSales]
    filterset_fields = ["status", "container_type", "shipment", "shipment__mode", "shipment__operation_direction", "shipment__transport"]
    search_fields = ["container_number", "seal_number", "shipment__shipment_number"]


class EventTrackingViewSet(viewsets.ModelViewSet):
    """NVOCC Event Tracking CRUD."""
    queryset = EventTracking.objects.select_related(
        "shipment", "booking", "container", "milestone"
    ).all()
    serializer_class = EventTrackingSerializer
    permission_classes = [IsAdminOrSales]
    filterset_fields = [
        "shipment", "booking", "container", "milestone",
        "event_code", "event_type", "source",
    ]
    search_fields = [
        "event_code", "location", "source", "notes",
        "shipment__shipment_number", "booking__booking_number",
        "container__container_number", "milestone__name",
    ]


class ShipmentContainerViewSet(viewsets.ModelViewSet):
    """NVOCC Shipment-Container Assignment CRUD."""
    queryset = ShipmentContainer.objects.select_related("shipment", "container").all()
    serializer_class = ShipmentContainerSerializer
    permission_classes = [IsAdminOrSales]
    filterset_fields = ["shipment", "container", "role", "status"]
    search_fields = [
        "shipment__shipment_number", "container__container_number",
        "container__container_type", "seal_number",
    ]


class CargoViewSet(viewsets.ModelViewSet):
    """NVOCC Cargo CRUD."""
    queryset = Cargo.objects.select_related("shipment").all()
    serializer_class = CargoSerializer
    permission_classes = [IsAdminOrSales]
    filterset_fields = [
        "shipment", "hs_code", "commodity",
        "is_dangerous_goods", "is_temperature_controlled",
    ]
    search_fields = ["description", "hs_code", "commodity", "shipment__shipment_number"]


class PackageViewSet(viewsets.ModelViewSet):
    """NVOCC Package CRUD."""
    queryset = Package.objects.select_related("cargo", "cargo__shipment").all()
    serializer_class = PackageSerializer
    permission_classes = [IsAdminOrSales]
    filterset_fields = ["cargo", "package_type", "dimension_unit"]
    search_fields = [
        "marks_and_numbers", "package_type", "cargo__description",
        "cargo__shipment__shipment_number",
    ]


# EPIC-7: Use enhanced versions with PDF/XML generation, EDI send
BillOfLadingViewSet = BillOfLadingViewSetEpic7
ShippingInstructionViewSet = ShippingInstructionViewSetEpic7


class TransportDocumentViewSet(viewsets.ModelViewSet):
    queryset = TransportDocument.objects.select_related(
        "file", "booking", "shipment", "container", "bill_of_lading", "shipping_instruction"
    ).all()
    serializer_class = TransportDocumentSerializer
    permission_classes = [IsDocumentation]
    filterset_fields = ["doc_type", "status", "release_status", "file", "booking", "shipment", "container"]
    search_fields = [
        "doc_number",
        "file_number",
        "booking__booking_number",
        "shipment__shipment_number",
        "container__container_number",
        "bill_of_lading__bl_number",
        "shipping_instruction__instruction_number",
        "notes",
    ]

    def _set_status(self, request, pk, status_value, field="status"):
        document = self.get_object()
        setattr(document, field, status_value)
        document.save(update_fields=[field, "updated_at"])
        return Response(TransportDocumentSerializer(document, context={"request": request}).data)

    @action(detail=True, methods=["post"], url_path="send")
    def send(self, request, pk=None):
        return self._set_status(request, pk, TransportDocument.Status.SENT)

    @action(detail=True, methods=["post"], url_path="receive")
    def receive(self, request, pk=None):
        return self._set_status(request, pk, TransportDocument.Status.RECEIVED)

    @action(detail=True, methods=["post"], url_path="approve")
    def approve(self, request, pk=None):
        return self._set_status(request, pk, TransportDocument.Status.APPROVED)

    @action(detail=True, methods=["post"], url_path="release")
    def release(self, request, pk=None):
        document = self.get_object()
        document.release_status = TransportDocument.Status.RELEASED
        document.status = TransportDocument.Status.RELEASED
        document.save(update_fields=["release_status", "status", "updated_at"])
        return Response(TransportDocumentSerializer(document, context={"request": request}).data)

    @action(detail=True, methods=["post"], url_path="archive")
    def archive(self, request, pk=None):
        document = self.get_object()
        document.status = TransportDocument.Status.ARCHIVED
        document.save(update_fields=["status", "updated_at"])
        return Response(TransportDocumentSerializer(document, context={"request": request}).data)


class AirWaybillViewSet(RelatedBranchScopedMixin, viewsets.ModelViewSet):
    queryset = AirWaybill.objects.select_related(
        "shipment", "file", "shipper_party", "consignee_party", "notify_party",
        "issuing_carrier_party", "issuing_agent_party", "airport_of_departure", "airport_of_destination",
    ).all()
    serializer_class = AirWaybillSerializer
    permission_classes = [IsDocumentation]
    filterset_fields = ["shipment", "file", "awb_type", "charges_code"]
    search_fields = ["awb_number", "shipment__shipment_number", "shipper_party__name", "consignee_party__name"]

    @action(detail=True, methods=["get"], url_path="pdf")
    def pdf(self, request, pk=None):
        return render_document_pdf("documents/air_waybill.html", {"doc": self.get_object()}, "AWB")


class RoadConsignmentNoteViewSet(RelatedBranchScopedMixin, viewsets.ModelViewSet):
    queryset = RoadConsignmentNote.objects.select_related(
        "shipment", "file", "carrier_party", "sender_party", "consignee_party",
    ).all()
    serializer_class = RoadConsignmentNoteSerializer
    permission_classes = [IsDocumentation]
    filterset_fields = ["shipment", "file"]
    search_fields = ["cmr_number", "shipment__shipment_number", "sender_party__name", "consignee_party__name"]

    @action(detail=True, methods=["get"], url_path="pdf")
    def pdf(self, request, pk=None):
        return render_document_pdf("documents/road_consignment_note.html", {"doc": self.get_object()}, "CMR")


class RailConsignmentNoteViewSet(RelatedBranchScopedMixin, viewsets.ModelViewSet):
    queryset = RailConsignmentNote.objects.select_related(
        "shipment", "file", "carrier_party", "consignor_party", "consignee_party",
    ).all()
    serializer_class = RailConsignmentNoteSerializer
    permission_classes = [IsDocumentation]
    filterset_fields = ["shipment", "file"]
    search_fields = ["cim_number", "shipment__shipment_number", "consignor_party__name", "consignee_party__name"]

    @action(detail=True, methods=["get"], url_path="pdf")
    def pdf(self, request, pk=None):
        return render_document_pdf("documents/rail_consignment_note.html", {"doc": self.get_object()}, "CIM")


class PackingListViewSet(RelatedBranchScopedMixin, viewsets.ModelViewSet):
    queryset = PackingList.objects.select_related(
        "shipment", "booking", "file", "shipper_party", "consignee_party",
    ).all()
    serializer_class = PackingListSerializer
    permission_classes = [IsDocumentation]
    filterset_fields = ["shipment", "booking", "file"]
    search_fields = ["pl_number", "shipment__shipment_number", "booking__booking_number"]

    @action(detail=True, methods=["post"], url_path="recalculate-totals")
    def recalculate_totals(self, request, pk=None):
        packing_list = self.get_object()
        packing_list.recalculate_totals()
        return Response(PackingListSerializer(packing_list, context={"request": request}).data)

    @action(detail=True, methods=["get"], url_path="pdf")
    def pdf(self, request, pk=None):
        packing_list = self.get_object()
        packages = Package.objects.filter(cargo__shipment_id=packing_list.shipment_id) if packing_list.shipment_id else []
        return render_document_pdf("documents/packing_list.html", {"doc": packing_list, "packages": packages}, "PL")


class CustomsAuthorizationViewSet(RelatedBranchScopedMixin, viewsets.ModelViewSet):
    queryset = CustomsAuthorization.objects.select_related(
        "shipment", "booking", "file", "customs_regime", "broker_party",
    ).all()
    serializer_class = CustomsAuthorizationSerializer
    permission_classes = [IsAdminOrCustoms]
    filterset_fields = ["shipment", "booking", "customs_regime", "status"]
    search_fields = ["authorization_number", "shipment__shipment_number", "booking__booking_number"]

    @action(detail=True, methods=["get"], url_path="pdf")
    def pdf(self, request, pk=None):
        return render_document_pdf("documents/customs_authorization.html", {"doc": self.get_object()}, "CA")


class EDITransmissionLogViewSet(RelatedBranchScopedMixin, viewsets.ModelViewSet):
    queryset = EDITransmissionLog.objects.select_related("shipment").all()
    serializer_class = EDITransmissionLogSerializer
    permission_classes = [IsDocumentation]
    filterset_fields = ["shipment", "transmission_type", "status"]
    search_fields = ["shipment__shipment_number"]

    @action(detail=True, methods=["post"], url_path="transmit")
    def transmit(self, request, pk=None):
        transmission = self.get_object()
        if transmission.status != EDITransmissionLog.Status.QUEUED:
            return Response(
                {"detail": "Only QUEUED transmissions can be transmitted."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        # Simulated transmission: no real AMS/ISF gateway is integrated in this project.
        transmission.status = EDITransmissionLog.Status.SENT
        transmission.sent_at = timezone.now()
        transmission.response = "Simulated acknowledgement (no live EDI gateway configured)."
        transmission.save(update_fields=["status", "sent_at", "response"])
        return Response(EDITransmissionLogSerializer(transmission, context={"request": request}).data)


class CustomsDenylistEntryViewSet(viewsets.ModelViewSet):
    queryset = CustomsDenylistEntry.objects.all()
    serializer_class = CustomsDenylistEntrySerializer
    permission_classes = [IsAdminOrCustoms]
    filterset_fields = ["entry_type", "is_active"]
    search_fields = ["value", "reason"]


class CustomsDeclarationLineViewSet(RelatedBranchScopedMixin, viewsets.ModelViewSet):
    branch_lookup = "declaration__shipment__branch_id"
    queryset = CustomsDeclarationLine.objects.select_related("declaration", "hs_code").all()
    serializer_class = CustomsDeclarationLineSerializer
    permission_classes = [IsAdminOrCustoms]
    filterset_fields = ["declaration", "hs_code"]


class CustomsDeclarationViewSet(RelatedBranchScopedMixin, viewsets.ModelViewSet):
    queryset = CustomsDeclaration.objects.select_related(
        "file", "booking", "shipment", "customs_regime", "broker_party"
    ).prefetch_related("lines").all()
    serializer_class = CustomsDeclarationSerializer
    permission_classes = [IsAdminOrCustoms]
    filterset_fields = ["shipment", "booking", "status", "lane_result"]
    search_fields = ["declaration_number", "shipment__shipment_number", "booking__booking_number"]

    @action(detail=True, methods=["post"], url_path="submit")
    def submit(self, request, pk=None):
        declaration = self.get_object()
        if declaration.status != CustomsDeclaration.Status.DRAFT:
            return Response(
                {"detail": "Only DRAFT declarations can be submitted."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        declaration.status = CustomsDeclaration.Status.SUBMITTED
        declaration.submitted_at = timezone.now()
        declaration.save(update_fields=["status", "submitted_at"])
        declaration.compute_lane()
        declaration.refresh_from_db()
        return Response(CustomsDeclarationSerializer(declaration, context={"request": request}).data)


class AgentCommunicationPacketViewSet(viewsets.ModelViewSet):
    queryset = AgentCommunicationPacket.objects.select_related("file", "origin_agent", "destination_agent", "invoice", "credit_note").all()
    serializer_class = AgentCommunicationPacketSerializer
    permission_classes = [IsAdminOrSales]
    filterset_fields = ["status", "file", "origin_agent", "destination_agent"]
    search_fields = ["packet_number", "subject", "file__file_number", "origin_agent__name", "destination_agent__name", "notes"]


class OperationalBlockerViewSet(viewsets.ModelViewSet):
    queryset = OperationalBlocker.objects.select_related("file", "booking", "shipment", "container", "transport_document").all()
    serializer_class = OperationalBlockerSerializer
    permission_classes = [IsAdminOrSales]
    filterset_fields = ["blocker_type", "status", "is_active", "file", "booking", "shipment", "container", "transport_document"]
    search_fields = ["message", "file__file_number", "booking__booking_number", "shipment__shipment_number", "container__container_number", "transport_document__doc_number"]


# ==============================================================================
# EPIC-05 Commercial: Quotations and Rates
# ==============================================================================
class RateConceptViewSet(viewsets.ModelViewSet):
    queryset = RateConcept.objects.all()
    serializer_class = RateConceptSerializer
    permission_classes = [IsCommercial]
    filterset_fields = ["category", "default_unit", "is_active", "is_system"]
    search_fields = ["code", "name", "category", "notes"]

    def update(self, request, *args, **kwargs):
        if self.get_object().is_system:
            return Response(
                {"detail": "System concepts (from the surcharge catalog) are read-only."},
                status=status.HTTP_403_FORBIDDEN,
            )
        return super().update(request, *args, **kwargs)

    def destroy(self, request, *args, **kwargs):
        concept = self.get_object()
        if concept.is_system:
            return Response(
                {"detail": "System concepts (from the surcharge catalog) cannot be deleted."},
                status=status.HTTP_403_FORBIDDEN,
            )
        concept.is_active = False
        concept.save(update_fields=["is_active", "updated_at"])
        return Response(status=status.HTTP_204_NO_CONTENT)


class TariffViewSet(viewsets.ModelViewSet):
    queryset = Tariff.objects.select_related(
        "route",
        "route__origin_location",
        "route__destination_location",
        "carrier",
        "customer_party",
    ).prefetch_related("lines", "applicable_parties").all()
    serializer_class = TariffSerializer
    permission_classes = [IsCommercial]
    filterset_fields = ["status", "scope_mode", "is_active", "route", "carrier", "customer_party"]
    search_fields = [
        "tariff_number",
        "name",
        "notes",
        "route__origin_location__name",
        "route__destination_location__name",
        "carrier__name",
        "customer_party__name",
    ]

    def perform_create(self, serializer):
        serializer.save()


class ZoneViewSet(viewsets.ModelViewSet):
    serializer_class = ZoneSerializer
    permission_classes = [IsCommercial]
    filterset_fields = ["transport_mode", "region"]
    search_fields = ["code", "name"]

    def get_queryset(self):
        from django.db.models import Prefetch
        qs = Zone.objects.filter(is_active=True).prefetch_related(
            "locations",
            Prefetch("zone_countries")
        ).only("id", "code", "name", "description", "region", "transport_mode", "is_active")
        transport_mode = self.request.query_params.get("transport_mode")
        if transport_mode:
            qs = qs.filter(transport_mode=transport_mode)
        return qs



class ZoneCountryViewSet(viewsets.ModelViewSet):
    serializer_class = ZoneCountrySerializer
    permission_classes = [IsCommercial]
    filterset_fields = ["zone__transport_mode", "country"]

    def get_queryset(self):
        return ZoneCountry.objects.select_related("zone")


class TariffConditionViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = TariffConditionSerializer
    permission_classes = [IsCommercial]
    filterset_fields = ["type", "severity"]
    search_fields = ["code", "name", "description"]

    def get_queryset(self):
        return TariffCondition.objects.filter(is_active=True)


class TariffLineViewSet(viewsets.ModelViewSet):
    queryset = TariffLine.objects.select_related("tariff", "rate_concept", "currency").prefetch_related("conditions").all()
    serializer_class = TariffLineSerializer
    permission_classes = [IsCommercial]
    filterset_fields = ["tariff", "rate_concept", "applies_to", "is_active"]
    search_fields = ["rate_concept__code", "rate_concept__name", "notes", "tariff__tariff_number"]


class WarehouseReceptionViewSet(viewsets.ModelViewSet):
    queryset = WarehouseReception.objects.select_related("booking", "warehouse_party", "warehouse_location").all()
    serializer_class = WarehouseReceptionSerializer
    permission_classes = [IsAdminOrSales]
    filterset_fields = ["booking", "warehouse_party", "warehouse_location", "large_bundle", "packing_ok"]
    search_fields = ["receipt_number", "booking__booking_number", "warehouse_party__name", "warehouse_location__name", "notes"]


class FileViewSet(BranchScopedMixin, viewsets.ModelViewSet):
    queryset = File.objects.select_related("customer_party", "agent_party", "route").prefetch_related("shipments", "bookings", "containers", "bills_of_lading", "shipping_instructions").all()
    serializer_class = FileSerializer
    permission_classes = [IsAdminOrSales]
    filterset_fields = ["status", "operation_direction", "customer_party", "agent_party", "route"]
    search_fields = ["file_number", "title", "notes", "customer_party__name", "agent_party__name", "route__origin_location__name", "route__destination_location__name"]

    @action(detail=False, methods=["get"])
    def dashboard(self, request):
        counts = dict(
            self.get_queryset()
            .values("status")
            .annotate(total=Count("id"))
            .values_list("status", "total")
        )
        return Response({
            "total_files": File.objects.count(),
            "by_status": [
                {"status": status, "count": counts.get(status, 0)}
                for status, _label in File.Status.choices
            ],
        })

    @action(detail=True, methods=["get"], url_path="overview")
    def overview(self, request, pk=None):
        file = self.get_object()
        return Response({
            "file": FileSerializer(file, context={"request": request}).data,
            "bookings": BookingSerializer(file.bookings.select_related("customer_party", "quotation", "route", "route__origin_location", "route__destination_location", "file"), many=True, context={"request": request}).data,
            "shipments": ShipmentSerializer(file.shipments.select_related("customer_party", "route", "file").prefetch_related("bookings"), many=True, context={"request": request}).data,
            "transport_documents": TransportDocumentSerializer(file.transport_documents.select_related("file", "booking", "shipment", "container", "bill_of_lading", "shipping_instruction"), many=True, context={"request": request}).data,
            "agent_packets": AgentCommunicationPacketSerializer(file.agent_packets.select_related("file", "origin_agent", "destination_agent", "invoice", "credit_note"), many=True, context={"request": request}).data,
        })

    @action(detail=True, methods=["get"], url_path="consigned-containers")
    def consigned_containers(self, request, pk=None):
        file = self.get_object()
        shipment_ids = list(file.shipments.values_list("id", flat=True))
        shipment_containers = ShipmentContainer.objects.select_related(
            "shipment", "container"
        ).filter(shipment_id__in=shipment_ids)
        declarations_by_shipment = {
            d.shipment_id: d
            for d in CustomsDeclaration.objects.filter(shipment_id__in=shipment_ids)
        }
        results = []
        for sc in shipment_containers:
            declaration = declarations_by_shipment.get(sc.shipment_id)
            results.append({
                "shipment_id": str(sc.shipment_id),
                "shipment_number": sc.shipment.shipment_number,
                "container_id": str(sc.container_id),
                "container_number": sc.container.container_number,
                "customs_declaration_status": declaration.status if declaration else None,
                "customs_lane_result": declaration.lane_result if declaration else None,
            })
        return Response({"file_number": file.file_number, "containers": results})

    @action(detail=True, methods=["post"], url_path="missing-commercial-lines")
    def missing_commercial_lines(self, request, pk=None):
        file = self.get_object()
        if file.finance_export_lines.exists():
            return Response({"created": False, "detail": "Commercial lines already exist."}, status=status.HTTP_200_OK)
        blocker, created = OperationalBlocker.objects.get_or_create(
            blocker_type=OperationalBlocker.BlockerType.MISSING_COMMERCIAL_LINES,
            file=file,
            defaults={
                "message": f"File {file.file_number} has no commercial export lines.",
                "status": "open",
                "is_active": True,
            },
        )
        return Response(
            {
                "created": created,
                "blocker": OperationalBlockerSerializer(blocker, context={"request": request}).data,
            },
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )

    @action(detail=True, methods=["get"], url_path="margin")
    def margin(self, request, pk=None):
        file = self.get_object()
        lines = file.finance_export_lines.all()
        sell_total = sum(line.sell_amount for line in lines)
        cost_total = sum(line.cost_amount for line in lines)
        margin = sell_total - cost_total
        return Response({
            "file": file.file_number,
            "sell_total": float(sell_total),
            "cost_total": float(cost_total),
            "margin": float(margin),
            "margin_pct": float((margin / sell_total * 100) if sell_total else 0),
        })


# EPIC-10: Finance Export - use imported viewset from finance_export_views
FinanceExportLineViewSet = FinanceExportLineViewSetEpic10


# EPIC-10: Finance Export - use imported viewset from finance_export_views
FinanceExportBatchViewSet = FinanceExportBatchViewSetEpic10


def _simple_model_viewset(name, model, serializer, permission_classes=None):
    return type(
        name,
        (viewsets.ModelViewSet,),
        {
            "queryset": model.objects.all(),
            "serializer_class": serializer,
            "permission_classes": permission_classes or [IsAdminOrSales],
        },
    )


ClientContactViewSet = _simple_model_viewset("ClientContactViewSet", ClientContact, ClientContactSerializer)
ProductViewSet = _simple_model_viewset("ProductViewSet", Product, ProductSerializer)
ClientPriceListViewSet = _simple_model_viewset("ClientPriceListViewSet", ClientPriceList, ClientPriceListSerializer)
OpportunityViewSet = _simple_model_viewset("OpportunityViewSet", Opportunity, OpportunitySerializer)

class InvoiceViewSet(viewsets.ModelViewSet):
    """Invoice CRUD with N+1 optimization."""
    queryset = Invoice.objects.select_related("customer_party", "booking", "shipment", "currency", "quotation")
    serializer_class = InvoiceSerializer
    permission_classes = [IsAdminOrFinance]

    def get_serializer_class(self):
        if self.action == "create":
            return InvoiceCreateSerializer
        return InvoiceSerializer

    @action(detail=False, methods=["post"], url_path="generate-from-booking")
    def generate_from_booking(self, request):
        from .models import Booking, InvoiceLine
        import datetime

        booking_id = request.data.get("booking")
        try:
            booking = Booking.objects.select_related("customer_party", "quotation", "quotation__currency").get(pk=booking_id)
        except Booking.DoesNotExist:
            return Response({"error": "Booking no encontrado."}, status=status.HTTP_404_NOT_FOUND)

        quotation = booking.quotation
        currency = getattr(quotation, "currency", None)
        if currency is None:
            return Response({"error": "El booking no tiene una cotización con divisa asociada."}, status=status.HTTP_400_BAD_REQUEST)

        invoice = Invoice.objects.create(
            customer_party=booking.customer_party,
            quotation=quotation,
            booking=booking,
            shipment=booking.shipments.first() if hasattr(booking, "shipments") else None,
            currency=currency,
            date=datetime.date.today(),
            due_date=datetime.date.today() + datetime.timedelta(days=30),
        )

        sale_lines = quotation.lines.filter(line_type="SALE") if quotation else []
        for line in sale_lines:
            InvoiceLine.objects.create(
                invoice=invoice,
                rate_concept=line.rate_concept,
                source_quotation_line=line,
                description=line.description,
                quantity=line.quantity,
                unit_price=line.unit_price,
                discount_pct=line.discount_pct,
            )
        invoice.recalculate_total()

        return Response(InvoiceSerializer(invoice).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"], url_path="send-email")
    def send_email(self, request, pk=None):
        from .tasks import send_invoice_email

        invoice = self.get_object()
        to_email = request.data.get("email")
        send_invoice_email.delay(str(invoice.pk), to_email)
        return Response({"detail": "Envío de factura en curso."}, status=status.HTTP_202_ACCEPTED)

PaymentViewSet = _simple_model_viewset("PaymentViewSet", Payment, PaymentSerializer, permission_classes=[IsAdminOrFinance])
CommissionViewSet = _simple_model_viewset("CommissionViewSet", Commission, CommissionSerializer)
TimeEntryViewSet = _simple_model_viewset("TimeEntryViewSet", TimeEntry, TimeEntrySerializer)
AuditLogViewSet = _simple_model_viewset("AuditLogViewSet", AuditLog, AuditLogSerializer)
SkillViewSet = _simple_model_viewset("SkillViewSet", Skill, SkillSerializer)
TeamMemberViewSet = _simple_model_viewset("TeamMemberViewSet", TeamMember, TeamMemberSerializer)
AbsenceViewSet = _simple_model_viewset("AbsenceViewSet", Absence, AbsenceSerializer)
ProjectAssignmentViewSet = _simple_model_viewset("ProjectAssignmentViewSet", ProjectAssignment, ProjectAssignmentSerializer)
CostCenterViewSet = _simple_model_viewset("CostCenterViewSet", CostCenter, CostCenterSerializer)
ProjectBudgetLineViewSet = _simple_model_viewset("ProjectBudgetLineViewSet", ProjectBudgetLine, ProjectBudgetLineSerializer)
BillingCommunicationViewSet = _simple_model_viewset("BillingCommunicationViewSet", BillingCommunication, BillingCommunicationSerializer)
EmployeeViewSet = _simple_model_viewset("EmployeeViewSet", Employee, EmployeeSerializer)


class PartyRoleViewSet(viewsets.ModelViewSet):
    queryset = PartyRole.objects.all()
    serializer_class = PartyRoleSerializer
    permission_classes = [IsAdminOrSales]


class PartyViewSet(viewsets.ModelViewSet):
    queryset = Party.objects.select_related("parent_party").prefetch_related("roles", "contacts", "branch_parties").all()
    serializer_class = PartyListSerializer
    permission_classes = [IsAuthenticated]

    def get_serializer_class(self):
        if self.action == "list":
            return PartyListSerializer
        return PartySerializer
    filterset_fields = ["entity_type", "billing_profile", "is_active", "is_branch", "parent_party", "roles__code"]
    search_fields = [
        "name", "legal_name", "trade_name", "tax_id", "vat_number", "eori", "scac",
        "iata_code", "website", "country", "state_province", "city", "postal_code", "address", "notes",
        "email", "phone", "contacts__name", "contacts__email", "contacts__position",
    ]
    ordering_fields = [
        "name", "legal_name", "trade_name", "tax_id", "country", "city",
        "entity_type", "billing_profile", "is_active", "created_at", "updated_at",
    ]
    ordering = ["name"]

    def get_queryset(self):
        summary = self.request.query_params.get("summary") == "1"
        qs = Party.objects.select_related("parent_party")
        if summary:
            return qs.prefetch_related("roles")
        return qs.prefetch_related("roles", "contacts", "branch_parties", "quotations", "bookings", "shipments")

    @action(detail=True, methods=["get"], url_path="family")
    def party_family(self, request, pk=None):
        """PROD-0106: Get party family (parent + all branches)."""
        party = self.get_object()
        family = party.get_family()
        serializer = self.get_serializer(family, many=True)
        return Response(serializer.data)

    @action(detail=False, methods=["get"], url_path="by-role")
    def filter_by_role(self, request):
        """PROD-0107: Filter parties by operational role taxonomy."""
        role = request.query_params.get("role")
        if not role:
            qs = self.queryset
        else:
            qs = self.queryset.filter(role_taxonomy=role)

        serializer = self.get_serializer(qs, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=["post"], url_path="clone")
    def clone(self, request, pk=None):
        party = self.get_object()
        new_name = (request.data.get("name") or "").strip()
        if not new_name:
            return Response({"detail": "A new name is required to clone a party."}, status=status.HTTP_400_BAD_REQUEST)

        clone = Party.objects.create(
            parent_party=party.parent_party,
            entity_type=party.entity_type,
            name=new_name,
            legal_name=party.legal_name,
            trade_name=party.trade_name,
            tax_id="",
            vat_number="",
            eori=party.eori,
            scac=party.scac,
            iata_code=party.iata_code,
            website=party.website,
            phone=party.phone,
            email=party.email,
            country=party.country,
            state_province=party.state_province,
            city=party.city,
            postal_code=party.postal_code,
            address=party.address,
            billing_profile=party.billing_profile,
            is_branch=party.is_branch,
            notes=party.notes,
            is_active=party.is_active,
            role_taxonomy=party.role_taxonomy,
        )
        clone.roles.set(party.roles.all())
        for contact in party.contacts.all():
            PartyContact.objects.create(
                party=clone,
                name=contact.name,
                position=contact.position,
                email=contact.email,
                phone=contact.phone,
                mobile=contact.mobile,
                address=contact.address,
                notes=contact.notes,
                is_primary=contact.is_primary,
                contact_scope=contact.contact_scope,
            )
        return Response(self.get_serializer(clone).data, status=status.HTTP_201_CREATED)


class PartyContactViewSet(viewsets.ModelViewSet):
    queryset = PartyContact.objects.select_related("party").prefetch_related("shared_parties").all()
    serializer_class = PartyContactSerializer
    permission_classes = [IsAdminOrSales]
    filterset_fields = ["party", "is_primary"]
    search_fields = ["name", "position", "email", "phone", "mobile", "address", "notes", "party__name", "shared_parties__name"]
    ordering_fields = ["name", "position", "created_at", "updated_at"]
    ordering = ["-is_primary", "name"]


class _EmptyDashboardView(viewsets.ViewSet):
    permission_classes = [IsAuthenticated]

    def list(self, request):
        return Response({})


TeamWorkloadView = _EmptyDashboardView
AnalyticsDashboardView = _EmptyDashboardView
CalendarEventsView = _EmptyDashboardView


class OperationsView(viewsets.ViewSet):
    permission_classes = [IsAuthenticated]

    def list(self, request):
        blockers = OperationalBlocker.objects.select_related("file", "booking", "shipment", "container", "transport_document").order_by("-created_at")
        return Response({
            "total_blockers": blockers.count(),
            "by_type": [
                {
                    "blocker_type": blocker_type,
                    "count": blockers.filter(blocker_type=blocker_type).count(),
                }
                for blocker_type, _label in OperationalBlocker.BlockerType.choices
            ],
            "results": OperationalBlockerSerializer(blockers, many=True, context={"request": request}).data,
        })


class ProjectBudgetImportView(viewsets.ViewSet):
    permission_classes = [IsAdminOrSales]

    def import_lines(self, request, project_id=None):
        return Response({"project_id": str(project_id), "imported": 0})


class HealthCheckView(viewsets.ViewSet):
    permission_classes = [PublicReadOnly]  # Public health check for load balancers

    def list(self, request):
        return Response({"status": "ok"}, status=status.HTTP_200_OK)


class PartiesSimpleView(viewsets.ViewSet):
    """Debug endpoint for parties list."""
    permission_classes = [IsAuthenticated]

    def list(self, request):
        parties = Party.objects.all().values('id', 'name', 'trade_name', 'legal_name')[:100]
        return Response(list(parties))


class CommercialInteractionViewSet(viewsets.ModelViewSet):
    serializer_class = CommercialInteractionSerializer
    permission_classes = [IsAuthenticated]
    filterset_fields = ["contact_type", "counterpart_type", "affects_agreements", "counterpart_ref"]
    search_fields = ["subject", "notes", "counterpart_name", "counterpart_ref__name"]
    ordering_fields = ["date", "created_at"]
    ordering = ["-date"]

    def get_queryset(self):
        return CommercialInteraction.objects.select_related("counterpart_ref", "created_by").all()

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)


class AnalyticsViewSet(viewsets.ViewSet):
    """Dashboard KPI analytics - Revenue, Shipments, Routes, Parties"""

    permission_classes = [permissions.IsAuthenticated]

    @action(detail=False, methods=['get'])
    def dashboard(self, request):
        """
        GET /api/analytics/dashboard/
        Returns: {
          'total_revenue': 123456.78,
          'shipments_count': 40,
          'shipments_in_transit': 15,
          'routes_active': 2659,
          'parties_count': 132,
          'tariffs_count': 5394,
          'bookings_pending': 5,
          'average_transit_days': 18.5,
          'top_destinations': [...]
        }
        """
        from django.db.models import Sum, Count, Avg
        from core.models import Invoice, Shipment, Route, Party, Tariff, Booking

        # Revenue
        revenue = Invoice.objects.filter(
            status__in=['issued', 'paid']
        ).aggregate(total=Sum('total'))['total'] or 0

        # Shipments
        shipments_total = Shipment.objects.count()
        shipments_in_transit = Shipment.objects.filter(
            status='in_transit'
        ).count()

        # Routes & Parties
        routes_active = Route.objects.filter(is_active=True).count()
        parties_count = Party.objects.count()
        tariffs_count = Tariff.objects.count()

        # Bookings
        bookings_pending = Booking.objects.filter(
            status__in=['pending', 'confirmed']
        ).count()

        return Response({
            'total_revenue': float(revenue),
            'shipments_count': shipments_total,
            'shipments_in_transit': shipments_in_transit,
            'routes_active': routes_active,
            'parties_count': parties_count,
            'tariffs_count': tariffs_count,
            'bookings_pending': bookings_pending,
            'timestamp': timezone.now().isoformat(),
        }, status=status.HTTP_200_OK)

    @action(detail=False, methods=['get'])
    def revenue_by_month(self, request):
        """GET /api/analytics/revenue_by_month/ - Monthly revenue breakdown"""
        from django.db.models import Sum
        from django.db.models.functions import TruncMonth
        from core.models import Invoice

        data = Invoice.objects.filter(
            status__in=['issued', 'paid']
        ).annotate(
            month=TruncMonth('date')
        ).values('month').annotate(
            total=Sum('total')
        ).order_by('month')

        return Response(list(data), status=status.HTTP_200_OK)

    @action(detail=False, methods=['get'])
    def shipments_by_status(self, request):
        """GET /api/analytics/shipments_by_status/ - Shipment status breakdown"""
        from django.db.models import Count
        from core.models import Shipment

        data = Shipment.objects.values('status').annotate(
            count=Count('id')
        ).order_by('status')

        return Response(list(data), status=status.HTTP_200_OK)
