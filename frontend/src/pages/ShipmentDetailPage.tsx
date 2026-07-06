import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "@/lib/api";
import type {
  BillOfLading,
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

function unwrap<T>(data: PaginatedResponse<T> | T[]): T[] {
  return Array.isArray(data) ? data : data.results;
}

function moneyDate(value: string | null | undefined, fallback = "Pending") {
  return value || fallback;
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

export default function ShipmentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [shipment, setShipment] = useState<Shipment | null>(null);
  const { locale } = useI18n();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [containers, setContainers] = useState<Container[]>([]);
  const [shipmentContainers, setShipmentContainers] = useState<ShipmentContainer[]>([]);
  const [bills, setBills] = useState<BillOfLading[]>([]);
  const [cargo, setCargo] = useState<Cargo[]>([]);
  const [packages, setPackages] = useState<Package[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [events, setEvents] = useState<EventTracking[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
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
  const releaseLabels: Record<BillOfLading["release_status"], string> = isEs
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
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const [
        shipmentRes,
        bookingsRes,
        containersRes,
        shipmentContainersRes,
        billsRes,
        cargoRes,
        packagesRes,
        milestonesRes,
        eventsRes,
      ] = await Promise.all([
        api.get<Shipment>(`/shipments/${id}/`),
        api.get<PaginatedResponse<Booking> | Booking[]>("/bookings/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] as Booking[] })),
        api.get<PaginatedResponse<Container> | Container[]>("/containers/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] as Container[] })),
        api.get<PaginatedResponse<ShipmentContainer> | ShipmentContainer[]>("/shipment-containers/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] as ShipmentContainer[] })),
        api.get<PaginatedResponse<BillOfLading> | BillOfLading[]>("/bills-of-lading/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] as BillOfLading[] })),
        api.get<PaginatedResponse<Cargo> | Cargo[]>("/cargo/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] as Cargo[] })),
        api.get<PaginatedResponse<Package> | Package[]>("/packages/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] as Package[] })),
        api.get<PaginatedResponse<Milestone> | Milestone[]>("/milestones/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] as Milestone[] })),
        api.get<PaginatedResponse<EventTracking> | EventTracking[]>("/event-trackings/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] as EventTracking[] })),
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
    } catch (e: any) {
      setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error loading shipment");
    } finally {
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

  const sortedEvents = useMemo(
    () => [...events].sort((a, b) => new Date(b.event_timestamp).getTime() - new Date(a.event_timestamp).getTime()),
    [events]
  );

  if (loading && !shipment) {
    return <div className="p-6 text-sm text-muted-foreground">{ui.loading}</div>;
  }

  if (error) {
    return (
      <div className="p-6 space-y-3">
        <Link className="text-sm underline" to="/shipments">{ui.back}</Link>
        <div className="text-sm text-red-600">{error}</div>
      </div>
    );
  }

  if (!shipment) {
    return (
      <div className="p-6 space-y-3">
        <Link className="text-sm underline" to="/shipments">{ui.back}</Link>
        <div className="text-sm text-muted-foreground">{ui.notFound}</div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <Link className="text-sm underline" to="/shipments">{ui.back}</Link>
          <h1 className="mt-2 text-2xl font-semibold">{shipment.shipment_number}</h1>
          <p className="text-sm text-muted-foreground">{shipment.customer_party_name || ui.noCustomer} · {shipment.route_label || ui.noRoute}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link className={actionLinkClass} to={`/shipments/${shipment.id}/timeline`}>{ui.viewTimeline}</Link>
            {shipment.customer_party ? <Link className={actionLinkClass} to={`/parties?search=${encodeURIComponent(shipment.customer_party_name || shipment.customer_party)}`}>{ui.party}</Link> : null}
            {shipment.bookings[0] ? <Link className={actionLinkClass} to={`/bookings/${shipment.bookings[0]}`}>{ui.viewBooking}</Link> : null}
            <Link className={actionLinkClass} to={`/cargo?search=${encodeURIComponent(shipment.shipment_number)}`}>{ui.cargoPackages}</Link>
            <Link className={actionLinkClass} to={`/containers?search=${encodeURIComponent(shipment.shipment_number)}`}>{ui.containers}</Link>
            <Link className={actionLinkClass} to={`/bills-of-lading?search=${encodeURIComponent(shipment.shipment_number)}`}>{ui.viewBl}</Link>
          </div>
        </div>
        <div className="rounded-lg border bg-background p-4 min-w-56">
          <div className="text-sm text-muted-foreground">{ui.status}</div>
          <div className="text-2xl font-semibold">{statusLabels[shipment.status]}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="rounded-lg border bg-background p-4">
          <div className="text-sm text-muted-foreground">{ui.operation}</div>
          <div className="text-lg font-medium">{shipment.operation_type}</div>
        </div>
        <div className="rounded-lg border bg-background p-4">
          <div className="text-sm text-muted-foreground">{ui.bookings}</div>
          <div className="text-lg font-medium">{bookings.length}</div>
        </div>
        <div className="rounded-lg border bg-background p-4">
          <div className="text-sm text-muted-foreground">{ui.containers}</div>
          <div className="text-lg font-medium">{containerRows.length}</div>
        </div>
        <div className="rounded-lg border bg-background p-4">
          <div className="text-sm text-muted-foreground">{ui.cargoPackages}</div>
          <div className="text-lg font-medium">{packages.reduce((sum, item) => sum + (item.quantity || 0), 0)}</div>
        </div>
      </div>

      <TransportOperationCard resource="shipments" id={shipment.id} value={shipment} onUpdated={(next) => setShipment(next)} />

      <Section title={ui.summary}>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-sm">
          <div><div className="text-muted-foreground">{ui.customer}</div><div>{shipment.customer_party_name || ui.noCustomer}</div></div>
          <div><div className="text-muted-foreground">{ui.route}</div><div>{shipment.route_label || ui.noRoute}</div></div>
          <div><div className="text-muted-foreground">{ui.vesselVoyage}</div><div>{shipment.vessel || ui.pending} / {shipment.voyage || ui.pending}</div></div>
          <div><div className="text-muted-foreground">{ui.closing}</div><div>{moneyDate(shipment.closing_date, ui.pending)}</div></div>
          <div><div className="text-muted-foreground">{ui.etd}</div><div>{moneyDate(shipment.etd, ui.pending)}</div></div>
          <div><div className="text-muted-foreground">{ui.eta}</div><div>{moneyDate(shipment.eta, ui.pending)}</div></div>
          <div><div className="text-muted-foreground">{ui.updated}</div><div>{shipment.updated_at}</div></div>
          <div><div className="text-muted-foreground">{ui.created}</div><div>{shipment.created_at}</div></div>
        </div>
      </Section>

      <Section title={ui.linkedBooking}>
        {bookings.length ? (
          <div className="divide-y">
            {bookings.map((booking) => (
              <Link key={booking.id} to={`/bookings/${booking.id}`} className="block py-3 first:pt-0 last:pb-0">
                <div className="font-medium">{booking.booking_number}</div>
                <div className="text-sm text-muted-foreground">{booking.customer_party_name || ui.noCustomer} · {booking.route_label || ui.noRoute} · {booking.status}</div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="text-sm text-muted-foreground">{ui.noBooking}</div>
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

      <Section title={ui.bills}>
        {bills.length ? (
          <div className="divide-y">
            {bills.map((bill) => (
              <Link key={bill.id} to={`/bills-of-lading/${bill.id}`} className="block py-3 first:pt-0 last:pb-0">
                <div className="font-medium">{bill.bl_number}</div>
                <div className="text-sm text-muted-foreground">{bill.bl_type} · {releaseLabels[bill.release_status]} · {bill.customer_party_name || ui.noCustomer}</div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="text-sm text-muted-foreground">{ui.noBills}</div>
        )}
      </Section>

      <Section title={ui.cargoPackages}>
        {cargo.length ? (
          <div className="divide-y">
            {cargo.map((item) => (
              <Link key={item.id} to={`/cargo/${item.id}`} className="block py-3 first:pt-0 last:pb-0">
                <div className="font-medium">{item.commodity || item.description}</div>
                <div className="text-sm text-muted-foreground">{item.packages} packages · {item.weight} kg · {item.volume} CBM · HS {item.hs_code || ui.pending}</div>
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
                <div className="font-medium">{item.package_type || (isEs ? "Paquete" : "Package")}</div>
                <div className="text-sm text-muted-foreground">{item.quantity} units · {item.weight} kg · {item.volume} CBM</div>
                <div className="text-xs text-muted-foreground">{item.marks_and_numbers || (isEs ? "Sin marcas" : "No marks")}</div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="text-sm text-muted-foreground">{ui.noPackages}</div>
        )}
      </Section>

      <Section title={ui.milestones}>
        {milestones.length ? (
          <div className="divide-y">
            {milestones.map((milestone) => (
              <Link key={milestone.id} to={`/milestones/${milestone.id}`} className="block py-3 first:pt-0 last:pb-0">
                <div className="font-medium">{milestone.name}</div>
                <div className="text-sm text-muted-foreground">{milestone.code || (isEs ? "Sin código" : "No code")} · {isEs ? "Vence" : "Due"} {milestone.due_date} · {milestoneLabels[milestone.status]}</div>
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

      {shipment.notes ? (
        <Section title={ui.notes}>
          <p className="text-sm whitespace-pre-wrap">{shipment.notes}</p>
        </Section>
      ) : null}
    </div>
  );
}
