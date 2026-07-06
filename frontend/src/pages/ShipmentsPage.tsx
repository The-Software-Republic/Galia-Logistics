import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api from "@/lib/api";
import { PaginaListaGen } from "@/components/PaginaListaGen";
import { GenericModal } from "@/components/modals/GenericModal";
import ShipmentDetailModal from "@/components/modals/ShipmentDetailModal";
import { useI18n } from "@/i18n";
import { useCatalog } from "@/i18n/hooks";
import { Package } from "lucide-react";
import type { Booking, PaginatedResponse, Party, Route, Shipment } from "@/lib/types";
import { Plus, Ship } from "lucide-react";

type ShipmentForm = {
  shipment_number: string;
  operation_type: Shipment["operation_type"];
  customer_party: string;
  route: string;
  bookings: string[];
  status: Shipment["status"];
  vessel: string;
  voyage: string;
  closing_date: string;
  etd: string;
  eta: string;
  notes: string;
};

const emptyForm: ShipmentForm = {
  shipment_number: "",
  operation_type: "LCL",
  customer_party: "",
  route: "",
  bookings: [],
  status: "draft",
  vessel: "",
  voyage: "",
  closing_date: "",
  etd: "",
  eta: "",
  notes: "",
};

function unwrap<T>(data: PaginatedResponse<T> | T[]): T[] {
  return Array.isArray(data) ? data : data.results;
}

function shipmentPayload(form: ShipmentForm) {
  return {
    shipment_number: form.shipment_number.trim(),
    operation_type: form.operation_type,
    customer_party: form.customer_party || null,
    route: form.route || null,
    bookings: form.bookings,
    status: form.status,
    vessel: form.vessel.trim(),
    voyage: form.voyage.trim(),
    closing_date: form.closing_date || null,
    etd: form.etd || null,
    eta: form.eta || null,
    notes: form.notes.trim(),
  };
}

const actionLinkClass = "rounded-md border px-3 py-2 text-sm hover:bg-muted";

