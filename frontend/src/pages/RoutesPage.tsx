import { useEffect, useState, useMemo } from "react";
import { useI18n } from "@/i18n";
import { PlantillaListaGen, Column } from "@/components/PlantillaListaGen";
import { GenericModal } from "@/components/modals/GenericModal";
import api from "@/lib/api";
import { Milestone, AlertCircle } from "lucide-react";
import type { Route, Location, Party, PaginatedResponse } from "@/lib/types";

interface RouteForm {
  origin_location: string;
  destination_location: string;
  mode: Route["mode"];
  operation_direction: Route["operation_direction"];
  transport: NonNullable<Route["transport"]>;
  service_scope: NonNullable<Route["service_scope"]>;
  preferred_correspondent: string;
  notes: string;
  restrictions: string;
  is_active: boolean;
}

const modeChoices: Route["mode"][] = ["SEA", "AIR", "ROAD", "RAIL", "CABOTAGE", "MULTIMODAL"];
const directionChoices: Route["operation_direction"][] = ["EXPORT", "IMPORT", "CROSS_TRADE"];
const transportChoices: NonNullable<Route["transport"]>[] = [
  "FCL", "LCL", "AIR_PALLET", "AIR_CARGO", "ROAD_FTL", "ROAD_LTL", "RAIL_CONTAINER", "RAIL_BULK", "CABOTAGE_FERRY", "PROJECT",
];
const serviceScopeChoices: NonNullable<Route["service_scope"]>[] = ["door_door", "door_port", "port_port", "port_door"];
const pageSizeOptions = [25, 50, 100, 250] as const;
type PageSize = typeof pageSizeOptions[number];

function unwrap<T>(data: PaginatedResponse<T> | T[]): T[] {
  return Array.isArray(data) ? data : data.results || [];
}

function errorMessage(err: any, fallback: string): string {
  if (!err?.response?.data) return fallback;
  const data = err.response.data;
  if (typeof data === "string") return data;
  return Object.entries(data)
    .map(([k, v]) => `${k}: ${v}`)
    .join("; ");
}

function emptyForm(): RouteForm {
  return {
    origin_location: "",
    destination_location: "",
    mode: "SEA",
    operation_direction: "EXPORT",
    transport: "FCL",
    service_scope: "port_port",
    preferred_correspondent: "",
    notes: "",
    restrictions: "",
    is_active: true,
  };
}

