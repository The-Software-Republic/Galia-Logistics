from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views
from .auth_views import KeycloakTokenObtainView
from rest_framework_simplejwt.views import TokenRefreshView
from .rbac_viewsets import (
    PermissionViewSet, RoleViewSet, UserRoleViewSet,
    NotificationViewSet, NotificationPreferenceViewSet
)
from .oauth_views import oauth_callback, oauth_user_info
from .oauth_callback_views import oauth_callback as oauth_exchange_callback, users_me

router = DefaultRouter()

# Domain masters
router.register(r"parties", views.PartyViewSet, basename="party")
router.register(r"party-roles", views.PartyRoleViewSet, basename="party-role")
router.register(r"party-contacts", views.PartyContactViewSet, basename="party-contact")
router.register(r"contacts", views.PartyContactViewSet, basename="contact")  # Backward compatibility
router.register(r"locations", views.LocationViewSet, basename="location")
router.register(r"routes", views.RouteViewSet, basename="route")
router.register(r"schedules", views.ScheduleViewSet, basename="schedule")
router.register(r"commercial-interactions", views.CommercialInteractionViewSet, basename="commercial-interaction")
router.register(r"parties-debug", views.PartiesSimpleView, basename="parties-debug")
router.register(r"zones", views.ZoneViewSet, basename="zone")
router.register(r"zone-countries", views.ZoneCountryViewSet, basename="zone-country")

# RBAC: Permissions, Roles, Notifications
router.register(r"permissions", PermissionViewSet, basename="permission")
router.register(r"roles", RoleViewSet, basename="role")
router.register(r"user-roles", UserRoleViewSet, basename="user-role")
router.register(r"notifications", NotificationViewSet, basename="notification")
router.register(r"notification-preferences", NotificationPreferenceViewSet, basename="notification-preference")
router.register(r"tariffs", views.TariffViewSet, basename="tariff")
router.register(r"tariff-lines", views.TariffLineViewSet, basename="tariff-line")
router.register(r"tariff-conditions", views.TariffConditionViewSet, basename="tariff-condition")
router.register(r"customs-regimes", views.CustomsRegimeViewSet, basename="customs-regime")
router.register(r"hs-codes", views.HSCodeViewSet, basename="hs-code")
router.register(r"rate-concepts", views.RateConceptViewSet, basename="rate-concept")

# NVOCC Operations
router.register(r"quotations", views.QuotationViewSet, basename="quotation")
router.register(r"bookings", views.BookingViewSet, basename="booking")
router.register(r"shipments", views.ShipmentViewSet, basename="shipment")
router.register(r"cargo", views.CargoViewSet, basename="cargo")
router.register(r"packages", views.PackageViewSet, basename="package")
router.register(r"containers", views.ContainerViewSet, basename="container")
router.register(r"shipment-containers", views.ShipmentContainerViewSet, basename="shipment-container")

# Transport documents
router.register(r"transport-documents", views.TransportDocumentViewSet, basename="transport-document")
router.register(r"bills-of-lading", views.BillOfLadingViewSet, basename="bill-of-lading")
router.register(r"shipping-instructions", views.ShippingInstructionViewSet, basename="shipping-instruction")
router.register(r"air-waybills", views.AirWaybillViewSet, basename="air-waybill")
router.register(r"road-consignment-notes", views.RoadConsignmentNoteViewSet, basename="road-consignment-note")
router.register(r"rail-consignment-notes", views.RailConsignmentNoteViewSet, basename="rail-consignment-note")
router.register(r"packing-lists", views.PackingListViewSet, basename="packing-list")
router.register(r"customs-authorizations", views.CustomsAuthorizationViewSet, basename="customs-authorization")
router.register(r"edi-transmissions", views.EDITransmissionLogViewSet, basename="edi-transmission")
router.register(r"customs-declarations", views.CustomsDeclarationViewSet, basename="customs-declaration")
router.register(r"customs-declaration-lines", views.CustomsDeclarationLineViewSet, basename="customs-declaration-line")
router.register(r"customs-denylist", views.CustomsDenylistEntryViewSet, basename="customs-denylist")
router.register(r"agent-communications", views.AgentCommunicationPacketViewSet, basename="agent-communication")

