"""
ClientHub - Admin Configuration
Registra todos los modelos en el admin de Django.
"""
from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin

from .models import (
    User, Client, ClientContact, Product, ClientPriceList,
    Opportunity, Quotation, Invoice, Payment, Commission,
    Project, Milestone, TimeEntry, Expense, Asset,
    ActivityLog, AuditLog, Notification, Document,
    InvoiceLine, CreditNote, Contract,
    Party, PartyRole, RateConcept, Currency, QuotationLine, Booking, Shipment,
    Container, EventTracking, ShipmentContainer, Cargo, Package, BillOfLading, ShippingInstruction,
    Skill, TeamMember, TeamMemberSkillLevel, Absence, ProjectAssignment,
    Location, Route,
)


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display = ("username", "email", "role", "commission_rate", "is_active")
    list_filter = ("role", "is_active")
    fieldsets = BaseUserAdmin.fieldsets + (
        ("ClientHub", {"fields": ("role", "commission_rate")}),
    )


class ClientContactInline(admin.TabularInline):
    model = ClientContact
    extra = 1


@admin.register(Client)
class ClientAdmin(admin.ModelAdmin):
    list_display = ("business_name", "tax_id", "risk_status", "email", "is_complex")
    list_filter = ("risk_status", "is_complex")
    search_fields = ("business_name", "tax_id", "email")
    inlines = [ClientContactInline]


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ("name", "default_price")
    search_fields = ("name",)


@admin.register(PartyRole)
class PartyRoleAdmin(admin.ModelAdmin):
    list_display = ("code", "name", "is_active")
    list_filter = ("is_active",)
    search_fields = ("code", "name")


@admin.register(Party)
class PartyAdmin(admin.ModelAdmin):
    list_display = ("name", "tax_id", "email", "is_active")
    list_filter = ("is_active",)
    search_fields = ("name", "tax_id", "email")


@admin.register(Location)
class LocationAdmin(admin.ModelAdmin):
    list_display = ("name", "mode", "location_type", "country", "state_province", "city", "is_active")
    list_filter = ("mode", "location_type", "country", "state_province", "is_active")
    search_fields = ("name", "unlocode", "iata_code", "scac_code", "terminal_code", "operator_name", "contact_name", "country", "state_province", "city")


@admin.register(ClientPriceList)
class ClientPriceListAdmin(admin.ModelAdmin):
    list_display = ("client", "product", "unit_price")
    list_filter = ("client",)


@admin.register(Opportunity)
class OpportunityAdmin(admin.ModelAdmin):
    list_display = ("client", "product_description", "value", "status", "assigned_to", "created_at")
    list_filter = ("status", "assigned_to")


@admin.register(Quotation)
class QuotationAdmin(admin.ModelAdmin):
    list_display = ("quotation_number", "customer_party", "route", "currency", "validity_date", "status", "value")
    list_filter = ("status", "validation_status", "currency")
    search_fields = ("quotation_number", "title", "customer_party__name", "client__business_name")


@admin.register(QuotationLine)
class QuotationLineAdmin(admin.ModelAdmin):
    list_display = (
        "quotation", "rate_concept", "description", "line_type", "charge_unit",
        "quantity", "unit_price", "total_amount", "currency",
    )
    list_filter = ("line_type", "charge_unit", "currency", "rate_concept")
    search_fields = (
        "description", "notes", "quotation__quotation_number",
        "rate_concept__code", "rate_concept__name",
    )


@admin.register(Booking)
class BookingAdmin(admin.ModelAdmin):
    list_display = ("booking_number", "customer_party", "quotation", "route", "status", "created_at")
    list_filter = ("status",)
    search_fields = ("booking_number", "customer_party__name", "quotation__quotation_number")


@admin.register(Shipment)
class ShipmentAdmin(admin.ModelAdmin):
    list_display = (
        "shipment_number", "operation_type", "customer_party", "route",
        "status", "vessel", "voyage", "etd", "eta", "created_at",
    )
    list_filter = ("status", "operation_type")
    search_fields = (
        "shipment_number", "customer_party__name", "vessel", "voyage",
        "bookings__booking_number",
    )
    filter_horizontal = ("bookings",)


