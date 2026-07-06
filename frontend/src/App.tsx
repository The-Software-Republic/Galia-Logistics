import { Routes, Route, Navigate } from "react-router-dom";
import { isAuthenticated } from "@/lib/api";
import { useI18n, useCatalog } from "@/i18n";
import Layout from "@/components/Layout";

// Global declaration for backward compatibility
declare global {
  var isEs: boolean;
}
import LoginPage from "@/pages/LoginPage";
import DashboardPage from "@/pages/DashboardPage";
import RateConceptsPage from "@/pages/RateConceptsPage";
import SchedulesPage from "@/pages/SchedulesPage";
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
import InvoicesPage from "@/pages/InvoicesPage";
import InvoiceDetailPage from "@/pages/InvoiceDetailPage";
import PaymentsPage from "@/pages/PaymentsPage";
import PaymentDetailPage from "@/pages/PaymentDetailPage";
import ContractsPage from "@/pages/ContractsPage";
import ContractDetailPage from "@/pages/ContractDetailPage";
import CreditNotesPage from "@/pages/CreditNotesPage";
import CreditNoteDetailPage from "@/pages/CreditNoteDetailPage";
import OperationsPage from "@/pages/OperationsPage";
import MastersPage from "@/pages/MastersPage";
import PricingPage from "@/pages/PricingPage";
import FinancePage from "@/pages/FinancePage";
import ProfilePage from "@/pages/ProfilePage";
import SettingsPage from "@/pages/SettingsPage";
import UsersPage from "@/pages/UsersPage";
import PartiesPage from "@/pages/PartiesPage";
import PartyDetailPage from "@/pages/PartyDetailPage";
import ContactsPage from "@/pages/ContactsPage";
import CustomerContactsPage from "@/pages/CustomerContactsPage";
import UnlocodePage from "@/pages/UnlocodePage";
import PortsPage from "@/pages/PortsPage";
import LocationsPage from "@/pages/LocationsPage";
import ZonesPage from "@/pages/ZonesPage";
import RoutesPage from "@/pages/RoutesPage";
import TariffsPage from "@/pages/TariffsPage";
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
import ExpedientMasterPage from "@/pages/ExpedientMasterPage";
import CommercialDashboardPage from "@/pages/CommercialDashboardPage";

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  if (!isAuthenticated()) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

export default function App() {
  let locale = 'es';
  let cat: any = {};

  try {
    const i18n = useI18n();
    locale = i18n?.locale || 'es';
    cat = useCatalog() || {};
  } catch (e) {
    console.error("I18n initialization error:", e);
  }

  // Set globals for backward compatibility
  (globalThis as any).isEs = locale === 'es';
  (globalThis as any).catalog = cat;

  try {
    return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="rate-concepts" element={<Navigate to="/pricing?tab=rateConcepts" replace />} />
        <Route path="quotations" element={<QuotationsPage />} />
        <Route path="customer-contacts" element={<CustomerContactsPage />} />
        <Route path="quotations/:id" element={<QuotationDetailPage />} />
        <Route path="bookings" element={<BookingsPage />} />
        <Route path="bookings/:id" element={<BookingDetailPage />} />
        <Route path="shipments" element={<ShipmentsPage />} />
        <Route path="shipments/:id" element={<ShipmentDetailPage />} />
        <Route path="shipments/:id/timeline" element={<ShipmentTimelinePage />} />
        <Route path="expedient/:shipmentId" element={<ExpedientMasterPage />} />
        <Route path="containers" element={<ContainersPage />} />
        <Route path="containers/:id" element={<ContainerDetailPage />} />
        <Route path="shipment-containers" element={<ShipmentContainersPage />} />
        <Route path="shipment-containers/:id" element={<ShipmentContainerDetailPage />} />
        <Route path="cargo" element={<CargoPage />} />
        <Route path="cargo/:id" element={<CargoDetailPage />} />
        <Route path="packages" element={<PackagesPage />} />
        <Route path="packages/:id" element={<PackageDetailPage />} />
        <Route path="transport-documents" element={<BillsOfLadingPage />} />
        <Route path="transport-documents/:id" element={<BillOfLadingDetailPage />} />
        <Route path="air-waybills" element={<AirWaybillsPage />} />
        <Route path="road-consignment-notes" element={<RoadConsignmentNotesPage />} />
        <Route path="rail-consignment-notes" element={<RailConsignmentNotesPage />} />
        <Route path="packing-lists" element={<PackingListsPage />} />
        <Route path="customs-authorizations" element={<CustomsAuthorizationsPage />} />
        <Route path="edi-transmissions" element={<EDITransmissionsPage />} />
        <Route path="customs-declarations" element={<CustomsDeclarationsPage />} />
        <Route path="agent-communications" element={<AgentCommunicationsPage />} />
        <Route path="shipping-instructions" element={<ShippingInstructionsPage />} />
        <Route path="shipping-instructions/:id" element={<ShippingInstructionDetailPage />} />
        <Route path="invoices" element={<Navigate to="/finance?tab=invoices" replace />} />
        <Route path="invoices/:id" element={<InvoiceDetailPage />} />
        <Route path="credit-notes" element={<Navigate to="/finance?tab=creditNotes" replace />} />
        <Route path="credit-notes/:id" element={<CreditNoteDetailPage />} />
        <Route path="payments" element={<Navigate to="/finance?tab=payments" replace />} />
        <Route path="payments/:id" element={<PaymentDetailPage />} />
        <Route path="contracts" element={<ContractsPage />} />
        <Route path="contracts/:id" element={<ContractDetailPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="parties" element={<Navigate to="/masters?tab=parties" replace />} />
        <Route path="parties/:id" element={<PartyDetailPage />} />
        <Route path="contacts" element={<Navigate to="/masters?tab=contacts" replace />} />
        <Route path="unlocode" element={<Navigate to="/masters?tab=unlocode" replace />} />
        <Route path="ports" element={<PortsPage />} />
        <Route path="locations" element={<Navigate to="/masters?tab=locations" replace />} />
        <Route path="routes" element={<Navigate to="/masters?tab=routes" replace />} />
        <Route path="schedules" element={<Navigate to="/masters?tab=schedules" replace />} />
        <Route path="tariffs" element={<Navigate to="/pricing?tab=tariffs" replace />} />
        <Route path="tariffs/:id" element={<TariffDetailPage />} />
        <Route path="event-trackings" element={<EventTrackingPage />} />
        <Route path="event-trackings/:id" element={<EventTrackingDetailPage />} />
        <Route path="files" element={<FilesPage />} />
        <Route path="operational-timeline" element={<DashboardPage />} />
        <Route path="search" element={<SearchPage />} />
        <Route path="misc" element={<Navigate to="/masters?tab=misc" replace />} />
        <Route path="operations" element={<OperationsPage />} />
        <Route path="masters" element={<MastersPage />} />
        <Route path="pricing" element={<PricingPage />} />
        <Route path="finance" element={<FinancePage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="users" element={<UsersPage />} />
        <Route path="operational-kpi" element={<OperationalKPIDashboardPage />} />
        <Route path="tracking-dashboard" element={<TrackingDashboardPage />} />
        <Route path="test" element={<div style={{padding: '40px', fontSize: '24px'}}>✅ TEST ROUTE WORKS!</div>} />
        <Route path="commercial" element={<CommercialDashboardPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    );
  } catch (e) {
    console.error("App render error:", e);
    return <div style={{ padding: '20px', color: 'red' }}>❌ Error rendering app: {String(e)}</div>;
  }
}
