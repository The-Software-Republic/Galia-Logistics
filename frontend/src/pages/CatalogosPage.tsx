import HubPage from "@/components/HubPage";
import { useI18n } from "@/i18n/I18nProvider";
import ContainerTypesPage from "./catalogs/ContainerTypesPage";
import CurrenciesPage from "./catalogs/CurrenciesPage";
import CustomsDenylistPage from "./catalogs/CustomsDenylistPage";
import CustomsRegimesPage from "./catalogs/CustomsRegimesPage";
import DocumentTypesPage from "./catalogs/DocumentTypesPage";
import HSCodesPage from "./catalogs/HSCodesPage";
import IncotermsPage from "./catalogs/IncotermsPage";
import PackageTypesPage from "./catalogs/PackageTypesPage";
import SurchargesPage from "./catalogs/SurchargesPage";

export default function CatalogosPage({ embedded = false }: { embedded?: boolean }) {
  const { locale } = useI18n();
  const isEs = locale === "es";

  if (embedded) {
    return (
      <div className="space-y-6">
        <IncotermsPage embedded />
        <CurrenciesPage embedded />
        <PackageTypesPage embedded />
        <ContainerTypesPage embedded />
        <DocumentTypesPage embedded />
        <CustomsRegimesPage embedded />
        <HSCodesPage embedded />
        <SurchargesPage embedded />
        <CustomsDenylistPage embedded />
      </div>
    );
  }

  return (
    <HubPage
      title={isEs ? "Catalogos" : "Catalogs"}
      subtitle={
        isEs
          ? "Incoterms, divisas, tipos y listas auxiliares"
          : "Incoterms, currencies, types, and supporting lists"
      }
      tabs={[
        { key: "incoterms", label: "Incoterms", content: <IncotermsPage embedded /> },
        { key: "currencies", label: isEs ? "Divisas" : "Currencies", content: <CurrenciesPage embedded /> },
        { key: "packageTypes", label: isEs ? "Embalajes" : "Package Types", content: <PackageTypesPage embedded /> },
        { key: "containerTypes", label: isEs ? "Contenedores" : "Container Types", content: <ContainerTypesPage embedded /> },
        { key: "documentTypes", label: isEs ? "Documentos" : "Document Types", content: <DocumentTypesPage embedded /> },
        { key: "customsRegimes", label: isEs ? "Regimenes" : "Customs Regimes", content: <CustomsRegimesPage embedded /> },
        { key: "hsCodes", label: "HS Codes", content: <HSCodesPage embedded /> },
        { key: "surcharges", label: isEs ? "Recargos" : "Surcharges", content: <SurchargesPage embedded /> },
        { key: "denylist", label: isEs ? "Denylist" : "Denylist", content: <CustomsDenylistPage embedded /> },
      ]}
    />
  );
}