export default function ShipmentsPage() {
  const { locale } = useI18n();
  const [searchParams, setSearchParams] = useSearchParams();
  const statusLabel = (status: Shipment["status"]) => {
    if (status === "draft") return isEs ? "Borrador" : "Draft";
    if (status === "planned") return isEs ? "Planificado" : "Planned";
    if (status === "booked") return isEs ? "Reservado" : "Booked";
    if (status === "in_transit") return isEs ? "En tránsito" : "In transit";
    if (status === "arrived") return isEs ? "Llegado" : "Arrived";
    if (status === "completed") return isEs ? "Completado" : "Completed";
    return isEs ? "Cancelado" : "Cancelled";
  };
  const ui = {
    title: "Shipments",
    description: isEs ? "Expedientes operativos de shipment y consolidación." : "Shipment and consolidation operational files.",
    shipments: "Shipments",
    inTransit: isEs ? "En tránsito" : "In transit",
    linkedBookings: isEs ? "Bookings vinculados" : "Linked bookings",
    visible: isEs ? "Visibles" : "Visible",
    newShipment: isEs ? "Nuevo shipment" : "New shipment",
    directory: isEs ? "Directorio de shipments" : "Shipment directory",
    listDescription: isEs ? "Listado de shipments con accesos directos y acciones rápidas." : "Shipment list with direct links and quick actions.",
    shipment: "Shipment",
    customer: isEs ? "Cliente" : "Customer",
    route: isEs ? "Ruta" : "Route",
    status: isEs ? "Estado" : "Status",
    viewShipment: "Ver shipment",
    viewTimeline: "Ver timeline",
    viewBooking: "Ver booking",
    viewBL: "Ver BL",
    edit: catalog.actions.edit,
    detail: isEs ? "Detalle" : "Detail",
    editShipment: "Editar shipment",
    createShipment: "Crear shipment",
    cancelEdit: isEs ? "Cancelar edición" : "Cancel edit",
    shipmentNumber: isEs ? "Número de shipment *" : "Shipment number *",
    customerOptional: isEs ? "Cliente opcional" : "Customer optional",
    routeOptional: isEs ? "Ruta opcional" : "Route optional",
    notes: isEs ? "Notas operativas" : "Operational notes",
    saveChanges: catalog.actions.save,
    create: "Crear shipment",
    viewShipmentTitle: "Ver shipment",
    noCustomer: isEs ? "Sin cliente" : "No customer",
    noRoute: "Sin ruta",
    cargo: "Cargo",
    containers: "Containers",
    milestones: "Milestones",
    events: "Events",
    noShipments: isEs ? "No hay shipments." : "No shipments found.",
  };
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [parties, setParties] = useState<Party[]>([]);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Shipment | null>(null);
  const [viewing, setViewing] = useState<Shipment | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  useEffect(() => {
    const detailId = searchParams.get("detail");
    if (!detailId) return;
    const match = shipments.find((shipment) => shipment.id === detailId);
    if (match) {
      setViewing(match);
    }
  }, [searchParams, shipments]);

  useEffect(() => {
    if (searchParams.get("create") !== "1") return;
    const bookingId = searchParams.get("fromBooking");
    if (bookingId) {
      const sourceBooking = bookings.find((booking) => booking.id === bookingId);
      if (!sourceBooking) return;
      setForm({
        ...emptyForm,
        customer_party: sourceBooking.customer_party || "",
        route: sourceBooking.route || "",
        bookings: [sourceBooking.id],
        notes: sourceBooking.notes || "",
      });
    }
    setFormOpen(true);
    const next = new URLSearchParams(searchParams);
    next.delete("create");
    next.delete("fromBooking");
    setSearchParams(next, { replace: true });
  }, [bookings, searchParams, setSearchParams]);
  const [form, setForm] = useState<ShipmentForm>(emptyForm);

  const inTransitCount = useMemo(
    () => shipments.filter((shipment) => shipment.status === "in_transit").length,
    [shipments]
  );

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const params = search.trim() ? { search: search.trim(), page_size: 10000 } : { page_size: 10000 };
      const [shipmentsRes, partiesRes, routesRes, bookingsRes] = await Promise.all([
        api.get<PaginatedResponse<Shipment> | Shipment[]>("/shipments/", { params }).catch(() => ({ data: [] as any })),        api.get<PaginatedResponse<Party> | Party[]>("/parties/", { params: { page_size: 1000000, summary: 1 } }).catch(() => ({ data: [] as any })),        api.get<PaginatedResponse<Route> | Route[]>("/routes/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] as any })),        api.get<PaginatedResponse<Booking> | Booking[]>("/bookings/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] as any })),      ]);
      setShipments(unwrap(shipmentsRes.data));
      setParties(unwrap(partiesRes.data));
      setRoutes(unwrap(routesRes.data));
      setBookings(unwrap(bookingsRes.data));
    } catch (e: any) {
      setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error loading shipments");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  function editShipment(shipment: Shipment) {
    setViewing(null);
    setFormOpen(true);
    setEditing(shipment);
    setForm({
      shipment_number: shipment.shipment_number ?? "",
      operation_type: shipment.operation_type ?? "LCL",
      customer_party: shipment.customer_party ?? "",
      route: shipment.route ?? "",
      bookings: shipment.bookings ?? [],
      status: shipment.status ?? "draft",
      vessel: shipment.vessel ?? "",
      voyage: shipment.voyage ?? "",
      closing_date: shipment.closing_date ?? "",
      etd: shipment.etd ?? "",
      eta: shipment.eta ?? "",
      notes: shipment.notes ?? "",
    });
  }

  function resetForm() {
    setEditing(null);
    setForm(emptyForm);
    setFormOpen(false);
  }

  async function saveShipment() {
    setError(null);
    if (!form.shipment_number.trim()) {
      setError(isEs ? "El número de shipment es obligatorio" : "Shipment number is required");
      return;
    }
    try {
      if (editing) {
        await api.patch(`/shipments/${editing.id}/`, shipmentPayload(form));
      } else {
        await api.post("/shipments/", shipmentPayload(form));
      }
      resetForm();
      await load();
    } catch (e: any) {
      setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? (isEs ? "Error guardando shipment" : "Error saving shipment"));
    }
  }

  return (
    <>
      <PaginaListaGen
        eyebrow="Operations"
        title={ui.title}
        icon={<Ship />}
        description={ui.description}
        stats={[
          { label: ui.shipments, value: shipments.length },
          { label: ui.inTransit, value: inTransitCount },
          { label: ui.linkedBookings, value: shipments.reduce((total, shipment) => total + shipment.bookings.length, 0) },
          { label: ui.visible, value: shipments.length },
        ]}
        actions={[{ label: ui.newShipment, onClick: () => { resetForm(); setFormOpen(true); }, icon: <Plus className="h-4 w-4" /> }]}
        searchValue={search}
        onSearchChange={setSearch}
        pageSize={15}
        onPageSizeChange={() => {}}
        onReset={() => setSearch("")}
        tableTitle={ui.directory}
        tableDescription={ui.listDescription}
        totalCount={shipments.length}
        page={1}
        totalPages={1}
        onPrevPage={() => {}}
        onNextPage={() => {}}
        columns={[
          { key: "shipment_number", label: ui.shipment, sortable: true },
          { key: "customer", label: ui.customer, sortable: true },
          { key: "route", label: ui.route, sortable: true },
          { key: "status", label: ui.status, sortable: true },
        ]}
        onRowDoubleClick={(index) => {
          const shipment = shipments[index];
          if (shipment) setViewing(shipment);
        }}
        onRowLongPress={(index) => {
          const shipment = shipments[index];
          if (shipment) editShipment(shipment);
        }}
      >
        {shipments.map((shipment) => (
          <tr key={shipment.id} className="border-b last:border-0">
            <td className="px-4 py-4">
              <div className="font-medium">{shipment.shipment_number}</div>
              <div className="text-xs text-muted-foreground">{shipment.operation_type}</div>
            </td>
            <td className="px-4 py-4 text-sm text-muted-foreground">{shipment.customer_party_name || ui.noCustomer}</td>
            <td className="px-4 py-4 text-sm text-muted-foreground">{shipment.route_label || ui.noRoute}</td>
            <td className="px-4 py-4 text-sm text-muted-foreground">{statusLabel(shipment.status)}</td>
            <td className="px-4 py-4">
              <div className="flex flex-wrap justify-end gap-2">
                <Link className={actionLinkClass} to={`/shipments/${shipment.id}`}>{ui.viewShipment}</Link>
                <Link className={actionLinkClass} to={`/shipments/${shipment.id}/timeline`}>{ui.viewTimeline}</Link>
                {shipment.bookings[0] ? <Link className={actionLinkClass} to={`/bookings/${shipment.bookings[0]}`}>{ui.viewBooking}</Link> : null}
                <Link className={actionLinkClass} to={`/cargo?search=${encodeURIComponent(shipment.shipment_number)}`}>{ui.cargo}</Link>
                <Link className={actionLinkClass} to={`/containers?search=${encodeURIComponent(shipment.shipment_number)}`}>{ui.containers}</Link>
                <Link className={actionLinkClass} to={`/bills-of-lading?search=${encodeURIComponent(shipment.shipment_number)}`}>{ui.viewBL}</Link>
                <button className="px-3 py-2 rounded border text-sm" onClick={() => editShipment(shipment)}>{ui.edit}</button>
                <button className="px-3 py-2 rounded border text-sm" onClick={() => setViewing(shipment)}>{ui.detail}</button>
              </div>
            </td>
          </tr>
        ))}
      </PaginaListaGen>

      <GenericModal open={formOpen} onOpenChange={(open) => { if (!open) resetForm(); else setFormOpen(true); }} title={editing ? ui.editShipment : ui.createShipment} maxWidth="sm:max-w-3xl">
        <div className="max-h-[75vh] overflow-y-auto space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-medium">{editing ? ui.editShipment : ui.createShipment}</h2>
          {editing ? (
            <button className="text-sm underline" onClick={resetForm}>
              {ui.cancelEdit}
            </button>
          ) : null}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input className="border rounded px-3 py-2" placeholder={ui.shipmentNumber} value={form.shipment_number} onChange={(event) => setForm((prev) => ({ ...prev, shipment_number: event.target.value }))} />
          <select className="border rounded px-3 py-2" value={form.operation_type} onChange={(event) => setForm((prev) => ({ ...prev, operation_type: event.target.value as Shipment["operation_type"] }))}>
            <option value="LCL">LCL</option>
            <option value="FCL">FCL</option>
          </select>
          <select className="border rounded px-3 py-2" value={form.status} onChange={(event) => setForm((prev) => ({ ...prev, status: event.target.value as Shipment["status"] }))}>
            {(["draft", "planned", "booked", "in_transit", "arrived", "completed", "cancelled"] as Shipment["status"][]).map((value) => (
              <option key={value} value={value}>{statusLabel(value)}</option>
            ))}
          </select>
          <select className="border rounded px-3 py-2" value={form.customer_party} onChange={(event) => setForm((prev) => ({ ...prev, customer_party: event.target.value }))}>
            <option value="">{ui.customerOptional}</option>
            {parties.map((party) => (
              <option key={party.id} value={party.id}>{party.name}</option>
            ))}
          </select>
          <select className="border rounded px-3 py-2" value={form.route} onChange={(event) => setForm((prev) => ({ ...prev, route: event.target.value }))}>
            <option value="">{ui.routeOptional}</option>
            {routes.map((route) => (
              <option key={route.id} value={route.id}>{route.origin_location_name || route.origin_country} - {route.destination_location_name || route.destination_country}</option>
            ))}
          </select>
          <select
            className="border rounded px-3 py-2"
            multiple
            value={form.bookings}
            onChange={(event) => setForm((prev) => ({ ...prev, bookings: Array.from(event.target.selectedOptions, (option) => option.value) }))}
          >
            {bookings.map((booking) => (
              <option key={booking.id} value={booking.id}>{booking.booking_number}</option>
            ))}
          </select>
          <input className="border rounded px-3 py-2" placeholder="Vessel" value={form.vessel} onChange={(event) => setForm((prev) => ({ ...prev, vessel: event.target.value }))} />
          <input className="border rounded px-3 py-2" placeholder="Voyage" value={form.voyage} onChange={(event) => setForm((prev) => ({ ...prev, voyage: event.target.value }))} />
          <input className="border rounded px-3 py-2" type="date" value={form.closing_date} onChange={(event) => setForm((prev) => ({ ...prev, closing_date: event.target.value }))} />
          <input className="border rounded px-3 py-2" type="date" value={form.etd} onChange={(event) => setForm((prev) => ({ ...prev, etd: event.target.value }))} />
          <input className="border rounded px-3 py-2" type="date" value={form.eta} onChange={(event) => setForm((prev) => ({ ...prev, eta: event.target.value }))} />
        </div>
        <textarea className="border rounded px-3 py-2 w-full" placeholder={ui.notes} value={form.notes} onChange={(event) => setForm((prev) => ({ ...prev, notes: event.target.value }))} />
        <button className="px-4 py-2 rounded bg-primary text-primary-foreground disabled:opacity-50" onClick={() => void saveShipment()} disabled={loading}>
          {editing ? ui.saveChanges : ui.create}
        </button>
        </div>
      </GenericModal>

      <ShipmentDetailModal
        open={!!viewing}
        shipment={viewing}
        onOpenChange={(open) => {
          if (!open) {
            setViewing(null);
            if (searchParams.get("detail")) {
              const next = new URLSearchParams(searchParams);
              next.delete("detail");
              setSearchParams(next, { replace: true });
            }
          }
        }}
      />
      <GenericModal open={false && !!viewing} onOpenChange={(open) => !open && setViewing(null)} title={ui.viewShipmentTitle} maxWidth="sm:max-w-2xl">
        {viewing ? (
          <div className="max-h-[70vh] space-y-4 overflow-y-auto">
            <div className="rounded-lg border bg-card p-4">
              <h2 className="text-lg font-semibold">{viewing.shipment_number}</h2>
              <p className="text-sm text-muted-foreground">{viewing.customer_party_name || ui.noCustomer} · {viewing.route_label || ui.noRoute}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link className={actionLinkClass} to={`/shipments/${viewing.id}`}>{ui.viewShipment}</Link>
              <Link className={actionLinkClass} to={`/shipments/${viewing.id}/timeline`}>{ui.viewTimeline}</Link>
              {viewing.bookings[0] ? <Link className={actionLinkClass} to={`/bookings/${viewing.bookings[0]}`}>{ui.viewBooking}</Link> : null}
              <Link className={actionLinkClass} to={`/cargo?search=${encodeURIComponent(viewing.shipment_number)}`}>{ui.cargo}</Link>
              <Link className={actionLinkClass} to={`/containers?search=${encodeURIComponent(viewing.shipment_number)}`}>{ui.containers}</Link>
              <Link className={actionLinkClass} to={`/bills-of-lading?search=${encodeURIComponent(viewing.shipment_number)}`}>{ui.viewBL}</Link>
              <Link className={actionLinkClass} to={`/milestones?search=${encodeURIComponent(viewing.shipment_number)}`}>{ui.milestones}</Link>
              <Link className={actionLinkClass} to={`/event-trackings?search=${encodeURIComponent(viewing.shipment_number)}`}>{ui.events}</Link>
            </div>
          </div>
        ) : null}
      </GenericModal>
    </>
  );
}
