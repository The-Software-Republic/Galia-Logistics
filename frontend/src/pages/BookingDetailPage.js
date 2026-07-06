import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "@/lib/api";
import { useI18n } from "@/i18n/I18nProvider";
import { TransportOperationCard } from "@/components/TransportOperationCard";
const statusLabels = {
    draft: "Draft",
    requested: "Requested",
    confirmed: "Confirmed",
    cancelled: "Cancelled",
    completed: "Completed",
};
const milestoneLabels = {
    PENDING: "Pending",
    COMPLETED: "Completed",
    DELAYED: "Delayed",
};
function unwrap(data) {
    return Array.isArray(data) ? data : data.results;
}
function shortDateTime(value) {
    return new Date(value).toLocaleString();
}
function Section({ title, children, }) {
    return (_jsxs("section", { className: "rounded-lg border bg-background p-4 space-y-3", children: [_jsx("h2", { className: "font-medium", children: title }), children] }));
}
const actionLinkClass = "rounded-md border px-3 py-2 text-sm hover:bg-muted";
export default function BookingDetailPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { locale } = useI18n();
    const [booking, setBooking] = useState(null);
    const [shipments, setShipments] = useState([]);
    const [cargo, setCargo] = useState([]);
    const [packages, setPackages] = useState([]);
    const [containers, setContainers] = useState([]);
    const [shipmentContainers, setShipmentContainers] = useState([]);
    const [milestones, setMilestones] = useState([]);
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [createShipmentLoading, setCreateShipmentLoading] = useState(false);
    const [createShipmentMessage, setCreateShipmentMessage] = useState(null);
    const [createShipmentError, setCreateShipmentError] = useState(null);
    const ui = {
        loading: isEs ? "Cargando booking..." : "Cargando reserva...",
        back: isEs ? "Volver a bookings" : "Volver a reservas",
        notFound: isEs ? "Booking no encontrado." : "Booking not found.",
        noCustomer: isEs ? "Sin cliente" : "No customer",
        noCustomerLinked: isEs ? "Sin cliente vinculado" : "No customer linked",
        noRoute: "Sin ruta",
        status: isEs ? "Estado" : "Status",
        creating: isEs ? "Creando..." : "Creating...",
        confirmBefore: isEs ? "Confirma el booking antes de crear un shipment." : "Confirm the booking before creating a shipment.",
        customer: isEs ? "Cliente" : "Customer",
        quotation: isEs ? "Cotización" : "Quotation",
        noQuotation: isEs ? "Sin cotización enlazada" : "No quotation linked",
        route: isEs ? "Ruta" : "Route",
        shipments: "Shipments",
        cargo: "Cargo",
        packages: "Packages",
        containers: "Containers",
        summary: isEs ? "Resumen del booking" : "Booking summary",
        quotationRef: isEs ? "Referencia de cotización" : "Quotation reference",
        routeRef: isEs ? "Referencia de ruta" : "Route reference",
        created: isEs ? "Creado" : "Created",
        updated: isEs ? "Actualizado" : "Updated",
        linkedShipment: isEs ? "Shipment vinculado" : "Linked shipment",
        noShipment: "Sin shipment vinculado.",
        noCargo: isEs ? "Sin cargo vinculado." : "No cargo linked.",
        noPackages: isEs ? "Sin paquetes vinculados." : "No packages linked.",
        noContainers: isEs ? "Sin contenedores vinculados." : "No containers linked.",
        milestones: "Milestones",
        noMilestones: isEs ? "Sin milestones vinculados." : "No milestones linked.",
        timeline: isEs ? "Timeline de eventos" : "Event tracking timeline",
        noEvents: isEs ? "Sin eventos de seguimiento vinculados." : "No tracking events linked.",
        notes: isEs ? "Notas" : "Notes",
        noType: isEs ? "Sin tipo" : "No type",
        pending: isEs ? "pendiente" : "pending",
        party: "Party",
        viewShipment: isEs ? "Ver shipment" : "View shipment",
        createShipment: isEs ? "Crear shipment" : "Create shipment",
        noVessel: isEs ? "Sin buque" : "No vessel",
        noVoyage: isEs ? "Sin viaje" : "No voyage",
        noMarks: isEs ? "Sin marcas" : "No marks",
        noCode: isEs ? "Sin código" : "No code",
    };
    async function load() {
        if (!id)
            return;
        setLoading(true);
        setError(null);
        try {
            const [bookingRes, shipmentsRes, cargoRes, packagesRes, containersRes, shipmentContainersRes, milestonesRes, eventsRes,] = await Promise.all([
                api.get(`/bookings/${id}/`),
                api.get("/shipments/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] })),
                api.get("/cargo/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] })),
                api.get("/packages/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] })),
                api.get("/containers/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] })),
                api.get("/shipment-containers/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] })),
                api.get("/milestones/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] })),
                api.get("/event-trackings/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] })),
            ]);
            const nextBooking = bookingRes.data;
            const linkedShipments = unwrap(shipmentsRes.data).filter((shipment) => shipment.bookings.includes(nextBooking.id));
            const shipmentIds = new Set(linkedShipments.map((shipment) => shipment.id));
            const linkedCargo = unwrap(cargoRes.data).filter((item) => shipmentIds.has(item.shipment));
            const cargoIds = new Set(linkedCargo.map((item) => item.id));
            setBooking(nextBooking);
            setShipments(linkedShipments);
            setCargo(linkedCargo);
            setPackages(unwrap(packagesRes.data).filter((item) => cargoIds.has(item.cargo)));
            setContainers(unwrap(containersRes.data).filter((container) => container.shipment && shipmentIds.has(container.shipment)));
            setShipmentContainers(unwrap(shipmentContainersRes.data).filter((assignment) => shipmentIds.has(assignment.shipment)));
            setMilestones(unwrap(milestonesRes.data).filter((milestone) => milestone.booking === nextBooking.id || Boolean(milestone.shipment && shipmentIds.has(milestone.shipment))));
            setEvents(unwrap(eventsRes.data).filter((event) => event.booking === nextBooking.id || shipmentIds.has(event.shipment)));
        }
        catch (e) {
            setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error loading booking");
        }
        finally {
            setLoading(false);
        }
    }
    useEffect(() => {
        void load();
    }, [id]);
    async function createShipment() {
        if (!booking)
            return;
        setCreateShipmentLoading(true);
        setCreateShipmentMessage(null);
        setCreateShipmentError(null);
        try {
            const res = await api.post(`/bookings/${booking.id}/create-shipment/`);
            setCreateShipmentMessage(res.data.created ? "Shipment created." : res.data.detail || "Shipment already exists.");
            await load();
            navigate(`/shipments/${res.data.shipment.id}`);
        }
        catch (e) {
            const detail = e?.response?.data?.detail;
            setCreateShipmentError(detail || e?.message || "Error creating shipment");
        }
        finally {
            setCreateShipmentLoading(false);
        }
    }
    const containerRows = useMemo(() => {
        const direct = containers.map((container) => ({
            id: container.id,
            number: container.container_number,
            type: container.container_type,
            seal: container.seal_number,
            status: container.status,
            href: `/containers/${container.id}`,
        }));
        const assigned = shipmentContainers.map((assignment) => ({
            id: assignment.id,
            number: assignment.container_number || "Assigned container",
            type: assignment.container_type || assignment.role,
            seal: assignment.seal_number,
            status: assignment.status,
            href: `/shipment-containers/${assignment.id}`,
        }));
        return [...direct, ...assigned];
    }, [containers, shipmentContainers]);
    const sortedEvents = useMemo(() => [...events].sort((a, b) => new Date(b.event_timestamp).getTime() - new Date(a.event_timestamp).getTime()), [events]);
    const canCreateShipment = booking?.status === "confirmed" && !createShipmentLoading;
    if (loading && !booking) {
        return _jsx("div", { className: "p-6 text-sm text-muted-foreground", children: ui.loading });
    }
    if (error) {
        return (_jsxs("div", { className: "p-6 space-y-3", children: [_jsx(Link, { className: "text-sm underline", to: "/bookings", children: ui.back }), _jsx("div", { className: "text-sm text-red-600", children: error })] }));
    }
    if (!booking) {
        return (_jsxs("div", { className: "p-6 space-y-3", children: [_jsx(Link, { className: "text-sm underline", to: "/bookings", children: ui.back }), _jsx("div", { className: "text-sm text-muted-foreground", children: ui.notFound })] }));
    }
    return (_jsxs("div", { className: "p-6 space-y-6", children: [_jsxs("div", { className: "flex flex-col gap-3 md:flex-row md:items-start md:justify-between", children: [_jsxs("div", { children: [_jsx(Link, { className: "text-sm underline", to: "/bookings", children: ui.back }), _jsx("h1", { className: "mt-2 text-2xl font-semibold", children: booking.booking_number }), _jsxs("p", { className: "text-sm text-muted-foreground", children: [booking.customer_party_name || ui.noCustomer, " \u00B7 ", booking.route_label || ui.noRoute] }), _jsxs("div", { className: "mt-3 flex flex-wrap gap-2", children: [booking.quotation ? _jsx(Link, { className: actionLinkClass, to: `/quotations/${booking.quotation}`, children: ui.quotation }) : null, _jsx(Link, { className: actionLinkClass, to: `/parties?search=${encodeURIComponent(booking.customer_party_name || booking.customer_party)}`, children: ui.party }), booking.route ? _jsx(Link, { className: actionLinkClass, to: `/routes?search=${encodeURIComponent(booking.route_label || booking.route)}`, children: ui.route }) : null, _jsx(Link, { className: actionLinkClass, to: `/shipments?search=${encodeURIComponent(booking.booking_number)}`, children: ui.viewShipment })] })] }), _jsxs("div", { className: "rounded-lg border bg-background p-4 min-w-56 space-y-3", children: [_jsxs("div", { children: [_jsx("div", { className: "text-sm text-muted-foreground", children: ui.status }), _jsx("div", { className: "text-2xl font-semibold", children: statusLabels[booking.status] })] }), _jsx("button", { type: "button", onClick: createShipment, disabled: !canCreateShipment, className: "w-full rounded bg-blue-600 px-3 py-2 text-sm font-medium text-primary-foreground disabled:cursor-not-allowed disabled:bg-muted", children: createShipmentLoading ? ui.creating : ui.createShipment }), booking.status !== "confirmed" ? (_jsx("div", { className: "text-xs text-muted-foreground", children: ui.confirmBefore })) : null, createShipmentMessage ? _jsx("div", { className: "text-xs text-green-700", children: createShipmentMessage }) : null, createShipmentError ? _jsx("div", { className: "text-xs text-red-600", children: createShipmentError }) : null] })] }), _jsxs("div", { className: "grid grid-cols-1 md:grid-cols-3 gap-3", children: [_jsxs("div", { className: "rounded-lg border bg-background p-4", children: [_jsx("div", { className: "text-sm text-muted-foreground", children: ui.customer }), _jsx("div", { className: "text-lg font-medium", children: booking.customer_party_name || booking.customer_party || "No customer linked" })] }), _jsxs("div", { className: "rounded-lg border bg-background p-4", children: [_jsx("div", { className: "text-sm text-muted-foreground", children: ui.quotation }), booking.quotation ? (_jsx(Link, { className: "text-lg font-medium underline", to: `/quotations/${booking.quotation}`, children: booking.quotation_number || "Linked quotation" })) : (_jsx("div", { className: "text-lg font-medium", children: ui.noQuotation }))] }), _jsxs("div", { className: "rounded-lg border bg-background p-4", children: [_jsx("div", { className: "text-sm text-muted-foreground", children: ui.route }), _jsx("div", { className: "text-lg font-medium", children: booking.route_label || (isEs ? "Sin ruta enlazada" : "Sin ruta linked") })] })] }), _jsxs("div", { className: "grid grid-cols-1 md:grid-cols-4 gap-3", children: [_jsxs("div", { className: "rounded-lg border bg-background p-4", children: [_jsx("div", { className: "text-sm text-muted-foreground", children: ui.shipments }), _jsx("div", { className: "text-lg font-medium", children: shipments.length })] }), _jsxs("div", { className: "rounded-lg border bg-background p-4", children: [_jsx("div", { className: "text-sm text-muted-foreground", children: ui.cargo }), _jsx("div", { className: "text-lg font-medium", children: cargo.length })] }), _jsxs("div", { className: "rounded-lg border bg-background p-4", children: [_jsx("div", { className: "text-sm text-muted-foreground", children: ui.packages }), _jsx("div", { className: "text-lg font-medium", children: packages.reduce((sum, item) => sum + (item.quantity || 0), 0) })] }), _jsxs("div", { className: "rounded-lg border bg-background p-4", children: [_jsx("div", { className: "text-sm text-muted-foreground", children: ui.containers }), _jsx("div", { className: "text-lg font-medium", children: containerRows.length })] })] }), _jsx(TransportOperationCard, { resource: "bookings", id: booking.id, value: booking, onUpdated: (next) => setBooking(next) }), _jsx(Section, { title: ui.summary, children: _jsxs("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-3 text-sm", children: [_jsxs("div", { children: [_jsx("div", { className: "text-muted-foreground", children: ui.quotationRef }), _jsx("div", { children: booking.quotation_number || ui.noQuotation })] }), _jsxs("div", { children: [_jsx("div", { className: "text-muted-foreground", children: ui.routeRef }), _jsx("div", { children: booking.route_label || (isEs ? "Sin ruta enlazada" : "Sin ruta linked") })] }), _jsxs("div", { children: [_jsx("div", { className: "text-muted-foreground", children: ui.created }), _jsx("div", { children: booking.created_at })] }), _jsxs("div", { children: [_jsx("div", { className: "text-muted-foreground", children: ui.updated }), _jsx("div", { children: booking.updated_at })] })] }) }), _jsx(Section, { title: ui.linkedShipment, children: shipments.length ? (_jsx("div", { className: "divide-y", children: shipments.map((shipment) => (_jsxs(Link, { to: `/shipments/${shipment.id}`, className: "block py-3 first:pt-0 last:pb-0", children: [_jsx("div", { className: "font-medium", children: shipment.shipment_number }), _jsxs("div", { className: "text-sm text-muted-foreground", children: [shipment.operation_type, " \u00B7 ", shipment.status, " \u00B7 ", shipment.vessel || ui.noVessel, " / ", shipment.voyage || ui.noVoyage] })] }, shipment.id))) })) : (_jsx("div", { className: "text-sm text-muted-foreground", children: ui.noShipment })) }), _jsx(Section, { title: ui.cargo, children: cargo.length ? (_jsx("div", { className: "divide-y", children: cargo.map((item) => (_jsxs(Link, { to: `/cargo/${item.id}`, className: "block py-3 first:pt-0 last:pb-0", children: [_jsx("div", { className: "font-medium", children: item.commodity || item.description }), _jsxs("div", { className: "text-sm text-muted-foreground", children: [item.packages, " packages \u00B7 ", item.weight, " kg \u00B7 ", item.volume, " CBM \u00B7 HS ", item.hs_code || "pending"] })] }, item.id))) })) : (_jsx("div", { className: "text-sm text-muted-foreground", children: ui.noCargo })) }), _jsx(Section, { title: ui.packages, children: packages.length ? (_jsx("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-3", children: packages.map((item) => (_jsxs(Link, { to: `/packages/${item.id}`, className: "rounded border p-3", children: [_jsx("div", { className: "font-medium", children: item.package_type || "Package" }), _jsxs("div", { className: "text-sm text-muted-foreground", children: [item.quantity, " units \u00B7 ", item.weight, " kg \u00B7 ", item.volume, " CBM"] }), _jsx("div", { className: "text-xs text-muted-foreground", children: item.marks_and_numbers || ui.noMarks })] }, item.id))) })) : (_jsx("div", { className: "text-sm text-muted-foreground", children: ui.noPackages })) }), _jsx(Section, { title: ui.containers, children: containerRows.length ? (_jsx("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-3", children: containerRows.map((container) => (_jsxs(Link, { to: container.href, className: "rounded border p-3", children: [_jsx("div", { className: "font-medium", children: container.number }), _jsxs("div", { className: "text-sm text-muted-foreground", children: [container.type || ui.noType, " \u00B7 Seal ", container.seal || ui.pending, " \u00B7 ", container.status] })] }, container.href))) })) : (_jsx("div", { className: "text-sm text-muted-foreground", children: ui.noContainers })) }), _jsx(Section, { title: ui.milestones, children: milestones.length ? (_jsx("div", { className: "divide-y", children: milestones.map((milestone) => (_jsxs(Link, { to: `/milestones/${milestone.id}`, className: "block py-3 first:pt-0 last:pb-0", children: [_jsx("div", { className: "font-medium", children: milestone.name }), _jsxs("div", { className: "text-sm text-muted-foreground", children: [milestone.code || ui.noCode, " \u00B7 Due ", milestone.due_date, " \u00B7 ", milestoneLabels[milestone.status]] })] }, milestone.id))) })) : (_jsx("div", { className: "text-sm text-muted-foreground", children: ui.noMilestones })) }), _jsx(Section, { title: ui.timeline, children: sortedEvents.length ? (_jsx("div", { className: "space-y-4", children: sortedEvents.map((event) => (_jsxs(Link, { to: `/event-trackings/${event.id}`, className: "block border-l-2 border-border pl-4", children: [_jsx("div", { className: "font-medium", children: event.event_code }), _jsxs("div", { className: "text-sm text-muted-foreground", children: [shortDateTime(event.event_timestamp), " \u00B7 ", event.location || (isEs ? "Sin ubicación" : "No location"), " \u00B7 ", event.event_type] }), event.notes ? _jsx("div", { className: "text-sm text-foreground", children: event.notes }) : null] }, event.id))) })) : (_jsx("div", { className: "text-sm text-muted-foreground", children: ui.noEvents })) }), booking.notes ? (_jsx(Section, { title: ui.notes, children: _jsx("p", { className: "text-sm whitespace-pre-wrap", children: booking.notes }) })) : null] }));
}
