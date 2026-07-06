import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { useI18n } from "@/i18n";
import api from "@/lib/api";
import { Input } from "@/components/ui/input";
import { PlantillaListaGen } from "@/components/PlantillaListaGen";
import { Search } from "lucide-react";
const MODE_BADGE = {
    ANY: "bg-gray-100 text-gray-600",
    SEA: "bg-blue-100 text-blue-700",
};
export default function IncotermsPage({ embedded = false }) {
    const { locale } = useI18n();
    const isEs = locale === "es";
    const [incoterms, setIncoterms] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(!embedded);
    useEffect(() => {
        if (!embedded) {
            setLoading(true);
            api.get("/incoterms/", { params: { page_size: 10000 } })
                .then((r) => { const d = r.data; setIncoterms(Array.isArray(d) ? d : Array.isArray(d?.results) ? d.results : []); })
                .catch(() => setIncoterms([]))
                .finally(() => setLoading(false));
        }
        else {
            api.get("/incoterms/", { params: { page_size: 10000 } })
                .then((r) => { const d = r.data; setIncoterms(Array.isArray(d) ? d : Array.isArray(d?.results) ? d.results : []); })
                .catch(() => setIncoterms([]))
                .finally(() => setLoading(false));
        }
    }, [embedded]);
    const filtered = !search
        ? incoterms
        : incoterms.filter((i) => `${i.code} ${i.name} ${i.mode_scope}`.toLowerCase().includes(search.toLowerCase()));
    const columns = [
        {
            key: "code",
            label: "Code",
            render: (val) => _jsx("span", { className: "font-mono font-bold text-primary", children: val }),
        },
        {
            key: "name",
            label: isEs ? "Nombre" : "Name",
            render: (val) => _jsx("span", { children: val }),
        },
        {
            key: "mode_scope",
            label: isEs ? "Modo" : "Mode",
            render: (val) => (_jsx("span", { className: `rounded-full px-2 py-0.5 text-xs font-medium ${MODE_BADGE[val] ?? MODE_BADGE.ANY}`, children: val === "ANY" ? (isEs ? "Todos los modos" : "All modes") : (isEs ? "Solo mar" : "Sea only") })),
        },
    ];
    if (embedded) {
        return (_jsxs("div", { className: "space-y-4", children: [_jsxs("div", { className: "relative", children: [_jsx(Search, { className: "absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" }), _jsx(Input, { placeholder: isEs ? "Buscar código, nombre..." : "Search code, name...", value: search, onChange: (e) => setSearch(e.target.value), className: "pl-10" })] }), loading ? (_jsx("div", { className: "text-center py-8 text-muted-foreground", children: isEs ? "Cargando..." : "Loading..." })) : (_jsx(PlantillaListaGen, { title: isEs ? "Incoterms" : "Incoterms 2020", items: filtered, columns: columns, hideHeader: false }))] }));
    }
    return (_jsxs("div", { className: "space-y-4 p-6", children: [_jsx("div", { className: "rounded-2xl border bg-gradient-to-r from-yellow-50 to-yellow-100/50 p-6 shadow-sm dark:from-yellow-900/20 dark:to-yellow-800/20", children: _jsxs("div", { className: "flex items-start justify-between", children: [_jsxs("div", { children: [_jsx("h1", { className: "text-2xl font-bold", children: isEs ? "Incoterms" : "Incoterms 2020" }), _jsx("p", { className: "text-sm text-muted-foreground", children: isEs ? "Términos comerciales ICC" : "ICC official trade terms" })] }), _jsxs("div", { className: "text-right", children: [_jsx("div", { className: "text-2xl font-bold text-primary", children: filtered.length }), _jsx("div", { className: "text-xs text-muted-foreground", children: isEs ? "total" : "total" })] })] }) }), _jsxs("div", { className: "space-y-4", children: [_jsxs("div", { className: "relative", children: [_jsx(Search, { className: "absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" }), _jsx(Input, { placeholder: isEs ? "Buscar código, nombre..." : "Search code, name...", value: search, onChange: (e) => setSearch(e.target.value), className: "pl-10" })] }), loading ? (_jsx("div", { className: "text-center py-8 text-muted-foreground", children: isEs ? "Cargando..." : "Loading..." })) : (_jsx(PlantillaListaGen, { title: isEs ? "Incoterms" : "Incoterms 2020", items: filtered, columns: columns, hideHeader: false }))] })] }));
}
