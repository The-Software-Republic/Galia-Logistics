import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "@/lib/api";
import type { EventTracking, Milestone, PaginatedResponse, Shipment } from "@/lib/types";
import { useI18n } from "@/i18n";
import { useCatalog } from "@/i18n/hooks";
import { PlantillaListaGen, type Column } from "@/components/PlantillaListaGen";
import { Clock, AlertCircle } from "lucide-react";

type TimelineRow = {
  id: string;
  kind: "planned" | "actual" | "event";
  label: string;
  date: string;
  dateValue: number;
  href: string;
  meta: string;
  location: string;
  notes: string;
};

function unwrap<T>(data: PaginatedResponse<T> | T[]): T[] {
  return Array.isArray(data) ? data : data.results;
}

function shortDate(value: string) {
  return new Date(value).toLocaleDateString();
}

function shortDateTime(value: string) {
  return new Date(value).toLocaleString();
}

function dateValue(value: string) {
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? 0 : time;
}

function Badge({ kind }: { kind: TimelineRow["kind"] }) {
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

  return (
    <span className={`inline-flex rounded border px-2 py-0.5 text-xs font-medium ${classes[kind]}`}>
      {labels[kind]}
    </span>
  );
}

export default function ShipmentTimelinePage() {
  const { id } = useParams<{ id: string }>();
  const { locale } = useI18n();
  const [shipment, setShipment] = useState<Shipment | null>(null);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [events, setEvents] = useState<EventTracking[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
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
  const statusLabels: Record<Shipment["status"], string> = isEs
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
  const milestoneLabels: Record<Milestone["status"], string> = isEs
    ? { PENDING: "Pendiente", COMPLETED: "Completado", DELAYED: "Atrasado" }
    : { PENDING: "Pending", COMPLETED: "Completed", DELAYED: "Delayed" };

  async function load() {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const [shipmentRes, milestonesRes, eventsRes] = await Promise.all([
        api.get<Shipment>(`/shipments/${id}/`),
        api.get<PaginatedResponse<Milestone> | Milestone[]>("/milestones/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] as Milestone[] })),
        api.get<PaginatedResponse<EventTracking> | EventTracking[]>("/event-trackings/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] as EventTracking[] })),
      ]);

      setShipment(shipmentRes.data);
      setMilestones(unwrap(milestonesRes.data).filter((milestone) => milestone.shipment === id));
      setEvents(unwrap(eventsRes.data).filter((event) => event.shipment === id));
    } catch (e: any) {
      setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error loading shipment timeline");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, [id]);

  const milestoneRows = useMemo(
    () =>
      milestones
        .flatMap<TimelineRow>((milestone) => {
          const rows: TimelineRow[] = [];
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
        .sort((a, b) => a.dateValue - b.dateValue),
    [milestones]
  );

  const eventRows = useMemo(
    () =>
      events
        .map<TimelineRow>((event) => ({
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
        .sort((a, b) => a.dateValue - b.dateValue),
    [events]
  );

  if (loading && !shipment) {
    return <div className="p-6 text-sm text-muted-foreground">{ui.loading}</div>;
  }

  if (error) {
    return (
      <div className="p-6 space-y-3">
        <Link className="text-sm underline" to="/shipments">{ui.backToShipments}</Link>
        <div className="text-sm text-red-600">{error}</div>
      </div>
    );
  }

  if (!shipment) {
    return (
      <div className="p-6 space-y-3">
        <Link className="text-sm underline" to="/shipments">{ui.backToShipments}</Link>
        <div className="text-sm text-muted-foreground">{ui.notFound}</div>
      </div>
    );
  }

  // Combined rows sorted by date
  const allRows = [...milestoneRows, ...eventRows].sort((a, b) => a.dateValue - b.dateValue);

  // Define columns
  const columns: Column<TimelineRow>[] = [
    {
      key: "kind",
      label: "Type",
      width: 100,
      sortable: true,
      render: (_, item) => <Badge kind={item.kind} />
    },
    {
      key: "label",
      label: "Event",
      sortable: true,
      render: (value, item) => (
        <Link to={item.href} className="text-primary hover:underline font-medium">
          {value}
        </Link>
      )
    },
    {
      key: "date",
      label: "Date & Time",
      width: 180,
      sortable: true,
      render: (value) => <span className="text-sm">{shortDateTime(value)}</span>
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
      render: (value) => value ? <span className="text-sm">{value}</span> : <span className="text-muted-foreground">—</span>
    }
  ];

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <Link className="text-sm underline" to={`/shipments/${shipment.id}`}>{ui.backToShipment}</Link>
          <h1 className="mt-2 text-2xl font-semibold">{shipment.shipment_number}</h1>
          <p className="text-sm text-muted-foreground">{shipment.customer_party_name || ui.noCustomer} · {shipment.route_label || ui.noRoute}</p>
        </div>
        <div className="rounded-lg border bg-background p-4 min-w-56">
          <div className="text-sm text-muted-foreground">{ui.status}</div>
          <div className="text-2xl font-semibold">{statusLabels[shipment.status]}</div>
        </div>
      </div>

      <PlantillaListaGen<TimelineRow>
        items={allRows}
        columns={columns}
        title={ui.timeline}
        description={`${milestoneRows.length} milestones · ${eventRows.length} events`}
        icon={<Clock className="w-5 h-5" />}
        getItemId={(item) => item.id}
        pageSize={50}
        labels={{
          search: "Search timeline...",
          noResults: "No timeline events found.",
        }}
      />
    </div>
  );
}
