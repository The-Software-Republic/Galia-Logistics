import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import api from "@/lib/api";
import { PaginaListaGen } from "@/components/PaginaListaGen";
import { GenericModal } from "@/components/modals/GenericModal";
import BookingDetailModal from "@/components/modals/BookingDetailModal";
import { useI18n } from "@/i18n";
import { useCatalog } from "@/i18n/hooks";
import { BookOpen } from "lucide-react";
import type { Booking, PaginatedResponse, Party, Quotation, Route } from "@/lib/types";
import { getBadgeClass } from "@/lib/badge-utils";
import { Plus, Package } from "lucide-react";

type BookingForm = {
  booking_number: string;
  customer_party: string;
  quotation: string;
  route: string;
  status: Booking["status"];
  notes: string;
};

const emptyForm: BookingForm = {
  booking_number: "",
  customer_party: "",
  quotation: "",
  route: "",
  status: "draft",
  notes: "",
};

function unwrap<T>(data: PaginatedResponse<T> | T[]): T[] {
  return Array.isArray(data) ? data : data.results;
}

function bookingPayload(form: BookingForm) {
  return {
    booking_number: form.booking_number.trim(),
    customer_party: form.customer_party,
    quotation: form.quotation || null,
    route: form.route || null,
    status: form.status,
    notes: form.notes.trim(),
  };
}

const actionLinkClass = "rounded-md border px-3 py-2 text-sm hover:bg-muted";

function routeLabel(route?: Route | null, isEs = false) {
  if (!route) return "Sin ruta";
  return `${route.origin_location_code || route.origin_location_name || route.origin_country} → ${route.destination_location_code || route.destination_location_name || route.destination_country}`;
}

function routeSubtitle(route?: Route | null, isEs = false) {
  if (!route) return "Sin ruta";
  return `${route.origin_location_name || route.origin_country} (${route.origin_country}) → ${route.destination_location_name || route.destination_country} (${route.destination_country})`;
}

