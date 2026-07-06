import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { Routes, Route, Navigate } from "react-router-dom";
import { isAuthenticated } from "@/lib/api";
import { useI18n, useCatalog } from "@/i18n";
import Layout from "@/components/Layout";
import LoginPage from "@/pages/LoginPage";
import DashboardPage from "@/pages/DashboardPage";
import QuotationsPage from "@/pages/QuotationsPage";
import QuotationDetailPage from "@/pages/QuotationDetailPage";
import BookingsPage from "@/pages/BookingsPage";
import BookingDetailPage from "@/pages/BookingDetailPage";
import ShipmentsPage from "@/pages/ShipmentsPage";
import ShipmentDetailPage from "@/pages/ShipmentDetailPage";
import ShipmentTimelinePage from "@/pages/ShipmentTimelinePage";
import ContainersPage from "@/pages/ContainersPage";
import ContainerDetailPage from "@/pages/ContainerDetailPage";
import ShipmentContainersPage from "@/pages/ShipmentContainersPage";
import ShipmentContainerDetailPage from "@/pages/ShipmentContainerDetailPage";
import CargoPage from "@/pages/CargoPage";
import CargoDetailPage from "@/pages/CargoDetailPage";
import PackagesPage from "@/pages/PackagesPage";
import PackageDetailPage from "@/pages/PackageDetailPage";
import BillsOfLadingPage from "@/pages/BillsOfLadingPage";
import BillOfLadingDetailPage from "@/pages/BillOfLadingDetailPage";
import ShippingInstructionsPage from "@/pages/ShippingInstructionsPage";
import ShippingInstructionDetailPage from "@/pages/ShippingInstructionDetailPage";
import AirWaybillsPage from "@/pages/AirWaybillsPage";
import RoadConsignmentNotesPage from "@/pages/RoadConsignmentNotesPage";
import RailConsignmentNotesPage from "@/pages/RailConsignmentNotesPage";
import PackingListsPage from "@/pages/PackingListsPage";
import CustomsAuthorizationsPage from "@/pages/CustomsAuthorizationsPage";
import InvoiceDetailPage from "@/pages/InvoiceDetailPage";
import PaymentDetailPage from "@/pages/PaymentDetailPage";
import ContractsPage from "@/pages/ContractsPage";
import ContractDetailPage from "@/pages/ContractDetailPage";
import CreditNoteDetailPage from "@/pages/CreditNoteDetailPage";
import OperationsPage from "@/pages/OperationsPage";
import MastersPage from "@/pages/MastersPage";
import PricingPage from "@/pages/PricingPage";
import FinancePage from "@/pages/FinancePage";
import ProfilePage from "@/pages/ProfilePage";
import SettingsPage from "@/pages/SettingsPage";
import UsersPage from "@/pages/UsersPage";
import PartyDetailPage from "@/pages/PartyDetailPage";
import CustomerContactsPage from "@/pages/CustomerContactsPage";
import PortsPage from "@/pages/PortsPage";
import TariffDetailPage from "@/pages/TariffDetailPage";
import EventTrackingPage from "@/pages/EventTrackingPage";
import EventTrackingDetailPage from "@/pages/EventTrackingDetailPage";
import SearchPage from "@/pages/SearchPage";
import FilesPage from "@/pages/FilesPage";
import OperationalKPIDashboardPage from "@/pages/OperationalKPIDashboardPage";
import TrackingDashboardPage from "@/pages/TrackingDashboardPage";
import EDITransmissionsPage from "@/pages/EDITransmissionsPage";
import AgentCommunicationsPage from "@/pages/AgentCommunicationsPage";
import CustomsDeclarationsPage from "@/pages/CustomsDeclarationsPage";
function ProtectedRoute({ children }) {
    if (!isAuthenticated()) {
        return _jsx(Navigate, { to: "/login", replace: true });
    }
    return _jsx(_Fragment, { children: children });
}
export default function App() {
    let locale = 'es';
    let cat = {};
    try {
        const i18n = useI18n();
        locale = i18n?.locale || 'es';
        cat = useCatalog() || {};
    }
    catch (e) {
        console.error("I18n initialization error:", e);
    }
    // Set globals for backward compatibility
    globalThis.isEs = locale === 'es';
    globalThis.catalog = cat;
    try {
        return (_jsxs(Routes, { children: [_jsx(Route, { path: "/login", element: _jsx(LoginPage, {}) }), _jsxs(Route, { path: "/", element: _jsx(ProtectedRoute, { children: _jsx(Layout, {}) }), children: [_jsx(Route, { index: true, element: _jsx(DashboardPage, {}) }), _jsx(Route, { path: "rate-concepts", element: _jsx(Navigate, { to: "/pricing?tab=rateConcepts", replace: true }) }), _jsx(Route, { path: "quotations", element: _jsx(QuotationsPage, {}) }), _jsx(Route, { path: "customer-contacts", element: _jsx(CustomerContactsPage, {}) }), _jsx(Route, { path: "quotations/:id", element: _jsx(QuotationDetailPage, {}) }), _jsx(Route, { path: "bookings", element: _jsx(BookingsPage, {}) }), _jsx(Route, { path: "bookings/:id", element: _jsx(BookingDetailPage, {}) }), _jsx(Route, { path: "shipments", element: _jsx(ShipmentsPage, {}) }), _jsx(Route, { path: "shipments/:id", element: _jsx(ShipmentDetailPage, {}) }), _jsx(Route, { path: "shipments/:id/timeline", element: _jsx(ShipmentTimelinePage, {}) }), _jsx(Route, { path: "containers", element: _jsx(ContainersPage, {}) }), _jsx(Route, { path: "containers/:id", element: _jsx(ContainerDetailPage, {}) }), _jsx(Route, { path: "shipment-containers", element: _jsx(ShipmentContainersPage, {}) }), _jsx(Route, { path: "shipment-containers/:id", element: _jsx(ShipmentContainerDetailPage, {}) }), _jsx(Route, { path: "cargo", element: _jsx(CargoPage, {}) }), _jsx(Route, { path: "cargo/:id", element: _jsx(CargoDetailPage, {}) }), _jsx(Route, { path: "packages", element: _jsx(PackagesPage, {}) }), _jsx(Route, { path: "packages/:id", element: _jsx(PackageDetailPage, {}) }), _jsx(Route, { path: "transport-documents", element: _jsx(BillsOfLadingPage, {}) }), _jsx(Route, { path: "transport-documents/:id", element: _jsx(BillOfLadingDetailPage, {}) }), _jsx(Route, { path: "air-waybills", element: _jsx(AirWaybillsPage, {}) }), _jsx(Route, { path: "road-consignment-notes", element: _jsx(RoadConsignmentNotesPage, {}) }), _jsx(Route, { path: "rail-consignment-notes", element: _jsx(RailConsignmentNotesPage, {}) }), _jsx(Route, { path: "packing-lists", element: _jsx(PackingListsPage, {}) }), _jsx(Route, { path: "customs-authorizations", element: _jsx(CustomsAuthorizationsPage, {}) }), _jsx(Route, { path: "edi-transmissions", element: _jsx(EDITransmissionsPage, {}) }), _jsx(Route, { path: "customs-declarations", element: _jsx(CustomsDeclarationsPage, {}) }), _jsx(Route, { path: "agent-communications", element: _jsx(AgentCommunicationsPage, {}) }), _jsx(Route, { path: "shipping-instructions", element: _jsx(ShippingInstructionsPage, {}) }), _jsx(Route, { path: "shipping-instructions/:id", element: _jsx(ShippingInstructionDetailPage, {}) }), _jsx(Route, { path: "invoices", element: _jsx(Navigate, { to: "/finance?tab=invoices", replace: true }) }), _jsx(Route, { path: "invoices/:id", element: _jsx(InvoiceDetailPage, {}) }), _jsx(Route, { path: "credit-notes", element: _jsx(Navigate, { to: "/finance?tab=creditNotes", replace: true }) }), _jsx(Route, { path: "credit-notes/:id", element: _jsx(CreditNoteDetailPage, {}) }), _jsx(Route, { path: "payments", element: _jsx(Navigate, { to: "/finance?tab=payments", replace: true }) }), _jsx(Route, { path: "payments/:id", element: _jsx(PaymentDetailPage, {}) }), _jsx(Route, { path: "contracts", element: _jsx(ContractsPage, {}) }), _jsx(Route, { path: "contracts/:id", element: _jsx(ContractDetailPage, {}) }), _jsx(Route, { path: "profile", element: _jsx(ProfilePage, {}) }), _jsx(Route, { path: "parties", element: _jsx(Navigate, { to: "/masters?tab=parties", replace: true }) }), _jsx(Route, { path: "parties/:id", element: _jsx(PartyDetailPage, {}) }), _jsx(Route, { path: "contacts", element: _jsx(Navigate, { to: "/masters?tab=contacts", replace: true }) }), _jsx(Route, { path: "unlocode", element: _jsx(Navigate, { to: "/masters?tab=unlocode", replace: true }) }), _jsx(Route, { path: "ports", element: _jsx(PortsPage, {}) }), _jsx(Route, { path: "locations", element: _jsx(Navigate, { to: "/masters?tab=locations", replace: true }) }), _jsx(Route, { path: "routes", element: _jsx(Navigate, { to: "/masters?tab=routes", replace: true }) }), _jsx(Route, { path: "schedules", element: _jsx(Navigate, { to: "/masters?tab=schedules", replace: true }) }), _jsx(Route, { path: "tariffs", element: _jsx(Navigate, { to: "/pricing?tab=tariffs", replace: true }) }), _jsx(Route, { path: "tariffs/:id", element: _jsx(TariffDetailPage, {}) }), _jsx(Route, { path: "event-trackings", element: _jsx(EventTrackingPage, {}) }), _jsx(Route, { path: "event-trackings/:id", element: _jsx(EventTrackingDetailPage, {}) }), _jsx(Route, { path: "files", element: _jsx(FilesPage, {}) }), _jsx(Route, { path: "operational-timeline", element: _jsx(DashboardPage, {}) }), _jsx(Route, { path: "search", element: _jsx(SearchPage, {}) }), _jsx(Route, { path: "misc", element: _jsx(Navigate, { to: "/masters?tab=misc", replace: true }) }), _jsx(Route, { path: "operations", element: _jsx(OperationsPage, {}) }), _jsx(Route, { path: "masters", element: _jsx(MastersPage, {}) }), _jsx(Route, { path: "pricing", element: _jsx(PricingPage, {}) }), _jsx(Route, { path: "finance", element: _jsx(FinancePage, {}) }), _jsx(Route, { path: "settings", element: _jsx(SettingsPage, {}) }), _jsx(Route, { path: "users", element: _jsx(UsersPage, {}) }), _jsx(Route, { path: "operational-kpi", element: _jsx(OperationalKPIDashboardPage, {}) }), _jsx(Route, { path: "tracking-dashboard", element: _jsx(TrackingDashboardPage, {}) })] }), _jsx(Route, { path: "*", element: _jsx(Navigate, { to: "/", replace: true }) })] }));
    }
    catch (e) {
        console.error("App render error:", e);
        return _jsxs("div", { style: { padding: '20px', color: 'red' }, children: ["\u274C Error rendering app: ", String(e)] });
    }
}
