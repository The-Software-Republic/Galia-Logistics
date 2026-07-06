import { useEffect, useMemo, useState } from "react";
import api from "@/lib/api";
import { PaginaListaGen } from "@/components/PaginaListaGen";
import { GenericModal } from "@/components/modals/GenericModal";
import { useI18n } from "@/i18n";
import { Eye, Copy, Plus, CalendarDays } from "lucide-react";
import * as XLSX from "xlsx";
import type { PaginatedResponse, Party, Route, Schedule } from "@/lib/types";

function unwrap<T>(data: PaginatedResponse<T> | T[]): T[] {
  return Array.isArray(data) ? data : data.results;
}

function routeLabel(route?: Route | null, noRoute = "Sin ruta") {
  if (!route) return noRoute;
  const origin = `${route.origin_location_code || route.origin_location_name || route.origin_country}`;
  const destination = `${route.destination_location_code || route.destination_location_name || route.destination_country}`;
  return `${origin} → ${destination}`;
}

function routeSubtitle(route?: Route | null, noRoute = "Sin ruta") {
  if (!route) return noRoute;
  const origin = `${route.origin_location_name || route.origin_country}${route.origin_country ? ` (${route.origin_country})` : ""}`;
  const destination = `${route.destination_location_name || route.destination_country}${route.destination_country ? ` (${route.destination_country})` : ""}`;
  return `${origin} → ${destination}`;
}

function formatDate(value?: string | null, noDate = "No date") {
  if (!value) return noDate;
  return new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(value));
}

function transitDays(etd?: string | null, eta?: string | null, unit = "d") {
  if (!etd || !eta) return "—";
  const start = new Date(etd).getTime();
  const end = new Date(eta).getTime();
  if (Number.isNaN(start) || Number.isNaN(end) || end < start) return "—";
  return `${Math.max(1, Math.round((end - start) / (1000 * 60 * 60 * 24)))}${unit}`;
}

function carrierLabel(schedule: Schedule, parties: Party[], noCarrier = "No carrier") {
  if (schedule.carrier_name) return schedule.carrier_name;
  const carrier = parties.find((party) => party.id === schedule.carrier);
  return carrier?.name || noCarrier;
}

