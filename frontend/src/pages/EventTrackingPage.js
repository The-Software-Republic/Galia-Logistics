import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api from "@/lib/api";
import { GenericModal } from "@/components/modals/GenericModal";
import { PlantillaListaGen } from "@/components/PlantillaListaGen";
import { SelectableItem } from "@/components/SelectableItem";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useI18n } from "@/i18n";
import { Activity } from "lucide-react";
import * as XLSX from "xlsx";
const emptyForm = {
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
function unwrap(data) {
    return Array.isArray(data) ? data : data.results;
}
function errorMessage(e, fallback) {
    const data = e?.response?.data;
    if (!data)
        return e?.message ?? fallback;
    if (typeof data === "string")
        return data;
    if (Array.isArray(data))
        return data.join(", ");
    if (typeof data.detail === "string")
        return data.detail;
    return Object.entries(data)
        .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(", ") : String(value)}`)
        .join(" · ");
}
function EventFilters({ filters, onFiltersChange, eventTypes, sources, isEs, }) {
    const hasFilters = filters.eventType !== "" || filters.source !== "";
    return (_jsxs("div", { className: "flex flex-wrap gap-3 items-center", children: [_jsxs("select", { value: filters.eventType, onChange: (e) => onFiltersChange({ ...filters, eventType: e.target.value }), className: "rounded-lg border bg-background px-3 py-2 text-sm", children: [_jsx("option", { value: "", children: isEs ? "Todos los tipos" : "All Event Types" }), eventTypes.map((type) => (_jsx("option", { value: type, children: type }, type)))] }), _jsxs("select", { value: filters.source, onChange: (e) => onFiltersChange({ ...filters, source: e.target.value }), className: "rounded-lg border bg-background px-3 py-2 text-sm", children: [_jsx("option", { value: "", children: isEs ? "Todos los orígenes" : "All Sources" }), sources.map((source) => (_jsx("option", { value: source, children: source }, source)))] }), hasFilters && (_jsx("button", { className: "text-sm text-muted-foreground hover:text-foreground underline", onClick: () => onFiltersChange({ eventType: "", source: "" }), type: "button", children: isEs ? "Limpiar filtros" : "Clear filters" }))] }));
}
export default function EventTrackingPage() {
    const { locale } = useI18n();
    // Data state
    const [events, setEvents] = useState([]);
    const [shipments, setShipments] = useState([]);
    const [bookings, setBookings] = useState([]);
    const [containers, setContainers] = useState([]);
    const [milestones, setMilestones] = useState([]);
    // UI state
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [search, setSearch] = useState("");
    // Modal state
    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [viewing, setViewing] = useState(null);
    const [deleteTarget, setDeleteTarget] = useState(null);
    // Form state
    const [form, setForm] = useState(emptyForm);
    // Filter state
    const [filters, setFilters] = useState({ eventType: "", source: "" });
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
    const typeLabel = {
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
                api.get("/event-trackings/", { params }),
                api.get("/shipments/", { params: { page_size: 1000000 } }),
                api.get("/bookings/", { params: { page_size: 1000000 } }),
                api.get("/containers/", { params: { page_size: 1000000 } }),
                api.get("/milestones/", { params: { page_size: 1000000 } }),
            ]);
            setEvents(unwrap(eventsRes.data));
            setShipments(unwrap(shipmentsRes.data));
            setBookings(unwrap(bookingsRes.data));
            setContainers(unwrap(containersRes.data));
            setMilestones(unwrap(milestonesRes.data));
        }
        catch (e) {
            setError(errorMessage(e, isEs ? "Error cargando eventos" : "Error loading events"));
        }
        finally {
            setLoading(false);
        }
    }
    useEffect(() => {
        void load();
    }, []);
    // Extract unique event types and sources
    const eventTypes = useMemo(() => [...new Set(events.map((e) => e.event_type))].sort(), [events]);
    const sources = useMemo(() => [...new Set(events.map((e) => e.source))].sort(), [events]);
    // Filter events based on search and external filters
    const filteredEvents = useMemo(() => {
        const term = search.trim().toLowerCase();
        return events.filter((event) => {
            // External filters
            if (filters.eventType && event.event_type !== filters.eventType)
                return false;
            if (filters.source && event.source !== filters.source)
                return false;
            // Search term
            if (!term)
                return true;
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
    function downloadBlob(filename, mime, content) {
        const blob = new Blob([content], { type: mime });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = filename;
        link.click();
        URL.revokeObjectURL(url);
    }
    function exportEvents(format, exportItems = filteredEvents) {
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
            downloadBlob(`events-${stamp}.json`, "application/json;charset=utf-8", JSON.stringify(rows, null, 2));
            return;
        }
        if (format === "csv") {
            const headers = Object.keys(rows[0] ?? {});
            const csv = [
                headers.join(","),
                ...rows.map((row) => headers
                    .map((key) => JSON.stringify(row[key] ?? ""))
                    .join(",")),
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
    function startEdit(event) {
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
            }
            else {
                await api.post("/event-trackings/", payload);
            }
            resetForm();
            await load();
        }
        catch (e) {
            setError(errorMessage(e, isEs ? "Error guardando evento" : "Error saving event"));
        }
    }
    async function deleteEvent(event) {
        setError(null);
        try {
            await api.delete(`/event-trackings/${event.id}/`);
            setDeleteTarget(null);
            await load();
        }
        catch (e) {
            setError(errorMessage(e, isEs ? "Error eliminando evento" : "Error deleting event"));
        }
    }
    return (_jsxs("div", { className: "space-y-4 p-6", children: [error && (_jsx("div", { className: "rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive", children: error })), _jsx(EventFilters, { filters: filters, onFiltersChange: setFilters, eventTypes: eventTypes, sources: sources, isEs: isEs }), _jsx(PlantillaListaGen, { items: filteredEvents, loading: loading, columns: [
                    {
                        key: "event_code",
                        label: isEs ? "Código" : "Code",
                        sortable: true,
                        render: (v) => _jsx("span", { className: "font-medium", children: v }),
                    },
                    {
                        key: "event_type",
                        label: isEs ? "Tipo" : "Type",
                        sortable: true,
                        render: (v) => (_jsx("span", { className: "inline-block rounded bg-primary/10 px-2.5 py-1 text-xs font-semibold capitalize", children: typeLabel[v] || v })),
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
                        render: (v) => _jsx("span", { className: "text-xs capitalize", children: v }),
                    },
                    {
                        key: "shipment",
                        label: isEs ? "Expediente" : "Shipment",
                        render: (v) => v ? (_jsx(Link, { to: `/shipments/${v}`, className: "text-primary hover:underline text-sm", children: v })) : ("-"),
                    },
                    {
                        key: "notes",
                        label: isEs ? "Notas" : "Notes",
                        render: (v) => _jsx("span", { className: "line-clamp-1 text-xs text-muted-foreground", children: v || "-" }),
                    },
                ], title: ui.title, description: ui.subtitle, icon: _jsx(Activity, { className: "w-7 h-7" }), onSearch: (q) => setSearch(q), onCreate: () => openCreate(), onEdit: startEdit, onView: setViewing, onDelete: setDeleteTarget, onExport: exportEvents, getItemId: (e) => e.id, labels: { search: ui.search, create: ui.newEvent } }), _jsx(GenericModal, { open: formOpen, onOpenChange: (open) => {
                    if (!open)
                        resetForm();
                    else
                        setFormOpen(true);
                }, title: editing ? ui.editEvent : ui.createEvent, size: "lg", children: _jsxs("div", { className: "space-y-4 p-6 dark:bg-slate-900/50", children: [_jsx(SelectableItem, { className: "border-primary/20 dark:border-primary/10", children: _jsxs("div", { className: "grid grid-cols-1 gap-4 md:grid-cols-2", children: [_jsxs("label", { className: "block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground", children: [ui.eventCode, _jsx(Input, { className: "mt-1 dark:bg-slate-800 dark:border-slate-700", value: form.event_code, onChange: (e) => setForm((prev) => ({ ...prev, event_code: e.target.value })) })] }), _jsxs("label", { className: "block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground", children: [ui.eventType, _jsx("select", { className: "mt-1 w-full rounded-lg border bg-background px-3 py-2 text-sm dark:bg-slate-800 dark:border-slate-700", value: form.event_type, onChange: (e) => setForm((prev) => ({ ...prev, event_type: e.target.value })), children: Object.entries(typeLabel).map(([key, label]) => (_jsx("option", { value: key, children: label }, key))) })] }), _jsxs("label", { className: "block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground", children: [ui.timestamp, _jsx(Input, { className: "mt-1 dark:bg-slate-800 dark:border-slate-700", type: "datetime-local", value: form.event_timestamp, onChange: (e) => setForm((prev) => ({ ...prev, event_timestamp: e.target.value })) })] }), _jsxs("label", { className: "block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground", children: [ui.location, _jsx(Input, { className: "mt-1 dark:bg-slate-800 dark:border-slate-700", value: form.location, onChange: (e) => setForm((prev) => ({ ...prev, location: e.target.value })) })] }), _jsxs("label", { className: "block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground", children: [ui.source, _jsx("select", { className: "mt-1 w-full rounded-lg border bg-background px-3 py-2 text-sm dark:bg-slate-800 dark:border-slate-700", value: form.source, onChange: (e) => setForm((prev) => ({ ...prev, source: e.target.value })), children: sources.map((source) => (_jsx("option", { value: source, children: source }, source))) })] })] }) }), _jsx(SelectableItem, { className: "border-primary/20 dark:border-primary/10", children: _jsxs("div", { className: "grid grid-cols-1 gap-4 md:grid-cols-2", children: [_jsxs("label", { className: "block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground", children: [ui.shipment, _jsxs("select", { className: "mt-1 w-full rounded-lg border bg-background px-3 py-2 text-sm dark:bg-slate-800 dark:border-slate-700", value: form.shipment, onChange: (e) => setForm((prev) => ({ ...prev, shipment: e.target.value })), children: [_jsx("option", { value: "", children: ui.selectShipment }), shipments.map((s) => (_jsx("option", { value: s.id, children: s.shipment_number || s.id }, s.id)))] })] }), _jsxs("label", { className: "block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground", children: [ui.booking, _jsxs("select", { className: "mt-1 w-full rounded-lg border bg-background px-3 py-2 text-sm dark:bg-slate-800 dark:border-slate-700", value: form.booking || "", onChange: (e) => setForm((prev) => ({ ...prev, booking: e.target.value || null })), children: [_jsx("option", { value: "", children: ui.none }), bookings.map((b) => (_jsx("option", { value: b.id, children: b.booking_number || b.id }, b.id)))] })] }), _jsxs("label", { className: "block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground", children: [ui.container, _jsxs("select", { className: "mt-1 w-full rounded-lg border bg-background px-3 py-2 text-sm dark:bg-slate-800 dark:border-slate-700", value: form.container || "", onChange: (e) => setForm((prev) => ({ ...prev, container: e.target.value || null })), children: [_jsx("option", { value: "", children: ui.none }), containers.map((c) => (_jsx("option", { value: c.id, children: c.container_number }, c.id)))] })] }), _jsxs("label", { className: "block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground", children: [ui.milestone, _jsxs("select", { className: "mt-1 w-full rounded-lg border bg-background px-3 py-2 text-sm dark:bg-slate-800 dark:border-slate-700", value: form.milestone || "", onChange: (e) => setForm((prev) => ({ ...prev, milestone: e.target.value || null })), children: [_jsx("option", { value: "", children: ui.none }), milestones.map((m) => (_jsx("option", { value: m.id, children: m.name }, m.id)))] })] })] }) }), _jsx(SelectableItem, { className: "border-primary/20 dark:border-primary/10", children: _jsxs("label", { className: "block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground", children: [ui.notes, _jsx("textarea", { className: "mt-1 min-h-24 w-full rounded-lg border bg-background px-3 py-2 dark:bg-slate-800 dark:border-slate-700", value: form.notes, onChange: (e) => setForm((prev) => ({ ...prev, notes: e.target.value })) })] }) }), _jsxs("div", { className: "flex items-center justify-end gap-2", children: [_jsx(Button, { variant: "outline", onClick: resetForm, type: "button", children: ui.cancel }), _jsx(Button, { onClick: () => void saveEvent(), type: "button", children: editing ? (catalog.actions.save) : (isEs ? "Crear evento" : "Create event") })] })] }) }), _jsx(GenericModal, { open: !!viewing, onOpenChange: (open) => !open && setViewing(null), title: ui.viewEvent, size: "lg", children: viewing ? (_jsxs("div", { className: "space-y-4 p-6 dark:bg-slate-900/50", children: [_jsx(SelectableItem, { className: "border-primary/20 dark:border-primary/10", children: _jsxs("div", { className: "grid grid-cols-1 gap-3 md:grid-cols-2", children: [_jsxs("div", { children: [_jsx("div", { className: "text-xs text-muted-foreground uppercase", children: isEs ? "Código" : "Code" }), _jsx("div", { className: "font-medium", children: viewing.event_code })] }), _jsxs("div", { children: [_jsx("div", { className: "text-xs text-muted-foreground uppercase", children: isEs ? "Tipo" : "Type" }), _jsx("div", { className: "font-medium", children: typeLabel[viewing.event_type] || viewing.event_type })] }), _jsxs("div", { children: [_jsx("div", { className: "text-xs text-muted-foreground uppercase", children: isEs ? "Fecha/Hora" : "Timestamp" }), _jsx("div", { className: "font-medium", children: new Date(viewing.event_timestamp).toLocaleString("es-ES") })] }), _jsxs("div", { children: [_jsx("div", { className: "text-xs text-muted-foreground uppercase", children: isEs ? "Ubicación" : "Location" }), _jsx("div", { className: "font-medium", children: viewing.location || "-" })] }), _jsxs("div", { children: [_jsx("div", { className: "text-xs text-muted-foreground uppercase", children: isEs ? "Origen" : "Source" }), _jsx("div", { className: "font-medium capitalize", children: viewing.source })] })] }) }), _jsxs(SelectableItem, { className: "border-primary/20 dark:border-primary/10", children: [_jsx("div", { className: "mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground", children: isEs ? "Referencias" : "References" }), _jsxs("div", { className: "grid grid-cols-1 gap-3 md:grid-cols-2", children: [viewing.shipment && (_jsxs("div", { children: [_jsx("div", { className: "text-xs text-muted-foreground", children: isEs ? "Expediente" : "Shipment" }), _jsx(Link, { to: `/shipments/${viewing.shipment}`, className: "text-primary hover:underline font-medium", children: viewing.shipment })] })), viewing.booking && (_jsxs("div", { children: [_jsx("div", { className: "text-xs text-muted-foreground", children: "Booking" }), _jsx("div", { className: "font-medium", children: viewing.booking })] })), viewing.container && (_jsxs("div", { children: [_jsx("div", { className: "text-xs text-muted-foreground", children: "Container" }), _jsx("div", { className: "font-medium", children: viewing.container })] })), viewing.milestone && (_jsxs("div", { children: [_jsx("div", { className: "text-xs text-muted-foreground", children: isEs ? "Hito" : "Milestone" }), _jsx("div", { className: "font-medium", children: viewing.milestone })] }))] })] }), viewing.notes && (_jsxs(SelectableItem, { className: "border-primary/20 dark:border-primary/10", children: [_jsx("div", { className: "mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground", children: isEs ? "Notas" : "Notes" }), _jsx("div", { className: "text-sm", children: viewing.notes })] })), _jsxs("div", { className: "flex justify-end gap-2", children: [_jsx(Button, { variant: "outline", onClick: () => setViewing(null), children: ui.cancel }), _jsx(Button, { onClick: () => { setViewing(null); startEdit(viewing); }, children: ui.edit })] })] })) : null }), _jsx(GenericModal, { open: !!deleteTarget, onOpenChange: (open) => !open && setDeleteTarget(null), title: ui.deleteEvent, confirmLabel: ui.delete, confirmVariant: "destructive", onConfirm: () => deleteTarget && void deleteEvent(deleteTarget), description: deleteTarget ? `${isEs ? "¿Eliminar el evento" : "Delete event"} ${deleteTarget.event_code}? ${isEs ? "Esto no se puede deshacer." : "This cannot be undone."}` : undefined })] }));
}
