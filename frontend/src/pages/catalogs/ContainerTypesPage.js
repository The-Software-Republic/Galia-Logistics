import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { useI18n } from "@/i18n";
import api from "@/lib/api";
import { Input } from "@/components/ui/input";
import { PlantillaListaGen } from "@/components/PlantillaListaGen";
import { Search, Box } from "lucide-react";
export default function ContainerTypesPage({ embedded = false }) {
    const { locale } = useI18n();
    const isEs = locale === "es";
    const [items, setItems] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(!embedded);
    useEffect(() => {
        setLoading(true);
        api.get("/container-types/", { params: { page_size: 10000 } })
            .then((r) => { const d = r.data; setItems(Array.isArray(d) ? d : Array.isArray(d?.results) ? d.results : []); })
            .catch(() => setItems([]))
            .finally(() => setLoading(false));
    }, []);
    const filtered = !search
        ? items
        : items.filter((i) => `${i.iso_code} ${i.name}`.toLowerCase().includes(search.toLowerCase()));
    const renderTag = (item) => {
        if (item.is_reefer)
            return _jsx("span", { className: "rounded-full px-2 py-0.5 text-xs font-medium bg-blue-100 text-blue-700", children: "Reefer" });
        if (item.is_special)
            return _jsx("span", { className: "rounded-full px-2 py-0.5 text-xs font-medium bg-amber-100 text-amber-700", children: "Special" });
        return _jsx("span", { className: "rounded-full px-2 py-0.5 text-xs font-medium bg-gray-100 text-gray-600", children: "Dry" });
    };
    const columns = [
        { key: "iso_code", label: "ISO Code", render: (val) => _jsx("span", { className: "font-mono font-bold text-cyan-600", children: val }) },
        { key: "name", label: isEs ? "Nombre" : "Name" },
        { key: "teu_equivalent", label: "TEU" },
        { key: "max_payload_kg", label: isEs ? "Carga máx. kg" : "Max payload", render: (val) => _jsx("span", { children: val?.toLocaleString() || "—" }) },
        { key: "internal_volume_m3", label: "Vol m³", render: (val) => _jsx("span", { children: val || "—" }) },
        { key: "tags", label: "Type", render: (_, item) => renderTag(item) },
    ];
    if (embedded) {
        return (_jsxs("div", { className: "space-y-4", children: [_jsxs("div", { className: "relative", children: [_jsx(Search, { className: "absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" }), _jsx(Input, { placeholder: isEs ? "Buscar código..." : "Search code...", value: search, onChange: (e) => setSearch(e.target.value), className: "pl-10" })] }), loading ? (_jsx("div", { className: "text-center py-8 text-muted-foreground", children: isEs ? "Cargando..." : "Loading..." })) : (_jsx(PlantillaListaGen, { title: isEs ? "Tipos de Contenedor" : "Container Types", items: filtered, columns: columns, hideHeader: false }))] }));
    }
    return (_jsxs("div", { className: "space-y-4 p-6", children: [_jsx("div", { className: "rounded-2xl border bg-gradient-to-r from-cyan-50 to-cyan-100/50 p-6 shadow-sm dark:from-cyan-900/20 dark:to-cyan-800/20", children: _jsxs("div", { className: "flex items-start justify-between", children: [_jsxs("div", { className: "flex items-start gap-4", children: [_jsx(Box, { className: "h-8 w-8 text-cyan-600 flex-shrink-0 mt-1" }), _jsxs("div", { children: [_jsx("h1", { className: "text-2xl font-bold", children: isEs ? "Tipos de Contenedor" : "Container Types" }), _jsx("p", { className: "text-sm text-muted-foreground", children: isEs ? "Especificaciones ISO" : "ISO specifications" })] })] }), _jsxs("div", { className: "text-right", children: [_jsx("div", { className: "text-2xl font-bold text-primary", children: filtered.length }), _jsx("div", { className: "text-xs text-muted-foreground", children: isEs ? "total" : "total" })] })] }) }), _jsxs("div", { className: "space-y-4", children: [_jsxs("div", { className: "relative", children: [_jsx(Search, { className: "absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" }), _jsx(Input, { placeholder: isEs ? "Buscar código..." : "Search code...", value: search, onChange: (e) => setSearch(e.target.value), className: "pl-10" })] }), loading ? (_jsx("div", { className: "text-center py-8 text-muted-foreground", children: isEs ? "Cargando..." : "Loading..." })) : (_jsx(PlantillaListaGen, { title: isEs ? "Tipos de Contenedor" : "Container Types", items: filtered, columns: columns, hideHeader: false }))] })] }));
}
