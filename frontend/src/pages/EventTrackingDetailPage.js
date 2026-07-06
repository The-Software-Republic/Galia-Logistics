import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import api from "@/lib/api";
import { useI18n } from "@/i18n";
export default function EventTrackingDetailPage() {
    const { id } = useParams();
    const { locale } = useI18n();
    const ui = {
        back: isEs ? "Volver al listado" : "Back to list",
        title: isEs ? "Detalles del evento" : "Event details",
        eventCode: isEs ? "Código del evento" : "Event code",
        eventType: isEs ? "Tipo de evento" : "Event type",
        timestamp: isEs ? "Fecha y hora" : "Timestamp",
        location: isEs ? "Ubicación" : "Location",
        source: isEs ? "Origen" : "Source",
        shipment: isEs ? "Expedición" : "Shipment",
        booking: isEs ? "Reserva" : "Booking",
        container: isEs ? "Contenedor" : "Container",
        milestone: isEs ? "Hito" : "Milestone",
        notes: isEs ? "Notas" : "Notes",
        noValue: "N/A",
        noNotes: isEs ? "No se han indicado notas." : "No notes provided.",
        loading: isEs ? "Cargando..." : "Loading...",
        error: isEs ? "Error al cargar el evento" : "Error loading event",
        notFound: isEs ? "Evento no encontrado." : "Event not found.",
    };
    const [event, setEvent] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    useEffect(() => {
        async function load() {
            try {
                const res = await api.get(`/event-trackings/${id}/`);
                setEvent(res.data);
            }
            catch (e) {
                setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? ui.error);
            }
            finally {
                setLoading(false);
            }
        }
        if (id) {
            void load();
        }
    }, [id]);
    if (loading)
        return _jsx("div", { className: "p-6", children: ui.loading });
    if (error)
        return _jsx("div", { className: "p-6 text-red-600", children: error });
    if (!event)
        return _jsx("div", { className: "p-6", children: ui.notFound });
    return (_jsxs("div", { className: "p-6 space-y-6", children: [_jsxs("div", { className: "flex items-center gap-4", children: [_jsxs(Link, { to: "/event-trackings", className: "text-sm text-muted-foreground hover:underline", children: ["\u2190 ", ui.back] }), _jsx("h1", { className: "text-2xl font-semibold", children: ui.title })] }), _jsxs("div", { className: "bg-background rounded-lg border p-6 space-y-6", children: [_jsxs("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-6", children: [_jsxs("div", { className: "space-y-1", children: [_jsx("div", { className: "text-xs font-semibold text-muted-foreground uppercase", children: ui.eventCode }), _jsx("div", { className: "text-lg", children: event.event_code })] }), _jsxs("div", { className: "space-y-1", children: [_jsx("div", { className: "text-xs font-semibold text-muted-foreground uppercase", children: ui.eventType }), _jsx("div", { className: "capitalize", children: event.event_type })] }), _jsxs("div", { className: "space-y-1", children: [_jsx("div", { className: "text-xs font-semibold text-muted-foreground uppercase", children: ui.timestamp }), _jsx("div", { children: new Date(event.event_timestamp).toLocaleString() })] }), _jsxs("div", { className: "space-y-1", children: [_jsx("div", { className: "text-xs font-semibold text-muted-foreground uppercase", children: ui.location }), _jsx("div", { children: event.location || ui.noValue })] }), _jsxs("div", { className: "space-y-1", children: [_jsx("div", { className: "text-xs font-semibold text-muted-foreground uppercase", children: ui.source }), _jsx("div", { children: event.source })] }), _jsxs("div", { className: "space-y-1", children: [_jsx("div", { className: "text-xs font-semibold text-muted-foreground uppercase", children: ui.shipment }), event.shipment_number ? (_jsx(Link, { to: `/shipments/${event.shipment}`, className: "text-blue-600 hover:underline", children: event.shipment_number })) : (ui.noValue)] }), _jsxs("div", { className: "space-y-1", children: [_jsx("div", { className: "text-xs font-semibold text-muted-foreground uppercase", children: ui.booking }), event.booking_number ? (_jsx(Link, { to: `/bookings/${event.booking}`, className: "text-blue-600 hover:underline", children: event.booking_number })) : (ui.noValue)] }), _jsxs("div", { className: "space-y-1", children: [_jsx("div", { className: "text-xs font-semibold text-muted-foreground uppercase", children: ui.container }), event.container_number ? (_jsx(Link, { to: `/containers/${event.container}`, className: "text-blue-600 hover:underline", children: event.container_number })) : (ui.noValue)] }), _jsxs("div", { className: "space-y-1", children: [_jsx("div", { className: "text-xs font-semibold text-muted-foreground uppercase", children: ui.milestone }), event.milestone_name ? (_jsx("div", { className: "text-sm", children: event.milestone_name })) : (ui.noValue)] })] }), _jsxs("div", { className: "space-y-1", children: [_jsx("div", { className: "text-xs font-semibold text-muted-foreground uppercase", children: ui.notes }), _jsx("div", { className: "whitespace-pre-wrap text-sm text-foreground", children: event.notes || ui.noNotes })] })] })] }));
}
