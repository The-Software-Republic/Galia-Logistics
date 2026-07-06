import { jsxs as _jsxs, jsx as _jsx } from "react/jsx-runtime";
import { useEffect, useState, useMemo } from "react";
import { useI18n } from "@/i18n";
import { PlantillaListaGen } from "@/components/PlantillaListaGen";
import { GenericModal } from "@/components/modals/GenericModal";
import api from "@/lib/api";
import { Milestone, AlertCircle } from "lucide-react";
const modeChoices = ["SEA", "AIR", "ROAD", "RAIL", "CABOTAGE", "MULTIMODAL"];
const directionChoices = ["EXPORT", "IMPORT", "CROSS_TRADE"];
const transportChoices = [
    "FCL", "LCL", "AIR_PALLET", "AIR_CARGO", "ROAD_FTL", "ROAD_LTL", "RAIL_CONTAINER", "RAIL_BULK", "CABOTAGE_FERRY", "PROJECT",
];
const serviceScopeChoices = ["door_door", "door_port", "port_port", "port_door"];
const pageSizeOptions = [25, 50, 100, 250];
function unwrap(data) {
    return Array.isArray(data) ? data : data.results || [];
}
function errorMessage(err, fallback) {
    if (!err?.response?.data)
        return fallback;
    const data = err.response.data;
    if (typeof data === "string")
        return data;
    return Object.entries(data)
        .map(([k, v]) => `${k}: ${v}`)
        .join("; ");
}
function emptyForm() {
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
export default function RoutesPage({ embedded = false }) {
    const { locale } = useI18n();
    const isEs = locale === "es";
    const [routes, setRoutes] = useState([]);
    const [locations, setLocations] = useState([]);
    const [parties, setParties] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [searchInput, setSearchInput] = useState("");
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(50);
    const [modeFilter, setModeFilter] = useState("__all__");
    const [directionFilter, setDirectionFilter] = useState("__all__");
    const [activeOnly, setActiveOnly] = useState(false);
    const [editing, setEditing] = useState(null);
    const [viewing, setViewing] = useState(null);
    const [formOpen, setFormOpen] = useState(false);
    const [form, setForm] = useState(emptyForm());
    const [deleteTarget, setDeleteTarget] = useState(null);
    useEffect(() => {
        setPage(1);
    }, [searchInput, modeFilter, directionFilter, activeOnly]);
    useEffect(() => {
        async function load() {
            setLoading(true);
            setError(null);
            try {
                const [routesRes, locationsRes, partiesRes] = await Promise.all([
                    api.get("/routes/", { params: { page_size: 10000 } }),
                    api.get("/locations/", { params: { page_size: 10000 } }),
                    api.get("/parties/", { params: { page_size: 10000, summary: 1 } }),
                ]);
                setRoutes(unwrap(routesRes.data));
                setLocations(unwrap(locationsRes.data));
                setParties(unwrap(partiesRes.data));
            }
            catch (e) {
                setError(errorMessage(e, isEs ? "Error al cargar rutas" : "Error loading routes"));
            }
            finally {
                setLoading(false);
            }
        }
        void load();
    }, []);
    async function refetchRoutes() {
        const res = await api.get("/routes/", { params: { page_size: 10000 } });
        setRoutes(unwrap(res.data));
    }
    const filteredRoutes = useMemo(() => {
        const q = searchInput.trim().toLowerCase();
        return routes.filter((route) => {
            if (modeFilter !== "__all__" && route.mode !== modeFilter)
                return false;
            if (directionFilter !== "__all__" && route.operation_direction !== directionFilter)
                return false;
            if (activeOnly && !route.is_active)
                return false;
            if (!q)
                return true;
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
    const columns = [
        {
            key: "lane",
            label: isEs ? "Ruta" : "Route",
            sortable: true,
            render: (_v, route) => (_jsxs("div", { children: [_jsxs("div", { className: "font-medium leading-tight", children: [(route.origin_location_code || route.origin_location_name || route.origin_country) || "—", " → ", (route.destination_location_code || route.destination_location_name || route.destination_country) || "—"] }), _jsxs("div", { className: "text-xs text-muted-foreground mt-0.5", children: [route.origin_location_name || route.origin_country, " → ", route.destination_location_name || route.destination_country] })] })),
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
    const handleEdit = (route) => {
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
            }
            else {
                await api.post("/routes/", payload);
            }
            setFormOpen(false);
            setEditing(null);
            setForm(emptyForm());
            await refetchRoutes();
        }
        catch (e) {
            setError(errorMessage(e, isEs ? "Error al guardar la ruta" : "Error saving route"));
        }
    };
    const handleDelete = async () => {
        if (!deleteTarget)
            return;
        try {
            await api.delete(`/routes/${deleteTarget.id}/`);
            setDeleteTarget(null);
            await refetchRoutes();
        }
        catch (e) {
            setError(errorMessage(e, isEs ? "Error al borrar la ruta" : "Error deleting route"));
        }
    };
    const handleView = (route) => {
        setViewing(route);
    };
    return (_jsxs("div", { className: "space-y-4 p-6", children: [error && (_jsxs("div", { className: "rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive flex gap-2", children: [_jsx(AlertCircle, { className: "h-4 w-4 mt-0.5" }), error] })), !embedded && (_jsx("div", { className: "rounded-2xl border bg-gradient-to-r from-primary/5 to-primary/10 p-6 shadow-sm", children: _jsxs("div", { className: "flex flex-col gap-3 md:flex-row md:items-end md:justify-between", children: [_jsxs("div", { className: "flex items-start gap-3", children: [_jsx(Milestone, { className: "mt-1 h-7 w-7 shrink-0 text-purple-600" }), _jsxs("div", { children: [_jsx("h1", { className: "text-2xl font-bold tracking-tight", children: isEs ? "Rutas" : "Routes" }), _jsx("p", { className: "mt-1 text-sm text-muted-foreground", children: isEs
                                                ? "Maestro de rutas comerciales y flujos de transporte"
                                                : "Master of commercial routes and transport flows" })] })] }), _jsxs("div", { className: "rounded-full border bg-background px-4 py-2 text-sm font-semibold text-foreground shadow-sm", children: [routes.length, " ", isEs ? "total" : "total"] })] }) })), _jsxs("div", { className: "flex flex-wrap items-center gap-3", children: [_jsxs("select", { className: "rounded-lg border bg-background px-3 py-2 text-sm", value: modeFilter, onChange: (e) => setModeFilter(e.target.value), children: [_jsx("option", { value: "__all__", children: isEs ? "Todos los modos" : "All modes" }), modeChoices.map((mode) => (_jsx("option", { value: mode, children: mode }, mode)))] }), _jsxs("select", { className: "rounded-lg border bg-background px-3 py-2 text-sm", value: directionFilter, onChange: (e) => setDirectionFilter(e.target.value), children: [_jsx("option", { value: "__all__", children: isEs ? "Todas las direcciones" : "All directions" }), directionChoices.map((dir) => (_jsx("option", { value: dir, children: dir }, dir)))] }), _jsxs("label", { className: "flex items-center gap-2 rounded-lg border px-3 py-2 text-sm cursor-pointer bg-background", children: [_jsx("input", { type: "checkbox", checked: activeOnly, onChange: (e) => setActiveOnly(e.target.checked) }), isEs ? "Solo activas" : "Active only"] }), _jsx("select", { className: "ml-auto w-28 rounded-lg border bg-background px-3 py-2 text-sm", value: pageSize, onChange: (e) => setPageSize(Number(e.target.value)), "aria-label": isEs ? "Registros por página" : "Rows per page", children: pageSizeOptions.map((size) => (_jsx("option", { value: size, children: size }, size))) }), (modeFilter !== "__all__" || directionFilter !== "__all__" || activeOnly) && (_jsx("button", { type: "button", className: "rounded-lg border px-3 py-2 text-sm text-muted-foreground hover:bg-accent", onClick: () => {
                            setModeFilter("__all__");
                            setDirectionFilter("__all__");
                            setActiveOnly(false);
                        }, children: isEs ? "Limpiar filtros" : "Clear filters" }))] }), _jsx("div", { className: "px-0", children: _jsx(PlantillaListaGen, { hideHeader: true, items: paginatedRoutes, loading: loading, columns: columns, title: isEs ? "Rutas" : "Routes", onSearch: setSearchInput, onCreate: handleCreate, onEdit: handleEdit, onView: handleView, onDelete: (route) => setDeleteTarget(route), getItemId: (route) => route.id, pageSize: pageSize, totalItems: filteredRoutes.length, page: page, onPageChange: setPage }) }), formOpen && (_jsx(GenericModal, { open: formOpen, onOpenChange: (open) => { setFormOpen(open); if (!open)
                    setEditing(null); }, title: editing ? (isEs ? "Editar ruta" : "Edit route") : (isEs ? "Nueva ruta" : "New route"), children: _jsxs("div", { className: "space-y-4", children: [_jsxs("div", { className: "grid grid-cols-2 gap-4", children: [_jsxs("div", { children: [_jsxs("label", { className: "text-sm font-medium", children: [isEs ? "Origen" : "Origin", " *"] }), _jsxs("select", { className: "mt-1 w-full rounded-md border bg-background px-3 py-2", value: form.origin_location, onChange: (e) => setForm((prev) => ({ ...prev, origin_location: e.target.value })), children: [_jsx("option", { value: "", children: isEs ? "Seleccionar..." : "Select..." }), locations.map((loc) => (_jsxs("option", { value: loc.id, children: [loc.name, " (", loc.unlocode || loc.location_type, ")"] }, loc.id)))] })] }), _jsxs("div", { children: [_jsxs("label", { className: "text-sm font-medium", children: [isEs ? "Destino" : "Destination", " *"] }), _jsxs("select", { className: "mt-1 w-full rounded-md border bg-background px-3 py-2", value: form.destination_location, onChange: (e) => setForm((prev) => ({ ...prev, destination_location: e.target.value })), children: [_jsx("option", { value: "", children: isEs ? "Seleccionar..." : "Select..." }), locations.map((loc) => (_jsxs("option", { value: loc.id, children: [loc.name, " (", loc.unlocode || loc.location_type, ")"] }, loc.id)))] })] })] }), _jsxs("div", { className: "grid grid-cols-2 gap-4", children: [_jsxs("div", { children: [_jsx("label", { className: "text-sm font-medium", children: isEs ? "Modo" : "Mode" }), _jsx("select", { className: "mt-1 w-full rounded-md border bg-background px-3 py-2", value: form.mode, onChange: (e) => setForm((prev) => ({ ...prev, mode: e.target.value })), children: modeChoices.map((mode) => (_jsx("option", { value: mode, children: mode }, mode))) })] }), _jsxs("div", { children: [_jsx("label", { className: "text-sm font-medium", children: isEs ? "Dirección" : "Direction" }), _jsx("select", { className: "mt-1 w-full rounded-md border bg-background px-3 py-2", value: form.operation_direction, onChange: (e) => setForm((prev) => ({ ...prev, operation_direction: e.target.value })), children: directionChoices.map((dir) => (_jsx("option", { value: dir, children: dir }, dir))) })] })] }), _jsxs("div", { className: "grid grid-cols-2 gap-4", children: [_jsxs("div", { children: [_jsx("label", { className: "text-sm font-medium", children: isEs ? "Transporte" : "Transport" }), _jsx("select", { className: "mt-1 w-full rounded-md border bg-background px-3 py-2", value: form.transport, onChange: (e) => setForm((prev) => ({ ...prev, transport: e.target.value })), children: transportChoices.map((t) => (_jsx("option", { value: t, children: t }, t))) })] }), _jsxs("div", { children: [_jsx("label", { className: "text-sm font-medium", children: isEs ? "Alcance del servicio" : "Service scope" }), _jsx("select", { className: "mt-1 w-full rounded-md border bg-background px-3 py-2", value: form.service_scope, onChange: (e) => setForm((prev) => ({ ...prev, service_scope: e.target.value })), children: serviceScopeChoices.map((s) => (_jsx("option", { value: s, children: s }, s))) })] })] }), _jsxs("div", { children: [_jsx("label", { className: "text-sm font-medium", children: isEs ? "Corresponsal preferido" : "Preferred correspondent" }), _jsxs("select", { className: "mt-1 w-full rounded-md border bg-background px-3 py-2", value: form.preferred_correspondent, onChange: (e) => setForm((prev) => ({ ...prev, preferred_correspondent: e.target.value })), children: [_jsx("option", { value: "", children: isEs ? "Ninguno" : "None" }), parties.map((party) => (_jsx("option", { value: party.id, children: party.name }, party.id)))] })] }), _jsxs("div", { children: [_jsx("label", { className: "text-sm font-medium", children: isEs ? "Notas" : "Notes" }), _jsx("textarea", { className: "mt-1 w-full rounded-md border bg-background px-3 py-2", rows: 2, value: form.notes, onChange: (e) => setForm((prev) => ({ ...prev, notes: e.target.value })) })] }), _jsxs("div", { children: [_jsx("label", { className: "text-sm font-medium", children: isEs ? "Restricciones operativas" : "Operational restrictions" }), _jsx("textarea", { className: "mt-1 w-full rounded-md border bg-background px-3 py-2", rows: 2, value: form.restrictions, onChange: (e) => setForm((prev) => ({ ...prev, restrictions: e.target.value })) })] }), _jsxs("label", { className: "flex items-center gap-2 text-sm", children: [_jsx("input", { type: "checkbox", checked: form.is_active, onChange: (e) => setForm((prev) => ({ ...prev, is_active: e.target.checked })) }), isEs ? "Activa" : "Active"] }), _jsxs("div", { className: "flex gap-3 justify-end mt-6 pt-4 border-t", children: [_jsx("button", { type: "button", className: "rounded-md border px-4 py-2 text-sm", onClick: () => { setFormOpen(false); setEditing(null); }, children: isEs ? "Cancelar" : "Cancel" }), _jsx("button", { type: "button", className: "rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground", onClick: () => void handleSave(), children: isEs ? "Guardar" : "Save" })] })] }) })), deleteTarget && (_jsx(GenericModal, { open: !!deleteTarget, onOpenChange: (open) => !open && setDeleteTarget(null), title: isEs ? "Confirmar borrado" : "Confirm delete", children: _jsxs("div", { className: "space-y-4", children: [_jsx("p", { className: "text-sm text-muted-foreground", children: isEs
                                ? `¿Borrar la ruta ${deleteTarget.origin_location_name || deleteTarget.origin_country} → ${deleteTarget.destination_location_name || deleteTarget.destination_country}?`
                                : `Delete route ${deleteTarget.origin_location_name || deleteTarget.origin_country} → ${deleteTarget.destination_location_name || deleteTarget.destination_country}?` }), _jsxs("div", { className: "flex gap-3 justify-end pt-4 border-t", children: [_jsx("button", { type: "button", className: "rounded-md border px-4 py-2 text-sm", onClick: () => setDeleteTarget(null), children: isEs ? "Cancelar" : "Cancel" }), _jsx("button", { type: "button", className: "rounded-md bg-destructive px-4 py-2 text-sm text-destructive-foreground", onClick: () => void handleDelete(), children: isEs ? "Borrar" : "Delete" })] })] }) })), viewing && (_jsx(GenericModal, { open: !!viewing, onOpenChange: (open) => !open && setViewing(null), title: isEs ? "Ver ruta" : "View route", children: _jsxs("div", { className: "space-y-2 text-sm", children: [_jsxs("p", { children: [_jsxs("strong", { children: [isEs ? "Origen" : "Origin", ":"] }), " ", viewing.origin_location_name || viewing.origin_country, " (", viewing.origin_location_code || "—", ")"] }), _jsxs("p", { children: [_jsxs("strong", { children: [isEs ? "Destino" : "Destination", ":"] }), " ", viewing.destination_location_name || viewing.destination_country, " (", viewing.destination_location_code || "—", ")"] }), _jsxs("p", { children: [_jsxs("strong", { children: [isEs ? "Modo" : "Mode", ":"] }), " ", viewing.mode] }), _jsxs("p", { children: [_jsxs("strong", { children: [isEs ? "Dirección" : "Direction", ":"] }), " ", viewing.operation_direction] }), _jsxs("p", { children: [_jsxs("strong", { children: [isEs ? "Transporte" : "Transport", ":"] }), " ", viewing.transport || "—"] }), _jsxs("p", { children: [_jsxs("strong", { children: [isEs ? "Alcance" : "Scope", ":"] }), " ", viewing.service_scope || "—"] }), _jsxs("p", { children: [_jsxs("strong", { children: [isEs ? "Corresponsal" : "Correspondent", ":"] }), " ", viewing.preferred_correspondent_name || "—"] }), _jsxs("p", { children: [_jsxs("strong", { children: [isEs ? "Notas" : "Notes", ":"] }), " ", viewing.notes || "—"] }), _jsxs("p", { children: [_jsxs("strong", { children: [isEs ? "Restricciones" : "Restrictions", ":"] }), " ", viewing.restrictions || "—"] }), _jsxs("p", { children: [_jsxs("strong", { children: [isEs ? "Activa" : "Active", ":"] }), " ", viewing.is_active ? (isEs ? "Sí" : "Yes") : "No"] })] }) }))] }));
}
