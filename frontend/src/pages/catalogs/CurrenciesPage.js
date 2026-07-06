import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import api from "@/lib/api";
import { PlantillaListaGen } from "@/components/PlantillaListaGen";
import { GenericModal } from "@/components/modals/GenericModal";
import { DollarSign } from "lucide-react";
const emptyForm = { code: "", name: "", symbol: "", is_active: true };
const isSpanishBrowser = () => (navigator.language || "").toLowerCase().startsWith("es");
function StatusBadge({ active, isEs }) {
    return (_jsx("span", { className: `inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${active ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200" : "bg-muted/60 text-muted-foreground dark:bg-muted/70 dark:text-muted-foreground"}`, children: active ? (isEs ? "Activo" : "Active") : (isEs ? "Inactivo" : "Inactive") }));
}
export default function CurrenciesPage({ embedded = false } = {}) {
    const isEs = isSpanishBrowser();
    const [currencies, setCurrencies] = useState([]);
    const [form, setForm] = useState(emptyForm);
    const [editing, setEditing] = useState(null);
    const [formOpen, setFormOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [search, setSearch] = useState("");
    const ui = {
        title: isEs ? "Monedas" : "Currencies",
        description: isEs ? "Catálogo de monedas para operaciones y cotizaciones." : "Currency master data for operations and quotations.",
        new: isEs ? "Nueva moneda" : "New currency",
        code: isEs ? "Código" : isEs ? "Código" : "Code",
        name: isEs ? "Nombre" : isEs ? "Nombre" : "Name",
        symbol: isEs ? "Símbolo" : "Symbol",
        status: isEs ? "Estado" : "Status",
        createTitle: isEs ? "Crear moneda" : "Create currency",
        editTitle: isEs ? "Editar moneda" : "Edit currency",
        cancelEdit: isEs ? "Cancelar" : "Cancel",
        saveChanges: isEs ? "Guardar" : "Save",
        create: isEs ? "Crear moneda" : "Create currency",
        noCurrencies: isEs ? "No hay monedas." : "No currencies.",
    };
    async function load() {
        setLoading(true);
        setError(null);
        try {
            const params = search.trim() ? { search: search.trim(), page_size: 10000 } : { page_size: 10000 };
            const res = await api.get("/currencies/", { params });
            setCurrencies(res.data?.results ?? res.data ?? []);
        }
        catch (e) {
            setError(e?.message ?? (isEs ? "Error cargando monedas" : "Error loading currencies"));
        }
        finally {
            setLoading(false);
        }
    }
    useEffect(() => { void load(); }, []);
    function startEdit(currency) {
        setFormOpen(true);
        setEditing(currency);
        setForm({
            code: currency.code,
            name: currency.name,
            symbol: currency.symbol,
            is_active: currency.is_active,
        });
    }
    function reset() {
        setForm(emptyForm);
        setEditing(null);
        setError(null);
        setFormOpen(false);
    }
    async function save() {
        try {
            setError(null);
            if (!form.code.trim()) {
                setError(isEs ? "El código es requerido" : "Code is required");
                return;
            }
            if (!form.name.trim()) {
                setError(isEs ? "El nombre es requerido" : "Name is required");
                return;
            }
            setLoading(true);
            if (editing) {
                await api.put(`/currencies/${editing.id}/`, form);
            }
            else {
                await api.post("/currencies/", form);
            }
            await load();
            reset();
        }
        catch (e) {
            setError(e?.response?.data?.detail ?? e?.message ?? (isEs ? "Error al guardar" : "Error saving"));
        }
        finally {
            setLoading(false);
        }
    }
    async function del(currency) {
        if (!confirm((isEs ? "¿Está seguro?" : "Are you sure?") + ` (${currency.code})`))
            return;
        try {
            setError(null);
            setLoading(true);
            await api.delete(`/currencies/${currency.id}/`);
            await load();
        }
        catch (e) {
            setError(e?.message ?? (isEs ? "Error al eliminar" : "Error deleting"));
        }
        finally {
            setLoading(false);
        }
    }
    return (_jsxs("div", { className: "space-y-6 p-4", children: [!embedded && (_jsxs("div", { children: [_jsx("h1", { className: "text-3xl font-bold", children: ui.title }), _jsx("p", { className: "text-sm text-muted-foreground", children: ui.description })] })), _jsx(PlantillaListaGen, { items: currencies, columns: [
                    { key: "code", label: ui.code, sortable: true },
                    { key: "name", label: ui.name, sortable: true },
                    { key: "symbol", label: ui.symbol },
                    { key: "is_active", label: ui.status, render: (v) => _jsx(StatusBadge, { active: v, isEs: isEs }) },
                ], title: ui.title, description: ui.description, icon: _jsx(DollarSign, { className: "h-6 w-6" }), onSearch: setSearch, onCreate: () => { setForm(emptyForm); setFormOpen(true); }, onEdit: startEdit, onDelete: del, loading: loading, getItemId: (c) => c.id?.toString() ?? "" }), _jsx(GenericModal, { open: formOpen, onOpenChange: (open) => { if (!open)
                    reset();
                else
                    setFormOpen(true); }, title: editing ? ui.editTitle : ui.createTitle, maxWidth: "sm:max-w-2xl", children: _jsxs("div", { className: "max-h-[75vh] overflow-y-auto space-y-4", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsx("h2", { className: "font-medium", children: editing ? ui.editTitle : ui.createTitle }), editing ? _jsx("button", { className: "text-sm underline", onClick: reset, children: ui.cancelEdit }) : null] }), _jsxs("div", { className: "grid grid-cols-1 gap-3 md:grid-cols-3", children: [_jsx("input", { className: "border rounded px-3 py-2", placeholder: ui.code, value: form.code, onChange: (e) => setForm((prev) => ({ ...prev, code: e.target.value })), disabled: editing !== null }), _jsx("input", { className: "border rounded px-3 py-2", placeholder: ui.name, value: form.name, onChange: (e) => setForm((prev) => ({ ...prev, name: e.target.value })) }), _jsx("input", { className: "border rounded px-3 py-2", placeholder: ui.symbol, value: form.symbol, onChange: (e) => setForm((prev) => ({ ...prev, symbol: e.target.value })) })] }), _jsxs("label", { className: "inline-flex items-center gap-2 text-sm", children: [_jsx("input", { type: "checkbox", checked: form.is_active, onChange: (e) => setForm((p) => ({ ...p, is_active: e.target.checked })) }), ui.status] }), _jsx("button", { className: "px-4 py-2 rounded bg-primary text-primary-foreground disabled:opacity-50", onClick: () => void save(), disabled: loading, children: editing ? ui.saveChanges : ui.create }), error ? _jsx("p", { className: "text-sm text-destructive", children: error }) : null] }) })] }));
}
