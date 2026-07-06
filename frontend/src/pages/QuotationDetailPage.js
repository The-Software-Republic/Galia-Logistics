import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "@/lib/api";
import { useI18n } from "@/i18n/I18nProvider";
import { TransportOperationCard } from "@/components/TransportOperationCard";
function unwrap(data) {
    return Array.isArray(data) ? data : data.results;
}
function lineAmount(line) {
    return Number(line.line_total || line.total_amount || 0);
}
const actionLinkClass = "rounded-md border px-3 py-2 text-sm hover:bg-muted";
export default function QuotationDetailPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { locale } = useI18n();
    const [quotation, setQuotation] = useState(null);
    const [lines, setLines] = useState([]);
    const [loading, setLoading] = useState(false);
    const [creatingBooking, setCreatingBooking] = useState(false);
    const [applyingTariff, setApplyingTariff] = useState(false);
    const [error, setError] = useState(null);
    const [actionMessage, setActionMessage] = useState(null);
    const ui = {
        loading: isEs ? "Cargando cotización..." : "Cargando quotation...",
        back: isEs ? "Volver a cotizaciones" : "Volver a quotations",
        notFound: isEs ? "Cotización no encontrada." : "Quotation not found.",
        noRoute: "Sin ruta",
        viewBooking: "Ver booking",
        valueHeader: isEs ? "Valor cabecera" : "Header value",
        createBooking: "Crear booking",
        applyTariff: isEs ? "Aplicar tarifa" : "Apply tariff",
        applyingTariff: isEs ? "Aplicando..." : "Applying...",
        creating: isEs ? "Creando..." : "Creating...",
        summary: isEs ? "Convertir a booking" : "Crear booking",
        summaryDesc: isEs ? "Convierte esta cotización aceptada en un booking operativo conservando cliente, ruta y referencia." : "Convert this accepted quotation into an operational booking while keeping client, route and reference.",
        acceptedOnly: isEs ? "La cotización debe estar aceptada antes de crear el booking." : "The quotation must be accepted before creating the booking.",
        commercialStatus: isEs ? "Estado comercial" : "Commercial status",
        validation: isEs ? "Validación" : "Validation",
        validity: isEs ? "Vigencia" : "Validity",
        basicData: isEs ? "Datos básicos" : "Basic data",
        customerParty: isEs ? "Party cliente" : "Customer party",
        title: isEs ? "Título" : "Title",
        created: isEs ? "Creada" : "Created",
        updated: isEs ? "Actualizada" : "Updated",
        notes: isEs ? "Notas" : "Notes",
        noParty: isEs ? "Sin party asociado" : "No linked party",
        noTitle: isEs ? "Sin título" : "No title",
        noDate: isEs ? "Sin fecha" : "No date",
        quotationLines: isEs ? "Líneas de cotización" : "Quotation lines",
        sales: isEs ? "Venta" : "Sale",
        cost: isEs ? "Coste" : "Cost",
        margin: isEs ? "Margen" : "Margin",
        type: isEs ? "Tipo" : "Type",
        concept: isEs ? "Concepto" : "Concept",
        unit: isEs ? "Unidad" : "Unit",
        quantity: isEs ? "Cantidad" : "Quantity",
        price: isEs ? "Precio" : "Price",
        total: "Total",
        currency: isEs ? "Moneda" : "Currency",
        noLines: isEs ? "Esta cotización no tiene líneas." : "This quotation has no lines.",
    };
    async function load() {
        if (!id)
            return;
        setLoading(true);
        setError(null);
        try {
            const [quotationRes, linesRes] = await Promise.all([
                api.get(`/quotations/${id}/`).catch(() => ({ data: [] })),
                api.get("/quotation-lines/", {
                    params: { quotation: id, page_size: 1000000 },
                }),
            ]);
            setQuotation(quotationRes.data);
            setLines(unwrap(linesRes.data));
        }
        catch (e) {
            setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error cargando cotizacion");
        }
        finally {
            setLoading(false);
        }
    }
    useEffect(() => {
        void load();
    }, [id]);
    async function createBooking() {
        if (!id)
            return;
        setCreatingBooking(true);
        setError(null);
        setActionMessage(null);
        try {
            const response = await api.post(`/quotations/${id}/create-booking/`);
            setActionMessage(response.data.created ? "Booking creado correctamente." : response.data.detail ?? "Booking existente reutilizado.");
            navigate(`/bookings/${response.data.booking.id}`);
        }
        catch (e) {
            setError(e?.response?.data?.detail ?? (e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error creando booking"));
        }
        finally {
            setCreatingBooking(false);
        }
    }
    async function applyTariff() {
        if (!id)
            return;
        setApplyingTariff(true);
        setError(null);
        setActionMessage(null);
        try {
            const response = await api.post(`/quotations/${id}/apply-tariff/`);
            setQuotation(response.data.quotation);
            const linesRes = await api.get("/quotation-lines/", {
                params: { quotation: id, page_size: 1000000 },
            });
            setLines(unwrap(linesRes.data));
            setActionMessage(isEs ? `Tarifa aplicada con ${response.data.lines_created} líneas.` : `Tariff applied with ${response.data.lines_created} lines.`);
        }
        catch (e) {
            setError(e?.response?.data?.detail ?? (e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error applying tariff"));
        }
        finally {
            setApplyingTariff(false);
        }
    }
    const totals = useMemo(() => {
        const sale = lines.filter((line) => line.line_type === "SALE").reduce((sum, line) => sum + lineAmount(line), 0);
        const cost = lines.filter((line) => line.line_type === "COST").reduce((sum, line) => sum + lineAmount(line), 0);
        return { sale, cost, margin: sale - cost };
    }, [lines]);
    if (loading && !quotation) {
        return _jsx("div", { className: "p-6 text-sm text-muted-foreground", children: ui.loading });
    }
    if (error) {
        return (_jsxs("div", { className: "p-6 space-y-3", children: [_jsx(Link, { className: "text-sm underline", to: "/quotations", children: ui.back }), _jsx("div", { className: "text-sm text-red-600", children: error })] }));
    }
    if (!quotation) {
        return (_jsxs("div", { className: "p-6 space-y-3", children: [_jsx(Link, { className: "text-sm underline", to: "/quotations", children: ui.back }), _jsx("div", { className: "text-sm text-muted-foreground", children: ui.notFound })] }));
    }
    return (_jsxs("div", { className: "p-6 space-y-6", children: [_jsxs("div", { className: "flex flex-col gap-3 md:flex-row md:items-start md:justify-between", children: [_jsxs("div", { children: [_jsx(Link, { className: "text-sm underline", to: "/quotations", children: ui.back }), _jsx("h1", { className: "mt-2 text-2xl font-semibold", children: quotation.quotation_number || quotation.title || "Cotizacion" }), _jsxs("p", { className: "text-sm text-muted-foreground", children: [quotation.client_name, " \u00B7 ", quotation.route_label || ui.noRoute] }), _jsxs("div", { className: "mt-3 flex flex-wrap gap-2", children: [quotation.customer_party ? _jsx(Link, { className: actionLinkClass, to: `/parties?search=${encodeURIComponent(quotation.customer_party_name || quotation.customer_party)}`, children: "Party" }) : null, quotation.route ? _jsx(Link, { className: actionLinkClass, to: `/routes?search=${encodeURIComponent(quotation.route_label || quotation.route)}`, children: "Ruta" }) : null, _jsx(Link, { className: actionLinkClass, to: `/bookings?search=${encodeURIComponent(quotation.quotation_number || quotation.title)}`, children: ui.viewBooking })] })] }), _jsxs("div", { className: "rounded-lg border bg-background p-4 min-w-56", children: [_jsx("div", { className: "text-sm text-muted-foreground", children: ui.valueHeader }), _jsxs("div", { className: "text-2xl font-semibold", children: [quotation.value, " ", quotation.currency_code || ""] })] })] }), _jsxs("div", { className: "rounded-lg border bg-background p-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between", children: [_jsxs("div", { children: [_jsx("div", { className: "font-medium", children: ui.createBooking }), _jsx("div", { className: "text-sm text-muted-foreground", children: ui.summaryDesc })] }), _jsxs("div", { className: "flex flex-wrap gap-2", children: [_jsx("button", { className: "px-4 py-2 rounded border bg-background disabled:opacity-50", onClick: () => void applyTariff(), disabled: applyingTariff || !quotation.route, children: applyingTariff ? ui.applyingTariff : ui.applyTariff }), _jsx("button", { className: "px-4 py-2 rounded bg-primary text-primary-foreground disabled:opacity-50", onClick: () => void createBooking(), disabled: creatingBooking || quotation.status !== "accepted", children: creatingBooking ? ui.creating : ui.createBooking })] })] }), quotation.status !== "accepted" ? (_jsx("div", { className: "text-sm text-amber-700", children: ui.acceptedOnly })) : null, actionMessage ? _jsx("div", { className: "text-sm text-green-700", children: actionMessage }) : null, _jsxs("div", { className: "grid grid-cols-1 md:grid-cols-3 gap-3", children: [_jsxs("div", { className: "rounded-lg border bg-background p-4", children: [_jsx("div", { className: "text-sm text-muted-foreground", children: ui.commercialStatus }), _jsx("div", { className: "text-lg font-medium", children: quotation.status })] }), _jsxs("div", { className: "rounded-lg border bg-background p-4", children: [_jsx("div", { className: "text-sm text-muted-foreground", children: ui.validation }), _jsx("div", { className: "text-lg font-medium", children: quotation.validation_status })] }), _jsxs("div", { className: "rounded-lg border bg-background p-4", children: [_jsx("div", { className: "text-sm text-muted-foreground", children: ui.validity }), _jsx("div", { className: "text-lg font-medium", children: quotation.validity_date || ui.noDate })] })] }), _jsx(TransportOperationCard, { resource: "quotations", id: quotation.id, value: quotation, onUpdated: (next) => setQuotation(next) }), _jsxs("div", { className: "rounded-lg border bg-background p-4 space-y-3", children: [_jsx("h2", { className: "font-medium", children: ui.basicData }), _jsxs("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-3 text-sm", children: [_jsxs("div", { children: [_jsx("div", { className: "text-muted-foreground", children: ui.customerParty }), _jsx("div", { children: quotation.customer_party_name || ui.noParty })] }), _jsxs("div", { children: [_jsx("div", { className: "text-muted-foreground", children: ui.title }), _jsx("div", { children: quotation.title || ui.noTitle })] }), _jsxs("div", { children: [_jsx("div", { className: "text-muted-foreground", children: ui.created }), _jsx("div", { children: quotation.created_at })] }), _jsxs("div", { children: [_jsx("div", { className: "text-muted-foreground", children: ui.updated }), _jsx("div", { children: quotation.updated_at })] })] }), quotation.notes ? _jsx("p", { className: "text-sm whitespace-pre-wrap border-t pt-3", children: quotation.notes }) : null] }), _jsxs("div", { className: "rounded-lg border bg-background", children: [_jsxs("div", { className: "p-4 border-b flex flex-col gap-1 md:flex-row md:items-center md:justify-between", children: [_jsx("h2", { className: "font-medium", children: ui.quotationLines }), _jsxs("div", { className: "text-sm text-muted-foreground", children: [ui.sales, " ", totals.sale.toFixed(2), " \u00B7 ", ui.cost, " ", totals.cost.toFixed(2), " \u00B7 ", ui.margin, " ", totals.margin.toFixed(2)] })] }), _jsx("div", { className: "overflow-x-auto", children: _jsxs("table", { className: "w-full text-sm", children: [_jsx("thead", { className: "bg-muted/40 text-left", children: _jsxs("tr", { children: [_jsx("th", { className: "p-3", children: ui.type }), _jsx("th", { className: "p-3", children: ui.concept }), _jsx("th", { className: "p-3", children: ui.unit }), _jsx("th", { className: "p-3 text-right", children: ui.quantity }), _jsx("th", { className: "p-3 text-right", children: ui.price }), _jsx("th", { className: "p-3 text-right", children: ui.total }), _jsx("th", { className: "p-3", children: ui.currency })] }) }), _jsxs("tbody", { className: "divide-y", children: [lines.map((line) => (_jsxs("tr", { children: [_jsx("td", { className: "p-3", children: line.line_type === "COST" ? ui.cost : ui.sales }), _jsxs("td", { className: "p-3", children: [_jsx("div", { className: "font-medium", children: line.rate_concept_name || line.description }), line.rate_concept_name ? _jsx("div", { className: "text-xs text-muted-foreground", children: line.description }) : null] }), _jsx("td", { className: "p-3", children: line.charge_unit }), _jsx("td", { className: "p-3 text-right", children: line.quantity }), _jsx("td", { className: "p-3 text-right", children: line.unit_price }), _jsx("td", { className: "p-3 text-right font-medium", children: lineAmount(line).toFixed(2) }), _jsx("td", { className: "p-3", children: line.currency_code || "" })] }, line.id))), lines.length === 0 ? (_jsx("tr", { children: _jsx("td", { className: "p-4 text-sm text-muted-foreground", colSpan: 7, children: ui.noLines }) })) : null] })] }) })] })] }));
}
