import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api from "@/lib/api";
import { PaginaListaGen } from "@/components/PaginaListaGen";
import { GenericModal } from "@/components/modals/GenericModal";
import { useI18n } from "@/i18n";
import { Plus, Ship } from "lucide-react";
const emptyForm = {
    shipment_number: "",
    operation_type: "LCL",
    customer_party: "",
    route: "",
    bookings: [],
    status: "draft",
    vessel: "",
    voyage: "",
    closing_date: "",
    etd: "",
    eta: "",
    notes: "",
};
function unwrap(data) {
    return Array.isArray(data) ? data : data.results;
}
function shipmentPayload(form) {
    return {
        shipment_number: form.shipment_number.trim(),
        operation_type: form.operation_type,
        customer_party: form.customer_party || null,
        route: form.route || null,
        bookings: form.bookings,
        status: form.status,
        vessel: form.vessel.trim(),
        voyage: form.voyage.trim(),
        closing_date: form.closing_date || null,
        etd: form.etd || null,
        eta: form.eta || null,
        notes: form.notes.trim(),
    };
}
const actionLinkClass = "rounded-md border px-3 py-2 text-sm hover:bg-muted";
export default function ShipmentsPage() {
    const { locale } = useI18n();
    const statusLabel = (status) => {
        if (status === "draft")
            return isEs ? "Borrador" : "Draft";
        if (status === "planned")
            return isEs ? "Planificado" : "Planned";
        if (status === "booked")
            return isEs ? "Reservado" : "Booked";
        if (status === "in_transit")
            return isEs ? "En tránsito" : "In transit";
        if (status === "arrived")
            return isEs ? "Llegado" : "Arrived";
        if (status === "completed")
            return isEs ? "Completado" : "Completed";
        return isEs ? "Cancelado" : "Cancelled";
    };
    const ui = {
        title: "Shipments",
        description: isEs ? "Expedientes operativos de shipment y consolidación." : "Shipment and consolidation operational files.",
        shipments: "Shipments",
        inTransit: isEs ? "En tránsito" : "In transit",
        linkedBookings: isEs ? "Bookings vinculados" : "Linked bookings",
        visible: isEs ? "Visibles" : "Visible",
        newShipment: isEs ? "Nuevo shipment" : "New shipment",
        directory: isEs ? "Directorio de shipments" : "Shipment directory",
        listDescription: isEs ? "Listado de shipments con accesos directos y acciones rápidas." : "Shipment list with direct links and quick actions.",
        shipment: "Shipment",
        customer: isEs ? "Cliente" : "Customer",
        route: isEs ? "Ruta" : "Route",
        status: isEs ? "Estado" : "Status",
        viewShipment: "Ver shipment",
        viewTimeline: "Ver timeline",
        viewBooking: "Ver booking",
        viewBL: "Ver BL",
        edit: catalog.actions.edit,
        detail: isEs ? "Detalle" : "Detail",
        editShipment: "Editar shipment",
        createShipment: "Crear shipment",
        cancelEdit: isEs ? "Cancelar edición" : "Cancel edit",
        shipmentNumber: isEs ? "Número de shipment *" : "Shipment number *",
        customerOptional: isEs ? "Cliente opcional" : "Customer optional",
        routeOptional: isEs ? "Ruta opcional" : "Route optional",
        notes: isEs ? "Notas operativas" : "Operational notes",
        saveChanges: catalog.actions.save,
        create: "Crear shipment",
        viewShipmentTitle: "Ver shipment",
        noCustomer: isEs ? "Sin cliente" : "No customer",
        noRoute: "Sin ruta",
        cargo: "Cargo",
        containers: "Containers",
        milestones: "Milestones",
        events: "Events",
        noShipments: isEs ? "No hay shipments." : "No shipments found.",
    };
    const [shipments, setShipments] = useState([]);
    const [parties, setParties] = useState([]);
    const [routes, setRoutes] = useState([]);
    const [bookings, setBookings] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [editing, setEditing] = useState(null);
    const [viewing, setViewing] = useState(null);
    const [formOpen, setFormOpen] = useState(false);
    const [form, setForm] = useState(emptyForm);
    const inTransitCount = useMemo(() => shipments.filter((shipment) => shipment.status === "in_transit").length, [shipments]);
    async function load() {
        setLoading(true);
        setError(null);
        try {
            const params = search.trim() ? { search: search.trim(), page_size: 10000 } : { page_size: 10000 };
            const [shipmentsRes, partiesRes, routesRes, bookingsRes] = await Promise.all([
                api.get("/shipments/", { params }).catch(() => ({ data: [] })), api.get("/parties/", { params: { page_size: 1000000, summary: 1 } }).catch(() => ({ data: [] })), api.get("/routes/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] })), api.get("/bookings/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] })),
            ]);
            setShipments(unwrap(shipmentsRes.data));
            setParties(unwrap(partiesRes.data));
            setRoutes(unwrap(routesRes.data));
            setBookings(unwrap(bookingsRes.data));
        }
        catch (e) {
            setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error loading shipments");
        }
        finally {
            setLoading(false);
        }
    }
    useEffect(() => {
        void load();
    }, []);
    function editShipment(shipment) {
        setViewing(null);
        setFormOpen(true);
        setEditing(shipment);
        setForm({
            shipment_number: shipment.shipment_number ?? "",
            operation_type: shipment.operation_type ?? "LCL",
            customer_party: shipment.customer_party ?? "",
            route: shipment.route ?? "",
            bookings: shipment.bookings ?? [],
            status: shipment.status ?? "draft",
            vessel: shipment.vessel ?? "",
            voyage: shipment.voyage ?? "",
            closing_date: shipment.closing_date ?? "",
            etd: shipment.etd ?? "",
            eta: shipment.eta ?? "",
            notes: shipment.notes ?? "",
        });
    }
    function resetForm() {
        setEditing(null);
        setForm(emptyForm);
        setFormOpen(false);
    }
    async function saveShipment() {
        setError(null);
        if (!form.shipment_number.trim()) {
            setError(isEs ? "El número de shipment es obligatorio" : "Shipment number is required");
            return;
        }
        try {
            if (editing) {
                await api.patch(`/shipments/${editing.id}/`, shipmentPayload(form));
            }
            else {
                await api.post("/shipments/", shipmentPayload(form));
            }
            resetForm();
            await load();
        }
        catch (e) {
            setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? (isEs ? "Error guardando shipment" : "Error saving shipment"));
        }
    }
    return (_jsxs(_Fragment, { children: [_jsx(PaginaListaGen, { eyebrow: "Operations", title: ui.title, icon: _jsx(Ship, {}), description: ui.description, stats: [
                    { label: ui.shipments, value: shipments.length },
                    { label: ui.inTransit, value: inTransitCount },
                    { label: ui.linkedBookings, value: shipments.reduce((total, shipment) => total + shipment.bookings.length, 0) },
                    { label: ui.visible, value: shipments.length },
                ], actions: [{ label: ui.newShipment, onClick: () => { resetForm(); setFormOpen(true); }, icon: _jsx(Plus, { className: "h-4 w-4" }) }], searchValue: search, onSearchChange: setSearch, pageSize: 15, onPageSizeChange: () => { }, onReset: () => setSearch(""), tableTitle: ui.directory, tableDescription: ui.listDescription, totalCount: shipments.length, page: 1, totalPages: 1, onPrevPage: () => { }, onNextPage: () => { }, columns: [
                    { key: "shipment_number", label: ui.shipment, sortable: true },
                    { key: "customer", label: ui.customer, sortable: true },
                    { key: "route", label: ui.route, sortable: true },
                    { key: "status", label: ui.status, sortable: true },
                ], onRowDoubleClick: (index) => {
                    const shipment = shipments[index];
                    if (shipment)
                        setViewing(shipment);
                }, onRowLongPress: (index) => {
                    const shipment = shipments[index];
                    if (shipment)
                        editShipment(shipment);
                }, children: shipments.map((shipment) => (_jsxs("tr", { className: "border-b last:border-0", children: [_jsxs("td", { className: "px-4 py-4", children: [_jsx("div", { className: "font-medium", children: shipment.shipment_number }), _jsx("div", { className: "text-xs text-muted-foreground", children: shipment.operation_type })] }), _jsx("td", { className: "px-4 py-4 text-sm text-muted-foreground", children: shipment.customer_party_name || ui.noCustomer }), _jsx("td", { className: "px-4 py-4 text-sm text-muted-foreground", children: shipment.route_label || ui.noRoute }), _jsx("td", { className: "px-4 py-4 text-sm text-muted-foreground", children: statusLabel(shipment.status) }), _jsx("td", { className: "px-4 py-4", children: _jsxs("div", { className: "flex flex-wrap justify-end gap-2", children: [_jsx(Link, { className: actionLinkClass, to: `/shipments/${shipment.id}`, children: ui.viewShipment }), _jsx(Link, { className: actionLinkClass, to: `/shipments/${shipment.id}/timeline`, children: ui.viewTimeline }), shipment.bookings[0] ? _jsx(Link, { className: actionLinkClass, to: `/bookings/${shipment.bookings[0]}`, children: ui.viewBooking }) : null, _jsx(Link, { className: actionLinkClass, to: `/cargo?search=${encodeURIComponent(shipment.shipment_number)}`, children: ui.cargo }), _jsx(Link, { className: actionLinkClass, to: `/containers?search=${encodeURIComponent(shipment.shipment_number)}`, children: ui.containers }), _jsx(Link, { className: actionLinkClass, to: `/bills-of-lading?search=${encodeURIComponent(shipment.shipment_number)}`, children: ui.viewBL }), _jsx("button", { className: "px-3 py-2 rounded border text-sm", onClick: () => editShipment(shipment), children: ui.edit }), _jsx("button", { className: "px-3 py-2 rounded border text-sm", onClick: () => setViewing(shipment), children: ui.detail })] }) })] }, shipment.id))) }), _jsx(GenericModal, { open: formOpen, onOpenChange: (open) => { if (!open)
                    resetForm();
                else
                    setFormOpen(true); }, title: editing ? ui.editShipment : ui.createShipment, maxWidth: "sm:max-w-3xl", children: _jsxs("div", { className: "max-h-[75vh] overflow-y-auto space-y-4", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsx("h2", { className: "font-medium", children: editing ? ui.editShipment : ui.createShipment }), editing ? (_jsx("button", { className: "text-sm underline", onClick: resetForm, children: ui.cancelEdit })) : null] }), _jsxs("div", { className: "grid grid-cols-1 md:grid-cols-3 gap-3", children: [_jsx("input", { className: "border rounded px-3 py-2", placeholder: ui.shipmentNumber, value: form.shipment_number, onChange: (event) => setForm((prev) => ({ ...prev, shipment_number: event.target.value })) }), _jsxs("select", { className: "border rounded px-3 py-2", value: form.operation_type, onChange: (event) => setForm((prev) => ({ ...prev, operation_type: event.target.value })), children: [_jsx("option", { value: "LCL", children: "LCL" }), _jsx("option", { value: "FCL", children: "FCL" })] }), _jsx("select", { className: "border rounded px-3 py-2", value: form.status, onChange: (event) => setForm((prev) => ({ ...prev, status: event.target.value })), children: ["draft", "planned", "booked", "in_transit", "arrived", "completed", "cancelled"].map((value) => (_jsx("option", { value: value, children: statusLabel(value) }, value))) }), _jsxs("select", { className: "border rounded px-3 py-2", value: form.customer_party, onChange: (event) => setForm((prev) => ({ ...prev, customer_party: event.target.value })), children: [_jsx("option", { value: "", children: ui.customerOptional }), parties.map((party) => (_jsx("option", { value: party.id, children: party.name }, party.id)))] }), _jsxs("select", { className: "border rounded px-3 py-2", value: form.route, onChange: (event) => setForm((prev) => ({ ...prev, route: event.target.value })), children: [_jsx("option", { value: "", children: ui.routeOptional }), routes.map((route) => (_jsxs("option", { value: route.id, children: [route.origin_location_name || route.origin_country, " - ", route.destination_location_name || route.destination_country] }, route.id)))] }), _jsx("select", { className: "border rounded px-3 py-2", multiple: true, value: form.bookings, onChange: (event) => setForm((prev) => ({ ...prev, bookings: Array.from(event.target.selectedOptions, (option) => option.value) })), children: bookings.map((booking) => (_jsx("option", { value: booking.id, children: booking.booking_number }, booking.id))) }), _jsx("input", { className: "border rounded px-3 py-2", placeholder: "Vessel", value: form.vessel, onChange: (event) => setForm((prev) => ({ ...prev, vessel: event.target.value })) }), _jsx("input", { className: "border rounded px-3 py-2", placeholder: "Voyage", value: form.voyage, onChange: (event) => setForm((prev) => ({ ...prev, voyage: event.target.value })) }), _jsx("input", { className: "border rounded px-3 py-2", type: "date", value: form.closing_date, onChange: (event) => setForm((prev) => ({ ...prev, closing_date: event.target.value })) }), _jsx("input", { className: "border rounded px-3 py-2", type: "date", value: form.etd, onChange: (event) => setForm((prev) => ({ ...prev, etd: event.target.value })) }), _jsx("input", { className: "border rounded px-3 py-2", type: "date", value: form.eta, onChange: (event) => setForm((prev) => ({ ...prev, eta: event.target.value })) })] }), _jsx("textarea", { className: "border rounded px-3 py-2 w-full", placeholder: ui.notes, value: form.notes, onChange: (event) => setForm((prev) => ({ ...prev, notes: event.target.value })) }), _jsx("button", { className: "px-4 py-2 rounded bg-primary text-primary-foreground disabled:opacity-50", onClick: () => void saveShipment(), disabled: loading, children: editing ? ui.saveChanges : ui.create })] }) }), _jsx(GenericModal, { open: !!viewing, onOpenChange: (open) => !open && setViewing(null), title: ui.viewShipmentTitle, maxWidth: "sm:max-w-2xl", children: viewing ? (_jsxs("div", { className: "max-h-[70vh] space-y-4 overflow-y-auto", children: [_jsxs("div", { className: "rounded-lg border bg-card p-4", children: [_jsx("h2", { className: "text-lg font-semibold", children: viewing.shipment_number }), _jsxs("p", { className: "text-sm text-muted-foreground", children: [viewing.customer_party_name || ui.noCustomer, " \u00B7 ", viewing.route_label || ui.noRoute] })] }), _jsxs("div", { className: "flex flex-wrap gap-2", children: [_jsx(Link, { className: actionLinkClass, to: `/shipments/${viewing.id}`, children: ui.viewShipment }), _jsx(Link, { className: actionLinkClass, to: `/shipments/${viewing.id}/timeline`, children: ui.viewTimeline }), viewing.bookings[0] ? _jsx(Link, { className: actionLinkClass, to: `/bookings/${viewing.bookings[0]}`, children: ui.viewBooking }) : null, _jsx(Link, { className: actionLinkClass, to: `/cargo?search=${encodeURIComponent(viewing.shipment_number)}`, children: ui.cargo }), _jsx(Link, { className: actionLinkClass, to: `/containers?search=${encodeURIComponent(viewing.shipment_number)}`, children: ui.containers }), _jsx(Link, { className: actionLinkClass, to: `/bills-of-lading?search=${encodeURIComponent(viewing.shipment_number)}`, children: ui.viewBL }), _jsx(Link, { className: actionLinkClass, to: `/milestones?search=${encodeURIComponent(viewing.shipment_number)}`, children: ui.milestones }), _jsx(Link, { className: actionLinkClass, to: `/event-trackings?search=${encodeURIComponent(viewing.shipment_number)}`, children: ui.events })] })] })) : null })] }));
}
