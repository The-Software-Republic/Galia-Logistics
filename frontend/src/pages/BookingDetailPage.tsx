import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "@/lib/api";
import type {
  Booking,
  Cargo,
  Container,
  EventTracking,
  Milestone,
  Package,
  PaginatedResponse,
  Shipment,
  ShipmentContainer,
} from "@/lib/types";
import { useI18n } from "@/i18n/I18nProvider";
import { TransportOperationCard } from "@/components/TransportOperationCard";

const statusLabels: Record<Booking["status"], string> = {
  draft: "Draft",
  requested: "Requested",
  confirmed: "Confirmed",
  cancelled: "Cancelled",
  completed: "Completed",
};

const milestoneLabels: Record<Milestone["status"], string> = {
  PENDING: "Pending",
  COMPLETED: "Completed",
  DELAYED: "Delayed",
};

function unwrap<T>(data: PaginatedResponse<T> | T[]): T[] {
  return Array.isArray(data) ? data : data.results;
}

function shortDateTime(value: string) {
  return new Date(value).toLocaleString();
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-lg border bg-background p-4 space-y-3">
      <h2 className="font-medium">{title}</h2>
      {children}
    </section>
  );
}

const actionLinkClass = "rounded-md border px-3 py-2 text-sm hover:bg-muted";

