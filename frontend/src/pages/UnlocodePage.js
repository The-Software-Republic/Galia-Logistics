import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useMemo, useState } from "react";
import * as XLSX from "xlsx";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { GenericModal } from "@/components/modals/GenericModal";
import { PlantillaListaGen } from "@/components/PlantillaListaGen";
import { useCatalog } from "@/i18n/hooks";
function errorMessage(e, fallback) {
    const data = e?.response?.data;
    if (!data)
        return e?.message ?? fallback;
    if (typeof data === "string")
        return data;
    if (Array.isArray(data))
        return data.join(", ");
    if (typeof data.detail === "string")
        return data.detail;
    return Object.entries(data)
        .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(", ") : String(value)}`)
        .join(" · ");
}
function downloadBlob(filename, mime, data) {
    const blob = new Blob([data], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
}
export default function UnlocodePage({ embedded = false }) {
    const catalog = useCatalog();
    const [rows, setRows] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [search, setSearch] = useState("");
    const [countryFilter, setCountryFilter] = useState("__all__");
    const [sortKey, setSortKey] = useState("unlocode");
    const [sortDirection, setSortDirection] = useState("asc");
    const [pageSize, setPageSize] = useState(15);
    const [page, setPage] = useState(1);
    const [count, setCount] = useState(0);
    const [totalCodes, setTotalCodes] = useState(0);
    const [allCountries, setAllCountries] = useState([]);
    const [viewing, setViewing] = useState(null);
    async function load() {
        setLoading(true);
        setError(null);
        try {
            const res = await api.get("/locations/", {
                params: {
                    has_unlocode: true,
                    page,
                    page_size: pageSize,
                    ...(search.trim() ? { search: search.trim() } : {}),
                    ...(countryFilter === "__all__" ? {} : { country: countryFilter }),
                },
            });
            setRows(res.data.results ?? []);
            setCount(res.data.count ?? 0);
        }
        catch (e) {
            setError(errorMessage(e, "Error loading UN/LOCODE"));
        }
        finally {
            setLoading(false);
        }
    }
    useEffect(() => { void load(); }, [page, pageSize, search, countryFilter]);
    useEffect(() => {
        void api.get("/locations/unlocode-countries/")
            .then((res) => setAllCountries(res.data.results ?? []))
            .catch(() => setAllCountries([]));
        void api.get("/locations/", {
            params: { has_unlocode: true, page: 1, page_size: 1 },
        })
            .then((res) => setTotalCodes(res.data.count ?? 0))
            .catch(() => setTotalCodes(0));
    }, []);
    const sortedRows = useMemo(() => {
        const copy = [...rows];
        copy.sort((a, b) => {
            const getValue = (location) => {
                switch (sortKey) {
                    case "unlocode": return location.unlocode;
                    case "country": return location.country;
                    case "state_province": return location.state_province;
                    case "city": return location.city;
                    case "postal_code": return location.postal_code;
                    case "coordinates": return location.coordinates;
                }
            };
            const left = getValue(a).toLowerCase();
            const right = getValue(b).toLowerCase();
            return sortDirection === "asc" ? left.localeCompare(right) : right.localeCompare(left);
        });
        return copy;
    }, [rows, sortDirection, sortKey]);
    const totalPages = Math.max(1, Math.ceil(count / pageSize));
    function switchSort(next) {
        if (sortKey === next)
            setSortDirection((current) => (current === "asc" ? "desc" : "asc"));
        else {
            setSortKey(next);
            setSortDirection("asc");
        }
    }
    function exportLocations(format, exportItems = sortedRows) {
        const rowsToExport = exportItems.map((location) => ({
            unlocode: location.unlocode,
            name: location.name,
            country: location.country,
            state_province: location.state_province,
            city: location.city,
            postal_code: location.postal_code,
            coordinates: location.coordinates,
        }));
        const stamp = new Date().toISOString().slice(0, 10);
        const scope = countryFilter === "__all__" && !search.trim() ? "all" : "filtered";
        if (format === "json") {
            downloadBlob(`unlocode-${scope}-${stamp}.json`, "application/json;charset=utf-8", JSON.stringify(rowsToExport, null, 2));
            return;
        }
        if (format === "csv") {
            const headers = Object.keys(rowsToExport[0] ?? { unlocode: "" });
            const csv = [
                headers.join(","),
                ...rowsToExport.map((row) => headers.map((key) => JSON.stringify(String(row[key] ?? ""))).join(",")),
            ].join("\n");
            downloadBlob(`unlocode-${scope}-${stamp}.csv`, "text/csv;charset=utf-8", csv);
            return;
        }
        const worksheet = XLSX.utils.json_to_sheet(rowsToExport);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "UNLOCODE");
        const buffer = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
        downloadBlob(`unlocode-${scope}-${stamp}.xlsx`, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", buffer);
    }
    return (_jsxs(_Fragment, { children: [_jsxs("div", { className: "space-y-4 p-6", children: [_jsxs("div", { className: "flex flex-col gap-4", children: [_jsxs("div", { children: [_jsx("h1", { className: "text-3xl font-bold", children: "UN/LOCODE" }), _jsx("p", { className: "text-sm text-muted-foreground", children: "Global place directory for first mile, last mile and trade location lookup." })] }), _jsxs("div", { className: "flex gap-4 flex-wrap", children: [_jsxs("div", { className: "bg-card p-3 rounded-lg border", children: [_jsx("div", { className: "text-xs text-muted-foreground", children: "Total codes" }), _jsx("div", { className: "text-2xl font-semibold", children: totalCodes })] }), _jsxs("div", { className: "bg-card p-3 rounded-lg border", children: [_jsx("div", { className: "text-xs text-muted-foreground", children: "Total countries" }), _jsx("div", { className: "text-2xl font-semibold", children: allCountries.length })] }), _jsxs("div", { className: "bg-card p-3 rounded-lg border", children: [_jsx("div", { className: "text-xs text-muted-foreground", children: "Matches" }), _jsx("div", { className: "text-2xl font-semibold", children: count })] })] })] }), _jsxs("div", { className: "flex gap-3", children: [_jsxs("select", { className: "rounded-lg border bg-background px-3 py-2 text-sm", value: countryFilter, onChange: (e) => { setCountryFilter(e.target.value); setPage(1); }, children: [_jsx("option", { value: "__all__", children: "All countries" }), allCountries.map((country) => (_jsx("option", { value: country, children: country }, country)))] }), (countryFilter !== "__all__" || search.trim()) && (_jsx(Button, { variant: "outline", size: "sm", onClick: () => { setSearch(""); setCountryFilter("__all__"); setPage(1); }, children: "Clear filters" }))] }), _jsx(PlantillaListaGen, { items: sortedRows, loading: loading, columns: [
                            {
                                key: "unlocode",
                                label: "UN/LOCODE",
                                sortable: true,
                                render: (v) => _jsx("span", { className: "font-medium", children: v }),
                            },
                            {
                                key: "name",
                                label: "Name",
                                sortable: true,
                                render: (v) => _jsx("span", { className: "font-medium", children: v }),
                            },
                            { key: "country", label: "Country", sortable: true },
                            { key: "state_province", label: "State/Province", sortable: true },
                            { key: "city", label: "City", sortable: true },
                            { key: "postal_code", label: "Postal Code", sortable: true },
                            { key: "coordinates", label: "Coordinates", sortable: true },
                        ], title: "UN/LOCODE directory", description: "Lookup list for world places.", onSearch: setSearch, onView: setViewing, onExport: exportLocations, getItemId: (location) => location.id, labels: { search: "Search UN/LOCODE..." } })] }), _jsx(GenericModal, { open: !!viewing, onOpenChange: (open) => !open && setViewing(null), title: "UN/LOCODE entry", maxWidth: "sm:max-w-3xl", children: viewing ? (_jsxs("div", { className: "space-y-4", children: [_jsx("div", { className: "rounded-2xl border bg-muted/40 p-4", children: _jsx("div", { className: "flex items-start justify-between gap-3", children: _jsxs("div", { children: [_jsx("div", { className: "text-xs uppercase tracking-wide text-muted-foreground", children: "Official UN/LOCODE" }), _jsx("h2", { className: "mt-1 text-2xl font-semibold", children: viewing.unlocode }), _jsx("div", { className: "mt-1 text-sm text-muted-foreground", children: viewing.city || "No city" })] }) }) }), _jsxs("div", { className: "grid gap-3 md:grid-cols-2", children: [_jsxs("div", { className: "rounded-2xl border bg-background p-4", children: [_jsx("div", { className: "text-sm font-medium", children: "Location" }), _jsxs("div", { className: "mt-3 grid gap-2 text-sm text-muted-foreground", children: [_jsxs("div", { children: [_jsx("span", { className: "font-medium text-foreground", children: "Country:" }), " ", viewing.country || "—"] }), _jsxs("div", { children: [_jsx("span", { className: "font-medium text-foreground", children: "State/Province:" }), " ", viewing.state_province || "—"] }), _jsxs("div", { children: [_jsx("span", { className: "font-medium text-foreground", children: "City:" }), " ", viewing.city || "—"] }), _jsxs("div", { children: [_jsx("span", { className: "font-medium text-foreground", children: "Postal code:" }), " ", viewing.postal_code || "—"] }), _jsxs("div", { children: [_jsx("span", { className: "font-medium text-foreground", children: "Coordinates:" }), " ", viewing.coordinates || "—"] })] })] }), _jsxs("div", { className: "rounded-2xl border bg-background p-4", children: [_jsx("div", { className: "text-sm font-medium", children: "Reference" }), _jsx("div", { className: "mt-3 grid gap-2 text-sm text-muted-foreground", children: _jsxs("div", { children: [_jsx("span", { className: "font-medium text-foreground", children: "UN/LOCODE:" }), " ", viewing.unlocode] }) })] })] }), _jsx("div", { className: "flex justify-end gap-2", children: _jsx(Button, { variant: "outline", onClick: () => setViewing(null), children: "Close" }) })] })) : null })] }));
}
