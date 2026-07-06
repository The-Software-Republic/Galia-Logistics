import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import api from "@/lib/api";
import { PlantillaListaGen } from "@/components/PlantillaListaGen";
import { GenericModal } from "@/components/modals/GenericModal";
const emptyForm = { code: "", name: "", country: "", city: "", unlocode: "", is_active: true };
const isSpanishBrowser = () => (navigator.language || "").toLowerCase().startsWith("es");
function formatDate(value, isEs = isSpanishBrowser()) {
    if (!value)
        return isEs ? "No informado" : "Not provided";
    return new Intl.DateTimeFormat(isEs ? "es-ES" : "en-GB", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}
function DetailRow({ label, value }) {
    const displayValue = value || "Not provided";
    return (_jsxs("div", { className: "flex flex-col gap-1 rounded-md border bg-background p-3 sm:flex-row sm:items-start sm:justify-between", children: [_jsx("dt", { className: "text-xs font-medium uppercase text-muted-foreground", children: label }), _jsx("dd", { className: "text-sm font-medium text-foreground sm:text-right", children: displayValue })] }));
}
function StatusBadge({ active, isEs }) {
    return (_jsx("span", { className: `inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${active ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200" : "bg-muted/60 text-muted-foreground dark:bg-muted/70 dark:text-muted-foreground"}`, children: active ? (isEs ? "Activo" : "Active") : (isEs ? "Inactivo" : "Inactive") }));
}
export default function PortsPage({ embedded = false } = {}) {
    const isEs = isSpanishBrowser();
    const [ports, setPorts] = useState([]);
    const [form, setForm] = useState(emptyForm);
    const [editing, setEditing] = useState(null);
    const [viewing, setViewing] = useState(null);
    const [formOpen, setFormOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [search, setSearch] = useState("");
    const ui = {
        title: isEs ? "Puertos" : "Ports",
        description: isEs ? "Maestro de puertos marítimos para rutas y documentos." : "Maritime port master data for routes and documents.",
        newPort: isEs ? "Nuevo puerto" : "New port",
        code: isEs ? "Código" : "Code",
        name: isEs ? "Nombre" : "Name",
        country: isEs ? "País" : "Country",
        city: isEs ? "Ciudad" : "City",
        status: isEs ? "Estado" : "Status",
        createTitle: isEs ? "Crear puerto" : "Create port",
        editTitle: isEs ? "Editar puerto" : "Edit port",
        cancelEdit: catalog.actions.cancel,
        saveChanges: catalog.actions.save,
        create: isEs ? "Crear puerto" : "Create port",
        viewPort: isEs ? "Ver puerto" : "View port",
        maritimePort: isEs ? "Puerto marítimo" : "Maritime port",
        technicalDetails: isEs ? "Detalles técnicos" : "Technical details",
        created: isEs ? "Creado" : "Created",
        updated: isEs ? "Actualizado" : "Updated",
        unlocode: "UN/LOCODE",
        noPorts: isEs ? "No hay puertos." : "No ports.",
    };
    async function load() {
        setLoading(true);
        setError(null);
        try {
            const params = search.trim() ? { search: search.trim(), page_size: 10000 } : { page_size: 10000 };
            const res = await api.get("/ports/", { params });
            setPorts(res.data?.results ?? res.data ?? []);
        }
        catch (e) {
            setError(e?.message ?? (isEs ? "Error cargando puertos" : "Error loading ports"));
        }
        finally {
            setLoading(false);
        }
    }
    useEffect(() => { void load(); }, []);
    function startEdit(port) {
        setViewing(null);
        setFormOpen(true);
        setEditing(port);
        setForm({
            code: port.code,
            name: port.name,
            country: port.country,
            city: port.city,
            unlocode: port.unlocode || "",
            is_active: port.is_active,
        });
    }
    function reset() {
        setEditing(null);
        setForm(emptyForm);
        setFormOpen(false);
    }
    async function save() {
        setError(null);
        const payload = {
            ...form,
            code: form.code.trim().toUpperCase(),
            country: form.country.trim().toUpperCase(),
            unlocode: form.unlocode.trim().toUpperCase(),
            name: form.name.trim(),
            city: form.city.trim(),
        };
        if (!payload.code || !payload.name || !payload.country || !payload.city) {
            setError(isEs ? "Código, nombre, país y ciudad son obligatorios" : "Code, name, country and city are required");
            return;
        }
        try {
            if (editing)
                await api.patch(`/ports/${editing.id}/`, payload);
            else
                await api.post("/ports/", payload);
            reset();
            await load();
        }
        catch (e) {
            setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? (isEs ? "Error guardando puerto" : "Error saving port"));
        }
    }
    return (_jsxs(_Fragment, { children: [_jsx("div", { className: "space-y-4 p-6", children: _jsx(PlantillaListaGen, { items: ports, loading: loading, hideHeader: embedded, columns: [
                        {
                            key: "code",
                            label: ui.code,
                            sortable: true,
                            render: (v, p) => (_jsxs("div", { children: [_jsx("div", { className: "font-medium", children: v }), _jsx("div", { className: "text-xs text-muted-foreground", children: p.name })] })),
                        },
                        { key: "city", label: ui.city, sortable: true },
                        { key: "country", label: ui.country, sortable: true },
                        {
                            key: "is_active",
                            label: ui.status,
                            sortable: true,
                            render: (v) => _jsx(StatusBadge, { active: v, isEs: isEs }),
                        },
                    ], title: ui.title, description: ui.description, onSearch: setSearch, onCreate: () => { reset(); setFormOpen(true); }, onEdit: startEdit, onView: setViewing, getItemId: (p) => p.id, labels: { search: "Search ports...", create: ui.newPort } }) }), _jsx(GenericModal, { open: formOpen, onOpenChange: (open) => { if (!open)
                    reset();
                else
                    setFormOpen(true); }, title: editing ? ui.editTitle : ui.createTitle, maxWidth: "sm:max-w-3xl", children: _jsxs("div", { className: "max-h-[75vh] overflow-y-auto space-y-4", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsx("h2", { className: "font-medium", children: editing ? ui.editTitle : ui.createTitle }), editing ? _jsx("button", { className: "text-sm underline", onClick: reset, children: ui.cancelEdit }) : null] }), _jsxs("div", { className: "grid grid-cols-1 gap-3 md:grid-cols-3", children: [_jsx("input", { className: "border rounded px-3 py-2", placeholder: ui.code, value: form.code, onChange: (e) => setForm((prev) => ({ ...prev, code: e.target.value })), disabled: editing !== null }), _jsx("input", { className: "border rounded px-3 py-2", placeholder: ui.name, value: form.name, onChange: (e) => setForm((prev) => ({ ...prev, name: e.target.value })) }), _jsx("input", { className: "border rounded px-3 py-2", placeholder: ui.country, value: form.country, onChange: (e) => setForm((prev) => ({ ...prev, country: e.target.value })) }), _jsx("input", { className: "border rounded px-3 py-2", placeholder: ui.city, value: form.city, onChange: (e) => setForm((prev) => ({ ...prev, city: e.target.value })) }), _jsx("input", { className: "border rounded px-3 py-2", placeholder: ui.unlocode, value: form.unlocode, onChange: (e) => setForm((prev) => ({ ...prev, unlocode: e.target.value })) })] }), _jsxs("label", { className: "inline-flex items-center gap-2 text-sm", children: [_jsx("input", { type: "checkbox", checked: form.is_active, onChange: (e) => setForm((p) => ({ ...p, is_active: e.target.checked })) }), ui.status] }), _jsx("button", { className: "px-4 py-2 rounded bg-primary text-primary-foreground disabled:opacity-50", onClick: () => void save(), disabled: loading, children: editing ? ui.saveChanges : ui.create }), error ? _jsx("p", { className: "text-sm text-destructive", children: error }) : null] }) }), _jsx(GenericModal, { open: !!viewing, onOpenChange: (open) => !open && setViewing(null), title: ui.viewPort, maxWidth: "sm:max-w-2xl", children: viewing ? (_jsxs("div", { className: "max-h-[70vh] space-y-4 overflow-y-auto", children: [_jsx("div", { className: "rounded-lg border bg-card p-4", children: _jsxs("div", { className: "flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between", children: [_jsxs("div", { children: [_jsx("p", { className: "text-sm text-muted-foreground", children: ui.maritimePort }), _jsx("h2", { className: "text-xl font-semibold", children: viewing.name })] }), _jsx(StatusBadge, { active: viewing.is_active, isEs: isEs })] }) }), _jsxs("dl", { className: "grid grid-cols-1 gap-3 sm:grid-cols-2", children: [_jsx(DetailRow, { label: ui.code, value: viewing.code }), _jsx(DetailRow, { label: ui.unlocode, value: viewing.unlocode || viewing.code }), _jsx(DetailRow, { label: ui.country, value: viewing.country }), _jsx(DetailRow, { label: ui.city, value: viewing.city })] }), _jsxs("details", { className: "rounded-lg border bg-card p-4", children: [_jsx("summary", { className: "cursor-pointer text-sm font-medium", children: ui.technicalDetails }), _jsxs("dl", { className: "mt-3 grid grid-cols-1 gap-3", children: [_jsx(DetailRow, { label: ui.created, value: formatDate(viewing.created_at) }), _jsx(DetailRow, { label: ui.updated, value: formatDate(viewing.updated_at) })] })] })] })) : null })] }));
}