@admin.register(Container)
class ContainerAdmin(admin.ModelAdmin):
    list_display = (
        "container_number", "container_type", "seal_number",
        "shipment", "status", "created_at",
    )
    list_filter = ("status", "container_type")
    search_fields = ("container_number", "seal_number", "shipment__shipment_number")


@admin.register(EventTracking)
class EventTrackingAdmin(admin.ModelAdmin):
    list_display = (
        "event_code", "event_type", "shipment", "booking", "container",
        "event_timestamp", "location", "source",
    )
    list_filter = ("event_type", "source")
    search_fields = (
        "event_code", "location", "source", "notes",
        "shipment__shipment_number", "booking__booking_number",
        "container__container_number", "milestone__name",
    )


@admin.register(ShipmentContainer)
class ShipmentContainerAdmin(admin.ModelAdmin):
    list_display = (
        "shipment", "container", "role", "status", "gross_weight",
        "seal_number", "package_count", "created_at",
    )
    list_filter = ("role", "status")
    search_fields = (
        "shipment__shipment_number", "container__container_number",
        "container__container_type", "seal_number",
    )


@admin.register(Cargo)
class CargoAdmin(admin.ModelAdmin):
    list_display = (
        "shipment", "commodity", "hs_code", "weight", "volume", "packages",
        "is_dangerous_goods", "is_temperature_controlled", "created_at",
    )
    list_filter = ("is_dangerous_goods", "is_temperature_controlled", "commodity")
    search_fields = ("description", "hs_code", "commodity", "shipment__shipment_number")


@admin.register(Package)
class PackageAdmin(admin.ModelAdmin):
    list_display = (
        "cargo", "package_type", "quantity", "weight", "volume",
        "length", "width", "height", "dimension_unit", "created_at",
    )
    list_filter = ("package_type", "dimension_unit")
    search_fields = (
        "marks_and_numbers", "package_type", "cargo__description",
        "cargo__shipment__shipment_number",
    )


@admin.register(BillOfLading)
class BillOfLadingAdmin(admin.ModelAdmin):
    list_display = (
        "bl_number", "bl_type", "release_status", "shipment",
        "customer_party", "shipper_party", "consignee_party", "issue_date",
        "created_at",
    )
    list_filter = ("bl_type", "release_status", "issue_date")
    search_fields = (
        "bl_number", "shipment__shipment_number", "customer_party__name",
        "shipper_party__name", "consignee_party__name", "notify_party__name",
        "containers__container_number",
    )
    filter_horizontal = ("containers",)


@admin.register(ShippingInstruction)
class ShippingInstructionAdmin(admin.ModelAdmin):
    list_display = (
        "instruction_number", "shipment", "bill_of_lading", "status",
        "shipper_party", "consignee_party", "notify_party", "created_at",
    )
    list_filter = ("status",)
    search_fields = (
        "instruction_number", "shipment__shipment_number", "bill_of_lading__bl_number",
        "shipper_party__name", "consignee_party__name", "notify_party__name",
        "cargo_description", "marks_and_numbers", "special_instructions",
    )


class InvoiceLineInline(admin.TabularInline):
    model = InvoiceLine
    extra = 1


@admin.register(Invoice)
class InvoiceAdmin(admin.ModelAdmin):
    list_display = ("invoice_number", "customer_name_frozen", "total", "status", "send_status", "date", "due_date")
    list_filter = ("status", "send_status")
    search_fields = ("invoice_number", "customer_name_frozen", "customer_tax_id_frozen")
    inlines = [InvoiceLineInline]


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = ("invoice", "amount", "method", "status", "date")
    list_filter = ("status", "method")


@admin.register(Commission)
class CommissionAdmin(admin.ModelAdmin):
    list_display = ("user_seller", "invoice", "amount", "paid", "paid_at")
    list_filter = ("paid",)


class MilestoneInline(admin.TabularInline):
    model = Milestone
    extra = 1


@admin.register(Milestone)
class MilestoneAdmin(admin.ModelAdmin):
    list_display = (
        "code", "name", "status", "shipment", "booking", "container",
        "planned_date", "actual_date", "location",
    )
    list_filter = ("status", "planned_date", "actual_date")
    search_fields = (
        "code", "name", "location", "shipment__shipment_number",
        "booking__booking_number", "container__container_number",
    )


