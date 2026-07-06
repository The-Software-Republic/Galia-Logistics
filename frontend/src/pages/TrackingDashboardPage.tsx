import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api from "@/lib/api";
import { useI18n } from "@/i18n";
import { useCatalog } from "@/i18n/hooks";
import type { EventTracking, Milestone, PaginatedResponse, Shipment } from "@/lib/types";

const shipmentStatusLabels: Record<Shipment["status"], string> = {
  draft: "Draft",
  planned: "Planned",
  booked: "Booked",
  in_transit: "In transit",
  arrived: "Arrived",
  completed: "Completed",
  cancelled: "Cancelled",
};

const milestoneStatusLabels: Record<Milestone["status"], string> = {
  PENDING: "Pending",
  COMPLETED: "Completed",
  DELAYED: "Delayed",
};

function unwrap<T>(data: PaginatedResponse<T> | T[]): T[] {
  return Array.isArray(data) ? data : data.results;
}

function dateValue(value: string | null | undefined) {
  if (!value) return 0;
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? 0 : time;
}

function formatDate(value: string | null | undefined) {
  return value ? new Date(value).toLocaleDateString() : "—";
}

function formatDateTime(value: string) {
  return new Date(value).toLocaleString();
}

function CounterCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border bg-background p-4">
      <div className="text-sm text-muted-foreground">{label}</div>
      <div className="text-2xl font-semibold">{value}</div>
    </div>
  );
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
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [events, setEvents] = useState<EventTracking[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const [shipmentsRes, milestonesRes, eventsRes] = await Promise.all([
        api.get<PaginatedResponse<Shipment> | Shipment[]>("/shipments/", { params: { page_size: 10000 } }).catch(() => ({ data: [] as any })),        api.get<PaginatedResponse<Milestone> | Milestone[]>("/milestones/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] as any })),        api.get<PaginatedResponse<EventTracking> | EventTracking[]>("/event-trackings/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] as any })),      ]);
      setShipments(unwrap(shipmentsRes.data));
      setMilestones(unwrap(milestonesRes.data));
      setEvents(unwrap(eventsRes.data));
    } catch (e: any) {
      setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? ("Error cargando el panel de tracking"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  const recentShipments = useMemo(
    () => [...shipments].sort((a, b) => dateValue(b.updated_at || b.created_at) - dateValue(a.updated_at || a.created_at)).slice(0, 8),
    [shipments]
  );

  const delayedMilestones = useMemo(
    () =>
      milestones
        .filter((milestone) => milestone.status === "DELAYED")
        .sort((a, b) => dateValue(a.actual_date || a.planned_date || a.due_date) - dateValue(b.actual_date || b.planned_date || b.due_date))
        .slice(0, 8),
    [milestones]
  );

  const recentEvents = useMemo(
    () => [...events].sort((a, b) => dateValue(b.event_timestamp) - dateValue(a.event_timestamp)).slice(0, 8),
    [events]
  );

  const activeShipments = useMemo(
    () => shipments.filter((shipment) => !["completed", "cancelled"].includes(shipment.status)).length,
    [shipments]
  );

  const inTransitShipments = useMemo(
    () => shipments.filter((shipment) => shipment.status === "in_transit").length,
    [shipments]
  );

  const exceptionEvents = useMemo(
    () => events.filter((event) => event.event_type === "exception").length,
    [events]
  );

  const shipmentById = useMemo(() => new Map(shipments.map((shipment) => [shipment.id, shipment])), [shipments]);

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">{ui.title}</h1>
          <p className="text-sm text-muted-foreground">{ui.subtitle}</p>
        </div>
        <button className="px-4 py-2 rounded border disabled:opacity-50" onClick={() => void load()} disabled={loading}>
          {ui.reload}
        </button>
      </div>

      {error ? <div className="text-sm text-red-600">{error}</div> : null}

      <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
        <CounterCard label={ui.shipments} value={shipments.length} />
        <CounterCard label={ui.activeShipments} value={activeShipments} />
        <CounterCard label={ui.inTransit} value={inTransitShipments} />
        <CounterCard label={ui.exceptions} value={exceptionEvents} />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <section className="rounded-lg border bg-background">
          <div className="border-b p-4">
            <h2 className="font-medium">{ui.recentShipments}</h2>
            <p className="text-sm text-muted-foreground">{isEs ? "Últimos expedientes operativos por fecha de actualización." : "Latest operational files by update date."}</p>
          </div>
          <div className="divide-y">
            {recentShipments.map((shipment) => (
              <div key={shipment.id} className="p-4 space-y-2">
                <div>
                  <Link className="font-medium hover:underline" to={`/shipments/${shipment.id}`}>
                    {shipment.shipment_number}
                  </Link>
                  <div className="text-sm text-muted-foreground">{shipment.customer_party_name || ui.noCustomer} · {shipment.route_label || ui.noRoute}</div>
                  <div className="text-xs text-muted-foreground">
                  {shipment.operation_type} · {shipmentStatusLabels[shipment.status]} · ETA {formatDate(shipment.eta)}
                  </div>
                </div>
                <div className="flex gap-2">
                  <Link className="rounded border px-3 py-1.5 text-sm" to={`/shipments/${shipment.id}`}>{ui.detail}</Link>
                  <Link className="rounded border px-3 py-1.5 text-sm" to={`/shipments/${shipment.id}/timeline`}>{ui.timeline}</Link>
                </div>
              </div>
            ))}
            {recentShipments.length === 0 && !loading ? <div className="p-4 text-sm text-muted-foreground">{ui.noShipments}</div> : null}
          </div>
        </section>

        <section className="rounded-lg border bg-background">
          <div className="border-b p-4">
            <h2 className="font-medium">{ui.delayedMilestones}</h2>
            <p className="text-sm text-muted-foreground">{isEs ? "Hitos de shipment marcados como retrasados." : "Shipment milestones marked delayed."}</p>
          </div>
          <div className="divide-y">
            {delayedMilestones.map((milestone) => {
              const shipment = milestone.shipment ? shipmentById.get(milestone.shipment) : null;
              return (
                <div key={milestone.id} className="p-4 space-y-2">
                  <Link className="font-medium hover:underline" to={`/milestones/${milestone.id}`}>
                    {milestone.code ? `${milestone.code} - ${milestone.name}` : milestone.name}
                  </Link>
                  <div className="text-sm text-muted-foreground">
                    {milestoneStatusLabels[milestone.status]} · {ui.due} {formatDate(milestone.due_date)} · {milestone.location || ui.noLocation}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {shipment ? `${ui.shipment} ${shipment.shipment_number}` : (isEs ? "Sin shipment" : "Shipment not linked")}
                  </div>
                  {shipment ? (
                    <div className="flex gap-2">
                      <Link className="rounded border px-3 py-1.5 text-sm" to={`/shipments/${shipment.id}`}>{ui.shipment}</Link>
                      <Link className="rounded border px-3 py-1.5 text-sm" to={`/shipments/${shipment.id}/timeline`}>{ui.timeline}</Link>
                    </div>
                  ) : null}
                </div>
              );
            })}
            {delayedMilestones.length === 0 && !loading ? <div className="p-4 text-sm text-muted-foreground">{ui.noMilestones}</div> : null}
          </div>
        </section>

        <section className="rounded-lg border bg-background">
          <div className="border-b p-4">
            <h2 className="font-medium">{ui.recentEvents}</h2>
            <p className="text-sm text-muted-foreground">{isEs ? "Últimos eventos de tracking de shipments." : "Latest shipment tracking events."}</p>
          </div>
          <div className="divide-y">
            {recentEvents.map((event) => (
              <div key={event.id} className="p-4 space-y-2">
                <Link className="font-medium hover:underline" to={`/event-trackings/${event.id}`}>
                  {event.event_code}
                </Link>
                  <div className="text-sm text-muted-foreground">{formatDateTime(event.event_timestamp)} · {event.location || ui.noLocation}</div>
                  <div className="text-xs text-muted-foreground">
                  {event.event_type} · {event.source || ui.noSource} · {event.shipment_number || ui.noShipment}
                </div>
                <div className="flex gap-2">
                  <Link className="rounded border px-3 py-1.5 text-sm" to={`/event-trackings/${event.id}`}>{isEs ? "Evento" : "Event"}</Link>
                  <Link className="rounded border px-3 py-1.5 text-sm" to={`/shipments/${event.shipment}/timeline`}>{ui.timeline}</Link>
                </div>
              </div>
            ))}
            {recentEvents.length === 0 && !loading ? <div className="p-4 text-sm text-muted-foreground">{ui.noEvents}</div> : null}
          </div>
        </section>
      </div>
    </div>
  );
}
