import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState, useEffect, useMemo } from "react";
import api from "@/lib/api";
import { Map } from "lucide-react";
import { COUNTRIES_BY_CONTINENT, CONTINENT_ORDER, countryName } from "@/lib/countries";
import { PlantillaListaGen } from "@/components/PlantillaListaGen";
import { useCatalog } from "@/i18n/hooks";
const TRANSPORT_MODES = ["SEA", "AIR", "RAIL", "ROAD", "CABOTAGE"];
const getModeLabel = (catalog, mode) => {
    const modeLabels = catalog?.locations?.modeLabels || {};
    const modeMap = {
        SEA: modeLabels.sea || "Sea",
        AIR: modeLabels.air || "Air",
        RAIL: modeLabels.rail || "Rail",
        ROAD: modeLabels.road || "Road",
        CABOTAGE: modeLabels.cabotage || "Cabotage",
    };
    return modeMap[mode] || mode;
};
export default function ZonesPage() {
    const catalog = useCatalog();
    const [zones, setZones] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [editingZone, setEditingZone] = useState(null);
    const [selectedMode, setSelectedMode] = useState("SEA");
    const [countrySearch, setCountrySearch] = useState("");
    async function loadZones(mode) {
        setLoading(true);
        setError(null);
        try {
            const res = await api.get(`/zones/?transport_mode=${mode}&limit=100`);
            const data = Array.isArray(res.data) ? res.data : res.data.results || [];
            setZones(data);
            return data;
        }
        catch (e) {
            setError(e?.response?.data?.detail || e?.message || catalog.pages.zones.errorLoading);
            return [];
        }
        finally {
            setLoading(false);
        }
    }
    useEffect(() => {
        void loadZones(selectedMode);
    }, [selectedMode]);
    const countryOwner = useMemo(() => {
        const map = {};
        for (const z of zones) {
            for (const zc of z.zone_countries || []) {
                map[zc.country] = { zoneId: z.id, zoneName: z.name, zcId: zc.id };
            }
        }
        return map;
    }, [zones]);
    async function refresh() {
        const fresh = await loadZones(selectedMode);
        if (editingZone?.id) {
            const updated = fresh.find((z) => z.id === editingZone.id);
            if (updated)
                setEditingZone(updated);
        }
    }
    const handleSaveZone = async (zone) => {
        if (!zone.code || !zone.name) {
            setError(catalog.pages.zones.errorCodeNameRequired);
            return;
        }
        try {
            if (zone.id) {
                await api.patch(`/zones/${zone.id}/`, {
                    name: zone.name,
                    description: zone.description,
                    region: zone.region || "",
                });
                await refresh();
            }
            else {
                await api.post("/zones/", {
                    code: zone.code,
                    name: zone.name,
                    description: zone.description,
                    transport_mode: selectedMode,
                    region: zone.region || "",
                });
                setEditingZone(null);
                await loadZones(selectedMode);
            }
        }
        catch (e) {
            setError(e?.response?.data?.detail || catalog.pages.zones.errorSaving);
        }
    };
    const addCountry = async (zoneId, code) => {
        setError(null);
        try {
            const res = await api.post("/zone-countries/", { zone: zoneId, country: code });
            const newZc = res.data;
            setZones((prev) => prev.map((z) => z.id === zoneId
                ? { ...z, zone_countries: [...(z.zone_countries || []), { id: newZc.id, country: newZc.country }] }
                : z));
            if (editingZone?.id === zoneId) {
                setEditingZone((prev) => prev
                    ? { ...prev, zone_countries: [...(prev.zone_countries || []), { id: newZc.id, country: newZc.country }] }
                    : prev);
            }
        }
        catch (e) {
            const data = e?.response?.data;
            setError(data?.non_field_errors?.[0] || data?.detail || catalog.pages.zones.errorAddingCountry(code));
        }
    };
    const removeCountry = async (zcId) => {
        setError(null);
        try {
            await api.delete(`/zone-countries/${zcId}/`);
            setZones((prev) => prev.map((z) => ({
                ...z,
                zone_countries: (z.zone_countries || []).filter((zc) => zc.id !== zcId),
            })));
            if (editingZone?.id) {
                setEditingZone((prev) => prev
                    ? { ...prev, zone_countries: (prev.zone_countries || []).filter((zc) => zc.id !== zcId) }
                    : prev);
            }
        }
        catch (e) {
            setError(e?.response?.data?.detail || catalog.pages.zones.errorRemovingCountry);
        }
    };
    const columns = [
        { key: "code", label: catalog.pages.zones.columnCode, width: 120, sortable: true },
        { key: "name", label: catalog.pages.zones.columnName, width: 200, sortable: true },
        { key: "region", label: catalog.pages.zones.columnRegion, width: 100, sortable: true },
        {
            key: "zone_countries",
            label: catalog.pages.zones.columnCountries,
            width: 100,
            render: (_, zone) => `${zone.zone_countries?.length || 0}`,
        },
        {
            key: "description",
            label: catalog.pages.zones.columnDescription,
            render: (_, zone) => zone.description ? zone.description.substring(0, 50) + (zone.description.length > 50 ? "..." : "") : "—",
        },
    ];
    const search = countrySearch.trim().toLowerCase();
    return (_jsxs("div", { className: "p-6 space-y-6", children: [_jsx("div", { className: "flex items-center justify-between mb-6", children: _jsxs("div", { children: [_jsx("label", { className: "text-sm font-medium text-gray-600", children: catalog.pages.zones.labelTransportMode }), _jsx("select", { value: selectedMode, onChange: (e) => {
                                setSelectedMode(e.target.value);
                                setEditingZone(null);
                            }, className: "ml-2 px-2 py-1 border rounded text-sm", children: TRANSPORT_MODES.map((mode) => (_jsx("option", { value: mode, children: getModeLabel(catalog, mode) }, mode))) })] }) }), error && _jsx("div", { className: "bg-red-50 text-red-700 p-3 rounded text-sm", children: error }), _jsx(PlantillaListaGen, { items: zones, loading: loading, columns: columns, title: catalog.pages.zones.title, description: `${getModeLabel(catalog, selectedMode)} - ${catalog.pages.zones.description}`, icon: _jsx(Map, { className: "h-6 w-6" }), getItemId: (z) => z.id, onCreate: () => setEditingZone({
                    id: "",
                    code: "",
                    name: "",
                    description: "",
                    region: "",
                    transport_mode: selectedMode,
                    locations_count: 0,
                }), onEdit: (zone) => {
                    setEditingZone(zone);
                    setCountrySearch("");
                }, onDelete: (zone) => {
                    if (window.confirm(catalog.pages.zones.confirmDelete(zone.name))) {
                        api
                            .delete(`/zones/${zone.id}/`)
                            .then(() => loadZones(selectedMode))
                            .catch((e) => setError(e?.response?.data?.detail || catalog.pages.zones.errorDeleting));
                    }
                }, onExport: async (format, items) => {
                    const exportZones = items.map((z) => ({
                        code: z.code,
                        name: z.name,
                        region: z.region || "",
                        description: z.description || "",
                        countries: z.zone_countries?.map((zc) => zc.country).join(", ") || "",
                    }));
                    const stamp = new Date().toISOString().slice(0, 10);
                    if (format === "json") {
                        const blob = new Blob([JSON.stringify(exportZones, null, 2)], { type: "application/json" });
                        const a = document.createElement("a");
                        a.href = URL.createObjectURL(blob);
                        a.download = `zones-${stamp}.json`;
                        a.click();
                    }
                    else if (format === "csv") {
                        const headers = ["Code", "Name", "Region", "Description", "Countries"];
                        const rows = exportZones.map((z) => [z.code, z.name, z.region, z.description, z.countries]);
                        const csv = [headers.join(","), ...rows.map((r) => r.map((v) => JSON.stringify(v)).join(","))].join("\n");
                        const blob = new Blob([csv], { type: "text/csv" });
                        const a = document.createElement("a");
                        a.href = URL.createObjectURL(blob);
                        a.download = `zones-${stamp}.csv`;
                        a.click();
                    }
                    else if (format === "xlsx") {
                        const XLSX = await import("xlsx");
                        const wb = XLSX.utils.book_new();
                        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(exportZones), "Zones");
                        XLSX.writeFile(wb, `zones-${stamp}.xlsx`);
                    }
                } }), editingZone && (_jsxs("div", { className: "bg-blue-50 p-4 rounded-lg border border-blue-200 space-y-3", children: [_jsxs("div", { className: "font-medium", children: [editingZone.id ? catalog.pages.zones.editTitle : catalog.pages.zones.createTitle, " [", selectedMode, "]"] }), _jsx("input", { type: "text", placeholder: catalog.pages.zones.placeholderCode, value: editingZone.code, onChange: (e) => setEditingZone({ ...editingZone, code: e.target.value }), disabled: !!editingZone.id, className: "w-full px-3 py-2 border rounded text-sm" }), _jsx("input", { type: "text", placeholder: catalog.pages.zones.placeholderName, value: editingZone.name, onChange: (e) => setEditingZone({ ...editingZone, name: e.target.value }), className: "w-full px-3 py-2 border rounded text-sm" }), _jsx("input", { type: "text", placeholder: catalog.pages.zones.placeholderRegion, value: editingZone.region || "", onChange: (e) => setEditingZone({ ...editingZone, region: e.target.value }), className: "w-full px-3 py-2 border rounded text-sm" }), _jsx("textarea", { placeholder: catalog.pages.zones.placeholderDescription, value: editingZone.description || "", onChange: (e) => setEditingZone({ ...editingZone, description: e.target.value }), className: "w-full px-3 py-2 border rounded text-sm", rows: 2 }), editingZone.id ? (_jsxs("div", { className: "bg-white rounded border p-3 space-y-3", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsxs("div", { className: "text-sm font-medium text-gray-700", children: [catalog.pages.zones.labelCountriesInZone, " (", editingZone.zone_countries?.length || 0, ")"] }), _jsx("input", { type: "text", placeholder: catalog.pages.zones.placeholderSearchCountry, value: countrySearch, onChange: (e) => setCountrySearch(e.target.value), className: "px-2 py-1 border rounded text-xs w-48" })] }), _jsx("div", { className: "max-h-96 overflow-y-auto space-y-3 pr-1", children: CONTINENT_ORDER.map((continent) => {
                                    const codes = COUNTRIES_BY_CONTINENT[continent].filter((code) => {
                                        if (!search)
                                            return true;
                                        return (code.toLowerCase().includes(search) ||
                                            countryName(code).toLowerCase().includes(search));
                                    });
                                    if (codes.length === 0)
                                        return null;
                                    return (_jsxs("div", { children: [_jsx("div", { className: "text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1", children: continent }), _jsx("div", { className: "grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-3 gap-y-1", children: codes.map((code) => {
                                                    const owner = countryOwner[code];
                                                    const inThisZone = owner?.zoneId === editingZone.id;
                                                    const inOtherZone = !!owner && !inThisZone;
                                                    return (_jsxs("label", { className: `flex items-center gap-2 text-xs rounded px-1 py-0.5 ${inOtherZone ? "text-gray-400 cursor-not-allowed" : "cursor-pointer hover:bg-gray-50"}`, title: inOtherZone ? `Ya en zona: ${owner.zoneName}` : "", children: [_jsx("input", { type: "checkbox", checked: inThisZone, disabled: inOtherZone, onChange: (e) => {
                                                                    if (e.target.checked)
                                                                        void addCountry(editingZone.id, code);
                                                                    else if (owner)
                                                                        void removeCountry(owner.zcId);
                                                                } }), _jsx("span", { className: "font-medium", children: code }), _jsx("span", { className: "truncate", children: countryName(code) }), inOtherZone && _jsxs("span", { className: "text-[10px] italic", children: ["(", owner.zoneName, ")"] })] }, code));
                                                }) })] }, continent));
                                }) })] })) : (_jsx("div", { className: "text-xs text-gray-500 italic", children: catalog.pages.zones.messageSaveZoneFirst })), _jsxs("div", { className: "flex gap-2 justify-end", children: [_jsx("button", { onClick: () => {
                                    setEditingZone(null);
                                    setCountrySearch("");
                                }, className: "px-3 py-2 border rounded text-sm hover:bg-gray-50", children: editingZone.id ? catalog.pages.zones.buttonClose : catalog.actions.cancel }), _jsx("button", { onClick: () => handleSaveZone(editingZone), className: "px-3 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700", children: catalog.actions.save })] })] }))] }));
}