@admin.register(Project)
class ProjectAdmin(admin.ModelAdmin):
    list_display = ("name", "client", "status", "created_at")
    list_filter = ("status",)
    inlines = [MilestoneInline]


@admin.register(TimeEntry)
class TimeEntryAdmin(admin.ModelAdmin):
    list_display = ("user", "client", "project", "hours", "date", "total_cost")
    list_filter = ("date",)


@admin.register(Expense)
class ExpenseAdmin(admin.ModelAdmin):
    list_display = ("client", "amount", "billable", "date")
    list_filter = ("billable",)


@admin.register(Asset)
class AssetAdmin(admin.ModelAdmin):
    list_display = ("product_name", "client", "expiration_date", "notification_sent")
    list_filter = ("notification_sent",)


@admin.register(Document)
class DocumentAdmin(admin.ModelAdmin):
    list_display = ("name", "client", "uploaded_by", "is_signed", "created_at")
    list_filter = ("is_signed",)


@admin.register(ActivityLog)
class ActivityLogAdmin(admin.ModelAdmin):
    list_display = ("client", "user", "activity_type", "created_at")
    list_filter = ("activity_type",)


@admin.register(AuditLog)
class AuditLogAdmin(admin.ModelAdmin):
    list_display = ("action", "model_name", "object_id", "user", "timestamp")
    list_filter = ("action", "model_name")
    readonly_fields = ("user", "action", "model_name", "object_id", "old_value", "new_value", "timestamp")


# TODO: Uncomment after migration
# @admin.register(Notification)
# class NotificationAdmin(admin.ModelAdmin):
#     list_display = ("user", "notification_type", "title", "read_at", "is_critical", "created_at")
#     list_filter = ("read_at", "is_critical", "notification_type")
#     readonly_fields = ("user", "created_at", "resource_id")


@admin.register(CreditNote)
class CreditNoteAdmin(admin.ModelAdmin):
    list_display = ("credit_note_number", "invoice", "amount", "status", "date")
    list_filter = ("status",)
    search_fields = ("credit_note_number",)


@admin.register(Contract)
class ContractAdmin(admin.ModelAdmin):
    list_display = ("contract_number", "title", "client", "status", "start_date", "end_date", "value")
    list_filter = ("status", "auto_renew")
    search_fields = ("contract_number", "title")


# ==============================================================================
# Operations
# ==============================================================================
@admin.register(Skill)
class SkillAdmin(admin.ModelAdmin):
    list_display = ("name", "category")
    list_filter = ("category",)
    search_fields = ("name",)


class TeamMemberSkillLevelInline(admin.TabularInline):
    model = TeamMemberSkillLevel
    extra = 1


@admin.register(TeamMember)
class TeamMemberAdmin(admin.ModelAdmin):
    list_display = ("user", "seniority", "weekly_capacity_hours", "hourly_cost", "is_active")
    list_filter = ("seniority", "is_active")
    search_fields = ("user__first_name", "user__last_name", "user__username")
    inlines = [TeamMemberSkillLevelInline]


@admin.register(Absence)
class AbsenceAdmin(admin.ModelAdmin):
    list_display = ("member", "absence_type", "start_date", "end_date", "status")
    list_filter = ("absence_type", "status")


@admin.register(ProjectAssignment)
class ProjectAssignmentAdmin(admin.ModelAdmin):
    list_display = ("member", "project", "role_in_project", "allocation_pct", "start_date", "end_date", "is_billable")
    list_filter = ("is_billable",)
    search_fields = ("member__user__first_name", "member__user__last_name", "project__name")


@admin.register(Route)
class RouteAdmin(admin.ModelAdmin):
    list_display = ("origin_location", "destination_location", "mode", "operation_direction", "is_active")
    list_filter = ("mode", "operation_direction", "is_active")
    search_fields = ("origin_location__name", "destination_location__name")


@admin.register(Currency)
class CurrencyAdmin(admin.ModelAdmin):
    list_display = ("code", "name", "symbol", "is_active")
    list_filter = ("is_active",)
    search_fields = ("code", "name")


@admin.register(RateConcept)
class RateConceptAdmin(admin.ModelAdmin):
    list_display = ("code", "name", "category", "default_unit", "is_active")
    list_filter = ("category", "is_active")
    search_fields = ("code", "name")