export default function RoutesPage({ embedded = false }: { embedded?: boolean }) {
  const { locale } = useI18n();
  const isEs = locale === "es";

  const [routes, setRoutes] = useState<Route[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [parties, setParties] = useState<Party[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<PageSize>(50);
  const [modeFilter, setModeFilter] = useState("__all__");
  const [directionFilter, setDirectionFilter] = useState("__all__");
  const [activeOnly, setActiveOnly] = useState(false);

  const [editing, setEditing] = useState<Route | null>(null);
  const [viewing, setViewing] = useState<Route | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<RouteForm>(emptyForm());
  const [deleteTarget, setDeleteTarget] = useState<Route | null>(null);

  useEffect(() => {
    setPage(1);
  }, [searchInput, modeFilter, directionFilter, activeOnly]);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const [routesRes, locationsRes, partiesRes] = await Promise.all([
          api.get<PaginatedResponse<Route> | Route[]>("/routes/", { params: { page_size: 10000 } }),
          api.get<PaginatedResponse<Location> | Location[]>("/locations/", { params: { page_size: 10000 } }),
          api.get<PaginatedResponse<Party> | Party[]>("/parties/", { params: { page_size: 10000, summary: 1 } }),
        ]);
        setRoutes(unwrap(routesRes.data));
        setLocations(unwrap(locationsRes.data));
        setParties(unwrap(partiesRes.data));
      } catch (e: any) {
        setError(errorMessage(e, isEs ? "Error al cargar rutas" : "Error loading routes"));
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, []);

  async function refetchRoutes() {
    const res = await api.get<PaginatedResponse<Route> | Route[]>("/routes/", { params: { page_size: 10000 } });
    setRoutes(unwrap(res.data));
  }

  const filteredRoutes = useMemo(() => {
    const q = searchInput.trim().toLowerCase();
    return routes.filter((route) => {
      if (modeFilter !== "__all__" && route.mode !== modeFilter) return false;
      if (directionFilter !== "__all__" && route.operation_direction !== directionFilter) return false;
      if (activeOnly && !route.is_active) return false;
      if (!q) return true;
      const text = [
        route.origin_location_name, route.origin_location_code, route.origin_country,
        route.destination_location_name, route.destination_location_code, route.destination_country,
        route.mode, route.operation_direction, route.transport, route.preferred_correspondent_name, route.notes,
      ].filter(Boolean).join(" ").toLowerCase();
      return text.includes(q);
    });
  }, [routes, searchInput, modeFilter, directionFilter, activeOnly]);

  const totalPages = Math.max(1, Math.ceil(filteredRoutes.length / pageSize));
  const paginatedRoutes = filteredRoutes.slice((page - 1) * pageSize, page * pageSize);

  const columns: Column<Route>[] = [
    {
      key: "lane",
      label: isEs ? "Ruta" : "Route",
      sortable: true,
      render: (_v, route) => (
        <div>
          <div className="font-medium leading-tight">
            {(route.origin_location_code || route.origin_location_name || route.origin_country) || "—"}
            {" → "}
            {(route.destination_location_code || route.destination_location_name || route.destination_country) || "—"}
          </div>
          <div className="text-xs text-muted-foreground mt-0.5">
            {route.origin_location_name || route.origin_country}
            {" → "}
            {route.destination_location_name || route.destination_country}
          </div>
        </div>
      ),
    },
    { key: "mode", label: isEs ? "Modo" : "Mode", sortable: true, width: 110 },
    { key: "operation_direction", label: isEs ? "Dirección" : "Direction", sortable: true, width: 120 },
    { key: "transport", label: isEs ? "Transporte" : "Transport", sortable: true, width: 130 },
    {
      key: "service_scope",
      label: isEs ? "Alcance" : "Scope",
      width: 110,
      render: (v) => v || "—",
    },
    {
      key: "preferred_correspondent_name",
      label: isEs ? "Corresponsal" : "Correspondent",
      width: 160,
      render: (v) => v || "—",
    },
    {
      key: "is_active",
      label: isEs ? "Activo" : "Active",
      width: 80,
      render: (v) => (v ? (isEs ? "Sí" : "Yes") : (isEs ? "No" : "No")),
    },
  ];

  const handleCreate = () => {
    setEditing(null);
    setForm(emptyForm());
    setFormOpen(true);
  };

  const handleEdit = (route: Route) => {
    setEditing(route);
    setForm({
      origin_location: route.origin_location || "",
      destination_location: route.destination_location || "",
      mode: route.mode,
      operation_direction: route.operation_direction,
      transport: route.transport || "FCL",
      service_scope: route.service_scope || "port_port",
      preferred_correspondent: route.preferred_correspondent || "",
      notes: route.notes || "",
      restrictions: route.restrictions || "",
      is_active: route.is_active,
    });
    setFormOpen(true);
  };

  const handleSave = async () => {
    try {
      if (!form.origin_location || !form.destination_location) {
        setError(isEs ? "Origen y destino son requeridos" : "Origin and destination are required");
        return;
      }
      if (form.origin_location === form.destination_location) {
        setError(isEs ? "Origen y destino deben ser diferentes" : "Origin and destination must be different");
        return;
      }

      const payload = {
        origin_location: form.origin_location,
        destination_location: form.destination_location,
        mode: form.mode,
        operation_direction: form.operation_direction,
        transport: form.transport,
        service_scope: form.service_scope,
        preferred_correspondent: form.preferred_correspondent || null,
        notes: form.notes || "",
        restrictions: form.restrictions || "",
        is_active: form.is_active,
      };

      if (editing) {
        await api.patch(`/routes/${editing.id}/`, payload);
      } else {
        await api.post("/routes/", payload);
      }
      setFormOpen(false);
      setEditing(null);
      setForm(emptyForm());
      await refetchRoutes();
    } catch (e: any) {
      setError(errorMessage(e, isEs ? "Error al guardar la ruta" : "Error saving route"));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/routes/${deleteTarget.id}/`);
      setDeleteTarget(null);
      await refetchRoutes();
    } catch (e: any) {
      setError(errorMessage(e, isEs ? "Error al borrar la ruta" : "Error deleting route"));
    }
  };

  const handleView = (route: Route) => {
    setViewing(route);
  };

  return (
    <div className="space-y-4 p-6">
      {error && (
        <div className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive flex gap-2">
          <AlertCircle className="h-4 w-4 mt-0.5" />
          {error}
        </div>
      )}

      {!embedded && (
        <div className="rounded-2xl border bg-gradient-to-r from-primary/5 to-primary/10 p-6 shadow-sm">
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div className="flex items-start gap-3">
              <Milestone className="mt-1 h-7 w-7 shrink-0 text-purple-600" />
              <div>
                <h1 className="text-2xl font-bold tracking-tight">{isEs ? "Rutas" : "Routes"}</h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  {isEs
                    ? "Maestro de rutas comerciales y flujos de transporte"
                    : "Master of commercial routes and transport flows"}
                </p>
              </div>
            </div>
            <div className="rounded-full border bg-background px-4 py-2 text-sm font-semibold text-foreground shadow-sm">
              {routes.length} {isEs ? "total" : "total"}
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <select
          className="rounded-lg border bg-background px-3 py-2 text-sm"
          value={modeFilter}
          onChange={(e) => setModeFilter(e.target.value)}
        >
          <option value="__all__">{isEs ? "Todos los modos" : "All modes"}</option>
          {modeChoices.map((mode) => (
            <option key={mode} value={mode}>{mode}</option>
          ))}
        </select>

        <select
          className="rounded-lg border bg-background px-3 py-2 text-sm"
          value={directionFilter}
          onChange={(e) => setDirectionFilter(e.target.value)}
        >
          <option value="__all__">{isEs ? "Todas las direcciones" : "All directions"}</option>
          {directionChoices.map((dir) => (
            <option key={dir} value={dir}>{dir}</option>
          ))}
        </select>

        <label className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm cursor-pointer bg-background">
          <input type="checkbox" checked={activeOnly} onChange={(e) => setActiveOnly(e.target.checked)} />
          {isEs ? "Solo activas" : "Active only"}
        </label>

        <select
          className="ml-auto w-28 rounded-lg border bg-background px-3 py-2 text-sm"
          value={pageSize}
          onChange={(e) => setPageSize(Number(e.target.value) as PageSize)}
          aria-label={isEs ? "Registros por página" : "Rows per page"}
        >
          {pageSizeOptions.map((size) => (
            <option key={size} value={size}>{size}</option>
          ))}
        </select>

        {(modeFilter !== "__all__" || directionFilter !== "__all__" || activeOnly) && (
          <button
            type="button"
            className="rounded-lg border px-3 py-2 text-sm text-muted-foreground hover:bg-accent"
            onClick={() => {
              setModeFilter("__all__");
              setDirectionFilter("__all__");
              setActiveOnly(false);
            }}
          >
            {isEs ? "Limpiar filtros" : "Clear filters"}
          </button>
        )}
      </div>

      <div className="px-0">
        <PlantillaListaGen
          hideHeader
          items={paginatedRoutes}
          loading={loading}
          columns={columns}
          title={isEs ? "Rutas" : "Routes"}
          onSearch={setSearchInput}
          onCreate={handleCreate}
          onEdit={handleEdit}
          onView={handleView}
          onDelete={(route) => setDeleteTarget(route)}
          getItemId={(route) => route.id}
          pageSize={pageSize}
          totalItems={filteredRoutes.length}
          page={page}
          onPageChange={setPage}
        />
      </div>

      {formOpen && (
        <GenericModal
          open={formOpen}
          onOpenChange={(open) => { setFormOpen(open); if (!open) setEditing(null); }}
          title={editing ? (isEs ? "Editar ruta" : "Edit route") : (isEs ? "Nueva ruta" : "New route")}
        >
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium">{isEs ? "Origen" : "Origin"} *</label>
                <select
                  className="mt-1 w-full rounded-md border bg-background px-3 py-2"
                  value={form.origin_location}
                  onChange={(e) => setForm((prev) => ({ ...prev, origin_location: e.target.value }))}
                >
                  <option value="">{isEs ? "Seleccionar..." : "Select..."}</option>
                  {locations.map((loc) => (
                    <option key={loc.id} value={loc.id}>{loc.name} ({loc.unlocode || loc.location_type})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium">{isEs ? "Destino" : "Destination"} *</label>
                <select
                  className="mt-1 w-full rounded-md border bg-background px-3 py-2"
                  value={form.destination_location}
                  onChange={(e) => setForm((prev) => ({ ...prev, destination_location: e.target.value }))}
                >
                  <option value="">{isEs ? "Seleccionar..." : "Select..."}</option>
                  {locations.map((loc) => (
                    <option key={loc.id} value={loc.id}>{loc.name} ({loc.unlocode || loc.location_type})</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium">{isEs ? "Modo" : "Mode"}</label>
                <select
                  className="mt-1 w-full rounded-md border bg-background px-3 py-2"
                  value={form.mode}
                  onChange={(e) => setForm((prev) => ({ ...prev, mode: e.target.value as Route["mode"] }))}
                >
                  {modeChoices.map((mode) => (
                    <option key={mode} value={mode}>{mode}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium">{isEs ? "Dirección" : "Direction"}</label>
                <select
                  className="mt-1 w-full rounded-md border bg-background px-3 py-2"
                  value={form.operation_direction}
                  onChange={(e) => setForm((prev) => ({ ...prev, operation_direction: e.target.value as Route["operation_direction"] }))}
                >
                  {directionChoices.map((dir) => (
                    <option key={dir} value={dir}>{dir}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium">{isEs ? "Transporte" : "Transport"}</label>
                <select
                  className="mt-1 w-full rounded-md border bg-background px-3 py-2"
                  value={form.transport}
                  onChange={(e) => setForm((prev) => ({ ...prev, transport: e.target.value as NonNullable<Route["transport"]> }))}
                >
                  {transportChoices.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium">{isEs ? "Alcance del servicio" : "Service scope"}</label>
                <select
                  className="mt-1 w-full rounded-md border bg-background px-3 py-2"
                  value={form.service_scope}
                  onChange={(e) => setForm((prev) => ({ ...prev, service_scope: e.target.value as NonNullable<Route["service_scope"]> }))}
                >
                  {serviceScopeChoices.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="text-sm font-medium">{isEs ? "Corresponsal preferido" : "Preferred correspondent"}</label>
              <select
                className="mt-1 w-full rounded-md border bg-background px-3 py-2"
                value={form.preferred_correspondent}
                onChange={(e) => setForm((prev) => ({ ...prev, preferred_correspondent: e.target.value }))}
              >
                <option value="">{isEs ? "Ninguno" : "None"}</option>
                {parties.map((party) => (
                  <option key={party.id} value={party.id}>{party.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-sm font-medium">{isEs ? "Notas" : "Notes"}</label>
              <textarea
                className="mt-1 w-full rounded-md border bg-background px-3 py-2"
                rows={2}
                value={form.notes}
                onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))}
              />
            </div>

            <div>
              <label className="text-sm font-medium">{isEs ? "Restricciones operativas" : "Operational restrictions"}</label>
              <textarea
                className="mt-1 w-full rounded-md border bg-background px-3 py-2"
                rows={2}
                value={form.restrictions}
                onChange={(e) => setForm((prev) => ({ ...prev, restrictions: e.target.value }))}
              />
            </div>

            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => setForm((prev) => ({ ...prev, is_active: e.target.checked }))}
              />
              {isEs ? "Activa" : "Active"}
            </label>

            <div className="flex gap-3 justify-end mt-6 pt-4 border-t">
              <button
                type="button"
                className="rounded-md border px-4 py-2 text-sm"
                onClick={() => { setFormOpen(false); setEditing(null); }}
              >
                {isEs ? "Cancelar" : "Cancel"}
              </button>
              <button
                type="button"
                className="rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground"
                onClick={() => void handleSave()}
              >
                {isEs ? "Guardar" : "Save"}
              </button>
            </div>
          </div>
        </GenericModal>
      )}

      {deleteTarget && (
        <GenericModal
          open={!!deleteTarget}
          onOpenChange={(open) => !open && setDeleteTarget(null)}
          title={isEs ? "Confirmar borrado" : "Confirm delete"}
        >
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              {isEs
                ? `¿Borrar la ruta ${deleteTarget.origin_location_name || deleteTarget.origin_country} → ${deleteTarget.destination_location_name || deleteTarget.destination_country}?`
                : `Delete route ${deleteTarget.origin_location_name || deleteTarget.origin_country} → ${deleteTarget.destination_location_name || deleteTarget.destination_country}?`}
            </p>
            <div className="flex gap-3 justify-end pt-4 border-t">
              <button type="button" className="rounded-md border px-4 py-2 text-sm" onClick={() => setDeleteTarget(null)}>
                {isEs ? "Cancelar" : "Cancel"}
              </button>
              <button type="button" className="rounded-md bg-destructive px-4 py-2 text-sm text-destructive-foreground" onClick={() => void handleDelete()}>
                {isEs ? "Borrar" : "Delete"}
              </button>
            </div>
          </div>
        </GenericModal>
      )}

      {viewing && (
        <GenericModal open={!!viewing} onOpenChange={(open) => !open && setViewing(null)} title={isEs ? "Ver ruta" : "View route"}>
          <div className="space-y-2 text-sm">
            <p><strong>{isEs ? "Origen" : "Origin"}:</strong> {viewing.origin_location_name || viewing.origin_country} ({viewing.origin_location_code || "—"})</p>
            <p><strong>{isEs ? "Destino" : "Destination"}:</strong> {viewing.destination_location_name || viewing.destination_country} ({viewing.destination_location_code || "—"})</p>
            <p><strong>{isEs ? "Modo" : "Mode"}:</strong> {viewing.mode}</p>
            <p><strong>{isEs ? "Dirección" : "Direction"}:</strong> {viewing.operation_direction}</p>
            <p><strong>{isEs ? "Transporte" : "Transport"}:</strong> {viewing.transport || "—"}</p>
            <p><strong>{isEs ? "Alcance" : "Scope"}:</strong> {viewing.service_scope || "—"}</p>
            <p><strong>{isEs ? "Corresponsal" : "Correspondent"}:</strong> {viewing.preferred_correspondent_name || "—"}</p>
            <p><strong>{isEs ? "Notas" : "Notes"}:</strong> {viewing.notes || "—"}</p>
            <p><strong>{isEs ? "Restricciones" : "Restrictions"}:</strong> {viewing.restrictions || "—"}</p>
            <p><strong>{isEs ? "Activa" : "Active"}:</strong> {viewing.is_active ? (isEs ? "Sí" : "Yes") : "No"}</p>
          </div>
        </GenericModal>
      )}
    </div>
  );
}
