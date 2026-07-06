import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api from "@/lib/api";
import { GenericModal } from "@/components/modals/GenericModal";
import { PlantillaListaGen } from "@/components/PlantillaListaGen";
import { SelectableItem } from "@/components/SelectableItem";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useI18n } from "@/i18n";
import { useCatalog } from "@/i18n/hooks";
import { Activity } from "lucide-react";
import * as XLSX from "xlsx";
import type { EventTracking, EventType, PaginatedResponse, Shipment, Booking, Container, Milestone } from "@/lib/types";

type EventForm = {
  event_code: string;
  event_type: EventType;
  event_timestamp: string;
  location: string;
  source: string;
  notes: string;
  shipment: string;
  booking: string | null;
  container: string | null;
  milestone: string | null;
};

const emptyForm: EventForm = {
  event_code: "",
  event_type: "operational",
  event_timestamp: new Date().toISOString().slice(0, 16),
  location: "",
  source: "system",
  notes: "",
  shipment: "",
  booking: null,
  container: null,
  milestone: null,
};

function unwrap<T>(data: PaginatedResponse<T> | T[]): T[] {
  return Array.isArray(data) ? data : data.results;
}

function errorMessage(e: any, fallback: string) {
  const data = e?.response?.data;
  if (!data) return e?.message ?? fallback;
  if (typeof data === "string") return data;
  if (Array.isArray(data)) return data.join(", ");
  if (typeof data.detail === "string") return data.detail;
  return Object.entries(data)
    .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(", ") : String(value)}`)
    .join(" · ");
}

type ExternalFilters = {
  eventType: string;
  source: string;
};

function EventFilters({
  filters,
  onFiltersChange,
  eventTypes,
  sources,
  isEs,
}: {
  filters: ExternalFilters;
  onFiltersChange: (filters: ExternalFilters) => void;
  eventTypes: string[];
  sources: string[];
  isEs: boolean;
}) {
  const hasFilters = filters.eventType !== "" || filters.source !== "";
  return (
    <div className="flex flex-wrap gap-3 items-center">
      <select
        value={filters.eventType}
        onChange={(e) => onFiltersChange({ ...filters, eventType: e.target.value })}
        className="rounded-lg border bg-background px-3 py-2 text-sm"
      >
        <option value="">{isEs ? "Todos los tipos" : "All Event Types"}</option>
        {eventTypes.map((type) => (
          <option key={type} value={type}>
            {type}
          </option>
        ))}
      </select>

      <select
        value={filters.source}
        onChange={(e) => onFiltersChange({ ...filters, source: e.target.value })}
        className="rounded-lg border bg-background px-3 py-2 text-sm"
      >
        <option value="">{isEs ? "Todos los orígenes" : "All Sources"}</option>
        {sources.map((source) => (
          <option key={source} value={source}>
            {source}
          </option>
        ))}
      </select>

      {hasFilters && (
        <button
          className="text-sm text-muted-foreground hover:text-foreground underline"
          onClick={() => onFiltersChange({ eventType: "", source: "" })}
          type="button"
        >
          {isEs ? "Limpiar filtros" : "Clear filters"}
        </button>
      )}
    </div>
  );
}

export default function EventTrackingPage() {
  const { locale } = useI18n();

  // Data state
  const [events, setEvents] = useState<EventTracking[]>([]);
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [containers, setContainers] = useState<Container[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);

  // UI state
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  // Modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<EventTracking | null>(null);
  const [viewing, setViewing] = useState<EventTracking | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EventTracking | null>(null);

  // Form state
  const [form, setForm] = useState<EventForm>(emptyForm);

  // Filter state
  const [filters, setFilters] = useState<ExternalFilters>({ eventType: "", source: "" });

  // UI text
  const ui = {
    title: isEs ? "Seguimiento de eventos" : "Event tracking",
    subtitle: isEs ? "Eventos operativos para shipments, bookings, containers e hitos." : "Operational events for shipments, bookings, containers and milestones.",
    search: isEs ? "Buscar eventos..." : "Search events...",
    newEvent: isEs ? "Nuevo evento" : "New event",
    editEvent: isEs ? "Editar evento" : "Edit event",
    createEvent: isEs ? "Crear evento" : "Create event",
    cancel: catalog.actions.cancel,
    noEvents: isEs ? "No se encontraron eventos." : "No events found.",
    eventCode: isEs ? "Código de evento *" : "Event code *",
    eventType: isEs ? "Tipo de evento *" : "Event type *",
    timestamp: isEs ? "Fecha y hora *" : "Timestamp *",
    location: isEs ? "Ubicación" : "Location",
    source: isEs ? "Origen" : "Source",
    shipment: "Shipment *",
    booking: "Booking",
    container: "Container",
    milestone: isEs ? "Hito" : "Milestone",
    notes: isEs ? "Notas" : "Notes",
    selectShipment: isEs ? "Seleccionar shipment" : "Select shipment",
    none: isEs ? "Ninguno" : "None",
    edit: catalog.actions.edit,
    delete: catalog.actions.delete,
    deleteEvent: isEs ? "Eliminar evento" : "Delete event",
    viewEvent: isEs ? "Ver evento" : "View event",
  };

  const typeLabel: Record<EventType, string> = {
    operational: isEs ? "Operativo" : "Operational",
    document: isEs ? "Documento" : "Document",
    customs: isEs ? "Aduana" : "Customs",
    carrier: "Carrier",
    warehouse: isEs ? "Almacén" : "Warehouse",
    exception: isEs ? "Excepción" : "Exception",
  };

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const params = search.trim() ? { search: search.trim(), page_size: 10000 } : { page_size: 10000 };
      const [eventsRes, shipmentsRes, bookingsRes, containersRes, milestonesRes] = await Promise.all([
        api.get<PaginatedResponse<EventTracking> | EventTracking[]>("/event-trackings/", { params }),
        api.get<PaginatedResponse<Shipment> | Shipment[]>("/shipments/", { params: { page_size: 1000000 } }),
        api.get<PaginatedResponse<Booking> | Booking[]>("/bookings/", { params: { page_size: 1000000 } }),
        api.get<PaginatedResponse<Container> | Container[]>("/containers/", { params: { page_size: 1000000 } }),
        api.get<PaginatedResponse<Milestone> | Milestone[]>("/milestones/", { params: { page_size: 1000000 } }),
      ]);
      setEvents(unwrap(eventsRes.data));
      setShipments(unwrap(shipmentsRes.data));
      setBookings(unwrap(bookingsRes.data));
      setContainers(unwrap(containersRes.data));
      setMilestones(unwrap(milestonesRes.data));
    } catch (e: any) {
      setError(errorMessage(e, isEs ? "Error cargando eventos" : "Error loading events"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  // Extract unique event types and sources
  const eventTypes = useMemo(
    () => [...new Set(events.map((e) => e.event_type))].sort(),
    [events]
  );

  const sources = useMemo(
    () => [...new Set(events.map((e) => e.source))].sort(),
    [events]
  );

  // Filter events based on search and external filters
  const filteredEvents = useMemo(() => {
    const term = search.trim().toLowerCase();
    return events.filter((event) => {
      // External filters
      if (filters.eventType && event.event_type !== filters.eventType) return false;
      if (filters.source && event.source !== filters.source) return false;

      // Search term
      if (!term) return true;
      const haystack = [
        event.event_code,
        event.location,
        event.source,
        event.notes,
        event.shipment,
        event.booking,
        event.container,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(term);
    });
  }, [events, search, filters]);

  function downloadBlob(filename: string, mime: string, content: string) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  }

  function exportEvents(format: "json" | "csv" | "xlsx", exportItems: EventTracking[] = filteredEvents) {
    const stamp = new Date().toISOString().slice(0, 10);
    const rows = exportItems.map((event) => ({
      event_code: event.event_code,
      event_type: event.event_type,
      timestamp: event.event_timestamp,
      location: event.location,
      source: event.source,
      shipment: event.shipment || "",
      booking: event.booking || "",
      container: event.container || "",
      milestone: event.milestone || "",
      notes: event.notes || "",
    }));

    if (format === "json") {
      downloadBlob(
        `events-${stamp}.json`,
        "application/json;charset=utf-8",
        JSON.stringify(rows, null, 2)
      );
      return;
    }

    if (format === "csv") {
      const headers = Object.keys(rows[0] ?? {});
      const csv = [
        headers.join(","),
        ...rows.map((row) =>
          headers
            .map((key) => JSON.stringify(row[key as keyof typeof row] ?? ""))
            .join(",")
        ),
      ].join("\n");
      downloadBlob(`events-${stamp}.csv`, "text/csv;charset=utf-8", csv);
      return;
    }

    const workbook = XLSX.utils.book_new();
    const sheet = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(workbook, sheet, "Events");
    XLSX.writeFile(workbook, `events-${stamp}.xlsx`);
  }

  function openCreate() {
    setViewing(null);
    setDeleteTarget(null);
    setEditing(null);
    setForm(emptyForm);
    setFormOpen(true);
  }

  function startEdit(event: EventTracking) {
    setViewing(null);
    setEditing(event);
    setForm({
      event_code: event.event_code,
      event_type: event.event_type,
      event_timestamp: event.event_timestamp.slice(0, 16),
      location: event.location,
      source: event.source,
      notes: event.notes,
      shipment: event.shipment,
      booking: event.booking,
      container: event.container,
      milestone: event.milestone,
    });
    setFormOpen(true);
  }

  function resetForm() {
    setEditing(null);
    setForm(emptyForm);
    setFormOpen(false);
  }

  async function saveEvent() {
    setError(null);
    if (!form.shipment.trim()) {
      setError(isEs ? "Shipment es obligatorio" : "Shipment is required");
      return;
    }
    try {
      const payload = {
        event_code: form.event_code.trim(),
        event_type: form.event_type,
        event_timestamp: form.event_timestamp,
        location: form.location.trim(),
        source: form.source,
        notes: form.notes.trim(),
        shipment: form.shipment.trim(),
        booking: form.booking?.trim() || null,
        container: form.container?.trim() || null,
        milestone: form.milestone?.trim() || null,
      };

      if (editing) {
        await api.patch(`/event-trackings/${editing.id}/`, payload);
      } else {
        await api.post("/event-trackings/", payload);
      }
      resetForm();
      await load();
    } catch (e: any) {
      setError(errorMessage(e, isEs ? "Error guardando evento" : "Error saving event"));
    }
  }

  async function deleteEvent(event: EventTracking) {
    setError(null);
    try {
      await api.delete(`/event-trackings/${event.id}/`);
      setDeleteTarget(null);
      await load();
    } catch (e: any) {
      setError(errorMessage(e, isEs ? "Error eliminando evento" : "Error deleting event"));
    }
  }

  return (
    <div className="space-y-4 p-6">
      {error && (
        <div className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {/* External filters not covered by PlantillaListaGen */}
      <EventFilters
        filters={filters}
        onFiltersChange={setFilters}
        eventTypes={eventTypes}
        sources={sources}
        isEs={isEs}
      />

      <PlantillaListaGen<EventTracking>
        items={filteredEvents}
        loading={loading}
        columns={[
          {
            key: "event_code",
            label: isEs ? "Código" : "Code",
            sortable: true,
            render: (v) => <span className="font-medium">{v}</span>,
          },
          {
            key: "event_type",
            label: isEs ? "Tipo" : "Type",
            sortable: true,
            render: (v) => (
              <span className="inline-block rounded bg-primary/10 px-2.5 py-1 text-xs font-semibold capitalize">
                {typeLabel[v as EventType] || v}
              </span>
            ),
          },
          {
            key: "event_timestamp",
            label: isEs ? "Fecha/Hora" : "Timestamp",
            sortable: true,
            render: (v) => new Date(v).toLocaleString("es-ES"),
          },
          {
            key: "location",
            label: isEs ? "Ubicación" : "Location",
            sortable: true,
          },
          {
            key: "source",
            label: isEs ? "Origen" : "Source",
            sortable: true,
            render: (v) => <span className="text-xs capitalize">{v}</span>,
          },
          {
            key: "shipment",
            label: isEs ? "Expediente" : "Shipment",
            render: (v) =>
              v ? (
                <Link to={`/shipments/${v}`} className="text-primary hover:underline text-sm">
                  {v}
                </Link>
              ) : (
                "-"
              ),
          },
          {
            key: "notes",
            label: isEs ? "Notas" : "Notes",
            render: (v) => <span className="line-clamp-1 text-xs text-muted-foreground">{v || "-"}</span>,
          },
        ]}
        title={ui.title}
        description={ui.subtitle}
        icon={<Activity className="w-7 h-7" />}
        onSearch={(q) => setSearch(q)}
        onCreate={() => openCreate()}
        onEdit={startEdit}
        onView={setViewing}
        onDelete={setDeleteTarget}
        onExport={exportEvents}
        getItemId={(e) => e.id}
        labels={{ search: ui.search, create: ui.newEvent }}
      />

      {/* Create/Edit Modal */}
      <GenericModal
        open={formOpen}
        onOpenChange={(open) => {
          if (!open) resetForm();
          else setFormOpen(true);
        }}
        title={editing ? ui.editEvent : ui.createEvent}
        size="lg"
      >
        <div className="space-y-4 p-6 dark:bg-slate-900/50">
          <SelectableItem className="border-primary/20 dark:border-primary/10">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <label className="block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
                {ui.eventCode}
                <Input
                  className="mt-1 dark:bg-slate-800 dark:border-slate-700"
                  value={form.event_code}
                  onChange={(e) => setForm((prev) => ({ ...prev, event_code: e.target.value }))}
                />
              </label>

              <label className="block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
                {ui.eventType}
                <select
                  className="mt-1 w-full rounded-lg border bg-background px-3 py-2 text-sm dark:bg-slate-800 dark:border-slate-700"
                  value={form.event_type}
                  onChange={(e) => setForm((prev) => ({ ...prev, event_type: e.target.value as EventType }))}
                >
                  {Object.entries(typeLabel).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
                {ui.timestamp}
                <Input
                  className="mt-1 dark:bg-slate-800 dark:border-slate-700"
                  type="datetime-local"
                  value={form.event_timestamp}
                  onChange={(e) => setForm((prev) => ({ ...prev, event_timestamp: e.target.value }))}
                />
              </label>

              <label className="block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
                {ui.location}
                <Input
                  className="mt-1 dark:bg-slate-800 dark:border-slate-700"
                  value={form.location}
                  onChange={(e) => setForm((prev) => ({ ...prev, location: e.target.value }))}
                />
              </label>

              <label className="block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
                {ui.source}
                <select
                  className="mt-1 w-full rounded-lg border bg-background px-3 py-2 text-sm dark:bg-slate-800 dark:border-slate-700"
                  value={form.source}
                  onChange={(e) => setForm((prev) => ({ ...prev, source: e.target.value }))}
                >
                  {sources.map((source) => (
                    <option key={source} value={source}>
                      {source}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </SelectableItem>

          <SelectableItem className="border-primary/20 dark:border-primary/10">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <label className="block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
                {ui.shipment}
                <select
                  className="mt-1 w-full rounded-lg border bg-background px-3 py-2 text-sm dark:bg-slate-800 dark:border-slate-700"
                  value={form.shipment}
                  onChange={(e) => setForm((prev) => ({ ...prev, shipment: e.target.value }))}
                >
                  <option value="">{ui.selectShipment}</option>
                  {shipments.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.shipment_number || s.id}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
                {ui.booking}
                <select
                  className="mt-1 w-full rounded-lg border bg-background px-3 py-2 text-sm dark:bg-slate-800 dark:border-slate-700"
                  value={form.booking || ""}
                  onChange={(e) => setForm((prev) => ({ ...prev, booking: e.target.value || null }))}
                >
                  <option value="">{ui.none}</option>
                  {bookings.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.booking_number || b.id}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
                {ui.container}
                <select
                  className="mt-1 w-full rounded-lg border bg-background px-3 py-2 text-sm dark:bg-slate-800 dark:border-slate-700"
                  value={form.container || ""}
                  onChange={(e) => setForm((prev) => ({ ...prev, container: e.target.value || null }))}
                >
                  <option value="">{ui.none}</option>
                  {containers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.container_number}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
                {ui.milestone}
                <select
                  className="mt-1 w-full rounded-lg border bg-background px-3 py-2 text-sm dark:bg-slate-800 dark:border-slate-700"
                  value={form.milestone || ""}
                  onChange={(e) => setForm((prev) => ({ ...prev, milestone: e.target.value || null }))}
                >
                  <option value="">{ui.none}</option>
                  {milestones.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </SelectableItem>

          <SelectableItem className="border-primary/20 dark:border-primary/10">
            <label className="block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
              {ui.notes}
              <textarea
                className="mt-1 min-h-24 w-full rounded-lg border bg-background px-3 py-2 dark:bg-slate-800 dark:border-slate-700"
                value={form.notes}
                onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))}
              />
            </label>
          </SelectableItem>

          <div className="flex items-center justify-end gap-2">
            <Button variant="outline" onClick={resetForm} type="button">
              {ui.cancel}
            </Button>
            <Button onClick={() => void saveEvent()} type="button">
              {editing ? (catalog.actions.save) : (isEs ? "Crear evento" : "Create event")}
            </Button>
          </div>
        </div>
      </GenericModal>

      {/* View Modal */}
      <GenericModal
        open={!!viewing}
        onOpenChange={(open) => !open && setViewing(null)}
        title={ui.viewEvent}
        size="lg"
      >
        {viewing ? (
          <div className="space-y-4 p-6 dark:bg-slate-900/50">
            <SelectableItem className="border-primary/20 dark:border-primary/10">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div>
                  <div className="text-xs text-muted-foreground uppercase">{isEs ? "Código" : "Code"}</div>
                  <div className="font-medium">{viewing.event_code}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground uppercase">{isEs ? "Tipo" : "Type"}</div>
                  <div className="font-medium">{typeLabel[viewing.event_type] || viewing.event_type}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground uppercase">{isEs ? "Fecha/Hora" : "Timestamp"}</div>
                  <div className="font-medium">
                    {new Date(viewing.event_timestamp).toLocaleString("es-ES")}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground uppercase">{isEs ? "Ubicación" : "Location"}</div>
                  <div className="font-medium">{viewing.location || "-"}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground uppercase">{isEs ? "Origen" : "Source"}</div>
                  <div className="font-medium capitalize">{viewing.source}</div>
                </div>
              </div>
            </SelectableItem>

            <SelectableItem className="border-primary/20 dark:border-primary/10">
              <div className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                {isEs ? "Referencias" : "References"}
              </div>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {viewing.shipment && (
                  <div>
                    <div className="text-xs text-muted-foreground">{isEs ? "Expediente" : "Shipment"}</div>
                    <Link to={`/shipments/${viewing.shipment}`} className="text-primary hover:underline font-medium">
                      {viewing.shipment}
                    </Link>
                  </div>
                )}
                {viewing.booking && (
                  <div>
                    <div className="text-xs text-muted-foreground">Booking</div>
                    <div className="font-medium">{viewing.booking}</div>
                  </div>
                )}
                {viewing.container && (
                  <div>
                    <div className="text-xs text-muted-foreground">Container</div>
                    <div className="font-medium">{viewing.container}</div>
                  </div>
                )}
                {viewing.milestone && (
                  <div>
                    <div className="text-xs text-muted-foreground">{isEs ? "Hito" : "Milestone"}</div>
                    <div className="font-medium">{viewing.milestone}</div>
                  </div>
                )}
              </div>
            </SelectableItem>

            {viewing.notes && (
              <SelectableItem className="border-primary/20 dark:border-primary/10">
                <div className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                  {isEs ? "Notas" : "Notes"}
                </div>
                <div className="text-sm">{viewing.notes}</div>
              </SelectableItem>
            )}

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setViewing(null)}>
                {ui.cancel}
              </Button>
              <Button onClick={() => { setViewing(null); startEdit(viewing); }}>
                {ui.edit}
              </Button>
            </div>
          </div>
        ) : null}
      </GenericModal>

      {/* Delete Modal */}
      <GenericModal
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={ui.deleteEvent}
        confirmLabel={ui.delete}
        confirmVariant="destructive"
        onConfirm={() => deleteTarget && void deleteEvent(deleteTarget)}
        description={deleteTarget ? `${isEs ? "¿Eliminar el evento" : "Delete event"} ${deleteTarget.event_code}? ${isEs ? "Esto no se puede deshacer." : "This cannot be undone."}` : undefined}
      />
    </div>
  );
}
