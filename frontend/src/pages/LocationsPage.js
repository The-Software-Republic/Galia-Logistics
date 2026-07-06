import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { MapPin, Search } from "lucide-react";
import { useI18n } from "@/i18n";
import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
export default function LocationsPage({ embedded = false }) {
    const { locale } = useI18n();
    const isEs = locale === "es";
    const [locations, setLocations] = useState([]);
    const [filtered, setFiltered] = useState([]);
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
            setFiltered(locs);
        })
            .finally(() => setLoading(false));
    }, []);
    useEffect(() => {
        if (!search) {
            setFiltered(locations);
        }
        else {
            const q = search.toLowerCase();
            setFiltered(locations.filter((l) => l.locode.toLowerCase().includes(q) ||
                l.name.toLowerCase().includes(q) ||
                l.country.toLowerCase().includes(q)));
        }
    }, [search, locations]);
    return (_jsxs("div", { className: "space-y-4 p-6", children: [!embedded && (_jsx("div", { className: "rounded-2xl border bg-gradient-to-r from-primary/5 to-primary/10 p-6 shadow-sm", children: _jsxs("div", { className: "flex items-start justify-between", children: [_jsxs("div", { className: "flex items-start gap-4", children: [_jsx(MapPin, { className: "h-8 w-8 text-cyan-600 flex-shrink-0 mt-1" }), _jsxs("div", { children: [_jsx("h1", { className: "text-2xl font-bold", children: isEs ? "Ubicaciones" : "Locations" }), _jsx("p", { className: "text-sm text-muted-foreground", children: isEs
                                                ? "UN/LOCODE - Puertos, aeropuertos y puntos de transporte"
                                                : "UN/LOCODE - Ports, airports & transport hubs" })] })] }), _jsxs("div", { className: "text-right", children: [_jsx("div", { className: "text-2xl font-bold text-primary", children: filtered.length }), _jsx("div", { className: "text-xs text-muted-foreground", children: isEs ? "total" : "total" })] })] }) })), _jsxs("div", { className: "space-y-4", children: [_jsxs("div", { className: "relative", children: [_jsx(Search, { className: "absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" }), _jsx(Input, { placeholder: isEs ? "Buscar LOCODE, puerto, ciudad..." : "Search LOCODE, port, city...", value: search, onChange: (e) => setSearch(e.target.value), className: "pl-10" })] }), loading ? (_jsx("div", { className: "text-center py-8 text-muted-foreground", children: isEs ? "Cargando UN/LOCODE..." : "Loading UN/LOCODE..." })) : (_jsx("div", { className: "rounded-lg border overflow-hidden", children: _jsxs("table", { className: "w-full text-sm", children: [_jsx("thead", { className: "bg-muted/50 border-b", children: _jsxs("tr", { children: [_jsx("th", { className: "text-left p-3 font-semibold", children: isEs ? "LOCODE" : "LOCODE" }), _jsx("th", { className: "text-left p-3 font-semibold", children: isEs ? "Ubicación" : "Location" }), _jsx("th", { className: "text-left p-3 font-semibold", children: isEs ? "País" : "Country" }), _jsx("th", { className: "text-left p-3 font-semibold", children: isEs ? "Coordenadas" : "Coordinates" })] }) }), _jsx("tbody", { children: filtered.slice(0, 100).map((loc) => (_jsxs("tr", { className: "border-b hover:bg-muted/50 cursor-pointer", children: [_jsx("td", { className: "p-3 font-mono text-primary", children: loc.locode }), _jsx("td", { className: "p-3", children: loc.name }), _jsx("td", { className: "p-3", children: loc.country }), _jsx("td", { className: "p-3 text-xs text-muted-foreground", children: loc.coordinates })] }, loc.locode))) })] }) }))] })] }));
}
