"""
ClientHub - Serializers (Django REST Framework).
Serializers for all models with business validations.
"""
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers

from .models import (
    Branch,
    User, Client, ClientContact, Product, ClientPriceList,
    Opportunity, Quotation, Invoice, Payment, Commission,
    Project, Milestone, TimeEntry, Expense, Asset,
    ActivityLog, AuditLog, Notification, Document,
    InvoiceLine, CreditNote, Contract,
    Party, PartyContact, PartyRole, RateConcept, Booking, Shipment, Container, EventTracking, ShipmentContainer,
    Cargo, Package, BillOfLading, ShippingInstruction, TransportDocument, AgentCommunicationPacket,
    Skill, TeamMember, TeamMemberSkillLevel, Absence, ProjectAssignment,
    QuotationLine, ProjectBudgetLine, CostCenter, BillingCommunication,
    Employee, Location, Route, Schedule, Tariff, TariffLine, TariffCondition, Zone, ZoneCountry, Currency, WarehouseReception, File, AgentCommunicationPacket, OperationalBlocker, FinanceExportLine, FinanceExportBatch,
    ExchangeRate, Incoterm, PackageType, ContainerType, SurchargeCatalog, DocumentType, CustomsRegime, HSCode,
    AirWaybill, RoadConsignmentNote, RailConsignmentNote, PackingList, CustomsAuthorization,
    EDITransmissionLog,
    CustomsDeclaration, CustomsDeclarationLine, CustomsDenylistEntry,
    CommercialInteraction,
)


def _validate_status_transition(instance, status):
    previous_status = type(instance).objects.filter(pk=instance.pk).values_list("status", flat=True).first()
    instance.status = status
    try:
        instance.validate_status_transition(previous_status)
    except DjangoValidationError as exc:
        raise serializers.ValidationError(exc.message_dict if hasattr(exc, "message_dict") else exc.messages)


# ==============================================================================
# User
# ==============================================================================
class BranchSerializer(serializers.ModelSerializer):
    users_count = serializers.IntegerField(source="users.count", read_only=True)

    class Meta:
        model = Branch
        fields = ["id", "code", "name", "city", "country", "unlocode", "is_active", "users_count", "created_at", "updated_at"]
        read_only_fields = ["id", "created_at", "updated_at"]


class UserSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=False, allow_blank=True, min_length=6)
    branch_code = serializers.CharField(source="branch.code", read_only=True)
    branch_name = serializers.CharField(source="branch.name", read_only=True)

    class Meta:
        model = User
        fields = [
            "id", "username", "email", "first_name", "last_name",
            "role", "department", "branch", "branch_code", "branch_name",
            "commission_rate", "is_active", "password",
        ]
        read_only_fields = ["id"]

    def create(self, validated_data):
        password = validated_data.pop("password", None)
        user = User(**validated_data)
        if password:
            user.set_password(password)
        else:
            user.set_unusable_password()
        user.save()
        return user

    def update(self, instance, validated_data):
        password = validated_data.pop("password", None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        if password:
            instance.set_password(password)
        instance.save()
        return instance


# ==============================================================================
# (1) 360° Master File
# ==============================================================================
class ClientContactSerializer(serializers.ModelSerializer):
    class Meta:
        model = ClientContact
        fields = [
            "id", "client", "name", "role", "email", "phone",
            "is_primary", "created_at", "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]


class ClientSerializer(serializers.ModelSerializer):
    contacts = ClientContactSerializer(many=True, read_only=True)
    account_manager_name = serializers.SerializerMethodField()

    class Meta:
        model = Client
        fields = [
            "id", "business_name", "tax_id", "address", "phone", "email",
            "risk_status", "wiki_notes", "is_complex",
            "account_manager", "account_manager_name",
            "contacts", "created_at", "updated_at",
        ]
        read_only_fields = ["id", "risk_status", "created_at", "updated_at"]

    def get_account_manager_name(self, obj):
        return obj.account_manager.get_full_name() if obj.account_manager else None


# ==============================================================================
# Product
# ==============================================================================
class ProductSerializer(serializers.ModelSerializer):
    class Meta:
        model = Product
        fields = ["id", "name", "description", "default_price", "created_at", "updated_at"]
        read_only_fields = ["id", "created_at", "updated_at"]


# ==============================================================================
# (10) Rate Matrix
# ==============================================================================
class ClientPriceListSerializer(serializers.ModelSerializer):
    client_name = serializers.CharField(source="client.business_name", read_only=True)
    product_name = serializers.CharField(source="product.name", read_only=True)

    class Meta:
        model = ClientPriceList
        fields = [
            "id", "client", "client_name", "product", "product_name",
            "unit_price", "created_at", "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]


# ==============================================================================
# (4) Sales Pipeline
# ==============================================================================
class OpportunitySerializer(serializers.ModelSerializer):
    client_name = serializers.CharField(source="client.business_name", read_only=True)
    assigned_to_name = serializers.SerializerMethodField()

    class Meta:
        model = Opportunity
        fields = [
            "id", "client", "client_name", "product_description",
            "value", "status", "assigned_to", "assigned_to_name",
            "expected_close_date", "created_at", "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def validate(self, data):
        if self.instance and "value" in data:
            approved_exists = self.instance.quotations.filter(
                validation_status=Quotation.ValidationStatus.APPROVED
            ).exists()
            if approved_exists:
                raise serializers.ValidationError({
                    "value": "Cannot modify the value manually when an approved quotation is linked.",
                })
        return data

    def get_assigned_to_name(self, obj):
        return obj.assigned_to.get_full_name() if obj.assigned_to else None


# ==============================================================================
# Economic Planning
# ==============================================================================
class ProjectBudgetLineSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProjectBudgetLine
        fields = [
            "id", "project", "line_type", "category", "concept",
            "planned_amount", "month", "phase",
            "created_at", "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]


# ==============================================================================
# Billing Communication
# ==============================================================================
class BillingCommunicationSerializer(serializers.ModelSerializer):
    communicated_by_name = serializers.CharField(
        source="communicated_by.get_full_name", read_only=True
    )
    project_name = serializers.CharField(
        source="project.name", read_only=True
    )

    class Meta:
        model = BillingCommunication
        fields = [
            "id", "project", "project_name", "month",
            "advance_pct", "amount_to_bill",
            "communicated_by", "communicated_by_name",
            "notes", "created_at", "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]


# ==============================================================================
# HR - Employees
# ==============================================================================
class EmployeeSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(read_only=True)
    team_member_name = serializers.SerializerMethodField()

    class Meta:
        model = Employee
        fields = [
            "id",
            # Identification
            "first_name", "last_name", "full_name", "dni", "sex",
            "birth_date", "address", "phone",
            # Contact
            "email_mindden", "email_personal",
            # Labor
            "social_security_number", "team", "professional_group", "is_freelance",
            # Hiring
            "start_date", "end_date", "contract_type",
            "is_subsidized", "contract_signed", "rgpd_signed",
            # Health Insurance
            "has_health_insurance", "insurance_insured_count", "insurance_payer",
            # Status and Link
            "status", "team_member", "team_member_name",
            "created_at", "updated_at",
        ]
        read_only_fields = ["id", "full_name", "created_at", "updated_at"]

    def get_team_member_name(self, obj):
        if obj.team_member:
            return obj.team_member.user.get_full_name()
        return None

    def validate(self, data):
        # Conditional logic: if has insurance, requires additional fields
        if data.get("has_health_insurance"):
            if not data.get("insurance_insured_count"):
                raise serializers.ValidationError({
                    "insurance_insured_count": "Required if you have health insurance."
                })
            if not data.get("insurance_payer"):
                raise serializers.ValidationError({
                    "insurance_payer": "Required if you have health insurance."
                })
        return data


# ==============================================================================
# EPIC-02 Domain foundation - Party & PartyRole
# ==============================================================================
class PartyRoleSerializer(serializers.ModelSerializer):
    class Meta:
        model = PartyRole
        fields = [
            "id",
            "code",
            "name",
            "description",
            "is_active",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]


class PartyListSerializer(serializers.ModelSerializer):
    """Lightweight serializer for list views."""
    class Meta:
        model = Party
        fields = ["id", "name", "legal_name", "trade_name", "country", "city"]


class ContractListSerializer(serializers.ModelSerializer):
    """Lightweight serializer for contract list views."""
    class Meta:
        model = Contract
        fields = ["id", "contract_number", "title", "start_date", "end_date", "status", "value"]
        read_only_fields = ["id", "contract_number", "title", "start_date", "end_date", "status", "value"]


class PartySerializer(serializers.ModelSerializer):
    parent_party_name = serializers.CharField(source="parent_party.name", read_only=True)
    role_ids = serializers.PrimaryKeyRelatedField(
        many=True,
        queryset=PartyRole.objects.all(),
        source="roles",
        write_only=True,
        required=False,
    )
    roles_detail = PartyRoleSerializer(source="roles", many=True, read_only=True)
    contacts = serializers.SerializerMethodField()
    branch_count = serializers.SerializerMethodField()
    quotations_count = serializers.SerializerMethodField()
    bookings_count = serializers.SerializerMethodField()
    shipments_count = serializers.SerializerMethodField()
    bills_of_lading_count = serializers.SerializerMethodField()

    class Meta:
        model = Party
        fields = [
            "id",
            "parent_party",
            "parent_party_name",
            "entity_type",
            "name",
            "legal_name",
            "trade_name",
            "tax_id",
            "vat_number",
            "eori",
            "scac",
            "iata_code",
            "website",
            "country",
            "state_province",
            "city",
            "postal_code",
            "billing_profile",
            "customer_tier",
            "is_branch",
            "email",
            "phone",
            "address",
            "notes",
            "is_active",
            "role_ids",
            "roles_detail",
            "contacts",
            "branch_count",
            "quotations_count",
            "bookings_count",
            "shipments_count",
            "bills_of_lading_count",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def get_contacts(self, obj):
        request = self.context.get("request")
        params = getattr(request, "query_params", getattr(request, "GET", {})) if request else {}
        if params.get("summary") == "1":
            return []
        return PartyContactSerializer(obj.contacts.all(), many=True).data

    def get_branch_count(self, obj):
        request = self.context.get("request")
        params = getattr(request, "query_params", getattr(request, "GET", {})) if request else {}
        if params.get("summary") == "1":
            return 0
        return len(obj.branch_parties.all())

    def get_quotations_count(self, obj):
        request = self.context.get("request")
        params = getattr(request, "query_params", getattr(request, "GET", {})) if request else {}
        if params.get("summary") == "1":
            return 0
        return len(obj.quotations.all())

    def get_bookings_count(self, obj):
        request = self.context.get("request")
        params = getattr(request, "query_params", getattr(request, "GET", {})) if request else {}
        if params.get("summary") == "1":
            return 0
        return len(obj.bookings.all())

    def get_shipments_count(self, obj):
        request = self.context.get("request")
        params = getattr(request, "query_params", getattr(request, "GET", {})) if request else {}
        if params.get("summary") == "1":
            return 0
        return len(obj.shipments.all())

    def get_bills_of_lading_count(self, obj):
        request = self.context.get("request")
        params = getattr(request, "query_params", getattr(request, "GET", {})) if request else {}
        if params.get("summary") == "1":
            return 0
        return obj.customer_bills_of_lading.count() + obj.shipper_bills_of_lading.count() + obj.consignee_bills_of_lading.count() + obj.notify_bills_of_lading.count()

    def validate(self, data):
        parent_party = data.get("parent_party") if "parent_party" in data else getattr(self.instance, "parent_party", None)
        is_branch = data.get("is_branch") if "is_branch" in data else getattr(self.instance, "is_branch", False)
        if parent_party and not is_branch:
            raise serializers.ValidationError({
                "is_branch": "A party with a parent must be marked as branch.",
            })
        if is_branch and not parent_party:
            raise serializers.ValidationError({
                "parent_party": "Branches must select a parent party.",
            })
        if parent_party and getattr(parent_party, "is_branch", False):
            raise serializers.ValidationError({
                "parent_party": "A branch must select a non-branch mother party.",
            })
        return data

    def get_fields(self):
        fields = super().get_fields()
        # Remove heavy fields when serializing lists
        if self.parent and isinstance(self.parent, serializers.ListSerializer):
            heavy_fields = ["notes", "website", "address", "postal_code", "contacts", "roles_detail"]
            for field in heavy_fields:
                fields.pop(field, None)
        return fields


class PartyContactSerializer(serializers.ModelSerializer):
    party_name = serializers.CharField(source="party.name", read_only=True)
    shared_party_ids = serializers.PrimaryKeyRelatedField(
        many=True,
        queryset=Party.objects.all(),
        source="shared_parties",
        required=False,
    )
    shared_party_names = serializers.SerializerMethodField()

    class Meta:
        model = PartyContact
        fields = [
            "id",
            "party",
            "party_name",
            "name",
            "position",
            "shared_party_ids",
            "shared_party_names",
            "email",
            "phone",
            "mobile",
            "address",
            "notes",
            "is_primary",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def get_shared_party_names(self, obj):
        return [party.name for party in obj.shared_parties.all()]

    def validate(self, data):
        party = data.get("party") if "party" in data else getattr(self.instance, "party", None)
        shared_parties = data.get("shared_parties") if "shared_parties" in data else None
        if shared_parties is not None and party is not None:
            family_root = party.parent_party or party
            allowed_ids = {family_root.id}
            allowed_ids.update(family_root.branch_parties.values_list("id", flat=True))
            for shared_party in shared_parties:
                if shared_party.id not in allowed_ids:
                    raise serializers.ValidationError("Shared parties must stay within the same party family.")
        return data

# ==============================================================================
# EPIC-02 Master Data - Port, Location, Route
# ==============================================================================
class LocationSerializer(serializers.ModelSerializer):
    parent_location_name = serializers.CharField(source="parent_location.name", read_only=True, allow_null=True)
    operator_party_name = serializers.CharField(source="operator_party.name", read_only=True, allow_null=True)

    class Meta:
        model = Location
        fields = [
            "id", "name", "mode", "parent_location", "parent_location_name", "operator_party", "operator_party_name",
            "operator_name", "contact_name", "contact_email", "contact_phone", "website",
            "unlocode", "iata_code", "scac_code", "terminal_code",
            "country", "state_province", "city", "coordinates", "postal_code", "address",
            "location_type", "is_active", "notes", "created_at", "updated_at",
            "tariff_zone_sea", "tariff_zone_air", "tariff_zone_rail", "tariff_zone_road", "tariff_zone_cabotage",
        ]
        read_only_fields = ["id", "created_at", "updated_at", "tariff_zone_sea", "tariff_zone_air", "tariff_zone_rail", "tariff_zone_road", "tariff_zone_cabotage", "parent_location_name", "operator_party_name"]

    tariff_zone_sea = serializers.SerializerMethodField()
    tariff_zone_air = serializers.SerializerMethodField()
    tariff_zone_rail = serializers.SerializerMethodField()
    tariff_zone_road = serializers.SerializerMethodField()
    tariff_zone_cabotage = serializers.SerializerMethodField()

    def _get_tariff_zone_cache(self, obj):
        if not hasattr(obj, '_tariff_zone_cache'):
            from core.models import ZoneCountry
            obj._tariff_zone_cache = {}
            try:
                zcs = ZoneCountry.objects.filter(country=obj.country).select_related('zone')
                for zc in zcs:
                    obj._tariff_zone_cache[zc.zone.transport_mode] = zc.zone.code
            except Exception:
                pass
        return obj._tariff_zone_cache

    def _get_tariff_zone_for_mode(self, obj, mode):
        cache = self._get_tariff_zone_cache(obj)
        return cache.get(mode)

    def get_tariff_zone_sea(self, obj):
        return self._get_tariff_zone_for_mode(obj, "SEA")

    def get_tariff_zone_air(self, obj):
        return self._get_tariff_zone_for_mode(obj, "AIR")

    def get_tariff_zone_rail(self, obj):
        return self._get_tariff_zone_for_mode(obj, "RAIL")

    def get_tariff_zone_road(self, obj):
        return self._get_tariff_zone_for_mode(obj, "ROAD")

    def get_tariff_zone_cabotage(self, obj):
        return self._get_tariff_zone_for_mode(obj, "CABOTAGE")

    def get_fields(self):
        fields = super().get_fields()
        # Remove heavy fields when serializing lists
        if self.parent and isinstance(self.parent, serializers.ListSerializer):
            heavy_fields = ["notes", "website", "contact_email", "contact_phone", "address", "postal_code"]
            for field in heavy_fields:
                fields.pop(field, None)
        return fields


class RouteSerializer(serializers.ModelSerializer):
    origin_location_name = serializers.CharField(source="origin_location.name", read_only=True)
    origin_location_code = serializers.CharField(source="origin_location.unlocode", read_only=True, allow_null=True)
    origin_location_type = serializers.CharField(source="origin_location.location_type", read_only=True, allow_null=True)
    destination_location_name = serializers.CharField(source="destination_location.name", read_only=True)
    destination_location_code = serializers.CharField(source="destination_location.unlocode", read_only=True, allow_null=True)
    destination_location_type = serializers.CharField(source="destination_location.location_type", read_only=True, allow_null=True)
    preferred_correspondent_name = serializers.CharField(source="preferred_correspondent.name", read_only=True, allow_null=True)

    class Meta:
        model = Route
        fields = [
            "id", "origin_location", "origin_location_name", "origin_location_code", "origin_location_type",
            "destination_location", "destination_location_name", "destination_location_code", "destination_location_type",
            "origin_country", "destination_country", "mode", "operation_direction", "transport", "service_scope",
            "preferred_correspondent", "preferred_correspondent_name",
            "notes", "restrictions", "is_active", "created_at", "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]


    def validate(self, data):
        origin = data.get("origin_location")
        destination = data.get("destination_location")
        if origin and destination and origin == destination:
            raise serializers.ValidationError("Origin and destination must be different.")
        return data


class ScheduleSerializer(serializers.ModelSerializer):
    schedule_number = serializers.CharField(required=False, allow_blank=True)
    route_label = serializers.SerializerMethodField()
    carrier_name = serializers.CharField(source="carrier.name", read_only=True)
    carrier_country = serializers.CharField(source="carrier.country", read_only=True)
    origin_location_name = serializers.CharField(source="route.origin_location.name", read_only=True)
    origin_location_code = serializers.SerializerMethodField()
    origin_location_type = serializers.CharField(source="route.origin_location.location_type", read_only=True)
    destination_location_name = serializers.CharField(source="route.destination_location.name", read_only=True)
    destination_location_code = serializers.SerializerMethodField()
    destination_location_type = serializers.CharField(source="route.destination_location.location_type", read_only=True)
    route_mode = serializers.CharField(source="route.mode", read_only=True)
    route_type = serializers.CharField(source="route.operation_direction", read_only=True)
    route_transport = serializers.CharField(source="route.transport", read_only=True)

    class Meta:
        model = Schedule
        fields = [
            "id",
            "schedule_number",
            "route",
            "route_label",
            "route_mode",
            "route_type",
            "route_transport",
            "carrier",
            "carrier_name",
            "carrier_country",
            "status",
            "transport_unit",
            "service_name",
            "voyage",
            "etd",
            "eta",
            "closing_date",
            "transit_time_days",
            "dangerous_goods_allowed",
            "notes",
            "origin_location_name",
            "origin_location_code",
            "origin_location_type",
            "destination_location_name",
            "destination_location_code",
            "destination_location_type",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at", "route_label"]

    def get_route_label(self, obj):
        return str(obj.route) if obj.route else None

    def get_origin_location_code(self, obj):
        location = obj.route.origin_location if obj.route else None
        if not location:
            return None
        return location.unlocode or location.terminal_code or None

    def get_destination_location_code(self, obj):
        location = obj.route.destination_location if obj.route else None
        if not location:
            return None
        return location.unlocode or location.terminal_code or None

    def validate(self, data):
        if data.get("etd") and data.get("eta") and data["eta"] < data["etd"]:
            raise serializers.ValidationError({"eta": "ETA cannot be earlier than ETD."})
        return data


class CurrencySerializer(serializers.ModelSerializer):
    class Meta:
        model = Currency
        fields = [
            "id", "code", "name", "symbol", "is_active",
            "created_at", "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]


class ExchangeRateSerializer(serializers.ModelSerializer):
    from_currency_code = serializers.CharField(source="from_currency.code", read_only=True)
    to_currency_code   = serializers.CharField(source="to_currency.code", read_only=True)

    class Meta:
        model = ExchangeRate
        fields = ["id", "from_currency", "from_currency_code", "to_currency", "to_currency_code",
                  "rate", "date", "source", "created_at"]
        read_only_fields = ["id", "created_at"]


class IncotermSerializer(serializers.ModelSerializer):
    class Meta:
        model = Incoterm
        fields = ["id", "code", "name", "mode_scope", "seller_risk", "buyer_risk",
                  "seller_pays", "notes", "is_active"]
        read_only_fields = ["id"]


class PackageTypeSerializer(serializers.ModelSerializer):
    class Meta:
        model = PackageType
        fields = ["id", "code", "name", "is_stackable", "is_dangerous_compatible",
                  "description", "is_active"]
        read_only_fields = ["id"]


class ContainerTypeSerializer(serializers.ModelSerializer):
    class Meta:
        model = ContainerType
        fields = ["id", "iso_code", "name", "teu_equivalent", "is_reefer", "is_special",
                  "max_payload_kg", "internal_volume_m3", "notes", "is_active"]
        read_only_fields = ["id"]


class SurchargeCatalogSerializer(serializers.ModelSerializer):
    class Meta:
        model = SurchargeCatalog
        fields = ["id", "code", "name", "mode", "unit", "is_mandatory", "description", "is_active"]
        read_only_fields = ["id"]


class DocumentTypeSerializer(serializers.ModelSerializer):
    class Meta:
        model = DocumentType
        fields = ["id", "code", "name", "mode", "is_required_export", "is_required_import",
                  "validity_days", "issuing_authority", "description", "is_active"]
        read_only_fields = ["id"]


class CustomsRegimeSerializer(serializers.ModelSerializer):
    class Meta:
        model = CustomsRegime
        fields = ["id", "code", "name", "dua_code", "direction", "requires_guarantee",
                  "requires_fumigation", "description", "is_active"]
        read_only_fields = ["id"]


class HSCodeSerializer(serializers.ModelSerializer):
    class Meta:
        model = HSCode
        fields = ["id", "code", "chapter", "heading", "description",
                  "dg_related", "restriction_notes", "is_active"]
        read_only_fields = ["id"]


# ==============================================================================
# EPIC-05 Commercial: Quotations and Rates
# ==============================================================================
class RateConceptSerializer(serializers.ModelSerializer):
    class Meta:
        model = RateConcept
        fields = [
            "id", "code", "name", "category", "default_unit",
            "is_active", "is_system", "notes", "created_at", "updated_at"
        ]
        read_only_fields = ["id", "is_system", "created_at", "updated_at"]


class TariffSerializer(serializers.Serializer):
    id = serializers.CharField(read_only=True)
    tariff_number = serializers.CharField(required=False, allow_blank=True)
    name = serializers.CharField(max_length=255)
    route = serializers.UUIDField(required=False, allow_null=True)
    trade_lane = serializers.UUIDField(required=False, allow_null=True)
    route_label = serializers.CharField(read_only=True)
    trade_lane_name = serializers.CharField(read_only=True)
    carrier = serializers.UUIDField(required=False, allow_null=True)
    carrier_name = serializers.CharField(read_only=True)
    currency = serializers.CharField(required=False, allow_blank=True, default="")
    currency_code = serializers.CharField(read_only=True)
    provider_party = serializers.UUIDField(required=False, allow_null=True)
    provider_party_name = serializers.CharField(read_only=True)
    agent_party = serializers.UUIDField(required=False, allow_null=True)
    agent_party_name = serializers.CharField(read_only=True)
    customer_party = serializers.UUIDField(required=False, allow_null=True)
    customer_party_name = serializers.CharField(read_only=True)
    operation_direction = serializers.ChoiceField(choices=Route.Direction.choices, default=Route.Direction.EXPORT)
    shipment_mode = serializers.CharField(default="LCL")
    scope_mode = serializers.ChoiceField(choices=Tariff.ScopeMode.choices, default=Tariff.ScopeMode.GENERAL)
    valid_from = serializers.DateField()
    valid_to = serializers.DateField()
    status = serializers.ChoiceField(choices=Tariff.Status.choices, default=Tariff.Status.DRAFT)
    is_active = serializers.BooleanField(default=True)
    notes = serializers.CharField(required=False, allow_blank=True, default="")
    created_at = serializers.DateTimeField(read_only=True)
    updated_at = serializers.DateTimeField(read_only=True)
    lines = serializers.ListField(child=serializers.DictField(), required=False)
    applicable_parties = serializers.ListField(child=serializers.UUIDField(), required=False)

    def _route(self, obj):
        route_id = obj.get("route") or obj.get("trade_lane")
        if not route_id:
            return None
        return Route.objects.filter(pk=route_id).select_related("origin_location", "destination_location").first()

    def _party(self, obj, key):
        party_id = obj.get(key)
        return Party.objects.filter(pk=party_id).first() if party_id else None

    def _currency(self, obj):
        value = obj.get("currency")
        if not value:
            return None
        currency = Currency.objects.filter(pk=value).first()
        if currency:
            return currency
        return Currency.objects.filter(code=str(value).upper()).first()

    def validate(self, data):
        route = self._route(data)
        if not route:
            raise serializers.ValidationError({"route": "Route is required."})
        carrier = self._party(data, "carrier") or self._party(data, "provider_party")
        if not carrier:
            raise serializers.ValidationError({"carrier": "Carrier is required."})
        currency = self._currency(data)
        if data["valid_to"] < data["valid_from"]:
            raise serializers.ValidationError({"valid_to": "Valid to cannot be earlier than valid from."})
        overlaps = Tariff.objects.filter(
            route=route,
            valid_from__lte=data["valid_to"],
            valid_to__gte=data["valid_from"],
        )
        if self.instance:
            overlaps = overlaps.exclude(pk=self.instance.pk)
        if overlaps.exists():
            raise serializers.ValidationError({"valid_from": "Tariff dates overlap with an existing tariff for this route."})
        data["route_obj"] = route
        data["carrier_obj"] = carrier
        data["currency_obj"] = currency
        data["provider_party_obj"] = self._party(data, "provider_party")
        data["agent_party_obj"] = self._party(data, "agent_party")
        data["customer_party_obj"] = self._party(data, "customer_party")
        data["applicable_parties_objs"] = list(Party.objects.filter(pk__in=data.get("applicable_parties", [])))
        return data

    def create(self, validated_data):
        route = validated_data.pop("route_obj")
        carrier = validated_data.pop("carrier_obj")
        currency = validated_data.pop("currency_obj", None)
        provider_party = validated_data.pop("provider_party_obj", None)
        agent_party = validated_data.pop("agent_party_obj", None)
        customer_party = validated_data.pop("customer_party_obj", None)
        applicable_parties = validated_data.pop("applicable_parties_objs", [])
        lines = validated_data.pop("lines", [])
        validated_data.pop("route", None)
        validated_data.pop("trade_lane", None)
        validated_data.pop("carrier", None)
        validated_data.pop("provider_party", None)
        validated_data.pop("provider_party", None)
        validated_data.pop("agent_party", None)
        validated_data.pop("customer_party", None)
        tariff = Tariff.objects.create(
            route=route,
            carrier=carrier,
            currency=currency,
            customer_party=customer_party,
            valid_from=validated_data["valid_from"],
            valid_to=validated_data["valid_to"],
            status=validated_data.get("status", Tariff.Status.DRAFT),
            is_active=validated_data.get("is_active", True),
            notes=validated_data.get("notes", ""),
            scope_mode=validated_data.get("scope_mode", Tariff.ScopeMode.GENERAL),
        )
        if applicable_parties:
            tariff.applicable_parties.set(applicable_parties)
        if provider_party:
            tariff.notes = tariff.notes or ""
        if agent_party:
            tariff.notes = tariff.notes or ""
        tariff.save()
        for line in lines:
            rate_concept_id = line.get("rate_concept")
            if not rate_concept_id:
                continue
            TariffLine.objects.create(
                tariff=tariff,
                rate_concept_id=rate_concept_id,
                unit=line.get("unit") or "fixed",
                calc_method=line.get("calc_method") or TariffLine.CalcMethod.FIXED,
                cost=line.get("cost") or 0,
                sell=line.get("sell") or 0,
                currency_id=line.get("currency") or None,
                minimum_amount=line.get("minimum_amount") or 0,
                included=bool(line.get("included")),
                applies_to=line.get("applies_to") or TariffLine.AppliesTo.ALL,
                notes=line.get("notes") or "",
                is_active=line.get("is_active", True),
            )
        return tariff

    def update(self, instance, validated_data):
        route = validated_data.pop("route_obj")
        carrier = validated_data.pop("carrier_obj")
        currency = validated_data.pop("currency_obj", None)
        customer_party = validated_data.pop("customer_party_obj", None)
        lines = validated_data.pop("lines", None)
        applicable_parties = validated_data.pop("applicable_parties_objs", None)
        instance.route = route
        instance.carrier = carrier
        instance.currency = currency
        instance.customer_party = customer_party
        instance.valid_from = validated_data.get("valid_from", instance.valid_from)
        instance.valid_to = validated_data.get("valid_to", instance.valid_to)
        instance.status = validated_data.get("status", instance.status)
        instance.is_active = validated_data.get("is_active", instance.is_active)
        instance.notes = validated_data.get("notes", instance.notes)
        instance.scope_mode = validated_data.get("scope_mode", instance.scope_mode)
        instance.save()
        if applicable_parties is not None:
            instance.applicable_parties.set(applicable_parties)
        if lines is not None:
            instance.lines.all().delete()
            for line in lines:
                rate_concept_id = line.get("rate_concept")
                if not rate_concept_id:
                    continue
                TariffLine.objects.create(
                    tariff=instance,
                    rate_concept_id=rate_concept_id,
                    unit=line.get("unit") or "fixed",
                    calc_method=line.get("calc_method") or TariffLine.CalcMethod.FIXED,
                    cost=line.get("cost") or 0,
                    sell=line.get("sell") or 0,
                    currency_id=line.get("currency") or None,
                    minimum_amount=line.get("minimum_amount") or 0,
                    included=bool(line.get("included")),
                    applies_to=line.get("applies_to") or TariffLine.AppliesTo.ALL,
                    notes=line.get("notes") or "",
                    is_active=line.get("is_active", True),
                )
        return instance

    def to_representation(self, instance):
        route = instance.route
        carrier = instance.carrier
        customer = instance.customer_party
        return {
            "id": str(instance.id),
            "tariff_number": instance.tariff_number,
            "name": instance.tariff_number,
            "route": str(route.id) if route else None,
            "trade_lane": str(route.id) if route else None,
            "route_label": str(route) if route else None,
            "trade_lane_name": str(route) if route else None,
            "carrier": str(carrier.id) if carrier else None,
            "carrier_name": carrier.name if carrier else "",
            "provider_party": str(carrier.id) if carrier else None,
            "provider_party_name": carrier.name if carrier else "",
            "currency": str(instance.currency.id) if instance.currency else "",
            "currency_code": instance.currency.code if instance.currency else "",
            "agent_party": None,
            "agent_party_name": "",
            "customer_party": str(customer.id) if customer else None,
            "customer_party_name": customer.name if customer else "",
            "operation_direction": route.operation_direction if route else Route.Direction.EXPORT,
            "shipment_mode": route.transport if route and route.transport else "LCL",
            "scope_mode": instance.scope_mode,
            "valid_from": instance.valid_from,
            "valid_to": instance.valid_to,
            "status": instance.status,
            "is_active": instance.is_active,
            "notes": instance.notes,
            "created_at": instance.created_at,
            "updated_at": instance.updated_at,
            "lines": TariffLineSerializer(instance.lines.all(), many=True).data,
        }


class ZoneCountrySerializer(serializers.ModelSerializer):
    transport_mode = serializers.CharField(source="zone.transport_mode", read_only=True)

    class Meta:
        model = ZoneCountry
        fields = ["id", "zone", "country", "transport_mode"]
        read_only_fields = ["id", "transport_mode"]
        extra_kwargs = {"zone": {"required": True}}

    def validate(self, data):
        """Enforce: one country can only belong to one zone per transport mode."""
        zone = data.get("zone")
        country = (data.get("country") or "").upper()
        if zone and country:
            # Optimize: get all zone_countries for this mode+country in one query with select_related
            clash = (
                ZoneCountry.objects
                .select_related("zone")
                .filter(zone__transport_mode=zone.transport_mode, country=country)
                .exclude(zone_id=zone.id)
            )
            if self.instance:
                clash = clash.exclude(pk=self.instance.pk)

            other = clash.first()  # Single query, efficient
            if other:
                raise serializers.ValidationError(
                    f"{country} ya está en '{other.zone.code}'. "
                    f"Un país = una zona por modo de transporte."
                )
        data["country"] = country
        return data


class ZoneSerializer(serializers.ModelSerializer):
    zone_countries = ZoneCountrySerializer(many=True, read_only=True)
    transport_mode_display = serializers.CharField(source="get_transport_mode_display", read_only=True)

    class Meta:
        model = Zone
        fields = ["id", "code", "transport_mode", "transport_mode_display", "name", "description", "region", "zone_countries", "is_active"]
        read_only_fields = ["id", "transport_mode_display", "zone_countries"]


class TariffConditionSerializer(serializers.ModelSerializer):
    class Meta:
        model = TariffCondition
        fields = ["id", "code", "type", "severity", "name", "description", "linked_concept", "is_active"]
        read_only_fields = ["id", "code", "type", "severity", "name", "description"]


class TariffLineSerializer(serializers.ModelSerializer):
    tariff_number = serializers.CharField(source="tariff.tariff_number", read_only=True)
    rate_concept_code = serializers.CharField(source="rate_concept.code", read_only=True)
    rate_concept_name = serializers.CharField(source="rate_concept.name", read_only=True)
    currency_code = serializers.CharField(source="currency.code", read_only=True)
    zone_code = serializers.CharField(source="zone.code", read_only=True, allow_null=True)
    conditions = TariffConditionSerializer(many=True, read_only=True)
    condition_ids = serializers.PrimaryKeyRelatedField(
        queryset=TariffCondition.objects.all(), many=True, write_only=True, required=False
    )

    class Meta:
        model = TariffLine
        fields = [
            "id",
            "tariff",
            "tariff_number",
            "rate_concept",
            "rate_concept_code",
            "rate_concept_name",
            "zone",
            "zone_code",
            "unit",
            "calc_method",
            "cost",
            "sell",
            "currency",
            "currency_code",
            "minimum_amount",
            "included",
            "applies_to",
            "wm_ratio_kg_per_cbm",
            "freight_terms",
            "conditions",
            "condition_ids",
            "notes",
            "is_active",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "tariff_number", "rate_concept_code", "rate_concept_name", "currency_code", "zone_code", "created_at", "updated_at"]

    def create(self, validated_data):
        condition_ids = validated_data.pop("condition_ids", [])
        line = super().create(validated_data)
        line.conditions.set(condition_ids)
        return line

    def update(self, instance, validated_data):
        condition_ids = validated_data.pop("condition_ids", None)
        instance = super().update(instance, validated_data)
        if condition_ids is not None:
            instance.conditions.set(condition_ids)
        return instance


class QuotationSerializer(serializers.ModelSerializer):
    client_name = serializers.CharField(source="client.business_name", read_only=True)
    customer_party_name = serializers.CharField(source="customer_party.name", read_only=True)
    route_label = serializers.SerializerMethodField()
    currency_code = serializers.CharField(source="currency.code", read_only=True)

    class Meta:
        model = Quotation
        fields = [
            "id",
            "quotation_number",
            "client",
            "client_name",
            "customer_party",
            "customer_party_name",
            "route",
            "route_label",
            "currency",
            "currency_code",
            "opportunity",
            "title",
            "notes",
            "value",
            "signed_document",
            "validation_status",
            "validity_date",
            "status",
            "mode",
            "operation_direction",
            "transport",
            "service_scope",
            "branch",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def get_route_label(self, obj):
        return str(obj.route) if obj.route else None

    def validate(self, data):
        if self.instance and "status" in data:
            _validate_status_transition(self.instance, data["status"])
        return data


class QuotationLineSerializer(serializers.ModelSerializer):
    line_total = serializers.DecimalField(max_digits=14, decimal_places=2, read_only=True)
    rate_concept_code = serializers.CharField(source="rate_concept.code", read_only=True)
    rate_concept_name = serializers.CharField(source="rate_concept.name", read_only=True)
    currency_code = serializers.CharField(source="currency.code", read_only=True)
    source_tariff_number = serializers.CharField(source="source_tariff.tariff_number", read_only=True)
    source_tariff_line_code = serializers.CharField(source="source_tariff_line.rate_concept.code", read_only=True)

    class Meta:
        model = QuotationLine
        fields = [
            "id",
            "quotation",
            "source_tariff",
            "source_tariff_number",
            "source_tariff_line",
            "source_tariff_line_code",
            "rate_concept",
            "rate_concept_code",
            "rate_concept_name",
            "description",
            "charge_unit",
            "quantity",
            "unit_price",
            "total_amount",
            "currency",
            "currency_code",
            "discount_pct",
            "is_manual_override",
            "line_type",
            "notes",
            "line_total",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "source_tariff_number",
            "source_tariff_line_code",
            "line_total",
            "created_at",
            "updated_at",
        ]


class WarehouseReceptionSerializer(serializers.ModelSerializer):
    booking_number = serializers.CharField(source="booking.booking_number", read_only=True)
    warehouse_party_name = serializers.CharField(source="warehouse_party.name", read_only=True)
    warehouse_location_name = serializers.CharField(source="warehouse_location.name", read_only=True)

    class Meta:
        model = WarehouseReception
        fields = [
            "id",
            "booking",
            "booking_number",
            "warehouse_party",
            "warehouse_party_name",
            "warehouse_location",
            "warehouse_location_name",
            "receipt_number",
            "received_at",
            "package_count",
            "pallet_type",
            "length",
            "width",
            "height",
            "volume",
            "gross_weight",
            "verified_weight",
            "declared_vs_received_notes",
            "discrepancy_notes",
            "large_bundle",
            "packing_ok",
            "notes",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "booking_number",
            "warehouse_party_name",
            "warehouse_location_name",
            "created_at",
            "updated_at",
        ]


class FileSerializer(serializers.ModelSerializer):
    customer_party_name = serializers.CharField(source="customer_party.name", read_only=True)
    agent_party_name = serializers.CharField(source="agent_party.name", read_only=True)
    route_label = serializers.SerializerMethodField()
    shipment_count = serializers.SerializerMethodField()
    booking_count = serializers.SerializerMethodField()
    container_count = serializers.SerializerMethodField()
    bl_count = serializers.SerializerMethodField()
    si_count = serializers.SerializerMethodField()

    class Meta:
        model = File
        fields = [
            "id",
            "file_number",
            "customer_party",
            "customer_party_name",
            "agent_party",
            "agent_party_name",
            "route",
            "route_label",
            "operation_direction",
            "status",
            "title",
            "notes",
            "branch",
            "shipment_count",
            "booking_count",
            "container_count",
            "bl_count",
            "si_count",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "file_number", "customer_party_name", "agent_party_name", "route_label", "shipment_count", "booking_count", "container_count", "bl_count", "si_count", "created_at", "updated_at"]

    def get_route_label(self, obj):
        return str(obj.route) if obj.route else None

    def get_shipment_count(self, obj):
        return obj.shipments.count()

    def get_booking_count(self, obj):
        return obj.bookings.count()

    def get_container_count(self, obj):
        return obj.containers.count()

    def get_bl_count(self, obj):
        return obj.bills_of_lading.count()

    def get_si_count(self, obj):
        return obj.shipping_instructions.count()


class BookingSerializer(serializers.ModelSerializer):
    customer_party_name = serializers.CharField(source="customer_party.name", read_only=True)
    quotation_number = serializers.CharField(source="quotation.quotation_number", read_only=True)
    route_label = serializers.SerializerMethodField()
    file_number = serializers.CharField(source="file.file_number", read_only=True)
    shipment_count = serializers.SerializerMethodField()
    transport_document_count = serializers.SerializerMethodField()
    blocker_count = serializers.SerializerMethodField()

    class Meta:
        model = Booking
        fields = [
            "id",
            "booking_number",
            "file",
            "file_number",
            "customer_party",
            "customer_party_name",
            "quotation",
            "quotation_number",
            "route",
            "route_label",
            "status",
            "mode",
            "operation_direction",
            "transport",
            "service_scope",
            "branch",
            "notes",
            "shipment_count",
            "transport_document_count",
            "blocker_count",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "file_number", "shipment_count", "transport_document_count", "blocker_count", "created_at", "updated_at"]

    def get_route_label(self, obj):
        return str(obj.route) if obj.route else None

    def get_shipment_count(self, obj):
        return obj.shipments.count()

    def get_transport_document_count(self, obj):
        return obj.transport_documents.count()

    def get_blocker_count(self, obj):
        return obj.operational_blockers.count()

    def validate(self, data):
        if self.instance and "status" in data:
            _validate_status_transition(self.instance, data["status"])
        return data


class ShipmentSerializer(serializers.ModelSerializer):
    customer_party_name = serializers.CharField(source="customer_party.name", read_only=True)
    route_label = serializers.SerializerMethodField()
    booking_numbers = serializers.SerializerMethodField()
    file_number = serializers.CharField(source="file.file_number", read_only=True)
    container_count = serializers.SerializerMethodField()
    transport_document_count = serializers.SerializerMethodField()
    blocker_count = serializers.SerializerMethodField()

    class Meta:
        model = Shipment
        fields = [
            "id",
            "shipment_number",
            "file",
            "file_number",
            "operation_type",
            "customer_party",
            "customer_party_name",
            "route",
            "route_label",
            "bookings",
            "booking_numbers",
            "status",
            "mode",
            "operation_direction",
            "transport",
            "service_scope",
            "branch",
            "vessel",
            "voyage",
            "closing_date",
            "etd",
            "eta",
            "notes",
            "container_count",
            "transport_document_count",
            "blocker_count",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "file_number", "container_count", "transport_document_count", "blocker_count", "created_at", "updated_at"]

    def get_route_label(self, obj):
        return str(obj.route) if obj.route else None

    def get_booking_numbers(self, obj):
        return list(obj.bookings.values_list("booking_number", flat=True))

    def get_container_count(self, obj):
        return obj.containers.count()

    def get_transport_document_count(self, obj):
        return obj.transport_documents.count()

    def get_blocker_count(self, obj):
        return obj.operational_blockers.count()

    def validate(self, data):
        if self.instance and "status" in data:
            _validate_status_transition(self.instance, data["status"])
        return data


class ContainerSerializer(serializers.ModelSerializer):
    shipment_number = serializers.CharField(source="shipment.shipment_number", read_only=True)
    file_number = serializers.CharField(source="file.file_number", read_only=True)

    class Meta:
        model = Container
        fields = [
            "id",
            "container_number",
            "file",
            "file_number",
            "container_type",
            "seal_number",
            "shipment",
            "shipment_number",
            "status",
            "notes",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "file_number", "created_at", "updated_at"]


class EventTrackingSerializer(serializers.ModelSerializer):
    shipment_number = serializers.CharField(source="shipment.shipment_number", read_only=True)
    booking_number = serializers.CharField(source="booking.booking_number", read_only=True)
    container_number = serializers.CharField(source="container.container_number", read_only=True)
    milestone_name = serializers.CharField(source="milestone.name", read_only=True)

    class Meta:
        model = EventTracking
        fields = [
            "id",
            "shipment",
            "shipment_number",
            "booking",
            "booking_number",
            "container",
            "container_number",
            "milestone",
            "milestone_name",
            "event_code",
            "event_type",
            "event_timestamp",
            "location",
            "source",
            "notes",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]


class ShipmentContainerSerializer(serializers.ModelSerializer):
    shipment_number = serializers.CharField(source="shipment.shipment_number", read_only=True)
    container_number = serializers.CharField(source="container.container_number", read_only=True)
    container_type = serializers.CharField(source="container.container_type", read_only=True)

    class Meta:
        model = ShipmentContainer
        fields = [
            "id",
            "shipment",
            "shipment_number",
            "container",
            "container_number",
            "container_type",
            "role",
            "status",
            "gross_weight",
            "seal_number",
            "package_count",
            "notes",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]


class CargoSerializer(serializers.ModelSerializer):
    shipment_number = serializers.CharField(source="shipment.shipment_number", read_only=True)

    class Meta:
        model = Cargo
        fields = [
            "id",
            "shipment",
            "shipment_number",
            "description",
            "hs_code",
            "weight",
            "volume",
            "packages",
            "commodity",
            "is_dangerous_goods",
            "is_temperature_controlled",
            "notes",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]


class PackageSerializer(serializers.ModelSerializer):
    cargo_description = serializers.CharField(source="cargo.description", read_only=True)

    class Meta:
        model = Package
        fields = [
            "id",
            "cargo",
            "cargo_description",
            "marks_and_numbers",
            "quantity",
            "package_type",
            "weight",
            "volume",
            "length",
            "width",
            "height",
            "dimension_unit",
            "notes",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]


class BillOfLadingSerializer(serializers.ModelSerializer):
    shipment_number = serializers.CharField(source="shipment.shipment_number", read_only=True)
    file_number = serializers.CharField(source="file.file_number", read_only=True)
    customer_party_name = serializers.CharField(source="customer_party.name", read_only=True)
    shipper_party_name = serializers.CharField(source="shipper_party.name", read_only=True)
    consignee_party_name = serializers.CharField(source="consignee_party.name", read_only=True)
    notify_party_name = serializers.CharField(source="notify_party.name", read_only=True)
    origin_location_name = serializers.CharField(source="origin_location.name", read_only=True)
    destination_location_name = serializers.CharField(source="destination_location.name", read_only=True)
    loading_location_name = serializers.CharField(source="loading_location.name", read_only=True)
    delivery_location_name = serializers.CharField(source="delivery_location.name", read_only=True)
    container_numbers = serializers.SerializerMethodField()

    class Meta:
        model = BillOfLading
        fields = [
            "id",
            "bl_number",
            "file",
            "file_number",
            "bl_type",
            "release_status",
            "shipment",
            "shipment_number",
            "origin_location",
            "origin_location_name",
            "destination_location",
            "destination_location_name",
            "loading_location",
            "loading_location_name",
            "delivery_location",
            "delivery_location_name",
            "customer_party",
            "customer_party_name",
            "shipper_party",
            "shipper_party_name",
            "consignee_party",
            "consignee_party_name",
            "notify_party",
            "notify_party_name",
            "vessel",
            "voyage",
            "freight_terms",
            "package_count",
            "gross_weight",
            "volume",
            "hs_codes",
            "seal_numbers",
            "containers",
            "container_numbers",
            "issue_date",
            "notes",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "file_number",
            "origin_location_name",
            "destination_location_name",
            "loading_location_name",
            "delivery_location_name",
            "created_at",
            "updated_at",
        ]

    def get_container_numbers(self, obj):
        return list(obj.containers.values_list("container_number", flat=True))


class ShippingInstructionSerializer(serializers.ModelSerializer):
    shipment_number = serializers.CharField(source="shipment.shipment_number", read_only=True)
    bl_number = serializers.CharField(source="bill_of_lading.bl_number", read_only=True)
    shipper_party_name = serializers.CharField(source="shipper_party.name", read_only=True)
    consignee_party_name = serializers.CharField(source="consignee_party.name", read_only=True)
    notify_party_name = serializers.CharField(source="notify_party.name", read_only=True)
    file_number = serializers.CharField(source="file.file_number", read_only=True)

    class Meta:
        model = ShippingInstruction
        fields = [
            "id",
            "instruction_number",
            "file",
            "file_number",
            "shipment",
            "shipment_number",
            "bill_of_lading",
            "bl_number",
            "shipper_party",
            "shipper_party_name",
            "consignee_party",
            "consignee_party_name",
            "notify_party",
            "notify_party_name",
            "cargo_description",
            "marks_and_numbers",
            "special_instructions",
            "status",
            "notes",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "file_number", "created_at", "updated_at"]


class TransportDocumentSerializer(serializers.ModelSerializer):
    file_number = serializers.CharField(source="file.file_number", read_only=True)
    booking_number = serializers.CharField(source="booking.booking_number", read_only=True)
    shipment_number = serializers.CharField(source="shipment.shipment_number", read_only=True)
    container_number = serializers.CharField(source="container.container_number", read_only=True)
    bl_number = serializers.CharField(source="bill_of_lading.bl_number", read_only=True)
    si_number = serializers.CharField(source="shipping_instruction.instruction_number", read_only=True)

    class Meta:
        model = TransportDocument
        fields = [
            "id",
            "doc_number",
            "file",
            "file_number",
            "booking",
            "booking_number",
            "shipment",
            "shipment_number",
            "container",
            "container_number",
            "bill_of_lading",
            "bl_number",
            "shipping_instruction",
            "si_number",
            "doc_type",
            "version",
            "status",
            "release_status",
            "file_name",
            "notes",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "file_number",
            "booking_number",
            "shipment_number",
            "container_number",
            "bl_number",
            "si_number",
            "created_at",
            "updated_at",
        ]


class AgentCommunicationPacketSerializer(serializers.ModelSerializer):
    file_number = serializers.CharField(source="file.file_number", read_only=True)
    origin_agent_name = serializers.CharField(source="origin_agent.name", read_only=True)
    destination_agent_name = serializers.CharField(source="destination_agent.name", read_only=True)
    invoice_number = serializers.CharField(source="invoice.invoice_number", read_only=True)
    credit_note_number = serializers.CharField(source="credit_note.credit_note_number", read_only=True)

    class Meta:
        model = AgentCommunicationPacket
        fields = [
            "id",
            "file",
            "file_number",
            "origin_agent",
            "origin_agent_name",
            "destination_agent",
            "destination_agent_name",
            "invoice",
            "invoice_number",
            "credit_note",
            "credit_note_number",
            "packet_number",
            "subject",
            "status",
            "notes",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "file_number", "origin_agent_name", "destination_agent_name", "invoice_number", "credit_note_number", "created_at", "updated_at"]


class OperationalBlockerSerializer(serializers.ModelSerializer):
    file_number = serializers.CharField(source="file.file_number", read_only=True)
    booking_number = serializers.CharField(source="booking.booking_number", read_only=True)
    shipment_number = serializers.CharField(source="shipment.shipment_number", read_only=True)
    container_number = serializers.CharField(source="container.container_number", read_only=True)
    transport_document_number = serializers.CharField(source="transport_document.doc_number", read_only=True)

    class Meta:
        model = OperationalBlocker
        fields = [
            "id",
            "blocker_type",
            "file",
            "file_number",
            "booking",
            "booking_number",
            "shipment",
            "shipment_number",
            "container",
            "container_number",
            "transport_document",
            "transport_document_number",
            "message",
            "status",
            "is_active",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "file_number", "booking_number", "shipment_number", "container_number", "transport_document_number", "created_at", "updated_at"]


class FinanceExportLineSerializer(serializers.ModelSerializer):
    customer_party_name = serializers.CharField(source="customer_party.name", read_only=True)
    currency_code = serializers.CharField(source="currency.code", read_only=True)

    class Meta:
        model = FinanceExportLine
        fields = [
            "id",
            "source_type",
            "quotation",
            "quotation_line",
            "booking",
            "shipment",
            "file",
            "customer_party",
            "customer_party_name",
            "currency",
            "currency_code",
            "cost_amount",
            "sell_amount",
            "roe_rate",
            "tax_amount",
            "reference",
            "description",
            "amount",
            "exported",
            "export_batch_id",
            "notes",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "customer_party_name", "currency_code", "created_at", "updated_at"]

    def validate(self, data):
        linked_sources = sum(bool(data.get(field) or getattr(self.instance, field, None)) for field in ("quotation", "quotation_line", "booking", "shipment", "file"))
        if linked_sources != 1:
            raise serializers.ValidationError({"source_type": "Exactly one source must be linked."})
        if data.get("quotation_line") and not (data.get("quotation") or getattr(self.instance, "quotation", None)):
            raise serializers.ValidationError({"quotation_line": "Quotation line requires quotation."})
        return data


class FinanceExportBatchSerializer(serializers.ModelSerializer):
    class Meta:
        model = FinanceExportBatch
        fields = [
            "id",
            "batch_id",
            "export_format",
            "status",
            "exported_at",
            "notes",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]


def _simple_model_serializer(name, model):
    meta = type("Meta", (), {"model": model, "fields": "__all__"})
    return type(name, (serializers.ModelSerializer,), {"Meta": meta})


ProjectSerializer = _simple_model_serializer("ProjectSerializer", Project)
MilestoneSerializer = _simple_model_serializer("MilestoneSerializer", Milestone)
TimeEntrySerializer = _simple_model_serializer("TimeEntrySerializer", TimeEntry)
ExpenseSerializer = _simple_model_serializer("ExpenseSerializer", Expense)
AssetSerializer = _simple_model_serializer("AssetSerializer", Asset)
ActivityLogSerializer = _simple_model_serializer("ActivityLogSerializer", ActivityLog)
AuditLogSerializer = _simple_model_serializer("AuditLogSerializer", AuditLog)
NotificationSerializer = _simple_model_serializer("NotificationSerializer", Notification)
DocumentSerializer = _simple_model_serializer("DocumentSerializer", Document)
class InvoiceLineSerializer(serializers.ModelSerializer):
    rate_concept_name = serializers.CharField(source="rate_concept.name", read_only=True, default=None)

    class Meta:
        model = InvoiceLine
        fields = "__all__"
        read_only_fields = ["line_total"]


class InvoiceSerializer(serializers.ModelSerializer):
    lines = InvoiceLineSerializer(many=True, read_only=True)
    customer_party_name = serializers.CharField(source="customer_party.name", read_only=True, default=None)
    currency_code = serializers.CharField(source="currency.code", read_only=True, default=None)
    booking_number = serializers.CharField(source="booking.booking_number", read_only=True, default=None)
    shipment_number = serializers.CharField(source="shipment.shipment_number", read_only=True, default=None)

    class Meta:
        model = Invoice
        fields = "__all__"
        read_only_fields = [
            "invoice_number", "customer_name_frozen", "customer_tax_id_frozen",
            "customer_address_frozen", "subtotal", "total",
            "send_status", "sent_at", "sent_to_email", "send_error", "pdf_file",
        ]


class InvoiceCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Invoice
        fields = ["customer_party", "quotation", "booking", "shipment", "currency", "date", "due_date", "tax", "notes"]


PaymentSerializer = _simple_model_serializer("PaymentSerializer", Payment)
ReconcilePaymentSerializer = PaymentSerializer
CommissionSerializer = _simple_model_serializer("CommissionSerializer", Commission)
CreditNoteSerializer = _simple_model_serializer("CreditNoteSerializer", CreditNote)
ContractSerializer = _simple_model_serializer("ContractSerializer", Contract)
SkillSerializer = _simple_model_serializer("SkillSerializer", Skill)
TeamMemberSerializer = _simple_model_serializer("TeamMemberSerializer", TeamMember)
TeamMemberSkillLevelSerializer = _simple_model_serializer("TeamMemberSkillLevelSerializer", TeamMemberSkillLevel)
AbsenceSerializer = _simple_model_serializer("AbsenceSerializer", Absence)
ProjectAssignmentSerializer = _simple_model_serializer("ProjectAssignmentSerializer", ProjectAssignment)


# EPIC-7: Transport Document Serializers
class BillOfLadingDetailSerializer(serializers.ModelSerializer):
    """T7.2: BL detail view with full relationships."""
    shipment_number = serializers.CharField(source="shipment.shipment_number", read_only=True)
    origin_city = serializers.CharField(source="origin_location.city", read_only=True)
    destination_city = serializers.CharField(source="destination_location.city", read_only=True)
    customer_name = serializers.CharField(source="customer_party.name", read_only=True)
    shipper_name = serializers.CharField(source="shipper_party.name", read_only=True)
    consignee_name = serializers.CharField(source="consignee_party.name", read_only=True)

    class Meta:
        model = BillOfLading
        fields = [
            'id', 'bl_number', 'bl_type', 'release_status',
            'shipment', 'shipment_number',
            'origin_location', 'origin_city',
            'destination_location', 'destination_city',
            'loading_location', 'delivery_location',
            'customer_party', 'customer_name',
            'shipper_party', 'shipper_name',
            'consignee_party', 'consignee_name',
            'notify_party', 'file',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class BillOfLadingListSerializer(serializers.ModelSerializer):
    """T7.2: BL compact list view."""
    shipment_number = serializers.CharField(source="shipment.shipment_number", read_only=True)
    origin_city = serializers.CharField(source="origin_location.city", read_only=True)
    destination_city = serializers.CharField(source="destination_location.city", read_only=True)

    class Meta:
        model = BillOfLading
        fields = [
            'id', 'bl_number', 'bl_type', 'release_status',
            'shipment_number', 'origin_city', 'destination_city',
            'created_at'
        ]


class ShippingInstructionDetailSerializer(serializers.ModelSerializer):
    """T7.5: SI detail view with full relationships."""
    booking_number = serializers.CharField(source="booking.booking_number", read_only=True)
    shipment_number = serializers.CharField(
        source="booking.shipment.shipment_number", read_only=True
    )
    shipper_name = serializers.CharField(source="shipper_party.name", read_only=True)
    consignee_name = serializers.CharField(source="consignee_party.name", read_only=True)
    notify_name = serializers.CharField(source="notify_party.name", read_only=True)

    class Meta:
        model = ShippingInstruction
        fields = [
            'id', 'si_number', 'status', 'booking', 'booking_number',
            'shipment_number',
            'cargo_description', 'packages_count', 'gross_weight_kg', 'volume_cbm',
            'shipper_party', 'shipper_name',
            'consignee_party', 'consignee_name',
            'notify_party', 'notify_name',
            'special_instructions', 'sent_at',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class ShippingInstructionListSerializer(serializers.ModelSerializer):
    """T7.5: SI compact list view."""
    booking_number = serializers.CharField(source="booking.booking_number", read_only=True)
    shipment_number = serializers.CharField(
        source="booking.shipment.shipment_number", read_only=True
    )

    class Meta:
        model = ShippingInstruction
        fields = [
            'id', 'si_number', 'status', 'booking_number', 'shipment_number',
            'cargo_description', 'sent_at', 'created_at'
        ]


# EPIC-8: Compliance Serializers (simplified, using existing models)
class HSCodeSerializer(serializers.ModelSerializer):
    """T8.5: HS code detail."""
    class Meta:
        from .models import HSCode
        model = HSCode
        fields = ['id', 'code', 'chapter', 'heading', 'description', 'dg_related', 'restriction_notes', 'is_active']
        read_only_fields = ['id']


class CustomsRegimeSerializer(serializers.ModelSerializer):
    """T8.4: Customs regime detail."""
    class Meta:
        from .models import CustomsRegime
        model = CustomsRegime
        fields = ['id', 'code', 'name', 'dua_code', 'direction', 'requires_guarantee', 'requires_fumigation', 'description', 'is_active']
        read_only_fields = ['id']


# EPIC-9: Tracking Serializers
class EventTrackingSerializer(serializers.ModelSerializer):
    """T10.1-T10.5: Event tracking detail."""
    shipment_number = serializers.CharField(source='shipment.shipment_number', read_only=True)
    booking_number = serializers.CharField(source='booking.booking_number', read_only=True)

    class Meta:
        from .models import EventTracking
        model = EventTracking
        fields = ['id', 'event_type', 'event_code', 'event_timestamp', 'shipment', 'shipment_number', 'booking', 'booking_number', 'location', 'source', 'notes']
        read_only_fields = ['id', 'event_timestamp']


class OperationalBlockerSerializer(serializers.ModelSerializer):
    """T10.6-T10.8: Operational blocker detail."""
    shipment_number = serializers.CharField(source='shipment.shipment_number', read_only=True)
    booking_number = serializers.CharField(source='booking.booking_number', read_only=True)

    class Meta:
        from .models import OperationalBlocker
        model = OperationalBlocker
        fields = ['id', 'blocker_type', 'message', 'status', 'shipment', 'shipment_number', 'booking', 'booking_number', 'is_active', 'created_at']
        read_only_fields = ['id', 'created_at']
CostCenterSerializer = _simple_model_serializer("CostCenterSerializer", CostCenter)


class AirWaybillSerializer(serializers.ModelSerializer):
    shipment_number = serializers.CharField(source="shipment.shipment_number", read_only=True)
    shipper_party_name = serializers.CharField(source="shipper_party.name", read_only=True)
    consignee_party_name = serializers.CharField(source="consignee_party.name", read_only=True)
    issuing_carrier_name = serializers.CharField(source="issuing_carrier_party.name", read_only=True)
    airport_of_departure_name = serializers.CharField(source="airport_of_departure.name", read_only=True)
    airport_of_destination_name = serializers.CharField(source="airport_of_destination.name", read_only=True)

    class Meta:
        model = AirWaybill
        fields = "__all__"


class RoadConsignmentNoteSerializer(serializers.ModelSerializer):
    shipment_number = serializers.CharField(source="shipment.shipment_number", read_only=True)
    sender_party_name = serializers.CharField(source="sender_party.name", read_only=True)
    consignee_party_name = serializers.CharField(source="consignee_party.name", read_only=True)
    carrier_party_name = serializers.CharField(source="carrier_party.name", read_only=True)

    class Meta:
        model = RoadConsignmentNote
        fields = "__all__"


class RailConsignmentNoteSerializer(serializers.ModelSerializer):
    shipment_number = serializers.CharField(source="shipment.shipment_number", read_only=True)
    consignor_party_name = serializers.CharField(source="consignor_party.name", read_only=True)
    consignee_party_name = serializers.CharField(source="consignee_party.name", read_only=True)
    carrier_party_name = serializers.CharField(source="carrier_party.name", read_only=True)

    class Meta:
        model = RailConsignmentNote
        fields = "__all__"


class PackingListSerializer(serializers.ModelSerializer):
    shipment_number = serializers.CharField(source="shipment.shipment_number", read_only=True)
    booking_number = serializers.CharField(source="booking.booking_number", read_only=True)
    shipper_party_name = serializers.CharField(source="shipper_party.name", read_only=True)
    consignee_party_name = serializers.CharField(source="consignee_party.name", read_only=True)
    packages = serializers.SerializerMethodField()

    class Meta:
        model = PackingList
        fields = "__all__"

    def get_packages(self, obj):
        if not obj.shipment_id:
            return []
        return list(
            Package.objects.filter(cargo__shipment_id=obj.shipment_id).values(
                "id", "marks_and_numbers", "quantity", "package_type",
                "weight", "volume", "length", "width", "height", "dimension_unit",
            )
        )


class CustomsAuthorizationSerializer(serializers.ModelSerializer):
    shipment_number = serializers.CharField(source="shipment.shipment_number", read_only=True)
    booking_number = serializers.CharField(source="booking.booking_number", read_only=True)
    customs_regime_name = serializers.CharField(source="customs_regime.name", read_only=True)
    broker_party_name = serializers.CharField(source="broker_party.name", read_only=True)

    class Meta:
        model = CustomsAuthorization
        fields = "__all__"


class EDITransmissionLogSerializer(serializers.ModelSerializer):
    shipment_number = serializers.CharField(source="shipment.shipment_number", read_only=True)

    class Meta:
        model = EDITransmissionLog
        fields = "__all__"
        read_only_fields = ["sent_at", "acknowledged_at", "response", "error_message", "retry_count"]


class CustomsDenylistEntrySerializer(serializers.ModelSerializer):
    class Meta:
        model = CustomsDenylistEntry
        fields = "__all__"


class CustomsDeclarationLineSerializer(serializers.ModelSerializer):
    hs_code_display = serializers.CharField(source="hs_code.code", read_only=True)

    class Meta:
        model = CustomsDeclarationLine
        fields = "__all__"
        read_only_fields = ["duty_amount"]


class CustomsDeclarationSerializer(serializers.ModelSerializer):
    file_number = serializers.CharField(source="file.file_number", read_only=True)
    booking_number = serializers.CharField(source="booking.booking_number", read_only=True)
    shipment_number = serializers.CharField(source="shipment.shipment_number", read_only=True)
    broker_party_name = serializers.CharField(source="broker_party.name", read_only=True)
    lines = CustomsDeclarationLineSerializer(many=True, read_only=True)

    class Meta:
        model = CustomsDeclaration
        fields = "__all__"
        read_only_fields = ["status", "lane_result", "lane_probability", "lane_forced_by_denylist",
                             "submitted_at", "cleared_at"]


class CommercialInteractionSerializer(serializers.ModelSerializer):
    counterpart_ref_name = serializers.CharField(source="counterpart_ref.name", read_only=True, default=None)
    created_by_name = serializers.CharField(source="created_by.get_full_name", read_only=True, default=None)

    class Meta:
        model = CommercialInteraction
        fields = [
            "id", "date", "contact_type", "counterpart_type",
            "counterpart_ref", "counterpart_ref_name",
            "counterpart_name", "subject", "notes",
            "affects_agreements", "created_by", "created_by_name",
            "created_at", "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at", "created_by"]
