import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "@/lib/api";
import { useI18n } from "@/i18n";
import { PlantillaListaGen } from "@/components/PlantillaListaGen";
import { Clock } from "lucide-react";
function unwrap(data) {
    return Array.isArray(data) ? data : data.results;
}
function shortDate(value) {
    return new Date(value).toLocaleDateString();
}
function shortDateTime(value) {
    return new Date(value).toLocaleString();
}
function dateValue(value) {
    const time = new Date(value).getTime();
    return Number.isNaN(time) ? 0 : time;
}
function Badge({ kind }) {
    const labels = {
        planned: "Planned",
        actual: "Actual",
        event: "Event",
    };
    const classes = {
        planned: "border-blue-200 bg-blue-50 text-blue-700",
        actual: "border-green-200 bg-green-50 text-green-700",
        event: "border-border bg-muted/40 text-foreground",
    };
    return (_jsx("span", { className: `inline-flex rounded border px-2 py-0.5 text-xs font-medium ${classes[kind]}`, children: labels[kind] }));
}
export default function ShipmentTimelinePage() {
    const { id } = useParams();
    const { locale } = useI18n();
    const [shipment, setShipment] = useState(null);
    const [milestones, setMilestones] = useState([]);
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const ui = {
        loading: isEs ? "Cargondo timeline del shipment..." : "Cargando shipment timeline...",
        backToShipments: "Volver a shipments",
        backToShipment: isEs ? "Volver al shipment" : "Volver a shipment",
        notFound: isEs ? "Shipment no encontrado." : "Shipment not found.",
        noCustomer: isEs ? "Sin cliente" : "No customer",
        noRoute: "Sin ruta",
        status: isEs ? "Estado" : "Status",
        milestones: "Milestones",
        events: isEs ? "Eventos" : "Events",
        timeline: isEs ? "Timeline del Shipment" : "Shipment Timeline",
        noMilestones: isEs ? "No hay milestones vinculados." : "No milestones linked.",
        noTracking: isEs ? "No hay eventos de tracking vinculados." : "No tracking events linked.",
        orderedMilestones: isEs ? "Ordenados por fecha prevista y real." : "Ordered by planned and actual dates.",
        orderedEvents: isEs ? "Ordenados por timestamp de evento." : "Ordered by event timestamp.",
        timelineItems: isEs ? "elementos de timeline" : "timeline items",
        routeLabel: isEs ? "Ruta" : "Route",
        locationLabel: isEs ? "Ubicación" : "Location",
    };
    const statusLabels = isEs
        ? {
            draft: "Borrador",
            planned: "Planificado",
            booked: "Reservado",
            in_transit: "En tránsito",
            arrived: "Llegado",
            completed: "Completado",
            cancelled: "Cancelado",
        }
        : {
            draft: "Draft",
            planned: "Planned",
            booked: "Booked",
            in_transit: "In transit",
            arrived: "Arrived",
            completed: "Completed",
            cancelled: "Cancelled",
        };
    const milestoneLabels = isEs
        ? { PENDING: "Pendiente", COMPLETED: "Completado", DELAYED: "Atrasado" }
        : { PENDING: "Pending", COMPLETED: "Completed", DELAYED: "Delayed" };
    async function load() {
        if (!id)
            return;
        setLoading(true);
        setError(null);
        try {
            const [shipmentRes, milestonesRes, eventsRes] = await Promise.all([
                api.get(`/shipments/${id}/`),
                api.get("/milestones/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] })),
                api.get("/event-trackings/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] })),
            ]);
            setShipment(shipmentRes.data);
            setMilestones(unwrap(milestonesRes.data).filter((milestone) => milestone.shipment === id));
            setEvents(unwrap(eventsRes.data).filter((event) => event.shipment === id));
        }
        catch (e) {
            setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error loading shipment timeline");
        }
        finally {
            setLoading(false);
        }
    }
    useEffect(() => {
        void load();
    }, [id]);
    const milestoneRows = useMemo(() => milestones
        .flatMap((milestone) => {
        const rows = [];
        if (milestone.planned_date || milestone.due_date) {
            const plannedDate = milestone.planned_date || milestone.due_date;
            rows.push({
                id: `${milestone.id}-planned`,
                kind: "planned",
                label: milestone.name,
                date: shortDate(plannedDate),
                dateValue: dateValue(plannedDate),
                href: `/milestones/${milestone.id}`,
                meta: `${milestone.code || (isEs ? "Sin código" : "No code")} · ${milestoneLabels[milestone.status]}`,
                location: milestone.location || ui.locationLabel,
                notes: milestone.notes,
            });
        }
        if (milestone.actual_date) {
            rows.push({
                id: `${milestone.id}-actual`,
                kind: "actual",
                label: milestone.name,
                date: shortDate(milestone.actual_date),
                dateValue: dateValue(milestone.actual_date),
                href: `/milestones/${milestone.id}`,
                meta: `${milestone.code || (isEs ? "Sin código" : "No code")} · ${isEs ? "Completado/registrado" : "Completed/recorded"}`,
                location: milestone.location || ui.locationLabel,
                notes: milestone.notes,
            });
        }
        return rows;
    })
        .sort((a, b) => a.dateValue - b.dateValue), [milestones]);
    const eventRows = useMemo(() => events
        .map((event) => ({
        id: event.id,
        kind: "event",
        label: event.event_code,
        date: shortDateTime(event.event_timestamp),
        dateValue: dateValue(event.event_timestamp),
        href: `/event-trackings/${event.id}`,
        meta: `${event.event_type} · ${event.source || (isEs ? "Sin origen" : "No source")}`,
        location: event.location || ui.locationLabel,
        notes: event.notes,
    }))
        .sort((a, b) => a.dateValue - b.dateValue), [events]);
    if (loading && !shipment) {
        return _jsx("div", { className: "p-6 text-sm text-muted-foreground", children: ui.loading });
    }
    if (error) {
        return (_jsxs("div", { className: "p-6 space-y-3", children: [_jsx(Link, { className: "text-sm underline", to: "/shipments", children: ui.backToShipments }), _jsx("div", { className: "text-sm text-red-600", children: error })] }));
    }
    if (!shipment) {
        return (_jsxs("div", { className: "p-6 space-y-3", children: [_jsx(Link, { className: "text-sm underline", to: "/shipments", children: ui.backToShipments }), _jsx("div", { className: "text-sm text-muted-foreground", children: ui.notFound })] }));
    }
    // Combined rows sorted by date
    const allRows = [...milestoneRows, ...eventRows].sort((a, b) => a.dateValue - b.dateValue);
    // Define columns
    const columns = [
        {
            key: "kind",
            label: "Type",
            width: 100,
            sortable: true,
            render: (_, item) => _jsx(Badge, { kind: item.kind })
        },
        {
            key: "label",
            label: "Event",
            sortable: true,
            render: (value, item) => (_jsx(Link, { to: item.href, className: "text-primary hover:underline font-medium", children: value }))
        },
        {
            key: "date",
            label: "Date & Time",
            width: 180,
            sortable: true,
            render: (value) => _jsx("span", { className: "text-sm", children: shortDateTime(value) })
        },
        {
            key: "location",
            label: "Location",
            width: 150,
            sortable: true,
        },
        {
            key: "meta",
            label: "Details",
            width: 150,
            sortable: false,
        },
        {
            key: "notes",
            label: "Notes",
            sortable: false,
            render: (value) => value ? _jsx("span", { className: "text-sm", children: value }) : _jsx("span", { className: "text-muted-foreground", children: "\u2014" })
        }
    ];
    return (_jsxs("div", { className: "p-6 space-y-6", children: [_jsxs("div", { className: "flex flex-col gap-3 md:flex-row md:items-start md:justify-between", children: [_jsxs("div", { children: [_jsx(Link, { className: "text-sm underline", to: `/shipments/${shipment.id}`, children: ui.backToShipment }), _jsx("h1", { className: "mt-2 text-2xl font-semibold", children: shipment.shipment_number }), _jsxs("p", { className: "text-sm text-muted-foreground", children: [shipment.customer_party_name || ui.noCustomer, " \u00B7 ", shipment.route_label || ui.noRoute] })] }), _jsxs("div", { className: "rounded-lg border bg-background p-4 min-w-56", children: [_jsx("div", { className: "text-sm text-muted-foreground", children: ui.status }), _jsx("div", { className: "text-2xl font-semibold", children: statusLabels[shipment.status] })] })] }), _jsx(PlantillaListaGen, { items: allRows, columns: columns, title: ui.timeline, description: `${milestoneRows.length} milestones · ${eventRows.length} events`, icon: _jsx(Clock, { className: "w-5 h-5" }), getItemId: (item) => item.id, pageSize: 50, labels: {
                    search: "Search timeline...",
                    noResults: "No timeline events found.",
                } })] }));
}
