import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { useI18n } from "@/i18n";
import api from "@/lib/api";
import { Input } from "@/components/ui/input";
import { PlantillaListaGen } from "@/components/PlantillaListaGen";
import { Search, Shield } from "lucide-react";
const dirColor = {
    IMPORT: "bg-orange-100 text-orange-700",
    EXPORT: "bg-amber-100 text-amber-700",
    "": "bg-gray-100 text-gray-600",
};
export default function CustomsRegimesPage({ embedded = false }) {
    const { locale } = useI18n();
    const isEs = locale === "es";
    const [items, setItems] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(!embedded);
    useEffect(() => {
        setLoading(true);
        api.get("/customs-regimes/", { params: { page_size: 10000 } })
            .then((r) => { const d = r.data; setItems(Array.isArray(d) ? d : Array.isArray(d?.results) ? d.results : []); })
            .catch(() => setItems([]))
            .finally(() => setLoading(false));
    }, []);
    const filtered = !search
        ? items
        : items.filter((i) => `${i.code} ${i.name} ${i.direction} ${i.description}`.toLowerCase().includes(search.toLowerCase()));
    const yes = (v) => (_jsx("span", { className: `rounded px-1.5 py-0.5 text-xs font-medium ${v ? "bg-orange-100 text-orange-700" : "text-gray-400"}`, children: v ? "Yes" : "No" }));
    const columns = [
        { key: "code", label: "Code", render: (val) => _jsx("span", { className: "font-mono font-bold text-orange-600", children: val }) },
        { key: "name", label: isEs ? "Nombre" : "Name" },
        { key: "direction", label: isEs ? "Dirección" : "Direction", render: (val) => _jsx("span", { className: `rounded px-2 py-0.5 text-xs font-medium ${dirColor[val] ?? dirColor[""]}`, children: val || "Both" }) },
        { key: "requires_guarantee", label: isEs ? "Garantía" : "Guarantee", render: (val) => yes(val) },
        { key: "requires_fumigation", label: isEs ? "Fumigación" : "Fumigation", render: (val) => yes(val) },
    ];
    if (embedded) {
        return (_jsxs("div", { className: "space-y-4", children: [_jsxs("div", { className: "relative", children: [_jsx(Search, { className: "absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" }), _jsx(Input, { placeholder: isEs ? "Buscar código..." : "Search code...", value: search, onChange: (e) => setSearch(e.target.value), className: "pl-10" })] }), loading ? (_jsx("div", { className: "text-center py-8 text-muted-foreground", children: isEs ? "Cargando..." : "Loading..." })) : (_jsx(PlantillaListaGen, { title: isEs ? "Regímenes Aduanales" : "Customs Regimes", items: filtered, columns: columns, hideHeader: false }))] }));
    }
    return (_jsxs("div", { className: "space-y-4 p-6", children: [_jsx("div", { className: "rounded-2xl border bg-gradient-to-r from-orange-50 to-orange-100/50 p-6 shadow-sm dark:from-orange-900/20 dark:to-orange-800/20", children: _jsxs("div", { className: "flex items-start justify-between", children: [_jsxs("div", { className: "flex items-start gap-4", children: [_jsx(Shield, { className: "h-8 w-8 text-orange-600 flex-shrink-0 mt-1" }), _jsxs("div", { children: [_jsx("h1", { className: "text-2xl font-bold", children: isEs ? "Regímenes Aduanales" : "Customs Regimes" }), _jsx("p", { className: "text-sm text-muted-foreground", children: isEs ? "Para clasificación arancelaria" : "For tariff classification" })] })] }), _jsxs("div", { className: "text-right", children: [_jsx("div", { className: "text-2xl font-bold text-primary", children: filtered.length }), _jsx("div", { className: "text-xs text-muted-foreground", children: isEs ? "total" : "total" })] })] }) }), _jsxs("div", { className: "space-y-4", children: [_jsxs("div", { className: "relative", children: [_jsx(Search, { className: "absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" }), _jsx(Input, { placeholder: isEs ? "Buscar código..." : "Search code...", value: search, onChange: (e) => setSearch(e.target.value), className: "pl-10" })] }), loading ? (_jsx("div", { className: "text-center py-8 text-muted-foreground", children: isEs ? "Cargando..." : "Loading..." })) : (_jsx(PlantillaListaGen, { title: isEs ? "Regímenes Aduanales" : "Customs Regimes", items: filtered, columns: columns, hideHeader: false }))] })] }));
}
