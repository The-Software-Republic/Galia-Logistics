import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState, useEffect } from "react";
import { Search } from "lucide-react";
import { useI18n } from "@/i18n";
import { Input } from "@/components/ui/input";
import { PlantillaListaGen } from "@/components/PlantillaListaGen";
export default function UnlocodePage({ embedded = false }) {
    const { locale } = useI18n();
    const isEs = locale === "es";
    const [locations, setLocations] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    useEffect(() => {
        // ponytail: fetch UN/LOCODE from external source, no storage
        fetch("https://raw.githubusercontent.com/datasets/un-locode/refs/heads/main/data/code-list.csv")
            .then((r) => r.text())
            .then((csv) => {
            const lines = csv.split("\n").slice(1);
            const locs = lines
                .filter((line) => line.trim())
                .map((line) => {
                const [, locode, name, country, , , , , , , , coordinates] = line.split(/\t/);
                return {
                    locode: locode?.trim() || "",
                    name: name?.trim() || "",
                    country: country?.trim() || "",
                    coordinates: coordinates?.trim() || "",
                };
            })
                .filter((l) => l.locode && l.name && l.country);
            setLocations(locs);
        })
            .catch(() => setLocations([]))
            .finally(() => setLoading(false));
    }, []);
    const filtered = !search
        ? locations
        : locations.filter((l) => l.locode.toLowerCase().includes(search.toLowerCase()) ||
            l.name.toLowerCase().includes(search.toLowerCase()) ||
            l.country.toLowerCase().includes(search.toLowerCase()));
    const columns = [
        {
            key: "locode",
            label: isEs ? "LOCODE" : "LOCODE",
            render: (val) => _jsx("span", { className: "font-mono font-semibold text-primary", children: val }),
        },
        {
            key: "name",
            label: isEs ? "Ubicación" : "Location",
            render: (val) => _jsx("span", { children: val }),
        },
        {
            key: "country",
            label: isEs ? "País" : "Country",
            render: (val) => _jsx("span", { children: val }),
        },
        {
            key: "coordinates",
            label: isEs ? "Coordenadas" : "Coordinates",
            render: (val) => _jsx("span", { className: "text-xs text-muted-foreground", children: val }),
        },
    ];
    if (embedded) {
        return (_jsxs("div", { className: "space-y-4", children: [_jsxs("div", { className: "relative", children: [_jsx(Search, { className: "absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" }), _jsx(Input, { placeholder: isEs ? "Buscar LOCODE, puerto..." : "Search LOCODE, port...", value: search, onChange: (e) => setSearch(e.target.value), className: "pl-10" })] }), loading ? (_jsx("div", { className: "text-center py-8 text-muted-foreground", children: isEs ? "Cargando UN/LOCODE..." : "Loading UN/LOCODE..." })) : (_jsx(PlantillaListaGen, { title: "UN/LOCODE", items: filtered.slice(0, 100), columns: columns, hideHeader: false }))] }));
    }
    return (_jsxs("div", { className: "space-y-4 p-6", children: [_jsx("div", { className: "rounded-2xl border bg-gradient-to-r from-primary/5 to-primary/10 p-6 shadow-sm", children: _jsxs("div", { className: "flex items-start justify-between", children: [_jsx("div", { className: "flex items-start gap-4", children: _jsxs("div", { children: [_jsx("h1", { className: "text-2xl font-bold", children: isEs ? "UN/LOCODE" : "UN/LOCODE" }), _jsx("p", { className: "text-sm text-muted-foreground", children: isEs
                                            ? "Puertos, aeropuertos y puntos de transporte"
                                            : "Ports, airports & transport hubs" })] }) }), _jsxs("div", { className: "text-right", children: [_jsx("div", { className: "text-2xl font-bold text-primary", children: filtered.length }), _jsx("div", { className: "text-xs text-muted-foreground", children: isEs ? "total" : "total" })] })] }) }), _jsxs("div", { className: "space-y-4", children: [_jsxs("div", { className: "relative", children: [_jsx(Search, { className: "absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" }), _jsx(Input, { placeholder: isEs ? "Buscar LOCODE, puerto, ciudad..." : "Search LOCODE, port, city...", value: search, onChange: (e) => setSearch(e.target.value), className: "pl-10" })] }), loading ? (_jsx("div", { className: "text-center py-8 text-muted-foreground", children: isEs ? "Cargando UN/LOCODE..." : "Loading UN/LOCODE..." })) : (_jsx(PlantillaListaGen, { title: "UN/LOCODE", items: filtered.slice(0, 100), columns: columns, hideHeader: false }))] })] }));
}