export default function BookingsPage() {
  const { locale } = useI18n();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const ui = {
    eyebrow: isEs ? "Operaciones" : "Operations",
    title: isEs ? "Reservas" : "Bookings",
    description: isEs ? "Listado y alta básica de reservas NVOCC." : "Basic NVOCC booking list and creation.",
    newBooking: isEs ? "Nueva reserva" : "New booking",
    confirmed: isEs ? "Confirmadas" : "Confirmed",
    linkedQuotations: isEs ? "Cotizaciones vinculadas" : "Linked quotations",
    visible: isEs ? "Visibles" : "Visible",
    bookingDirectory: isEs ? "Directorio de reservas" : "Booking directory",
    bookingDirectoryDesc: isEs ? "Reservas NVOCC con acciones rápidas." : "NVOCC bookings with quick actions.",
    booking: isEs ? "Reserva" : "Booking",
    customer: isEs ? "Cliente" : "Customer",
    route: isEs ? "Ruta" : "Route",
    status: isEs ? "Estado" : "Status",
    viewBooking: isEs ? "Ver reserva" : "View booking",
    quotation: isEs ? "Cotización" : "Quotation",
    edit: catalog.actions.edit,
    detail: isEs ? "Detalle" : "Detail",
    reload: "Recargar",
    noBookings: isEs ? "No hay reservas." : "No bookings found.",
    list: isEs ? "Listado" : "List",
    createTitle: isEs ? "Crear reserva" : "Create booking",
    editTitle: isEs ? "Editar reserva" : "Edit booking",
    cancelEdit: isEs ? "Cancelar edición" : "Cancel edit",
    bookingNumber: isEs ? "Número de reserva *" : "Booking number *",
    customerParty: isEs ? "Party cliente *" : "Customer party *",
    quotationOptional: isEs ? "Cotización opcional" : "Quotation optional",
    routeOptional: isEs ? "Ruta opcional" : "Route optional",
    operationalNotes: isEs ? "Notas operativas" : "Operational notes",
    saveChanges: catalog.actions.save,
    create: isEs ? "Crear reserva" : "Create booking",
    noCustomer: isEs ? "Sin cliente" : "No customer",
    noRoute: "Sin ruta",
    noQuotation: isEs ? "Sin cotización" : "No quotation",
    party: "Party",
    shipment: "Shipment",
  };
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [parties, setParties] = useState<Party[]>([]);
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Booking | null>(null);
  const [viewing, setViewing] = useState<Booking | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  useEffect(() => {
    const detailId = searchParams.get("detail");
    if (!detailId) return;
    const match = bookings.find((booking) => booking.id === detailId);
    if (match) {
      setViewing(match);
    }
  }, [bookings, searchParams]);

  useEffect(() => {
    if (searchParams.get("create") !== "1") return;
    const quotationId = searchParams.get("fromQuotation");
    if (quotationId) {
      const sourceQuotation = quotations.find((quotation) => quotation.id === quotationId);
      if (!sourceQuotation) return;
      setForm({
        ...emptyForm,
        quotation: sourceQuotation.id,
        customer_party: sourceQuotation.customer_party || "",
        route: sourceQuotation.route || "",
        notes: sourceQuotation.notes || "",
      });
    }
    setFormOpen(true);
    const next = new URLSearchParams(searchParams);
    next.delete("create");
    next.delete("fromQuotation");
    setSearchParams(next, { replace: true });
  }, [quotations, searchParams, setSearchParams]);
  const [form, setForm] = useState<BookingForm>(emptyForm);
  const statusLabel = (status: Booking["status"]) => {
    if (status === "draft") return isEs ? "Borrador" : "Draft";
    if (status === "requested") return isEs ? "Solicitado" : "Requested";
    if (status === "confirmed") return isEs ? "Confirmado" : "Confirmed";
    if (status === "cancelled") return isEs ? "Cancelado" : "Cancelled";
    return isEs ? "Completado" : "Completed";
  };

  const renderStatusBadge = (status: Booking["status"]) => (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${getBadgeClass(status, "status")}`}>
      {statusLabel(status)}
    </span>
  );

  const confirmedCount = useMemo(() => bookings.filter((booking) => booking.status === "confirmed").length, [bookings]);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const params = search.trim() ? { search: search.trim(), page_size: 10000 } : { page_size: 10000 };
      const [bookingsRes, partiesRes, quotationsRes, routesRes] = await Promise.all([
        api.get<PaginatedResponse<Booking> | Booking[]>("/bookings/", { params }).catch(() => ({ data: [] as any })),        api.get<PaginatedResponse<Party> | Party[]>("/parties/", { params: { page_size: 1000000, summary: 1 } }).catch(() => ({ data: [] as any })),        api.get<PaginatedResponse<Quotation> | Quotation[]>("/quotations/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] as any })),        api.get<PaginatedResponse<Route> | Route[]>("/routes/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] as any })),      ]);
      setBookings(unwrap(bookingsRes.data));
      setParties(unwrap(partiesRes.data));
      setQuotations(unwrap(quotationsRes.data));
      setRoutes(unwrap(routesRes.data));
    } catch (e: any) {
      setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? (isEs ? "Error al cargar bookings" : "Error loading bookings"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  function editBooking(booking: Booking) {
    setViewing(null);
    setFormOpen(true);
    setEditing(booking);
    setForm({
      booking_number: booking.booking_number ?? "",
      customer_party: booking.customer_party,
      quotation: booking.quotation ?? "",
      route: booking.route ?? "",
      status: booking.status ?? "draft",
      notes: booking.notes ?? "",
    });
  }

  function resetForm() {
    setEditing(null);
    setForm(emptyForm);
    setFormOpen(false);
  }

  async function saveBooking() {
    setError(null);
    if (!form.booking_number.trim() || !form.customer_party) {
      setError(isEs ? "El número de booking y el cliente son obligatorios" : "Booking number and customer are required");
      return;
    }
    try {
      if (editing) await api.patch(`/bookings/${editing.id}/`, bookingPayload(form));
      else await api.post("/bookings/", bookingPayload(form));
      resetForm();
      await load();
    } catch (e: any) {
      setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? (isEs ? "Error guardando booking" : "Error saving booking"));
    }
  }

  return (
    <>
      <PaginaListaGen
        eyebrow={ui.eyebrow}
        title={ui.title}
        icon={<Package />}
        description={ui.description}
        stats={[
          { label: ui.booking, value: bookings.length },
          { label: ui.confirmed, value: confirmedCount },
          { label: ui.linkedQuotations, value: bookings.filter((booking) => booking.quotation).length },
          { label: ui.visible, value: bookings.length },
        ]}
        actions={[{ label: ui.newBooking, onClick: () => { resetForm(); setFormOpen(true); }, icon: <Plus className="h-4 w-4" /> }]}
        searchValue={search}
        onSearchChange={setSearch}
        pageSize={15}
        onPageSizeChange={() => {}}
        onReset={() => setSearch("")}
        tableTitle={ui.bookingDirectory}
        tableDescription={ui.bookingDirectoryDesc}
        totalCount={bookings.length}
        page={1}
        totalPages={1}
        onPrevPage={() => {}}
        onNextPage={() => {}}
        columns={[
          { key: "booking_number", label: ui.booking, sortable: true },
          { key: "customer", label: ui.customer, sortable: true },
          { key: "route", label: ui.route, sortable: true },
          { key: "status", label: ui.status, sortable: true },
        ]}
        onRowDoubleClick={(index) => { const booking = bookings[index]; if (booking) setViewing(booking); }}
        onRowLongPress={(index) => { const booking = bookings[index]; if (booking) editBooking(booking); }}
      >
        {bookings.map((booking) => (
          <tr key={booking.id} className="border-b last:border-0">
            <td className="px-4 py-4">
              <div className="font-medium">{booking.booking_number}</div>
              <div className="text-xs text-muted-foreground">{booking.quotation_number || ui.noQuotation}</div>
            </td>
            <td className="px-4 py-4 text-sm text-muted-foreground">{booking.customer_party_name || ui.noCustomer}</td>
            <td className="px-4 py-4 text-sm text-muted-foreground">{routeLabel(routes.find((route) => route.id === booking.route) || null, isEs)}<div className="text-xs">{routeSubtitle(routes.find((route) => route.id === booking.route) || null, isEs)}</div></td>
            <td className="px-4 py-4 text-sm">{renderStatusBadge(booking.status)}</td>
            <td className="px-4 py-4">
              <div className="flex flex-wrap justify-end gap-2">
                <Link className={actionLinkClass} to={`/bookings/${booking.id}`}>{ui.viewBooking}</Link>
                {booking.quotation ? <Link className={actionLinkClass} to={`/quotations/${booking.quotation}`}>{ui.quotation}</Link> : null}
                <button className="px-3 py-2 rounded border text-sm" onClick={() => editBooking(booking)}>{ui.edit}</button>
                <button className="px-3 py-2 rounded border text-sm" onClick={() => setViewing(booking)}>{ui.detail}</button>
              </div>
            </td>
          </tr>
        ))}
      </PaginaListaGen>

      <GenericModal open={formOpen} onOpenChange={(open) => { if (!open) resetForm(); else setFormOpen(true); }} title={editing ? ui.editTitle : ui.createTitle} maxWidth="sm:max-w-3xl">
        <div className="max-h-[75vh] overflow-y-auto space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-medium">{editing ? ui.editTitle : ui.createTitle}</h2>
            {editing ? <button className="text-sm underline" onClick={resetForm}>{ui.cancelEdit}</button> : null}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input className="border rounded px-3 py-2" placeholder={ui.bookingNumber} value={form.booking_number} onChange={(event) => setForm((prev) => ({ ...prev, booking_number: event.target.value }))} />
            <select className="border rounded px-3 py-2" value={form.customer_party} onChange={(event) => setForm((prev) => ({ ...prev, customer_party: event.target.value }))}>
              <option value="">{ui.customerParty}</option>
              {parties.map((party) => <option key={party.id} value={party.id}>{party.name}</option>)}
            </select>
            <select className="border rounded px-3 py-2" value={form.quotation} onChange={(event) => setForm((prev) => ({ ...prev, quotation: event.target.value }))}>
              <option value="">{ui.quotationOptional}</option>
              {quotations.map((quotation) => <option key={quotation.id} value={quotation.id}>{quotation.quotation_number || quotation.title}</option>)}
            </select>
            <select className="border rounded px-3 py-2" value={form.route} onChange={(event) => setForm((prev) => ({ ...prev, route: event.target.value }))}>
              <option value="">{ui.routeOptional}</option>
              {routes.map((route) => <option key={route.id} value={route.id}>{route.origin_location_name || route.origin_country} - {route.destination_location_name || route.destination_country}</option>)}
            </select>
            <select className="border rounded px-3 py-2" value={form.status} onChange={(event) => setForm((prev) => ({ ...prev, status: event.target.value as Booking["status"] }))}>
              {(["draft", "requested", "confirmed", "cancelled", "completed"] as Booking["status"][]).map((value) => <option key={value} value={value}>{statusLabel(value)}</option>)}
            </select>
          </div>
          <textarea className="border rounded px-3 py-2 w-full" placeholder={ui.operationalNotes} value={form.notes} onChange={(event) => setForm((prev) => ({ ...prev, notes: event.target.value }))} />
          <button className="px-4 py-2 rounded bg-primary text-primary-foreground disabled:opacity-50" onClick={() => void saveBooking()} disabled={loading}>
            {editing ? ui.saveChanges : ui.create}
          </button>
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
        </div>
      </GenericModal>

      <div className="bg-background rounded-lg border">
        <div className="p-4 flex items-center justify-between">
          <h2 className="font-medium">{ui.list}</h2>
          <button className="text-sm underline" onClick={() => void load()} disabled={loading}>{ui.reload}</button>
        </div>
        <div className="divide-y">
          {bookings.map((booking) => (
            <div key={booking.id} className="p-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div className="min-w-0">
                <div className="font-medium truncate">{booking.booking_number}</div>
                <div className="text-sm text-muted-foreground">{booking.customer_party_name || ui.noCustomer} · {booking.route_label || ui.noRoute}</div>
                <div className="text-xs text-muted-foreground">{statusLabel(booking.status)} · {booking.quotation_number || ui.noQuotation}</div>
              </div>
              <div className="flex gap-2 flex-wrap">
                <Link className={actionLinkClass} to={`/bookings/${booking.id}`}>{ui.viewBooking}</Link>
                {booking.quotation ? <Link className={actionLinkClass} to={`/quotations/${booking.quotation}`}>{ui.quotation}</Link> : null}
                <Link className={actionLinkClass} to={`/shipments?search=${encodeURIComponent(booking.booking_number)}`}>{ui.shipment}</Link>
                <Link className={actionLinkClass} to={`/parties?search=${encodeURIComponent(booking.customer_party_name || booking.customer_party)}`}>{ui.party}</Link>
                {booking.route ? <Link className={actionLinkClass} to={`/routes?search=${encodeURIComponent(booking.route_label || booking.route)}`}>{ui.route}</Link> : null}
                <button className="px-3 py-2 rounded border text-sm" onClick={() => editBooking(booking)}>{ui.edit}</button>
                <button className="px-3 py-2 rounded border text-sm" onClick={() => setViewing(booking)}>{ui.detail}</button>
              </div>
            </div>
          ))}
          {bookings.length === 0 && !loading ? <div className="p-4 text-sm text-muted-foreground">{ui.noBookings}</div> : null}
        </div>
      </div>

      <BookingDetailModal
        open={!!viewing}
        booking={viewing}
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
        onCreateShipment={(booking) => {
          setViewing(null);
          navigate(`/shipments?create=1&fromBooking=${encodeURIComponent(booking.id)}`);
        }}
      />
      <GenericModal open={false && !!viewing} onOpenChange={(open) => !open && setViewing(null)} title={ui.viewBooking} maxWidth="sm:max-w-2xl">
        {viewing ? (
          <div className="max-h-[70vh] space-y-4 overflow-y-auto">
            <div className="rounded-lg border bg-card p-4">
              <h2 className="text-lg font-semibold">{viewing.booking_number}</h2>
              <p className="text-sm text-muted-foreground">{viewing.customer_party_name || ui.noCustomer} · {viewing.route_label || ui.noRoute}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link className={actionLinkClass} to={`/bookings/${viewing.id}`}>{ui.viewBooking}</Link>
              {viewing.quotation ? <Link className={actionLinkClass} to={`/quotations/${viewing.quotation}`}>{ui.quotation}</Link> : null}
              <Link className={actionLinkClass} to={`/shipments?search=${encodeURIComponent(viewing.booking_number)}`}>{ui.shipment}</Link>
              <Link className={actionLinkClass} to={`/parties?search=${encodeURIComponent(viewing.customer_party_name || viewing.customer_party)}`}>{ui.party}</Link>
            </div>
          </div>
        ) : null}
      </GenericModal>
    </>
  );
}