export default function BookingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { locale } = useI18n();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [cargo, setCargo] = useState<Cargo[]>([]);
  const [packages, setPackages] = useState<Package[]>([]);
  const [containers, setContainers] = useState<Container[]>([]);
  const [shipmentContainers, setShipmentContainers] = useState<ShipmentContainer[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [events, setEvents] = useState<EventTracking[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createShipmentLoading, setCreateShipmentLoading] = useState(false);
  const [createShipmentMessage, setCreateShipmentMessage] = useState<string | null>(null);
  const [createShipmentError, setCreateShipmentError] = useState<string | null>(null);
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
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const [
        bookingRes,
        shipmentsRes,
        cargoRes,
        packagesRes,
        containersRes,
        shipmentContainersRes,
        milestonesRes,
        eventsRes,
      ] = await Promise.all([
        api.get<Booking>(`/bookings/${id}/`),
        api.get<PaginatedResponse<Shipment> | Shipment[]>("/shipments/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] as Shipment[] })),
        api.get<PaginatedResponse<Cargo> | Cargo[]>("/cargo/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] as Cargo[] })),
        api.get<PaginatedResponse<Package> | Package[]>("/packages/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] as Package[] })),
        api.get<PaginatedResponse<Container> | Container[]>("/containers/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] as Container[] })),
        api.get<PaginatedResponse<ShipmentContainer> | ShipmentContainer[]>("/shipment-containers/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] as ShipmentContainer[] })),
        api.get<PaginatedResponse<Milestone> | Milestone[]>("/milestones/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] as Milestone[] })),
        api.get<PaginatedResponse<EventTracking> | EventTracking[]>("/event-trackings/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] as EventTracking[] })),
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
    } catch (e: any) {
      setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error loading booking");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, [id]);

  async function createShipment() {
    if (!booking) return;
    setCreateShipmentLoading(true);
    setCreateShipmentMessage(null);
    setCreateShipmentError(null);
    try {
      const res = await api.post<{ shipment: Shipment; created: boolean; detail?: string }>(
        `/bookings/${booking.id}/create-shipment/`
      );
      setCreateShipmentMessage(res.data.created ? "Shipment created." : res.data.detail || "Shipment already exists.");
      await load();
      navigate(`/shipments/${res.data.shipment.id}`);
    } catch (e: any) {
      const detail = e?.response?.data?.detail;
      setCreateShipmentError(detail || e?.message || "Error creating shipment");
    } finally {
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

  const sortedEvents = useMemo(
    () => [...events].sort((a, b) => new Date(b.event_timestamp).getTime() - new Date(a.event_timestamp).getTime()),
    [events]
  );
  const canCreateShipment = booking?.status === "confirmed" && !createShipmentLoading;

  if (loading && !booking) {
    return <div className="p-6 text-sm text-muted-foreground">{ui.loading}</div>;
  }

  if (error) {
    return (
      <div className="p-6 space-y-3">
        <Link className="text-sm underline" to="/bookings">{ui.back}</Link>
        <div className="text-sm text-red-600">{error}</div>
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="p-6 space-y-3">
        <Link className="text-sm underline" to="/bookings">{ui.back}</Link>
        <div className="text-sm text-muted-foreground">{ui.notFound}</div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <Link className="text-sm underline" to="/bookings">{ui.back}</Link>
          <h1 className="mt-2 text-2xl font-semibold">{booking.booking_number}</h1>
          <p className="text-sm text-muted-foreground">{booking.customer_party_name || ui.noCustomer} · {booking.route_label || ui.noRoute}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {booking.quotation ? <Link className={actionLinkClass} to={`/quotations/${booking.quotation}`}>{ui.quotation}</Link> : null}
            <Link className={actionLinkClass} to={`/parties?search=${encodeURIComponent(booking.customer_party_name || booking.customer_party)}`}>{ui.party}</Link>
            {booking.route ? <Link className={actionLinkClass} to={`/routes?search=${encodeURIComponent(booking.route_label || booking.route)}`}>{ui.route}</Link> : null}
            <Link className={actionLinkClass} to={`/shipments?search=${encodeURIComponent(booking.booking_number)}`}>{ui.viewShipment}</Link>
          </div>
        </div>
        <div className="rounded-lg border bg-background p-4 min-w-56 space-y-3">
          <div>
            <div className="text-sm text-muted-foreground">{ui.status}</div>
            <div className="text-2xl font-semibold">{statusLabels[booking.status]}</div>
          </div>
          <button
            type="button"
            onClick={createShipment}
            disabled={!canCreateShipment}
            className="w-full rounded bg-blue-600 px-3 py-2 text-sm font-medium text-primary-foreground disabled:cursor-not-allowed disabled:bg-muted"
          >
            {createShipmentLoading ? ui.creating : ui.createShipment}
          </button>
          {booking.status !== "confirmed" ? (
            <div className="text-xs text-muted-foreground">{ui.confirmBefore}</div>
          ) : null}
          {createShipmentMessage ? <div className="text-xs text-green-700">{createShipmentMessage}</div> : null}
          {createShipmentError ? <div className="text-xs text-red-600">{createShipmentError}</div> : null}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="rounded-lg border bg-background p-4">
          <div className="text-sm text-muted-foreground">{ui.customer}</div>
          <div className="text-lg font-medium">{booking.customer_party_name || booking.customer_party || "No customer linked"}</div>
        </div>
        <div className="rounded-lg border bg-background p-4">
          <div className="text-sm text-muted-foreground">{ui.quotation}</div>
          {booking.quotation ? (
            <Link className="text-lg font-medium underline" to={`/quotations/${booking.quotation}`}>
              {booking.quotation_number || "Linked quotation"}
            </Link>
          ) : (
            <div className="text-lg font-medium">{ui.noQuotation}</div>
          )}
        </div>
        <div className="rounded-lg border bg-background p-4">
          <div className="text-sm text-muted-foreground">{ui.route}</div>
          <div className="text-lg font-medium">{booking.route_label || (isEs ? "Sin ruta enlazada" : "Sin ruta linked")}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="rounded-lg border bg-background p-4">
          <div className="text-sm text-muted-foreground">{ui.shipments}</div>
          <div className="text-lg font-medium">{shipments.length}</div>
        </div>
        <div className="rounded-lg border bg-background p-4">
          <div className="text-sm text-muted-foreground">{ui.cargo}</div>
          <div className="text-lg font-medium">{cargo.length}</div>
        </div>
        <div className="rounded-lg border bg-background p-4">
          <div className="text-sm text-muted-foreground">{ui.packages}</div>
          <div className="text-lg font-medium">{packages.reduce((sum, item) => sum + (item.quantity || 0), 0)}</div>
        </div>
        <div className="rounded-lg border bg-background p-4">
          <div className="text-sm text-muted-foreground">{ui.containers}</div>
          <div className="text-lg font-medium">{containerRows.length}</div>
        </div>
      </div>

      <TransportOperationCard resource="bookings" id={booking.id} value={booking} onUpdated={(next) => setBooking(next)} />

      <Section title={ui.summary}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
          <div>
            <div className="text-muted-foreground">{ui.quotationRef}</div>
            <div>{booking.quotation_number || ui.noQuotation}</div>
          </div>
          <div>
            <div className="text-muted-foreground">{ui.routeRef}</div>
            <div>{booking.route_label || (isEs ? "Sin ruta enlazada" : "Sin ruta linked")}</div>
          </div>
          <div>
            <div className="text-muted-foreground">{ui.created}</div>
            <div>{booking.created_at}</div>
          </div>
          <div>
            <div className="text-muted-foreground">{ui.updated}</div>
            <div>{booking.updated_at}</div>
          </div>
        </div>
      </Section>

      <Section title={ui.linkedShipment}>
        {shipments.length ? (
          <div className="divide-y">
            {shipments.map((shipment) => (
              <Link key={shipment.id} to={`/shipments/${shipment.id}`} className="block py-3 first:pt-0 last:pb-0">
                <div className="font-medium">{shipment.shipment_number}</div>
                <div className="text-sm text-muted-foreground">{shipment.operation_type} · {shipment.status} · {shipment.vessel || ui.noVessel} / {shipment.voyage || ui.noVoyage}</div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="text-sm text-muted-foreground">{ui.noShipment}</div>
        )}
      </Section>

      <Section title={ui.cargo}>
        {cargo.length ? (
          <div className="divide-y">
            {cargo.map((item) => (
              <Link key={item.id} to={`/cargo/${item.id}`} className="block py-3 first:pt-0 last:pb-0">
                <div className="font-medium">{item.commodity || item.description}</div>
                <div className="text-sm text-muted-foreground">{item.packages} packages · {item.weight} kg · {item.volume} CBM · HS {item.hs_code || "pending"}</div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="text-sm text-muted-foreground">{ui.noCargo}</div>
        )}
      </Section>

      <Section title={ui.packages}>
        {packages.length ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {packages.map((item) => (
              <Link key={item.id} to={`/packages/${item.id}`} className="rounded border p-3">
                <div className="font-medium">{item.package_type || "Package"}</div>
                <div className="text-sm text-muted-foreground">{item.quantity} units · {item.weight} kg · {item.volume} CBM</div>
                <div className="text-xs text-muted-foreground">{item.marks_and_numbers || ui.noMarks}</div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="text-sm text-muted-foreground">{ui.noPackages}</div>
        )}
      </Section>

      <Section title={ui.containers}>
        {containerRows.length ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {containerRows.map((container) => (
              <Link key={container.href} to={container.href} className="rounded border p-3">
                <div className="font-medium">{container.number}</div>
                <div className="text-sm text-muted-foreground">{container.type || ui.noType} · Seal {container.seal || ui.pending} · {container.status}</div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="text-sm text-muted-foreground">{ui.noContainers}</div>
        )}
      </Section>

      <Section title={ui.milestones}>
        {milestones.length ? (
          <div className="divide-y">
            {milestones.map((milestone) => (
              <Link key={milestone.id} to={`/milestones/${milestone.id}`} className="block py-3 first:pt-0 last:pb-0">
                <div className="font-medium">{milestone.name}</div>
                <div className="text-sm text-muted-foreground">{milestone.code || ui.noCode} · Due {milestone.due_date} · {milestoneLabels[milestone.status]}</div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="text-sm text-muted-foreground">{ui.noMilestones}</div>
        )}
      </Section>

      <Section title={ui.timeline}>
        {sortedEvents.length ? (
          <div className="space-y-4">
            {sortedEvents.map((event) => (
              <Link key={event.id} to={`/event-trackings/${event.id}`} className="block border-l-2 border-border pl-4">
                <div className="font-medium">{event.event_code}</div>
                <div className="text-sm text-muted-foreground">{shortDateTime(event.event_timestamp)} · {event.location || (isEs ? "Sin ubicación" : "No location")} · {event.event_type}</div>
                {event.notes ? <div className="text-sm text-foreground">{event.notes}</div> : null}
              </Link>
            ))}
          </div>
        ) : (
          <div className="text-sm text-muted-foreground">{ui.noEvents}</div>
        )}
      </Section>

      {booking.notes ? (
        <Section title={ui.notes}>
          <p className="text-sm whitespace-pre-wrap">{booking.notes}</p>
        </Section>
      ) : null}
    </div>
  );
}
