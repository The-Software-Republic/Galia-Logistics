import { useI18n } from "@/i18n/I18nProvider";
import HubPage from "@/components/HubPage";
import InvoicesPage from "./InvoicesPage";
import CreditNotesPage from "./CreditNotesPage";
import PaymentsPage from "./PaymentsPage";

export default function FinancePage() {
  const { locale } = useI18n();
  const isEs = locale === "es";

  return (
    <HubPage
      title={isEs ? "Financiero" : "Finance"}
      subtitle={isEs ? "Administra facturas, pagos y notas de crédito" : "Manage invoices, payments, and credit notes"}
      tabs={[
        { key: "invoices", label: isEs ? "Facturas" : "Invoices", content: <InvoicesPage embedded={true} /> },
        { key: "creditNotes", label: isEs ? "Notas de Crédito" : "Credit Notes", content: <CreditNotesPage embedded={true} /> },
        { key: "payments", label: isEs ? "Pagos" : "Payments", content: <PaymentsPage embedded={true} /> },
      ]}
    />
  );
}
