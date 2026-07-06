import { jsx as _jsx } from "react/jsx-runtime";
import { useI18n } from "@/i18n/I18nProvider";
import HubPage from "@/components/HubPage";
import InvoicesPage from "./InvoicesPage";
import CreditNotesPage from "./CreditNotesPage";
import PaymentsPage from "./PaymentsPage";
export default function FinancePage() {
    const { locale } = useI18n();
    const isEs = locale === "es";
    return (_jsx(HubPage, { title: isEs ? "Financiero" : "Finance", subtitle: isEs ? "Administra facturas, pagos y notas de crédito" : "Manage invoices, payments, and credit notes", tabs: [
            { key: "invoices", label: isEs ? "Facturas" : "Invoices", content: _jsx(InvoicesPage, { embedded: true }) },
            { key: "creditNotes", label: isEs ? "Notas de Crédito" : "Credit Notes", content: _jsx(CreditNotesPage, { embedded: true }) },
            { key: "payments", label: isEs ? "Pagos" : "Payments", content: _jsx(PaymentsPage, { embedded: true }) },
        ] }));
}
