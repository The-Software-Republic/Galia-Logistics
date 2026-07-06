import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import api from "@/lib/api";
import type { EventTracking } from "@/lib/types";
import { useI18n } from "@/i18n";
import { useCatalog } from "@/i18n/hooks";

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
  const [event, setEvent] = useState<EventTracking | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const res = await api.get<EventTracking>(`/event-trackings/${id}/`);
        setEvent(res.data);
      } catch (e: any) {
        setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? ui.error);
      } finally {
        setLoading(false);
      }
    }
    if (id) {
      void load();
    }
  }, [id]);

  if (loading) return <div className="p-6">{ui.loading}</div>;
  if (error) return <div className="p-6 text-red-600">{error}</div>;
  if (!event) return <div className="p-6">{ui.notFound}</div>;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center gap-4">
        <Link to="/event-trackings" className="text-sm text-muted-foreground hover:underline">
          &larr; {ui.back}
        </Link>
        <h1 className="text-2xl font-semibold">{ui.title}</h1>
      </div>

      <div className="bg-background rounded-lg border p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-muted-foreground uppercase">{ui.eventCode}</div>
            <div className="text-lg">{event.event_code}</div>
          </div>
          <div className="space-y-1">
            <div className="text-xs font-semibold text-muted-foreground uppercase">{ui.eventType}</div>
            <div className="capitalize">{event.event_type}</div>
          </div>
          <div className="space-y-1">
            <div className="text-xs font-semibold text-muted-foreground uppercase">{ui.timestamp}</div>
            <div>{new Date(event.event_timestamp).toLocaleString()}</div>
          </div>
          <div className="space-y-1">
            <div className="text-xs font-semibold text-muted-foreground uppercase">{ui.location}</div>
            <div>{event.location || ui.noValue}</div>
          </div>
          <div className="space-y-1">
            <div className="text-xs font-semibold text-muted-foreground uppercase">{ui.source}</div>
            <div>{event.source}</div>
          </div>
          <div className="space-y-1">
            <div className="text-xs font-semibold text-muted-foreground uppercase">{ui.shipment}</div>
            {event.shipment_number ? (
              <Link to={`/shipments/${event.shipment}`} className="text-blue-600 hover:underline">
                {event.shipment_number}
              </Link>
            ) : (
              ui.noValue
            )}
          </div>
          <div className="space-y-1">
            <div className="text-xs font-semibold text-muted-foreground uppercase">{ui.booking}</div>
            {event.booking_number ? (
              <Link to={`/bookings/${event.booking}`} className="text-blue-600 hover:underline">
                {event.booking_number}
              </Link>
            ) : (
              ui.noValue
            )}
          </div>
          <div className="space-y-1">
            <div className="text-xs font-semibold text-muted-foreground uppercase">{ui.container}</div>
            {event.container_number ? (
              <Link to={`/containers/${event.container}`} className="text-blue-600 hover:underline">
                {event.container_number}
              </Link>
            ) : (
              ui.noValue
            )}
          </div>
          <div className="space-y-1">
            <div className="text-xs font-semibold text-muted-foreground uppercase">{ui.milestone}</div>
            {event.milestone_name ? (
              <div className="text-sm">{event.milestone_name}</div>
            ) : (
              ui.noValue
            )}
          </div>
        </div>

        <div className="space-y-1">
          <div className="text-xs font-semibold text-muted-foreground uppercase">{ui.notes}</div>
          <div className="whitespace-pre-wrap text-sm text-foreground">
            {event.notes || ui.noNotes}
          </div>
        </div>
      </div>
    </div>
  );
}
