import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "@/lib/api";
import { useI18n } from "@/i18n/I18nProvider";
import { TransportOperationCard } from "@/components/TransportOperationCard";
function unwrap(data) {
    return Array.isArray(data) ? data : data.results;
}
function moneyDate(value, fallback = "Pending") {
    return value || fallback;
}
function shortDateTime(value) {
    return new Date(value).toLocaleString();
}
function Section({ title, children, }) {
    return (_jsxs("section", { className: "rounded-lg border bg-background p-4 space-y-3", children: [_jsx("h2", { className: "font-medium", children: title }), children] }));
}
const actionLinkClass = "rounded-md border px-3 py-2 text-sm hover:bg-muted";
export default function ShipmentDetailPage() {
    const { id } = useParams();
    const [shipment, setShipment] = useState(null);
    const { locale } = useI18n();
    const [bookings, setBookings] = useState([]);
    const [containers, setContainers] = useState([]);
    const [shipmentContainers, setShipmentContainers] = useState([]);
    const [bills, setBills] = useState([]);
    const [cargo, setCargo] = useState([]);
    const [packages, setPackages] = useState([]);
    const [milestones, setMilestones] = useState([]);
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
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
    const releaseLabels = isEs
        ? {
            draft: "Borrador",
            original_pending: "Original pendiente",
            original_released: "Original liberado",
            surrendered: "Entregado",
            telex_released: "Liberado por telex",
            sea_waybill: "Sea waybill",
            cancelled: "Cancelado",
        }
        : {
            draft: "Draft",
            original_pending: "Original pending",
            original_released: "Original released",
            surrendered: "Surrendered",
            telex_released: "Telex released",
            sea_waybill: "Sea waybill",
            cancelled: "Cancelled",
        };
    const ui = {
        loading: isEs ? "Cargando shipment..." : "Loading shipment...",
        back: isEs ? "Volver a expediciones" : "Back to shipments",
        notFound: isEs ? "Shipment no encontrado." : "Shipment not found.",
        noCustomer: isEs ? "Sin cliente" : "No customer",
        noRoute: isEs ? "Sin ruta" : "No route",
        status: isEs ? "Estado" : "Status",
        operation: isEs ? "Operación" : "Operation",
        bookings: "Bookings",
        containers: isEs ? "Contenedores" : "Containers",
        cargoPackages: isEs ? "Paquetes de cargo" : "Cargo packages",
        packages: "Packages",
        summary: isEs ? "Resumen de la expedición" : "Shipment summary",
        customer: isEs ? "Cliente" : "Customer",
        route: isEs ? "Ruta" : "Route",
        vesselVoyage: isEs ? "Buque / viaje" : "Vessel / voyage",
        closing: isEs ? "Cierre" : "Closing",
        etd: "ETD",
        eta: "ETA",
        created: isEs ? "Creado" : "Created",
        updated: isEs ? "Actualizado" : "Updated",
        linkedBooking: isEs ? "Booking vinculado" : "Linked booking",
        noBooking: isEs ? "Sin booking vinculado." : "No booking linked.",
        noContainers: isEs ? "Sin contenedores vinculados." : "No containers linked.",
        noBills: isEs ? "Sin BL vinculados." : "No bills of lading linked.",
        noCargo: isEs ? "Sin cargo vinculado." : "No cargo linked.",
        noPackages: isEs ? "Sin paquetes vinculados." : "No packages linked.",
        noMilestones: isEs ? "Sin milestones vinculados." : "No milestones linked.",
        noEvents: isEs ? "Sin eventos de tracking vinculados." : "No tracking events linked.",
        notes: isEs ? "Notas" : "Notes",
        bills: "Bills of lading",
        milestones: "Milestones",
        timeline: isEs ? "Timeline de eventos" : "Event tracking timeline",
        noType: isEs ? "Sin tipo" : "No type",
        pending: isEs ? "pendiente" : "pending",
        viewTimeline: isEs ? "Ver timeline" : "View timeline",
        viewBooking: isEs ? "Ver booking" : "View booking",
        viewBl: isEs ? "Ver BL" : "View BL",
        party: "Party",
    };
    async function load() {
        if (!id)
            return;
        setLoading(true);
        setError(null);
        try {
            const [shipmentRes, bookingsRes, containersRes, shipmentContainersRes, billsRes, cargoRes, packagesRes, milestonesRes, eventsRes,] = await Promise.all([
                api.get(`/shipments/${id}/`),
                api.get("/bookings/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] })),
                api.get("/containers/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] })),
                api.get("/shipment-containers/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] })),
                api.get("/bills-of-lading/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] })),
                api.get("/cargo/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] })),
                api.get("/packages/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] })),
                api.get("/milestones/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] })),
                api.get("/event-trackings/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] })),
            ]);
            const nextShipment = shipmentRes.data;
            const shipmentBookings = unwrap(bookingsRes.data).filter((booking) => nextShipment.bookings.includes(booking.id));
            const directContainers = unwrap(containersRes.data).filter((container) => container.shipment === id);
            const assignments = unwrap(shipmentContainersRes.data).filter((assignment) => assignment.shipment === id);
            const shipmentBills = unwrap(billsRes.data).filter((bill) => bill.shipment === id);
            const shipmentCargo = unwrap(cargoRes.data).filter((item) => item.shipment === id);
            const cargoIds = new Set(shipmentCargo.map((item) => item.id));
            setShipment(nextShipment);
            setBookings(shipmentBookings);
            setContainers(directContainers);
            setShipmentContainers(assignments);
            setBills(shipmentBills);
            setCargo(shipmentCargo);
            setPackages(unwrap(packagesRes.data).filter((item) => cargoIds.has(item.cargo)));
            setMilestones(unwrap(milestonesRes.data).filter((milestone) => milestone.shipment === id));
            setEvents(unwrap(eventsRes.data).filter((event) => event.shipment === id));
        }
        catch (e) {
            setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error loading shipment");
        }
        finally {
            setLoading(false);
        }
    }
    useEffect(() => {
        void load();
    }, [id]);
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
            number: assignment.container_number || (isEs ? "Contenedor asignado" : "Assigned container"),
            type: assignment.container_type || assignment.role,
            seal: assignment.seal_number,
            status: assignment.status,
            href: `/shipment-containers/${assignment.id}`,
        }));
        return [...direct, ...assigned];
    }, [containers, shipmentContainers]);
    const sortedEvents = useMemo(() => [...events].sort((a, b) => new Date(b.event_timestamp).getTime() - new Date(a.event_timestamp).getTime()), [events]);
    if (loading && !shipment) {
        return _jsx("div", { className: "p-6 text-sm text-muted-foreground", children: ui.loading });
    }
    if (error) {
        return (_jsxs("div", { className: "p-6 space-y-3", children: [_jsx(Link, { className: "text-sm underline", to: "/shipments", children: ui.back }), _jsx("div", { className: "text-sm text-red-600", children: error })] }));
    }
    if (!shipment) {
        return (_jsxs("div", { className: "p-6 space-y-3", children: [_jsx(Link, { className: "text-sm underline", to: "/shipments", children: ui.back }), _jsx("div", { className: "text-sm text-muted-foreground", children: ui.notFound })] }));
    }
    return (_jsxs("div", { className: "p-6 space-y-6", children: [_jsxs("div", { className: "flex flex-col gap-3 md:flex-row md:items-start md:justify-between", children: [_jsxs("div", { children: [_jsx(Link, { className: "text-sm underline", to: "/shipments", children: ui.back }), _jsx("h1", { className: "mt-2 text-2xl font-semibold", children: shipment.shipment_number }), _jsxs("p", { className: "text-sm text-muted-foreground", children: [shipment.customer_party_name || ui.noCustomer, " \u00B7 ", shipment.route_label || ui.noRoute] }), _jsxs("div", { className: "mt-3 flex flex-wrap gap-2", children: [_jsx(Link, { className: actionLinkClass, to: `/shipments/${shipment.id}/timeline`, children: ui.viewTimeline }), shipment.customer_party ? _jsx(Link, { className: actionLinkClass, to: `/parties?search=${encodeURIComponent(shipment.customer_party_name || shipment.customer_party)}`, children: ui.party }) : null, shipment.bookings[0] ? _jsx(Link, { className: actionLinkClass, to: `/bookings/${shipment.bookings[0]}`, children: ui.viewBooking }) : null, _jsx(Link, { className: actionLinkClass, to: `/cargo?search=${encodeURIComponent(shipment.shipment_number)}`, children: ui.cargoPackages }), _jsx(Link, { className: actionLinkClass, to: `/containers?search=${encodeURIComponent(shipment.shipment_number)}`, children: ui.containers }), _jsx(Link, { className: actionLinkClass, to: `/bills-of-lading?search=${encodeURIComponent(shipment.shipment_number)}`, children: ui.viewBl })] })] }), _jsxs("div", { className: "rounded-lg border bg-background p-4 min-w-56", children: [_jsx("div", { className: "text-sm text-muted-foreground", children: ui.status }), _jsx("div", { className: "text-2xl font-semibold", children: statusLabels[shipment.status] })] })] }), _jsxs("div", { className: "grid grid-cols-1 md:grid-cols-4 gap-3", children: [_jsxs("div", { className: "rounded-lg border bg-background p-4", children: [_jsx("div", { className: "text-sm text-muted-foreground", children: ui.operation }), _jsx("div", { className: "text-lg font-medium", children: shipment.operation_type })] }), _jsxs("div", { className: "rounded-lg border bg-background p-4", children: [_jsx("div", { className: "text-sm text-muted-foreground", children: ui.bookings }), _jsx("div", { className: "text-lg font-medium", children: bookings.length })] }), _jsxs("div", { className: "rounded-lg border bg-background p-4", children: [_jsx("div", { className: "text-sm text-muted-foreground", children: ui.containers }), _jsx("div", { className: "text-lg font-medium", children: containerRows.length })] }), _jsxs("div", { className: "rounded-lg border bg-background p-4", children: [_jsx("div", { className: "text-sm text-muted-foreground", children: ui.cargoPackages }), _jsx("div", { className: "text-lg font-medium", children: packages.reduce((sum, item) => sum + (item.quantity || 0), 0) })] })] }), _jsx(TransportOperationCard, { resource: "shipments", id: shipment.id, value: shipment, onUpdated: (next) => setShipment(next) }), _jsx(Section, { title: ui.summary, children: _jsxs("div", { className: "grid grid-cols-1 md:grid-cols-4 gap-3 text-sm", children: [_jsxs("div", { children: [_jsx("div", { className: "text-muted-foreground", children: ui.customer }), _jsx("div", { children: shipment.customer_party_name || ui.noCustomer })] }), _jsxs("div", { children: [_jsx("div", { className: "text-muted-foreground", children: ui.route }), _jsx("div", { children: shipment.route_label || ui.noRoute })] }), _jsxs("div", { children: [_jsx("div", { className: "text-muted-foreground", children: ui.vesselVoyage }), _jsxs("div", { children: [shipment.vessel || ui.pending, " / ", shipment.voyage || ui.pending] })] }), _jsxs("div", { children: [_jsx("div", { className: "text-muted-foreground", children: ui.closing }), _jsx("div", { children: moneyDate(shipment.closing_date, ui.pending) })] }), _jsxs("div", { children: [_jsx("div", { className: "text-muted-foreground", children: ui.etd }), _jsx("div", { children: moneyDate(shipment.etd, ui.pending) })] }), _jsxs("div", { children: [_jsx("div", { className: "text-muted-foreground", children: ui.eta }), _jsx("div", { children: moneyDate(shipment.eta, ui.pending) })] }), _jsxs("div", { children: [_jsx("div", { className: "text-muted-foreground", children: ui.updated }), _jsx("div", { children: shipment.updated_at })] }), _jsxs("div", { children: [_jsx("div", { className: "text-muted-foreground", children: ui.created }), _jsx("div", { children: shipment.created_at })] })] }) }), _jsx(Section, { title: ui.linkedBooking, children: bookings.length ? (_jsx("div", { className: "divide-y", children: bookings.map((booking) => (_jsxs(Link, { to: `/bookings/${booking.id}`, className: "block py-3 first:pt-0 last:pb-0", children: [_jsx("div", { className: "font-medium", children: booking.booking_number }), _jsxs("div", { className: "text-sm text-muted-foreground", children: [booking.customer_party_name || ui.noCustomer, " \u00B7 ", booking.route_label || ui.noRoute, " \u00B7 ", booking.status] })] }, booking.id))) })) : (_jsx("div", { className: "text-sm text-muted-foreground", children: ui.noBooking })) }), _jsx(Section, { title: ui.containers, children: containerRows.length ? (_jsx("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-3", children: containerRows.map((container) => (_jsxs(Link, { to: container.href, className: "rounded border p-3", children: [_jsx("div", { className: "font-medium", children: container.number }), _jsxs("div", { className: "text-sm text-muted-foreground", children: [container.type || ui.noType, " \u00B7 Seal ", container.seal || ui.pending, " \u00B7 ", container.status] })] }, container.href))) })) : (_jsx("div", { className: "text-sm text-muted-foreground", children: ui.noContainers })) }), _jsx(Section, { title: ui.bills, children: bills.length ? (_jsx("div", { className: "divide-y", children: bills.map((bill) => (_jsxs(Link, { to: `/bills-of-lading/${bill.id}`, className: "block py-3 first:pt-0 last:pb-0", children: [_jsx("div", { className: "font-medium", children: bill.bl_number }), _jsxs("div", { className: "text-sm text-muted-foreground", children: [bill.bl_type, " \u00B7 ", releaseLabels[bill.release_status], " \u00B7 ", bill.customer_party_name || ui.noCustomer] })] }, bill.id))) })) : (_jsx("div", { className: "text-sm text-muted-foreground", children: ui.noBills })) }), _jsx(Section, { title: ui.cargoPackages, children: cargo.length ? (_jsx("div", { className: "divide-y", children: cargo.map((item) => (_jsxs(Link, { to: `/cargo/${item.id}`, className: "block py-3 first:pt-0 last:pb-0", children: [_jsx("div", { className: "font-medium", children: item.commodity || item.description }), _jsxs("div", { className: "text-sm text-muted-foreground", children: [item.packages, " packages \u00B7 ", item.weight, " kg \u00B7 ", item.volume, " CBM \u00B7 HS ", item.hs_code || ui.pending] })] }, item.id))) })) : (_jsx("div", { className: "text-sm text-muted-foreground", children: ui.noCargo })) }), _jsx(Section, { title: ui.packages, children: packages.length ? (_jsx("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-3", children: packages.map((item) => (_jsxs(Link, { to: `/packages/${item.id}`, className: "rounded border p-3", children: [_jsx("div", { className: "font-medium", children: item.package_type || (isEs ? "Paquete" : "Package") }), _jsxs("div", { className: "text-sm text-muted-foreground", children: [item.quantity, " units \u00B7 ", item.weight, " kg \u00B7 ", item.volume, " CBM"] }), _jsx("div", { className: "text-xs text-muted-foreground", children: item.marks_and_numbers || (isEs ? "Sin marcas" : "No marks") })] }, item.id))) })) : (_jsx("div", { className: "text-sm text-muted-foreground", children: ui.noPackages })) }), _jsx(Section, { title: ui.milestones, children: milestones.length ? (_jsx("div", { className: "divide-y", children: milestones.map((milestone) => (_jsxs(Link, { to: `/milestones/${milestone.id}`, className: "block py-3 first:pt-0 last:pb-0", children: [_jsx("div", { className: "font-medium", children: milestone.name }), _jsxs("div", { className: "text-sm text-muted-foreground", children: [milestone.code || (isEs ? "Sin código" : "No code"), " \u00B7 ", isEs ? "Vence" : "Due", " ", milestone.due_date, " \u00B7 ", milestoneLabels[milestone.status]] })] }, milestone.id))) })) : (_jsx("div", { className: "text-sm text-muted-foreground", children: ui.noMilestones })) }), _jsx(Section, { title: ui.timeline, children: sortedEvents.length ? (_jsx("div", { className: "space-y-4", children: sortedEvents.map((event) => (_jsxs(Link, { to: `/event-trackings/${event.id}`, className: "block border-l-2 border-border pl-4", children: [_jsx("div", { className: "font-medium", children: event.event_code }), _jsxs("div", { className: "text-sm text-muted-foreground", children: [shortDateTime(event.event_timestamp), " \u00B7 ", event.location || (isEs ? "Sin ubicación" : "No location"), " \u00B7 ", event.event_type] }), event.notes ? _jsx("div", { className: "text-sm text-foreground", children: event.notes }) : null] }, event.id))) })) : (_jsx("div", { className: "text-sm text-muted-foreground", children: ui.noEvents })) }), shipment.notes ? (_jsx(Section, { title: ui.notes, children: _jsx("p", { className: "text-sm whitespace-pre-wrap", children: shipment.notes }) })) : null] }));
}
