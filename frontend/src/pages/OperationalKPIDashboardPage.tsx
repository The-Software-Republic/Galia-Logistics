import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api from "@/lib/api";
import type {
  Booking,
  Container,
  EventTracking,
  Milestone,
  PaginatedResponse,
  Quotation,
  QuotationLine,
  Shipment,
} from "@/lib/types";
import { useI18n } from "@/i18n";
import { useCatalog } from "@/i18n/hooks";
import { PlantillaListaGen, type Column } from "@/components/PlantillaListaGen";
import { SelectableItem } from "@/components/SelectableItem";

function unwrap<T>(data: PaginatedResponse<T> | T[]): T[] {
  return Array.isArray(data) ? data : data.results;
}

function numberValue(value: string | number | null | undefined) {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
}

function dateValue(value: string | null | undefined) {
  if (!value) return 0;
  const parsed = new Date(value).getTime();
  return Number.isNaN(parsed) ? 0 : parsed;
}

function formatDate(value: string | null | undefined) {
  return value ? new Date(value).toLocaleDateString() : "—";
}

function formatMoney(value: number) {
  return value.toLocaleString(undefined, { maximumFractionDigits: 2 });
}

function CounterCard({ label, value, to }: { label: string; value: number | string; to?: string }) {
  const body = (
    <div className="rounded-lg border bg-background p-4 hover:border-border">
      <div className="text-sm text-muted-foreground">{label}</div>
      <div className="text-2xl font-semibold">{value}</div>
    </div>
  );
  return to ? <Link to={to}>{body}</Link> : body;
}

