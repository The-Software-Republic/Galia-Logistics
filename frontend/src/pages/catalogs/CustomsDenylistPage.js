import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { useI18n } from "@/i18n";
import api from "@/lib/api";
import { Input } from "@/components/ui/input";
import { ShieldAlert, Trash2, Plus } from "lucide-react";
function unwrap(data) {
    return Array.isArray(data) ? data : data.results;
}
export default function CustomsDenylistPage({ embedded = false }) {
    const { locale } = useI18n();
    const isEs = locale === "es";
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(!embedded);
    const [entryType, setEntryType] = useState("HSCODE");
    const [value, setValue] = useState("");
    const [reason, setReason] = useState("");
    const [error, setError] = useState(null);
    async function load() {
        setLoading(true);
        try {
            const res = await api.get("/customs-denylist/", { params: { page_size: 200 } });
            setItems(unwrap(res.data));
        }
        catch {
            setItems([]);
        }
        finally {
            setLoading(false);
        }
    }
    useEffect(() => {
        void load();
    }, []);
    async function addEntry() {
        setError(null);
        if (!value.trim()) {
            setError(isEs ? "El valor es obligatorio" : "Value is required");
            return;
        }
        try {
            await api.post("/customs-denylist/", { entry_type: entryType, value: value.trim(), reason: reason.trim(), is_active: true });
            setValue("");
            setReason("");
            await load();
        }
        catch (e) {
            setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error");
        }
    }
    async function toggleActive(entry) {
        await api.patch(`/customs-denylist/${entry.id}/`, { is_active: !entry.is_active });
        await load();
    }
    async function removeEntry(entry) {
        await api.delete(`/customs-denylist/${entry.id}/`);
        await load();
    }
    const content = (_jsxs("div", { className: "space-y-4", children: [_jsxs("div", { className: "rounded-lg border bg-card p-4 space-y-3", children: [_jsx("h3", { className: "text-sm font-semibold", children: isEs ? "Añadir entrada" : "Add entry" }), _jsxs("div", { className: "flex flex-wrap gap-2", children: [_jsxs("select", { value: entryType, onChange: (e) => setEntryType(e.target.value), className: "rounded border bg-background px-2 py-2 text-sm", children: [_jsx("option", { value: "HSCODE", children: "HS Code" }), _jsx("option", { value: "PARTY", children: "Party" }), _jsx("option", { value: "COUNTRY", children: isEs ? "País" : "Country" })] }), _jsx(Input, { placeholder: isEs ? "Valor" : "Value", value: value, onChange: (e) => setValue(e.target.value), className: "max-w-[200px]" }), _jsx(Input, { placeholder: isEs ? "Motivo" : "Reason", value: reason, onChange: (e) => setReason(e.target.value), className: "max-w-[280px]" }), _jsxs("button", { className: "flex items-center gap-1 rounded-md border px-3 py-2 text-sm hover:bg-muted", onClick: () => void addEntry(), children: [_jsx(Plus, { className: "h-3.5 w-3.5" }), " ", isEs ? "Añadir" : "Add"] })] }), error ? _jsx("p", { className: "text-sm text-destructive", children: error }) : null] }), loading ? (_jsx("div", { className: "py-8 text-center text-muted-foreground", children: isEs ? "Cargando..." : "Loading..." })) : (_jsxs("table", { className: "w-full text-sm", children: [_jsx("thead", { children: _jsxs("tr", { className: "border-b text-left text-xs text-muted-foreground", children: [_jsx("th", { className: "py-2", children: isEs ? "Tipo" : "Type" }), _jsx("th", { className: "py-2", children: isEs ? "Valor" : "Value" }), _jsx("th", { className: "py-2", children: isEs ? "Motivo" : "Reason" }), _jsx("th", { className: "py-2", children: isEs ? "Activo" : "Active" }), _jsx("th", { className: "py-2" })] }) }), _jsx("tbody", { children: items.map((entry) => (_jsxs("tr", { className: "border-b last:border-0", children: [_jsx("td", { className: "py-2 font-mono text-xs", children: entry.entry_type }), _jsx("td", { className: "py-2 font-medium", children: entry.value }), _jsx("td", { className: "py-2 text-muted-foreground", children: entry.reason }), _jsx("td", { className: "py-2", children: _jsx("button", { className: `rounded-full px-2.5 py-0.5 text-xs font-medium ${entry.is_active ? "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300" : "bg-muted text-muted-foreground"}`, onClick: () => void toggleActive(entry), children: entry.is_active ? (isEs ? "Bloqueando" : "Blocking") : (isEs ? "Inactivo" : "Inactive") }) }), _jsx("td", { className: "py-2 text-right", children: _jsx("button", { className: "rounded border p-1.5 hover:bg-muted", onClick: () => void removeEntry(entry), children: _jsx(Trash2, { className: "h-3.5 w-3.5" }) }) })] }, entry.id))) })] }))] }));
    if (embedded)
        return content;
    return (_jsxs("div", { className: "space-y-4 p-6", children: [_jsx("div", { className: "rounded-2xl border bg-gradient-to-r from-red-50 to-red-100/50 p-6 shadow-sm dark:from-red-900/20 dark:to-red-800/20", children: _jsxs("div", { className: "flex items-start gap-4", children: [_jsx(ShieldAlert, { className: "mt-1 h-8 w-8 flex-shrink-0 text-red-600" }), _jsxs("div", { children: [_jsx("h1", { className: "text-2xl font-bold", children: isEs ? "Denylist de aduanas" : "Customs denylist" }), _jsx("p", { className: "text-sm text-muted-foreground", children: isEs ? "Parties, HS codes o países bloqueados: fuerzan canal rojo en las declaraciones." : "Blocked parties, HS codes or countries: force red lane on declarations." })] })] }) }), content] }));
}