function downloadBlob(filename: string, mime: string, content: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function closingTone(closingDate?: string | null) {
  if (!closingDate) return "text-foreground";
  const closing = new Date(closingDate);
  const now = new Date();
  const diffDays = Math.ceil((closing.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays >= 3) return "text-emerald-700";
  if (diffDays >= 0) return "text-amber-600";
  if (diffDays >= -1) return "text-red-600";
  return "text-foreground";
}

export default function SchedulesPage({ embedded = false }: { embedded?: boolean }) {
  const { locale } = useI18n();
  const isEs = locale === "es";
  const ui = {
    title: isEs ? "Schedules" : "Schedules",
    description: isEs ? "Escalas operativas de carriers derivadas de Routes con unidad de transporte, viaje, ETD, ETA y cierre." : "Operational carrier calls driven by Routes with transport unit, voyage, ETD, ETA and closing dates.",
    routesUsed: isEs ? "Rutas usadas" : "Routes used",
    linkedCarriers: isEs ? "Carriers vinculados" : "Linked carriers",
    currentPage: isEs ? "Página actual" : "Current page",
    newSchedule: isEs ? "Nuevo schedule" : "New Schedule",
    allLanes: isEs ? "Todos" : "All lanes",
    allTransport: isEs ? "Todos" : "All transport",
    route: isEs ? "Ruta" : "Route",
    lane: "Lane",
    service: isEs ? "Buque / viaje" : "Vessel / voyage",
    closingDate: isEs ? "Fecha de cierre" : "Closing date",
    carrier: "Carrier",
    schedule: "Schedule",
    cancel: isEs ? "Cancelar" : "Cancel",
    saveChanges: isEs ? "Guardar cambios" : "Save changes",
    createSchedule: isEs ? "Crear schedule" : "Create schedule",
    noNotes: isEs ? "Sin notas." : "No notes.",
    viewSchedule: isEs ? "Ver schedule" : "View schedule",
    routeTransport: isEs ? "Transporte de ruta" : "Route transport",
    transitTime: isEs ? "Tiempo de tránsito" : "Transit time",
    notes: isEs ? "Notas" : "Notes",
    status: isEs ? "Estado" : "Status",
    transport: isEs ? "Transporte" : "Transport",
    closing: isEs ? "Fecha de cierre" : "Closing date",
    noRoute: isEs ? "Sin ruta" : "Sin ruta",
    noDate: isEs ? "Sin fecha" : "No date",
    noCarrier: isEs ? "Sin carrier" : "No carrier",
    noService: isEs ? "Sin servicio" : "No service",
    noVoyage: isEs ? "Sin viaje" : "No voyage",
    noNotesLabel: isEs ? "Sin notas." : "No notes.",
    exportJson: "JSON",
    exportCsv: "CSV",
    exportXml: "Export XML",
    exportXlsx: "XLSX",
  };
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [parties, setParties] = useState<Party[]>([]);
  const [viewing, setViewing] = useState<Schedule | null>(null);
  const [editingSchedule, setEditingSchedule] = useState<Schedule | null>(null);
  const [search, setSearch] = useState("");
  const [laneFilter, setLaneFilter] = useState<"__all__" | "FCL" | "LCL">("__all__");
  const [transportFilter, setTransportFilter] = useState<"__all__" | Route["mode"]>("__all__");
  const [pageSize, setPageSize] = useState(15);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    route: "",
    carrier: "",
    status: "draft" as Schedule["status"],
    transport_unit: "VESSEL" as Schedule["transport_unit"],
    service_name: "",
    voyage: "",
    etd: "",
    eta: "",
    closing_date: "",
    transit_time_days: "",
    dangerous_goods_allowed: false,
    notes: "",
  });
  const [createSearch, setCreateSearch] = useState({ route: "", carrier: "" });

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const [schedulesRes, routesRes, partiesRes] = await Promise.all([
        api.get<PaginatedResponse<Schedule> | Schedule[]>("/schedules/", { params: { page_size: 200 } }).catch(() => ({ data: [] as any })),
        api.get<PaginatedResponse<Route> | Route[]>("/routes/", { params: { page_size: 200 } }).catch(() => ({ data: [] as any })),
        api.get<PaginatedResponse<Party> | Party[]>("/parties/", { params: { page_size: 200, summary: 1 } }).catch(() => ({ data: [] as any })),
      ]);
      setSchedules(unwrap(schedulesRes.data));
      setRoutes(unwrap(routesRes.data));
      setParties(unwrap(partiesRes.data));
    } catch (e: any) {
      setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? (isEs ? "Error al cargar schedules" : "Error loading schedules"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  const visibleSchedules = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = schedules.filter((schedule) => {
      if (laneFilter !== "__all__" && (schedule.route_transport === "FCL" ? "FCL" : "LCL") !== laneFilter) return false;
      if (transportFilter !== "__all__" && schedule.route_mode !== transportFilter) return false;
      const route = routes.find((r) => r.id === schedule.route) || null;
      const text = [
        schedule.schedule_number,
        schedule.service_name,
        schedule.voyage,
        schedule.status,
        routeLabel(route, ui.noRoute),
        routeSubtitle(route, ui.noRoute),
        schedule.carrier_name || "",
      ].join(" ").toLowerCase();
      return text.includes(q);
    });
    return filtered;
  }, [schedules, routes, search, laneFilter, transportFilter]);

  const totalPages = Math.max(1, Math.ceil(visibleSchedules.length / pageSize));
  const pagedSchedules = useMemo(() => visibleSchedules.slice((page - 1) * pageSize, page * pageSize), [visibleSchedules, page, pageSize]);

  useEffect(() => {
    setPage(1);
  }, [search, laneFilter, transportFilter, pageSize]);

  const routeCount = useMemo(() => new Set(visibleSchedules.map((shipment) => shipment.route).filter(Boolean)).size, [visibleSchedules]);
  const routeOptions = useMemo(() => routes.filter((route) => route.is_active), [routes]);
  const carrierOptions = useMemo(
    () => parties.filter((party) => (party.roles_detail ?? []).some((role) => ["ocean_carrier", "air_cargo_carrier", "rail_operator", "road_carrier", "feeder", "shipping_company", "airline", "carrier", "trucker"].includes(role.code))),
    [parties],
  );

  function exportSchedules(format: "json" | "csv" | "xml" | "xlsx") {
    const rows = visibleSchedules.map((schedule) => ({
      schedule_number: schedule.schedule_number,
      route: routeLabel(routes.find((r) => r.id === schedule.route) || null, ui.noRoute),
      lane: schedule.route_transport || "",
      transport: schedule.route_mode || "",
      status: schedule.status,
      carrier: carrierLabel(schedule, parties, ui.noCarrier),
      etd: schedule.etd,
      eta: schedule.eta,
      closing_date: schedule.closing_date,
      voyage: schedule.voyage,
      service_name: schedule.service_name,
      dangerous_goods_allowed: schedule.dangerous_goods_allowed,
    }));
    const stamp = new Date().toISOString().slice(0, 10);
    if (format === "json") {
      downloadBlob(`schedules-${stamp}.json`, "application/json;charset=utf-8", JSON.stringify(rows, null, 2));
      return;
    }
    if (format === "csv") {
      const headers = Object.keys(rows[0] ?? {});
      const csv = [headers.join(","), ...rows.map((row) => headers.map((key) => JSON.stringify((row as any)[key] ?? "")).join(","))].join("\n");
      downloadBlob(`schedules-${stamp}.csv`, "text/csv;charset=utf-8", csv);
      return;
    }
    if (format === "xml") {
      const escape = (value: any) => String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&apos;");
      const xmlRows = rows.map((row) => `  <schedule>\n${Object.entries(row).map(([key, value]) => `    <${key}>${escape(value)}</${key}>`).join("\n")}\n  </schedule>`).join("\n");
      downloadBlob(`schedules-${stamp}.xml`, "application/xml;charset=utf-8", `<?xml version="1.0" encoding="UTF-8"?>\n<schedules>\n${xmlRows}\n</schedules>`);
      return;
    }
    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(workbook, worksheet, "Schedules");
    XLSX.writeFile(workbook, `schedules-${stamp}.xlsx`);
  }
  const createRouteResults = useMemo(() => {
    const q = createSearch.route.trim().toLowerCase();
    if (!q) return routeOptions;
    return routeOptions.filter((route) => routeLabel(route).toLowerCase().includes(q) || routeSubtitle(route).toLowerCase().includes(q));
  }, [routeOptions, createSearch.route]);
  const createCarrierResults = useMemo(() => {
    const q = createSearch.carrier.trim().toLowerCase();
    if (!q) return carrierOptions;
    return carrierOptions.filter((party) => [party.name, party.legal_name, party.trade_name, party.country, party.city].filter(Boolean).join(" ").toLowerCase().includes(q));
  }, [carrierOptions, createSearch.carrier]);

  async function createSchedule() {
    setLoading(true);
    setError(null);
    try {
      const payload = {
        route: createForm.route || null,
        carrier: createForm.carrier || null,
        status: createForm.status,
        transport_unit: createForm.transport_unit,
        service_name: createForm.service_name.trim(),
        voyage: createForm.voyage.trim(),
        etd: createForm.etd || null,
        eta: createForm.eta || null,
        closing_date: createForm.closing_date || null,
        transit_time_days: createForm.transit_time_days ? Number(createForm.transit_time_days) : null,
        dangerous_goods_allowed: createForm.dangerous_goods_allowed,
        notes: createForm.notes.trim(),
      };
      if (editingSchedule) await api.patch(`/schedules/${editingSchedule.id}/`, payload);
      else await api.post("/schedules/", payload);
      setCreateOpen(false);
      setEditingSchedule(null);
      setCreateForm({
        route: "",
        carrier: "",
        status: "draft",
        transport_unit: "VESSEL",
        service_name: "",
        voyage: "",
        etd: "",
        eta: "",
        closing_date: "",
        transit_time_days: "",
        dangerous_goods_allowed: false,
        notes: "",
      });
      setCreateSearch({ route: "", carrier: "" });
      await load();
    } catch (e: any) {
      setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error creating schedule");
    } finally {
      setLoading(false);
    }
  }

  function cloneSchedule(schedule: Schedule) {
    setEditingSchedule(null);
    setCreateForm({
      route: schedule.route,
      carrier: schedule.carrier,
      status: "draft",
      transport_unit: schedule.transport_unit,
      service_name: schedule.service_name,
      voyage: schedule.voyage,
      etd: schedule.etd || "",
      eta: schedule.eta || "",
      closing_date: schedule.closing_date || "",
      transit_time_days: schedule.transit_time_days ? String(schedule.transit_time_days) : "",
      dangerous_goods_allowed: schedule.dangerous_goods_allowed,
      notes: schedule.notes || "",
    });
    setCreateSearch({ route: "", carrier: "" });
    setCreateOpen(true);
  }

  function editSchedule(schedule: Schedule) {
    setViewing(null);
    setEditingSchedule(schedule);
    setCreateForm({
      route: schedule.route,
      carrier: schedule.carrier,
      status: schedule.status,
      transport_unit: schedule.transport_unit,
      service_name: schedule.service_name || "",
      voyage: schedule.voyage || "",
      etd: schedule.etd || "",
      eta: schedule.eta || "",
      closing_date: schedule.closing_date || "",
      transit_time_days: schedule.transit_time_days ? String(schedule.transit_time_days) : "",
      dangerous_goods_allowed: schedule.dangerous_goods_allowed,
      notes: schedule.notes || "",
    });
    setCreateSearch({ route: "", carrier: "" });
    setCreateOpen(true);
  }

  async function deleteSchedule(schedule: Schedule) {
    setLoading(true);
    try {
      await api.delete(`/schedules/${schedule.id}/`);
      await load();
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <PaginaListaGen
        hideHeader={embedded}
        eyebrow="Masters / Schedules"
        title={ui.title}
        icon={<CalendarDays />}
        description={ui.description}
        stats={[
          { label: ui.title, value: visibleSchedules.length },
          { label: ui.routesUsed, value: routeCount },
          { label: ui.linkedCarriers, value: new Set(visibleSchedules.map((schedule) => schedule.carrier || schedule.carrier_name || "")).size },
          { label: ui.currentPage, value: `${page} / ${totalPages}` },
        ]}
        actions={[
          { label: ui.exportJson, onClick: () => exportSchedules("json"), disabled: !visibleSchedules.length },
          { label: ui.exportCsv, onClick: () => exportSchedules("csv"), disabled: !visibleSchedules.length },
          { label: ui.exportXml, onClick: () => exportSchedules("xml"), disabled: !visibleSchedules.length },
          { label: ui.exportXlsx, onClick: () => exportSchedules("xlsx"), disabled: !visibleSchedules.length },
          { label: ui.newSchedule, onClick: () => setCreateOpen(true), icon: <Plus className="h-4 w-4" /> },
        ]}
        searchValue={search}
        onSearchChange={setSearch}
        filters={[
          {
            key: "lane",
            node: (
              <select className="w-[8ch] rounded-xl border bg-background px-3 py-2 text-sm" value={laneFilter} onChange={(e) => setLaneFilter(e.target.value as typeof laneFilter)}>
                <option value="__all__">{ui.allLanes}</option>
                <option value="FCL">FCL</option>
                <option value="LCL">LCL</option>
              </select>
            ),
          },
          {
            key: "transport",
            node: (
              <select className="w-[9ch] rounded-xl border bg-background px-3 py-2 text-sm" value={transportFilter} onChange={(e) => setTransportFilter(e.target.value as typeof transportFilter)}>
                <option value="__all__">{ui.allTransport}</option>
                <option value="SEA">SEA</option>
                <option value="AIR">AIR</option>
                <option value="RAIL">RAIL</option>
                <option value="ROAD">ROAD</option>
              </select>
            ),
          },
        ]}
        pageSize={pageSize}
        onPageSizeChange={setPageSize}
        onReset={() => setSearch("")}
        tableTitle={isEs ? "Directorio de schedules" : "Schedule directory"}
        tableDescription={isEs ? "Escalas de ruta con carrier, servicio, ETD, ETA y fecha de cierre." : "Route calls with carrier, service, ETD, ETA and closing date."}
        totalCount={visibleSchedules.length}
        page={page}
        totalPages={totalPages}
        onPrevPage={() => setPage((current) => Math.max(1, current - 1))}
        onNextPage={() => setPage((current) => Math.min(totalPages, current + 1))}
        columns={[
          { key: "route", label: ui.route, sortable: true },
          { key: "lane", label: ui.lane, sortable: true },
          { key: "service", label: ui.service, sortable: true },
          { key: "schedule", label: "ETD / ETA", sortable: true },
          { key: "closing", label: ui.closingDate, sortable: true },
          { key: "carrier", label: ui.carrier, sortable: true },
        ]}
        sortKey="route"
        sortDirection="asc"
        onSortChange={() => {}}
        onRowDoubleClick={(index) => setViewing(pagedSchedules[index] ?? null)}
        onRowLongPress={(index) => {
          const schedule = pagedSchedules[index];
          if (schedule) editSchedule(schedule);
        }}
      >
        {pagedSchedules.map((schedule) => {
          const route = routes.find((r) => r.id === schedule.route) || null;
          const tone = closingTone(schedule.closing_date);
          return (
            <tr key={schedule.id} className={`border-b last:border-0 hover:bg-muted/40/70 ${tone}`}>
              <td className="px-4 py-4 align-top">
                <div className="font-medium">{routeLabel(route, ui.noRoute)}</div>
                <div className="text-xs text-muted-foreground">{routeSubtitle(route, ui.noRoute)}</div>
              </td>
              <td className="px-4 py-4 align-top text-sm">{schedule.route_transport || "FCL"}</td>
              <td className="px-4 py-4 align-top text-sm">
                <div>{schedule.service_name || ui.noService}</div>
                <div>{schedule.voyage || ui.noVoyage}</div>
              </td>
              <td className="px-4 py-4 align-top text-sm">
                <div>{formatDate(schedule.etd, ui.noDate)}</div>
                <div>{formatDate(schedule.eta, ui.noDate)}</div>
              </td>
              <td className="px-4 py-4 align-top text-sm">{formatDate(schedule.closing_date, ui.noDate)}</td>
              <td className="px-4 py-4 align-top text-sm">
                <div className="truncate">{carrierLabel(schedule, parties, ui.noCarrier)}</div>
                <div className="text-xs">{transitDays(schedule.etd, schedule.eta, isEs ? "d" : "d")}</div>
              </td>
              <td className="px-4 py-4 align-top">
                <div className="flex flex-wrap justify-end gap-2">
                  <button className="inline-flex items-center justify-center rounded-md border px-2.5 py-2 text-sm" onClick={() => setViewing(schedule)} title={isEs ? "Ver" : "View"} type="button">
                    <Eye className="h-4 w-4" />
                    <span className="sr-only">{isEs ? "Ver" : "View"}</span>
                  </button>
                  <button className="inline-flex items-center justify-center rounded-md border px-2.5 py-2 text-sm" onClick={() => editSchedule(schedule)} title={isEs ? "Editar" : "Edit"} type="button">
                    <span className="sr-only">{isEs ? "Editar" : "Edit"}</span>
                    <span aria-hidden="true">✎</span>
                  </button>
                  <button className="inline-flex items-center justify-center rounded-md border px-2.5 py-2 text-sm" onClick={() => cloneSchedule(schedule)} title={isEs ? "Clonar" : "Clone"} type="button">
                    <Copy className="h-4 w-4" />
                    <span className="sr-only">{isEs ? "Clonar" : "Clone"}</span>
                  </button>
                  <button className="inline-flex items-center justify-center rounded-md border px-2.5 py-2 text-sm" onClick={() => void deleteSchedule(schedule)} title={isEs ? "Borrar" : "Delete"} type="button">
                    <span className="sr-only">{isEs ? "Borrar" : "Delete"}</span>
                    <span aria-hidden="true">🗑</span>
                  </button>
                </div>
              </td>
            </tr>
          );
        })}
      </PaginaListaGen>

        <GenericModal open={createOpen} onOpenChange={(open) => { setCreateOpen(open); if (!open) setEditingSchedule(null); }} title={editingSchedule ? (isEs ? "Editar schedule" : "Edit schedule") : ui.createSchedule} maxWidth="sm:max-w-4xl">
          <div className="space-y-4">
            <div className="grid gap-4 lg:grid-cols-2">
              <section className="rounded-2xl border bg-card p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{ui.route}</p>
              <input className="mt-2 w-full rounded-md border bg-background px-3 py-2" placeholder={isEs ? "Buscar ruta..." : "Search route..."} value={createSearch.route} onChange={(e) => setCreateSearch((prev) => ({ ...prev, route: e.target.value }))} />
              <div className="mt-3 max-h-56 overflow-y-auto rounded-xl border bg-background">
                {createRouteResults.slice(0, 24).map((route) => (
                  <button
                    key={route.id}
                    type="button"
                    onClick={() => setCreateForm((prev) => ({ ...prev, route: route.id }))}
                    className={`w-full border-b px-3 py-3 text-left last:border-b-0 ${createForm.route === route.id ? "bg-primary/10" : "hover:bg-muted/40"}`}
                  >
                    <div className="font-medium">{routeLabel(route)}</div>
                    <div className="text-xs text-muted-foreground">{routeSubtitle(route)}</div>
                  </button>
                ))}
              </div>
            </section>
            <section className="rounded-2xl border bg-card p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{ui.carrier}</p>
              <input className="mt-2 w-full rounded-md border bg-background px-3 py-2" placeholder={isEs ? "Buscar carrier..." : "Search carrier..."} value={createSearch.carrier} onChange={(e) => setCreateSearch((prev) => ({ ...prev, carrier: e.target.value }))} />
              <div className="mt-3 max-h-56 overflow-y-auto rounded-xl border bg-background">
                {createCarrierResults.slice(0, 24).map((party) => (
                  <button
                    key={party.id}
                    type="button"
                    onClick={() => setCreateForm((prev) => ({ ...prev, carrier: party.id }))}
                    className={`w-full border-b px-3 py-3 text-left last:border-b-0 ${createForm.carrier === party.id ? "bg-primary/10" : "hover:bg-muted/40"}`}
                  >
                    <div className="font-medium">{party.name}</div>
                    <div className="text-xs text-muted-foreground">{[party.legal_name, party.country, party.city].filter(Boolean).join(" · ")}</div>
                  </button>
                ))}
              </div>
            </section>
          </div>
          <div className="grid gap-4 lg:grid-cols-3">
            <select className="rounded-md border bg-background px-3 py-2" value={createForm.status} onChange={(e) => setCreateForm((prev) => ({ ...prev, status: e.target.value as Schedule["status"] }))}>
              <option value="draft">{isEs ? "Borrador" : "Draft"}</option>
              <option value="published">{isEs ? "Publicado" : "Published"}</option>
              <option value="active">{isEs ? "Activo" : "Active"}</option>
              <option value="closed">{isEs ? "Cerrado" : "Closed"}</option>
              <option value="cancelled">{isEs ? "Cancelado" : "Cancelled"}</option>
              <option value="expired">{isEs ? "Expirado" : "Expired"}</option>
            </select>
            <select className="rounded-md border bg-background px-3 py-2" value={createForm.transport_unit} onChange={(e) => setCreateForm((prev) => ({ ...prev, transport_unit: e.target.value as Schedule["transport_unit"] }))}>
              <option value="VESSEL">{isEs ? "Buque" : "Vessel"}</option>
              <option value="FLIGHT">{isEs ? "Avión" : "Flight"}</option>
              <option value="TRAIN">{isEs ? "Tren" : "Train"}</option>
              <option value="TRUCK">{isEs ? "Camión" : "Truck"}</option>
              <option value="FERRY">{isEs ? "Ferry" : "Ferry"}</option>
              <option value="BARGE">{isEs ? "Barcaza" : "Barge"}</option>
              <option value="MULTIMODAL">{isEs ? "Multimodal" : "Multimodal"}</option>
            </select>
            <select className="rounded-md border bg-background px-3 py-2" value={createForm.dangerous_goods_allowed ? "yes" : "no"} onChange={(e) => setCreateForm((prev) => ({ ...prev, dangerous_goods_allowed: e.target.value === "yes" }))}>
              <option value="no">{isEs ? "DG no permitido" : "DG not allowed"}</option>
              <option value="yes">{isEs ? "DG permitido" : "DG allowed"}</option>
            </select>
          </div>
          <div className="grid gap-4 lg:grid-cols-3">
            <input className="rounded-md border bg-background px-3 py-2" type="date" value={createForm.etd} onChange={(e) => setCreateForm((prev) => ({ ...prev, etd: e.target.value }))} />
            <input className="rounded-md border bg-background px-3 py-2" type="date" value={createForm.eta} onChange={(e) => setCreateForm((prev) => ({ ...prev, eta: e.target.value }))} />
            <input className="rounded-md border bg-background px-3 py-2" type="date" value={createForm.closing_date} onChange={(e) => setCreateForm((prev) => ({ ...prev, closing_date: e.target.value }))} />
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <input className="rounded-md border bg-background px-3 py-2" placeholder={isEs ? "Nombre de servicio" : "Service name"} value={createForm.service_name} onChange={(e) => setCreateForm((prev) => ({ ...prev, service_name: e.target.value }))} />
            <input className="rounded-md border bg-background px-3 py-2" placeholder={isEs ? "Viaje / servicio" : "Voyage / service"} value={createForm.voyage} onChange={(e) => setCreateForm((prev) => ({ ...prev, voyage: e.target.value }))} />
          </div>
          <input className="w-full rounded-md border bg-background px-3 py-2" placeholder={isEs ? "Días de tránsito" : "Transit time days"} value={createForm.transit_time_days} onChange={(e) => setCreateForm((prev) => ({ ...prev, transit_time_days: e.target.value }))} />
          <textarea className="w-full rounded-md border bg-background px-3 py-2" placeholder={isEs ? "Notas" : "Notes"} value={createForm.notes} onChange={(e) => setCreateForm((prev) => ({ ...prev, notes: e.target.value }))} />
          <div className="flex justify-end gap-2">
            <button className="rounded-md border px-4 py-2" type="button" onClick={() => { setCreateOpen(false); setEditingSchedule(null); }}>{ui.cancel}</button>
            <button className="rounded-md bg-primary px-4 py-2 text-primary-foreground" type="button" onClick={() => void createSchedule()}>{editingSchedule ? ui.saveChanges : ui.createSchedule}</button>
          </div>
        </div>
      </GenericModal>
      <GenericModal open={!!viewing} onOpenChange={(open) => !open && setViewing(null)} title={ui.viewSchedule} maxWidth="sm:max-w-3xl">
        {viewing ? (
          <div className="space-y-4">
            <div className="rounded-2xl border bg-card p-4">
              <div className="text-xs uppercase text-muted-foreground">{ui.schedule}</div>
              <div className="mt-1 text-xl font-semibold">{viewing.schedule_number}</div>
              <div className="mt-1 text-sm text-muted-foreground">{routeLabel(routes.find((r) => r.id === viewing.route) || null, ui.noRoute)}</div>
            </div>
            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-md border bg-background p-3"><dt className="text-xs uppercase text-muted-foreground">{ui.carrier}</dt><dd className="text-sm font-medium">{carrierLabel(viewing, parties, ui.noCarrier)}</dd></div>
              <div className="rounded-md border bg-background p-3"><dt className="text-xs uppercase text-muted-foreground">{ui.status}</dt><dd className="text-sm font-medium">{viewing.status}</dd></div>
              <div className="rounded-md border bg-background p-3"><dt className="text-xs uppercase text-muted-foreground">{ui.transport}</dt><dd className="text-sm font-medium">{viewing.transport_unit}</dd></div>
              <div className="rounded-md border bg-background p-3"><dt className="text-xs uppercase text-muted-foreground">{ui.routeTransport}</dt><dd className="text-sm font-medium">{viewing.route_transport || "—"}</dd></div>
              <div className="rounded-md border bg-background p-3"><dt className="text-xs uppercase text-muted-foreground">ETD</dt><dd className="text-sm font-medium">{formatDate(viewing.etd, ui.noDate)}</dd></div>
              <div className="rounded-md border bg-background p-3"><dt className="text-xs uppercase text-muted-foreground">ETA</dt><dd className="text-sm font-medium">{formatDate(viewing.eta, ui.noDate)}</dd></div>
              <div className="rounded-md border bg-background p-3"><dt className="text-xs uppercase text-muted-foreground">{ui.closingDate}</dt><dd className="text-sm font-medium">{formatDate(viewing.closing_date, ui.noDate)}</dd></div>
              <div className="rounded-md border bg-background p-3"><dt className="text-xs uppercase text-muted-foreground">{ui.transitTime}</dt><dd className="text-sm font-medium">{viewing.transit_time_days ? `${viewing.transit_time_days}d` : "—"}</dd></div>
            </dl>
            <div className="rounded-md border bg-background p-4 text-sm">
              <div className="text-xs uppercase text-muted-foreground">{ui.notes}</div>
              <div className="mt-2 whitespace-pre-wrap">{viewing.notes || ui.noNotes}</div>
            </div>
          </div>
        ) : null}
      </GenericModal>
    </>
  );
}