export default function OperationalKPIDashboardPage() {
  const { locale } = useI18n();
  const ui = {
    title: isEs ? "Panel KPI operativo" : "Operational KPI dashboard",
    subtitle: isEs ? "Contadores de operación, excepciones y métricas comerciales del MVP NVOCC." : "NVOCC MVP operating counters, exceptions and commercial indicators.",
    refresh: isEs ? "Recargar" : "Refresh",
    shipments: "Shipments",
    activeShipments: isEs ? "Shipments activos" : "Active shipments",
    bookings: "Bookings",
    activeBookings: isEs ? "Bookings activos" : "Active bookings",
    quotations: isEs ? "Cotizaciones" : "Quotations",
    acceptedQuotations: isEs ? "Cotizaciones aceptadas" : "Accepted quotations",
    containers: isEs ? "Contenedores" : "Containers",
    linkedContainers: isEs ? "Contenedores vinculados" : "Linked containers",
    quotedValue: isEs ? "Valor cotizado" : "Quoted value",
    salesLines: isEs ? "Líneas de venta" : "Sales lines",
    estimatedMargin: isEs ? "Margen estimado" : "Estimated margin",
    latestShipments: isEs ? "Últimos shipments" : "Latest shipments",
    latestShipmentsDesc: isEs ? "Expedientes operativos recientes con acceso a detalle y cronología." : "Recent operational files with detail and timeline links.",
    delayedMilestones: isEs ? "Hitos retrasados" : "Delayed milestones",
    delayedMilestonesDesc: isEs ? "Hitos marcados como retrasados por operaciones." : "Milestones marked delayed by operations.",
    exceptionEvents: isEs ? "Eventos de excepción" : "Exception events",
    exceptionEventsDesc: isEs ? "Incidencias de tracking que requieren revisión operativa." : "Tracking exceptions that need operational review.",
    noShipments: isEs ? "No se encontraron shipments." : "No shipments found.",
    noDelayedMilestones: isEs ? "No hay hitos retrasados." : "No delayed milestones.",
    noExceptionEvents: isEs ? "No hay eventos de excepción." : "No exception events.",
    noCustomer: isEs ? "Sin cliente" : "No customer",
    noRoute: isEs ? "Sin ruta" : "No route",
    due: isEs ? "Vence" : "Due",
    detail: isEs ? "Detalle" : "Detail",
    timeline: isEs ? "Cronología" : "Timeline",
    milestone: isEs ? "Hito" : "Milestone",
    event: isEs ? "Evento" : "Event",
  };
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [containers, setContainers] = useState<Container[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [events, setEvents] = useState<EventTracking[]>([]);
  const [quotationLines, setQuotationLines] = useState<QuotationLine[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const [shipmentsRes, bookingsRes, quotationsRes, containersRes, milestonesRes, eventsRes, linesRes] = await Promise.all([
        api.get<PaginatedResponse<Shipment> | Shipment[]>("/shipments/", { params: { page_size: 10000 } }).catch(() => ({ data: [] as any })),        api.get<PaginatedResponse<Booking> | Booking[]>("/bookings/", { params: { page_size: 10000 } }).catch(() => ({ data: [] as any })),        api.get<PaginatedResponse<Quotation> | Quotation[]>("/quotations/", { params: { page_size: 10000 } }).catch(() => ({ data: [] as any })),        api.get<PaginatedResponse<Container> | Container[]>("/containers/", { params: { page_size: 10000 } }).catch(() => ({ data: [] as any })),        api.get<PaginatedResponse<Milestone> | Milestone[]>("/milestones/", { params: { page_size: 10000 } }).catch(() => ({ data: [] as any })),        api.get<PaginatedResponse<EventTracking> | EventTracking[]>("/event-trackings/", { params: { page_size: 10000 } }).catch(() => ({ data: [] as any })),        api.get<PaginatedResponse<QuotationLine> | QuotationLine[]>("/quotation-lines/", { params: { page_size: 10000 } }).catch(() => ({ data: [] as any })),      ]);
      setShipments(unwrap(shipmentsRes.data));
      setBookings(unwrap(bookingsRes.data));
      setQuotations(unwrap(quotationsRes.data));
      setContainers(unwrap(containersRes.data));
      setMilestones(unwrap(milestonesRes.data));
      setEvents(unwrap(eventsRes.data));
      setQuotationLines(unwrap(linesRes.data));
    } catch (e: any) {
      setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error loading operational KPI dashboard");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  const delayedMilestones = useMemo(
    () =>
      milestones
        .filter((milestone) => milestone.status === "DELAYED")
        .sort((a, b) => dateValue(a.due_date || a.planned_date) - dateValue(b.due_date || b.planned_date))
        .slice(0, 8),
    [milestones]
  );

  const exceptionEvents = useMemo(
    () =>
      events
        .filter((event) => event.event_type === "exception")
        .sort((a, b) => dateValue(b.event_timestamp) - dateValue(a.event_timestamp))
        .slice(0, 8),
    [events]
  );

  const activeShipments = shipments.filter((shipment) => !["completed", "cancelled"].includes(shipment.status));
  const activeBookings = bookings.filter((booking) => !["completed", "cancelled"].includes(booking.status));
  const acceptedQuotations = quotations.filter((quotation) => quotation.status === "accepted");
  const linkedContainers = containers.filter((container) => container.shipment);
  const saleLines = quotationLines.filter((line) => line.line_type === "SALE");
  const costLines = quotationLines.filter((line) => line.line_type === "COST");
  const salesValue = saleLines.reduce((sum, line) => sum + numberValue(line.line_total || line.total_amount), 0);
  const costValue = costLines.reduce((sum, line) => sum + numberValue(line.line_total || line.total_amount), 0);
  const quotationValue = quotations.reduce((sum, quotation) => sum + numberValue(quotation.value), 0);
  const marginValue = salesValue - costValue;
  const latestShipments = [...shipments]
    .sort((a, b) => dateValue(b.updated_at || b.created_at) - dateValue(a.updated_at || a.created_at))
    .slice(0, 6);

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">{ui.title}</h1>
          <p className="text-sm text-muted-foreground">{ui.subtitle}</p>
        </div>
        <button className="rounded border px-4 py-2 disabled:opacity-50" onClick={() => void load()} disabled={loading}>
          {ui.refresh}
        </button>
      </div>

      {error ? <div className="text-sm text-red-600">{error}</div> : null}

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
        <CounterCard label={ui.shipments} value={shipments.length} to="/shipments" />
        <CounterCard label={ui.activeShipments} value={activeShipments.length} to="/shipments" />
        <CounterCard label={ui.bookings} value={bookings.length} to="/bookings" />
        <CounterCard label={ui.activeBookings} value={activeBookings.length} to="/bookings" />
        <CounterCard label={ui.quotations} value={quotations.length} to="/quotations" />
        <CounterCard label={ui.acceptedQuotations} value={acceptedQuotations.length} to="/quotations" />
        <CounterCard label={ui.containers} value={containers.length} to="/containers" />
        <CounterCard label={ui.linkedContainers} value={linkedContainers.length} to="/containers" />
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <CounterCard label={ui.quotedValue} value={formatMoney(quotationValue)} to="/quotations" />
        <CounterCard label={ui.salesLines} value={formatMoney(salesValue)} to="/quotations" />
        <CounterCard label={ui.estimatedMargin} value={formatMoney(marginValue)} to="/quotations" />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* LATEST SHIPMENTS */}
        <div>
          <PlantillaListaGen<Shipment>
            items={latestShipments}
            loading={loading}
            title={ui.latestShipments}
            description={ui.latestShipmentsDesc}
            columns={[
              {
                key: "shipment_number",
                label: "Number",
                sortable: true,
                render: (val, item) => (
                  <Link to={`/shipments/${item.id}`} className="font-medium hover:underline">
                    {val}
                  </Link>
                ),
              },
              {
                key: "customer_party_name",
                label: "Customer",
                sortable: true,
                render: (val) => val || ui.noCustomer,
              },
              {
                key: "status",
                label: "Status",
                sortable: true,
              },
              {
                key: "operation_type",
                label: "Type",
                sortable: false,
              },
            ]}
            getItemId={(item) => item.id}
            onView={(item) => window.location.href = `/shipments/${item.id}`}
            onEdit={(item) => window.location.href = `/shipments/${item.id}/timeline`}
            pageSize={6}
            labels={{
              noResults: ui.noShipments,
            }}
          />
        </div>

        {/* DELAYED MILESTONES */}
        <div>
          <PlantillaListaGen<Milestone>
            items={delayedMilestones}
            loading={loading}
            title={ui.delayedMilestones}
            description={ui.delayedMilestonesDesc}
            columns={[
              {
                key: "name",
                label: "Milestone",
                sortable: true,
                render: (val, item) => (
                  <Link to={`/milestones/${item.id}`} className="font-medium hover:underline">
                    {item.code ? `${item.code} - ${val}` : val}
                  </Link>
                ),
              },
              {
                key: "location",
                label: "Location",
                sortable: true,
                render: (val) => val || (isEs ? "Sin ubicación" : "No location"),
              },
              {
                key: "due_date",
                label: "Due",
                sortable: true,
                render: (val) => formatDate(val),
              },
            ]}
            getItemId={(item) => item.id}
            onView={(item) => window.location.href = `/milestones/${item.id}`}
            onEdit={(item) => item.shipment && (window.location.href = `/shipments/${item.shipment}/timeline`)}
            pageSize={8}
            labels={{
              noResults: ui.noDelayedMilestones,
            }}
          />
        </div>

        {/* EXCEPTION EVENTS */}
        <div>
          <PlantillaListaGen<EventTracking>
            items={exceptionEvents}
            loading={loading}
            title={ui.exceptionEvents}
            description={ui.exceptionEventsDesc}
            columns={[
              {
                key: "event_code",
                label: "Code",
                sortable: true,
                render: (val, item) => (
                  <Link to={`/event-trackings/${item.id}`} className="font-medium hover:underline">
                    {val}
                  </Link>
                ),
              },
              {
                key: "event_timestamp",
                label: "Timestamp",
                sortable: true,
                render: (val) => formatDate(val),
              },
              {
                key: "location",
                label: "Location",
                sortable: false,
                render: (val) => val || (isEs ? "Sin ubicación" : "No location"),
              },
              {
                key: "source",
                label: "Source",
                sortable: false,
                render: (val) => val || (isEs ? "Sin origen" : "No source"),
              },
            ]}
            getItemId={(item) => item.id}
            onView={(item) => window.location.href = `/event-trackings/${item.id}`}
            onEdit={(item) => item.shipment && (window.location.href = `/shipments/${item.shipment}/timeline`)}
            pageSize={8}
            labels={{
              noResults: ui.noExceptionEvents,
            }}
          />
        </div>
      </div>
    </div>
  );
}
