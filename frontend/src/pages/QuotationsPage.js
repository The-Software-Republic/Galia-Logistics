import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api from "@/lib/api";
import { PaginaListaGen } from "@/components/PaginaListaGen";
import { GenericModal } from "@/components/modals/GenericModal";
import { useI18n } from "@/i18n";
import { Plus, FileText } from "lucide-react";
const emptyForm = {
    client: "",
    customer_party: "",
    route: "",
    currency: "",
    quotation_number: "",
    title: "",
    validity_date: "",
    status: "draft",
    notes: "",
};
function unwrap(data) {
    return Array.isArray(data) ? data : data.results;
}
function quotationPayload(form) {
    return {
        client: form.client,
        customer_party: form.customer_party || null,
        route: form.route || null,
        currency: form.currency || null,
        quotation_number: form.quotation_number.trim(),
        title: form.title.trim(),
        validity_date: form.validity_date || null,
        status: form.status,
        notes: form.notes.trim(),
    };
}
const actionLinkClass = "rounded-md border px-3 py-2 text-sm hover:bg-muted";
export default function QuotationsPage() {
    const { locale } = useI18n();
    const statusLabel = (status) => {
        if (status === "draft")
            return isEs ? "Borrador" : "Draft";
        if (status === "sent")
            return isEs ? "Enviada" : "Sent";
        if (status === "accepted")
            return isEs ? "Aceptada" : "Accepted";
        if (status === "rejected")
            return isEs ? "Rechazada" : "Rejected";
        return isEs ? "Expirada" : "Expired";
    };
    const ui = {
        eyebrow: isEs ? "Operaciones" : "Operations",
        title: isEs ? "Cotizaciones" : "Quotations",
        description: isEs ? "Listado y alta básica de cotizaciones NVOCC." : "Basic NVOCC quotation list and creation.",
        quotations: isEs ? "Cotizaciones" : "Quotations",
        accepted: isEs ? "Aceptadas" : "Accepted",
        visibleValue: isEs ? "Valor visible" : "Visible value",
        visible: isEs ? "Visibles" : "Visible",
        newQuotation: isEs ? "Nueva cotización" : "New quotation",
        directory: isEs ? "Directorio de cotizaciones" : "Quotation directory",
        listDescription: isEs ? "Listado y alta básica de cotizaciones NVOCC." : "Basic NVOCC quotation directory.",
        quotation: isEs ? "Cotización" : "Quotation",
        client: isEs ? "Cliente" : "Client",
        route: isEs ? "Ruta" : "Route",
        status: isEs ? "Estado" : "Status",
        noNumber: isEs ? "Cotización sin número" : "No number quotation",
        noValidity: isEs ? "Sin vigencia" : "No validity",
        noRoute: "Sin ruta",
        noCurrency: isEs ? "Sin moneda" : "No currency",
        viewFile: isEs ? "Ver expediente" : "Ver file",
        viewBooking: "Ver booking",
        edit: catalog.actions.edit,
        detail: isEs ? "Detalle" : "Detail",
        editQuotation: isEs ? "Editar cotización" : "Editar quotation",
        createQuotation: isEs ? "Crear cotización" : "Crear quotation",
        cancelEdit: isEs ? "Cancelar edición" : "Cancel edit",
        customerRequired: isEs ? "Cliente y título son obligatorios" : "Customer and title are required",
        customer: isEs ? "Cliente *" : "Customer *",
        optionalCustomerParty: isEs ? "Party cliente opcional" : "Optional customer party",
        optionalRoute: isEs ? "Ruta opcional" : "Optional route",
        number: isEs ? "Número" : "Number",
        quotationTitle: isEs ? "Título *" : "Title *",
        optionalCurrency: isEs ? "Moneda opcional" : "Optional currency",
        notes: isEs ? "Notas y condiciones" : "Notes and conditions",
        saveChanges: catalog.actions.save,
        create: isEs ? "Crear cotización" : "Crear quotation",
        reload: "Recargar",
        list: isEs ? "Listado" : "List",
        noQuotations: isEs ? "No hay cotizaciones." : "No quotations found.",
        viewQuotation: isEs ? "Ver cotización" : "Ver quotation",
    };
    const [quotations, setQuotations] = useState([]);
    const [clients, setClients] = useState([]);
    const [parties, setParties] = useState([]);
    const [routes, setRoutes] = useState([]);
    const [currencies, setCurrencies] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [editing, setEditing] = useState(null);
    const [viewing, setViewing] = useState(null);
    const [formOpen, setFormOpen] = useState(false);
    const [form, setForm] = useState(emptyForm);
    const totalValue = useMemo(() => quotations.reduce((sum, quotation) => sum + Number(quotation.value || 0), 0), [quotations]);
    async function load() {
        setLoading(true);
        setError(null);
        try {
            const params = search.trim() ? { search: search.trim(), page_size: 10000 } : { page_size: 10000 };
            const [quotationsRes, clientsRes, partiesRes, routesRes, currenciesRes] = await Promise.all([
                api.get("/quotations/", { params }).catch(() => ({ data: [] })), api.get("/clients/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] })), api.get("/parties/", { params: { page_size: 1000000, summary: 1 } }).catch(() => ({ data: [] })), api.get("/routes/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] })), api.get("/currencies/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] })),
            ]);
            setQuotations(unwrap(quotationsRes.data));
            setClients(unwrap(clientsRes.data));
            setParties(unwrap(partiesRes.data));
            setRoutes(unwrap(routesRes.data));
            setCurrencies(unwrap(currenciesRes.data));
        }
        catch (e) {
            setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? (isEs ? "Error al cargar cotizaciones" : "Error loading quotations"));
        }
        finally {
            setLoading(false);
        }
    }
    useEffect(() => { void load(); }, []);
    function editQuotation(quotation) {
        setViewing(null);
        setFormOpen(true);
        setEditing(quotation);
        setForm({
            client: quotation.client,
            customer_party: quotation.customer_party ?? "",
            route: quotation.route ?? "",
            currency: quotation.currency ?? "",
            quotation_number: quotation.quotation_number ?? "",
            title: quotation.title ?? "",
            validity_date: quotation.validity_date ?? "",
            status: quotation.status ?? "draft",
            notes: quotation.notes ?? "",
        });
    }
    function resetForm() {
        setEditing(null);
        setForm(emptyForm);
        setFormOpen(false);
    }
    async function saveQuotation() {
        setError(null);
        if (!form.client || !form.title.trim()) {
            setError(ui.customerRequired);
            return;
        }
        try {
            if (editing)
                await api.patch(`/quotations/${editing.id}/`, quotationPayload(form));
            else
                await api.post("/quotations/", quotationPayload(form));
            resetForm();
            await load();
        }
        catch (e) {
            setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? (isEs ? "Error guardando cotización" : "Error saving quotation"));
        }
    }
    return (_jsxs(_Fragment, { children: [_jsx(PaginaListaGen, { eyebrow: ui.eyebrow, title: ui.quotation, icon: _jsx(FileText, {}), description: ui.description, stats: [
                    { label: ui.quotations, value: quotations.length },
                    { label: ui.accepted, value: quotations.filter((q) => q.status === "accepted").length },
                    { label: ui.visibleValue, value: totalValue.toFixed(2) },
                    { label: ui.visible, value: quotations.length },
                ], actions: [
                    { label: ui.newQuotation, onClick: () => { resetForm(); setFormOpen(true); }, icon: _jsx(Plus, { className: "h-4 w-4" }) },
                ], searchValue: search, onSearchChange: setSearch, pageSize: 15, onPageSizeChange: () => { }, onReset: () => setSearch(""), tableTitle: ui.directory, tableDescription: ui.listDescription, totalCount: quotations.length, page: 1, totalPages: 1, onPrevPage: () => { }, onNextPage: () => { }, columns: [
                    { key: "quotation", label: ui.quotation, sortable: true },
                    { key: "client", label: ui.client, sortable: true },
                    { key: "route", label: ui.route, sortable: true },
                    { key: "status", label: ui.status, sortable: true },
                ], onRowDoubleClick: (index) => { const quotation = quotations[index]; if (quotation)
                    setViewing(quotation); }, onRowLongPress: (index) => { const quotation = quotations[index]; if (quotation)
                    editQuotation(quotation); }, children: quotations.map((quotation) => (_jsxs("tr", { className: "border-b last:border-0", children: [_jsxs("td", { className: "px-4 py-4", children: [_jsx("div", { className: "font-medium", children: quotation.quotation_number || quotation.title || ui.noNumber }), _jsxs("div", { className: "text-xs text-muted-foreground", children: [quotation.validity_date || ui.noValidity, " \u00B7 ", quotation.value] })] }), _jsx("td", { className: "px-4 py-4 text-sm text-muted-foreground", children: quotation.client_name }), _jsx("td", { className: "px-4 py-4 text-sm text-muted-foreground", children: quotation.route_label || ui.noRoute }), _jsxs("td", { className: "px-4 py-4 text-sm text-muted-foreground", children: [statusLabel(quotation.status), " \u00B7 ", quotation.validation_status] }), _jsx("td", { className: "px-4 py-4", children: _jsxs("div", { className: "flex gap-2 flex-wrap", children: [_jsx(Link, { className: actionLinkClass, to: `/quotations/${quotation.id}`, children: ui.viewFile }), quotation.customer_party ? _jsx(Link, { className: actionLinkClass, to: `/parties?search=${encodeURIComponent(quotation.customer_party_name || quotation.customer_party)}`, children: ui.client }) : null, quotation.route ? _jsx(Link, { className: actionLinkClass, to: `/routes?search=${encodeURIComponent(quotation.route_label || quotation.route)}`, children: ui.route }) : null, quotation.status === "accepted" ? _jsx(Link, { className: actionLinkClass, to: `/bookings?search=${encodeURIComponent(quotation.quotation_number || quotation.title)}`, children: ui.viewBooking }) : null, _jsx("button", { className: "px-3 py-2 rounded border text-sm", onClick: () => editQuotation(quotation), children: ui.edit }), _jsx("button", { className: "px-3 py-2 rounded border text-sm", onClick: () => setViewing(quotation), children: ui.detail })] }) })] }, quotation.id))) }), _jsx(GenericModal, { open: formOpen, onOpenChange: (open) => { if (!open)
                    resetForm();
                else
                    setFormOpen(true); }, title: editing ? ui.editQuotation : ui.createQuotation, maxWidth: "sm:max-w-3xl", children: _jsxs("div", { className: "max-h-[75vh] overflow-y-auto space-y-4", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsx("h2", { className: "font-medium", children: editing ? ui.editQuotation : ui.createQuotation }), editing ? _jsx("button", { className: "text-sm underline", onClick: resetForm, children: ui.cancelEdit }) : null] }), _jsxs("div", { className: "grid grid-cols-1 md:grid-cols-3 gap-3", children: [_jsxs("select", { className: "border rounded px-3 py-2", value: form.client, onChange: (e) => setForm((prev) => ({ ...prev, client: e.target.value })), children: [_jsx("option", { value: "", children: ui.customer }), clients.map((client) => _jsx("option", { value: client.id, children: client.business_name }, client.id))] }), _jsxs("select", { className: "border rounded px-3 py-2", value: form.customer_party, onChange: (e) => setForm((prev) => ({ ...prev, customer_party: e.target.value })), children: [_jsx("option", { value: "", children: ui.optionalCustomerParty }), parties.map((party) => _jsx("option", { value: party.id, children: party.name }, party.id))] }), _jsxs("select", { className: "border rounded px-3 py-2", value: form.route, onChange: (e) => setForm((prev) => ({ ...prev, route: e.target.value })), children: [_jsx("option", { value: "", children: ui.optionalRoute }), routes.map((route) => _jsxs("option", { value: route.id, children: [route.origin_location_name || route.origin_country, " - ", route.destination_location_name || route.destination_country] }, route.id))] }), _jsx("input", { className: "border rounded px-3 py-2", placeholder: ui.number, value: form.quotation_number, onChange: (e) => setForm((prev) => ({ ...prev, quotation_number: e.target.value })) }), _jsx("input", { className: "border rounded px-3 py-2", placeholder: ui.quotationTitle, value: form.title, onChange: (e) => setForm((prev) => ({ ...prev, title: e.target.value })) }), _jsxs("select", { className: "border rounded px-3 py-2", value: form.currency, onChange: (e) => setForm((prev) => ({ ...prev, currency: e.target.value })), children: [_jsx("option", { value: "", children: ui.optionalCurrency }), currencies.map((currency) => _jsx("option", { value: currency.id, children: currency.code }, currency.id))] }), _jsx("input", { className: "border rounded px-3 py-2", type: "date", value: form.validity_date, onChange: (e) => setForm((prev) => ({ ...prev, validity_date: e.target.value })) }), _jsx("select", { className: "border rounded px-3 py-2", value: form.status, onChange: (e) => setForm((prev) => ({ ...prev, status: e.target.value })), children: ["draft", "sent", "accepted", "rejected", "expired"].map((value) => _jsx("option", { value: value, children: statusLabel(value) }, value)) })] }), _jsx("textarea", { className: "border rounded px-3 py-2 w-full", placeholder: ui.notes, value: form.notes, onChange: (e) => setForm((prev) => ({ ...prev, notes: e.target.value })) }), _jsx("button", { className: "px-4 py-2 rounded bg-primary text-primary-foreground disabled:opacity-50", onClick: () => void saveQuotation(), disabled: loading, children: editing ? ui.saveChanges : ui.create }), error ? _jsx("p", { className: "text-sm text-destructive", children: error }) : null] }) }), _jsxs("div", { className: "bg-background rounded-lg border", children: [_jsxs("div", { className: "p-4 flex items-center justify-between", children: [_jsx("h2", { className: "font-medium", children: ui.list }), _jsx("button", { className: "text-sm underline", onClick: () => void load(), disabled: loading, children: ui.reload })] }), _jsxs("div", { className: "divide-y", children: [quotations.map((quotation) => (_jsxs("div", { className: "p-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between", children: [_jsxs("div", { className: "min-w-0", children: [_jsx("div", { className: "font-medium truncate", children: quotation.quotation_number || quotation.title || ui.noNumber }), _jsxs("div", { className: "text-sm text-muted-foreground", children: [quotation.client_name, " \u00B7 ", quotation.route_label || ui.noRoute, " \u00B7 ", quotation.currency_code || ui.noCurrency] }), _jsxs("div", { className: "text-xs text-muted-foreground", children: [statusLabel(quotation.status), " \u00B7 ", quotation.validation_status, " \u00B7 ", quotation.validity_date || ui.noValidity, " \u00B7 ", quotation.value] })] }), _jsxs("div", { className: "flex gap-2 flex-wrap", children: [_jsx(Link, { className: actionLinkClass, to: `/quotations/${quotation.id}`, children: ui.viewFile }), quotation.customer_party ? _jsx(Link, { className: actionLinkClass, to: `/parties?search=${encodeURIComponent(quotation.customer_party_name || quotation.customer_party)}`, children: ui.client }) : null, quotation.route ? _jsx(Link, { className: actionLinkClass, to: `/routes?search=${encodeURIComponent(quotation.route_label || quotation.route)}`, children: ui.route }) : null, quotation.status === "accepted" ? _jsx(Link, { className: actionLinkClass, to: `/bookings?search=${encodeURIComponent(quotation.quotation_number || quotation.title)}`, children: ui.viewBooking }) : null, _jsx("button", { className: "px-3 py-2 rounded border text-sm", onClick: () => editQuotation(quotation), children: ui.edit }), _jsx("button", { className: "px-3 py-2 rounded border text-sm", onClick: () => setViewing(quotation), children: ui.detail })] })] }, quotation.id))), quotations.length === 0 && !loading ? _jsx("div", { className: "p-4 text-sm text-muted-foreground", children: ui.noQuotations }) : null] })] }), _jsx(GenericModal, { open: !!viewing, onOpenChange: (open) => !open && setViewing(null), title: ui.viewQuotation, maxWidth: "sm:max-w-2xl", children: viewing ? (_jsxs("div", { className: "max-h-[70vh] space-y-4 overflow-y-auto", children: [_jsxs("div", { className: "rounded-lg border bg-card p-4", children: [_jsx("h2", { className: "text-lg font-semibold", children: viewing.quotation_number || viewing.title }), _jsxs("p", { className: "text-sm text-muted-foreground", children: [viewing.client_name, " \u00B7 ", viewing.route_label || ui.noRoute] })] }), _jsxs("div", { className: "flex flex-wrap gap-2", children: [_jsx(Link, { className: actionLinkClass, to: `/quotations/${viewing.id}`, children: ui.viewFile }), viewing.customer_party ? _jsx(Link, { className: actionLinkClass, to: `/parties?search=${encodeURIComponent(viewing.customer_party_name || viewing.customer_party)}`, children: ui.client }) : null, viewing.route ? _jsx(Link, { className: actionLinkClass, to: `/routes?search=${encodeURIComponent(viewing.route_label || viewing.route)}`, children: ui.route }) : null, _jsx(Link, { className: actionLinkClass, to: `/bookings?search=${encodeURIComponent(viewing.quotation_number || viewing.title)}`, children: ui.viewBooking })] })] })) : null })] }));
}