# Tracking & Operations
router.register(r"event-trackings", views.EventTrackingViewSet, basename="event-tracking")
router.register(r"operational-blockers", views.OperationalBlockerViewSet, basename="operational-blocker")

# Finance & Commercial
router.register(r"invoices", views.InvoiceViewSet, basename="invoice")
router.register(r"invoice-lines", views.InvoiceLineViewSet, basename="invoice-line")
router.register(r"credit-notes", views.CreditNoteViewSet, basename="credit-note")
router.register(r"contracts", views.ContractViewSet, basename="contract")
router.register(r"payments", views.PaymentViewSet, basename="payment")
router.register(r"commissions", views.CommissionViewSet, basename="commission")
router.register(r"quotation-lines", views.QuotationLineViewSet, basename="quotation-line")
router.register(r"opportunities", views.OpportunityViewSet, basename="opportunity")
router.register(r"expenses", views.ExpenseViewSet, basename="expense")
router.register(r"cost-centers", views.CostCenterViewSet, basename="cost-center")
router.register(r"budget-lines", views.ProjectBudgetLineViewSet, basename="budget-line")
router.register(r"billing-communications", views.BillingCommunicationViewSet, basename="billing-communication")

# HR & Projects
router.register(r"projects", views.ProjectViewSet, basename="project")
router.register(r"project-assignments", views.ProjectAssignmentViewSet, basename="project-assignment")
router.register(r"employees", views.EmployeeViewSet, basename="employee")
router.register(r"team-members", views.TeamMemberViewSet, basename="team-member")
router.register(r"skills", views.SkillViewSet, basename="skill")
router.register(r"absences", views.AbsenceViewSet, basename="absence")
router.register(r"time-entries", views.TimeEntryViewSet, basename="time-entry")
router.register(r"assets", views.AssetViewSet, basename="asset")
router.register(r"products", views.ProductViewSet, basename="product")
router.register(r"client-contacts", views.ClientContactViewSet, basename="client-contact")

# System
router.register(r"users", views.UserViewSet, basename="user")
router.register(r"branches", views.BranchViewSet, basename="branch")
router.register(r"clients", views.ClientViewSet, basename="client")
router.register(r"milestones", views.MilestoneViewSet, basename="milestone")
router.register(r"dashboards", views.DashboardViewSet, basename="dashboard")
router.register(r"currencies", views.CurrencyViewSet, basename="currency")
router.register(r"exchange-rates", views.ExchangeRateViewSet, basename="exchange-rate")
router.register(r"incoterms", views.IncotermViewSet, basename="incoterm")
router.register(r"package-types", views.PackageTypeViewSet, basename="package-type")
router.register(r"container-types", views.ContainerTypeViewSet, basename="container-type")
router.register(r"document-types", views.DocumentTypeViewSet, basename="document-type")
router.register(r"surcharge-catalogs", views.SurchargeCatalogViewSet, basename="surcharge-catalog")
router.register(r"surcharge-catalog", views.SurchargeCatalogViewSet, basename="surcharge-catalog-alias")
router.register(r"activities", views.ActivityLogViewSet, basename="activity-log")
router.register(r"activity-logs", views.ActivityLogViewSet, basename="activity-log-alias")
# router.register(r"notifications", views.NotificationViewSet, basename="notification")  # DEPRECATED: Usar rbac_viewsets.NotificationViewSet
router.register(r"files", views.FileViewSet, basename="file")
router.register(r"documents", views.DocumentViewSet, basename="document")
router.register(r"warehouse-receptions", views.WarehouseReceptionViewSet, basename="warehouse-reception")

urlpatterns = [
    path("health/", views.HealthCheckView.as_view({"get": "list"}), name="health_check"),
    path("global-search/", views.GlobalSearchView.as_view({"get": "list"}), name="global-search"),
    path("auth/token/", KeycloakTokenObtainView.as_view(), name="token_obtain_pair"),
    path("auth/token/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
    path("oauth/callback/", oauth_callback, name="oauth_callback"),
    path("oauth/user-info/", oauth_user_info, name="oauth_user_info"),
    path("callback/", oauth_exchange_callback, name="oauth_exchange_callback"),
    path("users/me/", users_me, name="users_me"),
    path("", include(router.urls)),
]
