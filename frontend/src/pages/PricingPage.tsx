import { useI18n } from "@/i18n/I18nProvider";
import HubPage from "@/components/HubPage";
import TariffsPage from "./TariffsPage";
import RateConceptsPage from "./RateConceptsPage";

export default function PricingPage() {
  const { locale } = useI18n();
  const isEs = locale === "es";

  return (
    <HubPage
      title={isEs ? "Tarificación" : "Pricing"}
      subtitle={
        isEs
          ? "Administra tarifas, conceptos de costo y matriz de precios"
          : "Manage tariffs, cost concepts, and pricing matrix"
      }
      tabs={[
        { key: "tariffs", label: isEs ? "Tarifas" : "Tariffs", content: <TariffsPage embedded={true} /> },
        { key: "rateConcepts", label: isEs ? "Conceptos de Costo" : "Cost Concepts", content: <RateConceptsPage embedded={true} /> },
      ]}
    />
  );
}
