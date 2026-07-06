import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api from "@/lib/api";
import { PaginaListaGen } from "@/components/PaginaListaGen";
import { GenericModal } from "@/components/modals/GenericModal";
import { useI18n } from "@/i18n";
import { getBadgeClass } from "@/lib/badge-utils";
import { Plus, Package } from "lucide-react";
const emptyForm = {
    booking_number: "",
    customer_party: "",
    quotation: "",
    route: "",
    status: "draft",
    notes: "",
};
function unwrap(data) {
    return Array.isArray(data) ? data : data.results;
}
function bookingPayload(form) {
    return {
        booking_number: form.booking_number.trim(),
        customer_party: form.customer_party,
        quotation: form.quotation || null,
        route: form.route || null,
        status: form.status,
        notes: form.notes.trim(),
    };
}
const actionLinkClass = "rounded-md border px-3 py-2 text-sm hover:bg-muted";
function routeLabel(route, isEs = false) {
    if (!route)
        return "Sin ruta";
    return `${route.origin_location_code || route.origin_location_name || route.origin_country} → ${route.destination_location_code || route.destination_location_name || route.destination_country}`;
}
function routeSubtitle(route, isEs = false) {
    if (!route)
        return "Sin ruta";
    return `${route.origin_location_name || route.origin_country} (${route.origin_country}) → ${route.destination_location_name || route.destination_country} (${route.destination_country})`;
}
export default function BookingsPage() {
    const { locale } = useI18n();
    const ui = {
        eyebrow: isEs ? "Operaciones" : "Operations",
        title: isEs ? "Reservas" : "Bookings",
        description: isEs ? "Listado y alta básica de reservas NVOCC." : "Basic NVOCC booking list and creation.",
        newBooking: isEs ? "Nueva reserva" : "New booking",
        confirmed: isEs ? "Confirmadas" : "Confirmed",
        linkedQuotations: isEs ? "Cotizaciones vinculadas" : "Linked quotations",
        visible: isEs ? "Visibles" : "Visible",
        bookingDirectory: isEs ? "Directorio de reservas" : "Booking directory",
        bookingDirectoryDesc: isEs ? "Reservas NVOCC con acciones rápidas." : "NVOCC bookings with quick actions.",
        booking: isEs ? "Reserva" : "Booking",
        customer: isEs ? "Cliente" : "Customer",
        route: isEs ? "Ruta" : "Route",
        status: isEs ? "Estado" : "Status",
        viewBooking: isEs ? "Ver reserva" : "View booking",
        quotation: isEs ? "Cotización" : "Quotation",
        edit: catalog.actions.edit,
        detail: isEs ? "Detalle" : "Detail",
        reload: "Recargar",
        noBookings: isEs ? "No hay reservas." : "No bookings found.",
        list: isEs ? "Listado" : "List",
        createTitle: isEs ? "Crear reserva" : "Create booking",
        editTitle: isEs ? "Editar reserva" : "Edit booking",
        cancelEdit: isEs ? "Cancelar edición" : "Cancel edit",
        bookingNumber: isEs ? "Número de reserva *" : "Booking number *",
        customerParty: isEs ? "Party cliente *" : "Customer party *",
        quotationOptional: isEs ? "Cotización opcional" : "Quotation optional",
        routeOptional: isEs ? "Ruta opcional" : "Route optional",
        operationalNotes: isEs ? "Notas operativas" : "Operational notes",
        saveChanges: catalog.actions.save,
        create: isEs ? "Crear reserva" : "Create booking",
        noCustomer: isEs ? "Sin cliente" : "No customer",
        noRoute: "Sin ruta",
        noQuotation: isEs ? "Sin cotización" : "No quotation",
        party: "Party",
        shipment: "Shipment",
    };
    const [bookings, setBookings] = useState([]);
    const [parties, setParties] = useState([]);
    const [quotations, setQuotations] = useState([]);
    const [routes, setRoutes] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [editing, setEditing] = useState(null);
    const [viewing, setViewing] = useState(null);
    const [formOpen, setFormOpen] = useState(false);
    const [form, setForm] = useState(emptyForm);
    const statusLabel = (status) => {
        if (status === "draft")
            return isEs ? "Borrador" : "Draft";
        if (status === "requested")
            return isEs ? "Solicitado" : "Requested";
        if (status === "confirmed")
            return isEs ? "Confirmado" : "Confirmed";
        if (status === "cancelled")
            return isEs ? "Cancelado" : "Cancelled";
        return isEs ? "Completado" : "Completed";
    };
    const renderStatusBadge = (status) => (_jsx("span", { className: `rounded-full px-2.5 py-0.5 text-xs font-medium ${getBadgeClass(status, "status")}`, children: statusLabel(status) }));
    const confirmedCount = useMemo(() => bookings.filter((booking) => booking.status === "confirmed").length, [bookings]);
    async function load() {
        setLoading(true);
        setError(null);
        try {
            const params = search.trim() ? { search: search.trim(), page_size: 10000 } : { page_size: 10000 };
            const [bookingsRes, partiesRes, quotationsRes, routesRes] = await Promise.all([
                api.get("/bookings/", { params }).catch(() => ({ data: [] })), api.get("/parties/", { params: { page_size: 1000000, summary: 1 } }).catch(() => ({ data: [] })), api.get("/quotations/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] })), api.get("/routes/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] })),
            ]);
            setBookings(unwrap(bookingsRes.data));
            setParties(unwrap(partiesRes.data));
            setQuotations(unwrap(quotationsRes.data));
            setRoutes(unwrap(routesRes.data));
        }
        catch (e) {
            setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? (isEs ? "Error al cargar bookings" : "Error loading bookings"));
        }
        finally {
            setLoading(false);
        }
    }
    useEffect(() => { void load(); }, []);
    function editBooking(booking) {
        setViewing(null);
        setFormOpen(true);
        setEditing(booking);
        setForm({
            booking_number: booking.booking_number ?? "",
            customer_party: booking.customer_party,
            quotation: booking.quotation ?? "",
            route: booking.route ?? "",
            status: booking.status ?? "draft",
            notes: booking.notes ?? "",
        });
    }
    function resetForm() {
        setEditing(null);
        setForm(emptyForm);
        setFormOpen(false);
    }
    async function saveBooking() {
        setError(null);
        if (!form.booking_number.trim() || !form.customer_party) {
            setError(isEs ? "El número de booking y el cliente son obligatorios" : "Booking number and customer are required");
            return;
        }
        try {
            if (editing)
                await api.patch(`/bookings/${editing.id}/`, bookingPayload(form));
            else
                await api.post("/bookings/", bookingPayload(form));
            resetForm();
            await load();
        }
        catch (e) {
            setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? (isEs ? "Error guardando booking" : "Error saving booking"));
        }
    }
    return (_jsxs(_Fragment, { children: [_jsx(PaginaListaGen, { eyebrow: ui.eyebrow, title: ui.title, icon: _jsx(Package, {}), description: ui.description, stats: [
                    { label: ui.booking, value: bookings.length },
                    { label: ui.confirmed, value: confirmedCount },
                    { label: ui.linkedQuotations, value: bookings.filter((booking) => booking.quotation).length },
                    { label: ui.visible, value: bookings.length },
                ], actions: [{ label: ui.newBooking, onClick: () => { resetForm(); setFormOpen(true); }, icon: _jsx(Plus, { className: "h-4 w-4" }) }], searchValue: search, onSearchChange: setSearch, pageSize: 15, onPageSizeChange: () => { }, onReset: () => setSearch(""), tableTitle: ui.bookingDirectory, tableDescription: ui.bookingDirectoryDesc, totalCount: bookings.length, page: 1, totalPages: 1, onPrevPage: () => { }, onNextPage: () => { }, columns: [
                    { key: "booking_number", label: ui.booking, sortable: true },
                    { key: "customer", label: ui.customer, sortable: true },
                    { key: "route", label: ui.route, sortable: true },
                    { key: "status", label: ui.status, sortable: true },
                ], onRowDoubleClick: (index) => { const booking = bookings[index]; if (booking)
                    setViewing(booking); }, onRowLongPress: (index) => { const booking = bookings[index]; if (booking)
                    editBooking(booking); }, children: bookings.map((booking) => (_jsxs("tr", { className: "border-b last:border-0", children: [_jsxs("td", { className: "px-4 py-4", children: [_jsx("div", { className: "font-medium", children: booking.booking_number }), _jsx("div", { className: "text-xs text-muted-foreground", children: booking.quotation_number || ui.noQuotation })] }), _jsx("td", { className: "px-4 py-4 text-sm text-muted-foreground", children: booking.customer_party_name || ui.noCustomer }), _jsxs("td", { className: "px-4 py-4 text-sm text-muted-foreground", children: [routeLabel(routes.find((route) => route.id === booking.route) || null, isEs), _jsx("div", { className: "text-xs", children: routeSubtitle(routes.find((route) => route.id === booking.route) || null, isEs) })] }), _jsx("td", { className: "px-4 py-4 text-sm", children: renderStatusBadge(booking.status) }), _jsx("td", { className: "px-4 py-4", children: _jsxs("div", { className: "flex flex-wrap justify-end gap-2", children: [_jsx(Link, { className: actionLinkClass, to: `/bookings/${booking.id}`, children: ui.viewBooking }), booking.quotation ? _jsx(Link, { className: actionLinkClass, to: `/quotations/${booking.quotation}`, children: ui.quotation }) : null, _jsx("button", { className: "px-3 py-2 rounded border text-sm", onClick: () => editBooking(booking), children: ui.edit }), _jsx("button", { className: "px-3 py-2 rounded border text-sm", onClick: () => setViewing(booking), children: ui.detail })] }) })] }, booking.id))) }), _jsx(GenericModal, { open: formOpen, onOpenChange: (open) => { if (!open)
                    resetForm();
                else
                    setFormOpen(true); }, title: editing ? ui.editTitle : ui.createTitle, maxWidth: "sm:max-w-3xl", children: _jsxs("div", { className: "max-h-[75vh] overflow-y-auto space-y-4", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsx("h2", { className: "font-medium", children: editing ? ui.editTitle : ui.createTitle }), editing ? _jsx("button", { className: "text-sm underline", onClick: resetForm, children: ui.cancelEdit }) : null] }), _jsxs("div", { className: "grid grid-cols-1 md:grid-cols-3 gap-3", children: [_jsx("input", { className: "border rounded px-3 py-2", placeholder: ui.bookingNumber, value: form.booking_number, onChange: (event) => setForm((prev) => ({ ...prev, booking_number: event.target.value })) }), _jsxs("select", { className: "border rounded px-3 py-2", value: form.customer_party, onChange: (event) => setForm((prev) => ({ ...prev, customer_party: event.target.value })), children: [_jsx("option", { value: "", children: ui.customerParty }), parties.map((party) => _jsx("option", { value: party.id, children: party.name }, party.id))] }), _jsxs("select", { className: "border rounded px-3 py-2", value: form.quotation, onChange: (event) => setForm((prev) => ({ ...prev, quotation: event.target.value })), children: [_jsx("option", { value: "", children: ui.quotationOptional }), quotations.map((quotation) => _jsx("option", { value: quotation.id, children: quotation.quotation_number || quotation.title }, quotation.id))] }), _jsxs("select", { className: "border rounded px-3 py-2", value: form.route, onChange: (event) => setForm((prev) => ({ ...prev, route: event.target.value })), children: [_jsx("option", { value: "", children: ui.routeOptional }), routes.map((route) => _jsxs("option", { value: route.id, children: [route.origin_location_name || route.origin_country, " - ", route.destination_location_name || route.destination_country] }, route.id))] }), _jsx("select", { className: "border rounded px-3 py-2", value: form.status, onChange: (event) => setForm((prev) => ({ ...prev, status: event.target.value })), children: ["draft", "requested", "confirmed", "cancelled", "completed"].map((value) => _jsx("option", { value: value, children: statusLabel(value) }, value)) })] }), _jsx("textarea", { className: "border rounded px-3 py-2 w-full", placeholder: ui.operationalNotes, value: form.notes, onChange: (event) => setForm((prev) => ({ ...prev, notes: event.target.value })) }), _jsx("button", { className: "px-4 py-2 rounded bg-primary text-primary-foreground disabled:opacity-50", onClick: () => void saveBooking(), disabled: loading, children: editing ? ui.saveChanges : ui.create }), error ? _jsx("p", { className: "text-sm text-destructive", children: error }) : null] }) }), _jsxs("div", { className: "bg-background rounded-lg border", children: [_jsxs("div", { className: "p-4 flex items-center justify-between", children: [_jsx("h2", { className: "font-medium", children: ui.list }), _jsx("button", { className: "text-sm underline", onClick: () => void load(), disabled: loading, children: ui.reload })] }), _jsxs("div", { className: "divide-y", children: [bookings.map((booking) => (_jsxs("div", { className: "p-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between", children: [_jsxs("div", { className: "min-w-0", children: [_jsx("div", { className: "font-medium truncate", children: booking.booking_number }), _jsxs("div", { className: "text-sm text-muted-foreground", children: [booking.customer_party_name || ui.noCustomer, " \u00B7 ", booking.route_label || ui.noRoute] }), _jsxs("div", { className: "text-xs text-muted-foreground", children: [statusLabel(booking.status), " \u00B7 ", booking.quotation_number || ui.noQuotation] })] }), _jsxs("div", { className: "flex gap-2 flex-wrap", children: [_jsx(Link, { className: actionLinkClass, to: `/bookings/${booking.id}`, children: ui.viewBooking }), booking.quotation ? _jsx(Link, { className: actionLinkClass, to: `/quotations/${booking.quotation}`, children: ui.quotation }) : null, _jsx(Link, { className: actionLinkClass, to: `/shipments?search=${encodeURIComponent(booking.booking_number)}`, children: ui.shipment }), _jsx(Link, { className: actionLinkClass, to: `/parties?search=${encodeURIComponent(booking.customer_party_name || booking.customer_party)}`, children: ui.party }), booking.route ? _jsx(Link, { className: actionLinkClass, to: `/routes?search=${encodeURIComponent(booking.route_label || booking.route)}`, children: ui.route }) : null, _jsx("button", { className: "px-3 py-2 rounded border text-sm", onClick: () => editBooking(booking), children: ui.edit }), _jsx("button", { className: "px-3 py-2 rounded border text-sm", onClick: () => setViewing(booking), children: ui.detail })] })] }, booking.id))), bookings.length === 0 && !loading ? _jsx("div", { className: "p-4 text-sm text-muted-foreground", children: ui.noBookings }) : null] })] }), _jsx(GenericModal, { open: !!viewing, onOpenChange: (open) => !open && setViewing(null), title: ui.viewBooking, maxWidth: "sm:max-w-2xl", children: viewing ? (_jsxs("div", { className: "max-h-[70vh] space-y-4 overflow-y-auto", children: [_jsxs("div", { className: "rounded-lg border bg-card p-4", children: [_jsx("h2", { className: "text-lg font-semibold", children: viewing.booking_number }), _jsxs("p", { className: "text-sm text-muted-foreground", children: [viewing.customer_party_name || ui.noCustomer, " \u00B7 ", viewing.route_label || ui.noRoute] })] }), _jsxs("div", { className: "flex flex-wrap gap-2", children: [_jsx(Link, { className: actionLinkClass, to: `/bookings/${viewing.id}`, children: ui.viewBooking }), viewing.quotation ? _jsx(Link, { className: actionLinkClass, to: `/quotations/${viewing.quotation}`, children: ui.quotation }) : null, _jsx(Link, { className: actionLinkClass, to: `/shipments?search=${encodeURIComponent(viewing.booking_number)}`, children: ui.shipment }), _jsx(Link, { className: actionLinkClass, to: `/parties?search=${encodeURIComponent(viewing.customer_party_name || viewing.customer_party)}`, children: ui.party })] })] })) : null })] }));
}
