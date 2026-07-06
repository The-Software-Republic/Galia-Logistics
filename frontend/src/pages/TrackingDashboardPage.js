import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api from "@/lib/api";
import { useI18n } from "@/i18n";
const shipmentStatusLabels = {
    draft: "Draft",
    planned: "Planned",
    booked: "Booked",
    in_transit: "In transit",
    arrived: "Arrived",
    completed: "Completed",
    cancelled: "Cancelled",
};
const milestoneStatusLabels = {
    PENDING: "Pending",
    COMPLETED: "Completed",
    DELAYED: "Delayed",
};
function unwrap(data) {
    return Array.isArray(data) ? data : data.results;
}
function dateValue(value) {
    if (!value)
        return 0;
    const time = new Date(value).getTime();
    return Number.isNaN(time) ? 0 : time;
}
function formatDate(value) {
    return value ? new Date(value).toLocaleDateString() : "—";
}
function formatDateTime(value) {
    return new Date(value).toLocaleString();
}
function CounterCard({ label, value }) {
    return (_jsxs("div", { className: "rounded-lg border bg-background p-4", children: [_jsx("div", { className: "text-sm text-muted-foreground", children: label }), _jsx("div", { className: "text-2xl font-semibold", children: value })] }));
}
export default function TrackingDashboardPage() {
    const { locale } = useI18n();
    const ui = {
        title: isEs ? "Panel de tracking" : "Tracking dashboard",
        subtitle: isEs ? "Estado de shipments, hitos retrasados y eventos operativos recientes." : "Shipment status, delayed milestones and recent operational events.",
        reload: isEs ? "Recargar" : "Refresh",
        shipments: "Shipments",
        activeShipments: isEs ? "Shipments activos" : "Active shipments",
        inTransit: isEs ? "En tránsito" : "In transit",
        exceptions: isEs ? "Excepciones" : "Exceptions",
        recentShipments: isEs ? "Shipments recientes" : "Recent shipments",
        delayedMilestones: isEs ? "Hitos retrasados" : "Delayed milestones",
        recentEvents: isEs ? "Eventos recientes" : "Recent events",
        noShipments: isEs ? "No se encontraron shipments." : "No shipments found.",
        noMilestones: isEs ? "No hay hitos retrasados." : "No delayed milestones.",
        noEvents: isEs ? "No hay eventos de tracking." : "No tracking events.",
        noCustomer: isEs ? "Sin cliente" : "No customer",
        noRoute: isEs ? "Sin ruta" : "Route missing",
        noLocation: isEs ? "Sin ubicación" : "No location",
        noShipment: isEs ? "Sin shipment" : "Shipment not linked",
        noSource: isEs ? "Sin origen" : "No source",
        due: isEs ? "Vence" : "Due",
        shipment: "Shipment",
        detail: isEs ? "Detalle" : "Detail",
        timeline: isEs ? "Cronología" : "Timeline",
    };
    const [shipments, setShipments] = useState([]);
    const [milestones, setMilestones] = useState([]);
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    async function load() {
        setLoading(true);
        setError(null);
        try {
            const [shipmentsRes, milestonesRes, eventsRes] = await Promise.all([
                api.get("/shipments/", { params: { page_size: 10000 } }).catch(() => ({ data: [] })), api.get("/milestones/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] })), api.get("/event-trackings/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] })),
            ]);
            setShipments(unwrap(shipmentsRes.data));
            setMilestones(unwrap(milestonesRes.data));
            setEvents(unwrap(eventsRes.data));
        }
        catch (e) {
            setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? ("Error cargando el panel de tracking"));
        }
        finally {
            setLoading(false);
        }
    }
    useEffect(() => {
        void load();
    }, []);
    const recentShipments = useMemo(() => [...shipments].sort((a, b) => dateValue(b.updated_at || b.created_at) - dateValue(a.updated_at || a.created_at)).slice(0, 8), [shipments]);
    const delayedMilestones = useMemo(() => milestones
        .filter((milestone) => milestone.status === "DELAYED")
        .sort((a, b) => dateValue(a.actual_date || a.planned_date || a.due_date) - dateValue(b.actual_date || b.planned_date || b.due_date))
        .slice(0, 8), [milestones]);
    const recentEvents = useMemo(() => [...events].sort((a, b) => dateValue(b.event_timestamp) - dateValue(a.event_timestamp)).slice(0, 8), [events]);
    const activeShipments = useMemo(() => shipments.filter((shipment) => !["completed", "cancelled"].includes(shipment.status)).length, [shipments]);
    const inTransitShipments = useMemo(() => shipments.filter((shipment) => shipment.status === "in_transit").length, [shipments]);
    const exceptionEvents = useMemo(() => events.filter((event) => event.event_type === "exception").length, [events]);
    const shipmentById = useMemo(() => new Map(shipments.map((shipment) => [shipment.id, shipment])), [shipments]);
    return (_jsxs("div", { className: "p-6 space-y-6", children: [_jsxs("div", { className: "flex flex-col gap-3 md:flex-row md:items-end md:justify-between", children: [_jsxs("div", { children: [_jsx("h1", { className: "text-2xl font-semibold", children: ui.title }), _jsx("p", { className: "text-sm text-muted-foreground", children: ui.subtitle })] }), _jsx("button", { className: "px-4 py-2 rounded border disabled:opacity-50", onClick: () => void load(), disabled: loading, children: ui.reload })] }), error ? _jsx("div", { className: "text-sm text-red-600", children: error }) : null, _jsxs("div", { className: "grid grid-cols-1 gap-3 md:grid-cols-4", children: [_jsx(CounterCard, { label: ui.shipments, value: shipments.length }), _jsx(CounterCard, { label: ui.activeShipments, value: activeShipments }), _jsx(CounterCard, { label: ui.inTransit, value: inTransitShipments }), _jsx(CounterCard, { label: ui.exceptions, value: exceptionEvents })] }), _jsxs("div", { className: "grid grid-cols-1 gap-6 xl:grid-cols-3", children: [_jsxs("section", { className: "rounded-lg border bg-background", children: [_jsxs("div", { className: "border-b p-4", children: [_jsx("h2", { className: "font-medium", children: ui.recentShipments }), _jsx("p", { className: "text-sm text-muted-foreground", children: isEs ? "Últimos expedientes operativos por fecha de actualización." : "Latest operational files by update date." })] }), _jsxs("div", { className: "divide-y", children: [recentShipments.map((shipment) => (_jsxs("div", { className: "p-4 space-y-2", children: [_jsxs("div", { children: [_jsx(Link, { className: "font-medium hover:underline", to: `/shipments/${shipment.id}`, children: shipment.shipment_number }), _jsxs("div", { className: "text-sm text-muted-foreground", children: [shipment.customer_party_name || ui.noCustomer, " \u00B7 ", shipment.route_label || ui.noRoute] }), _jsxs("div", { className: "text-xs text-muted-foreground", children: [shipment.operation_type, " \u00B7 ", shipmentStatusLabels[shipment.status], " \u00B7 ETA ", formatDate(shipment.eta)] })] }), _jsxs("div", { className: "flex gap-2", children: [_jsx(Link, { className: "rounded border px-3 py-1.5 text-sm", to: `/shipments/${shipment.id}`, children: ui.detail }), _jsx(Link, { className: "rounded border px-3 py-1.5 text-sm", to: `/shipments/${shipment.id}/timeline`, children: ui.timeline })] })] }, shipment.id))), recentShipments.length === 0 && !loading ? _jsx("div", { className: "p-4 text-sm text-muted-foreground", children: ui.noShipments }) : null] })] }), _jsxs("section", { className: "rounded-lg border bg-background", children: [_jsxs("div", { className: "border-b p-4", children: [_jsx("h2", { className: "font-medium", children: ui.delayedMilestones }), _jsx("p", { className: "text-sm text-muted-foreground", children: isEs ? "Hitos de shipment marcados como retrasados." : "Shipment milestones marked delayed." })] }), _jsxs("div", { className: "divide-y", children: [delayedMilestones.map((milestone) => {
                                        const shipment = milestone.shipment ? shipmentById.get(milestone.shipment) : null;
                                        return (_jsxs("div", { className: "p-4 space-y-2", children: [_jsx(Link, { className: "font-medium hover:underline", to: `/milestones/${milestone.id}`, children: milestone.code ? `${milestone.code} - ${milestone.name}` : milestone.name }), _jsxs("div", { className: "text-sm text-muted-foreground", children: [milestoneStatusLabels[milestone.status], " \u00B7 ", ui.due, " ", formatDate(milestone.due_date), " \u00B7 ", milestone.location || ui.noLocation] }), _jsx("div", { className: "text-xs text-muted-foreground", children: shipment ? `${ui.shipment} ${shipment.shipment_number}` : (isEs ? "Sin shipment" : "Shipment not linked") }), shipment ? (_jsxs("div", { className: "flex gap-2", children: [_jsx(Link, { className: "rounded border px-3 py-1.5 text-sm", to: `/shipments/${shipment.id}`, children: ui.shipment }), _jsx(Link, { className: "rounded border px-3 py-1.5 text-sm", to: `/shipments/${shipment.id}/timeline`, children: ui.timeline })] })) : null] }, milestone.id));
                                    }), delayedMilestones.length === 0 && !loading ? _jsx("div", { className: "p-4 text-sm text-muted-foreground", children: ui.noMilestones }) : null] })] }), _jsxs("section", { className: "rounded-lg border bg-background", children: [_jsxs("div", { className: "border-b p-4", children: [_jsx("h2", { className: "font-medium", children: ui.recentEvents }), _jsx("p", { className: "text-sm text-muted-foreground", children: isEs ? "Últimos eventos de tracking de shipments." : "Latest shipment tracking events." })] }), _jsxs("div", { className: "divide-y", children: [recentEvents.map((event) => (_jsxs("div", { className: "p-4 space-y-2", children: [_jsx(Link, { className: "font-medium hover:underline", to: `/event-trackings/${event.id}`, children: event.event_code }), _jsxs("div", { className: "text-sm text-muted-foreground", children: [formatDateTime(event.event_timestamp), " \u00B7 ", event.location || ui.noLocation] }), _jsxs("div", { className: "text-xs text-muted-foreground", children: [event.event_type, " \u00B7 ", event.source || ui.noSource, " \u00B7 ", event.shipment_number || ui.noShipment] }), _jsxs("div", { className: "flex gap-2", children: [_jsx(Link, { className: "rounded border px-3 py-1.5 text-sm", to: `/event-trackings/${event.id}`, children: isEs ? "Evento" : "Event" }), _jsx(Link, { className: "rounded border px-3 py-1.5 text-sm", to: `/shipments/${event.shipment}/timeline`, children: ui.timeline })] })] }, event.id))), recentEvents.length === 0 && !loading ? _jsx("div", { className: "p-4 text-sm text-muted-foreground", children: ui.noEvents }) : null] })] })] })] }));
}
