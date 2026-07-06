import { useI18n } from "@/i18n/I18nProvider";
import HubPage from "@/components/HubPage";
import PartiesPage from "./PartiesPage";
import ContactsPage from "./ContactsPage";
import LocationsPage from "./LocationsPage";
import RoutesPage from "./RoutesPage";
import SchedulesPage from "./SchedulesPage";
import PortsPage from "./PortsPage";
import UnlocodePage from "./UnlocodePage";
import CatalogosPage from "./CatalogosPage";

export default function MastersPage() {
  const { locale } = useI18n();
  const isEs = locale === "es";

  return (
    <HubPage
      title={isEs ? "Maestros y Configuración" : "Masters & Configuration"}
      subtitle={
        isEs
          ? "Administra todos los datos maestros de la empresa"
          : "Manage all master data for your company"
      }
      tabs={[
        { key: "parties", label: isEs ? "Empresas / Partners" : "Companies / Parties", content: <PartiesPage embedded={true} /> },
        { key: "contacts", label: isEs ? "Contactos" : "Contacts", content: <ContactsPage embedded={true} /> },
        { key: "locations", label: isEs ? "Ubicaciones" : "Locations", content: <LocationsPage embedded={true} /> },
        { key: "routes", label: isEs ? "Rutas" : "Routes", content: <RoutesPage embedded={true} /> },
        { key: "schedules", label: isEs ? "Horarios" : "Schedules", content: <SchedulesPage embedded={true} /> },
        { key: "ports", label: isEs ? "Puertos" : "Ports", content: <PortsPage embedded={true} /> },
        { key: "unlocode", label: "UN/LOCODE", content: <UnlocodePage embedded={true} /> },
        { key: "misc", label: isEs ? "Aduanas y Catálogos" : "Customs & Catalogs", content: <CatalogosPage embedded /> },
      ]}
    />
  );
}
