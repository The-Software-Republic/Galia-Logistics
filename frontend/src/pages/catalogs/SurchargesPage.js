import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from "react";
import { useI18n } from "@/i18n";
import { CatalogPage } from "@/components/CatalogPage";
const modeColor = {
    SEA: "bg-blue-100 text-blue-700", AIR: "bg-sky-100 text-sky-700",
    ROAD: "bg-amber-100 text-amber-700", RAIL: "bg-purple-100 text-purple-700",
    "": "bg-gray-100 text-gray-600",
};
export default function SurchargesPage({ embedded = false }) {
    const { locale } = useI18n();
    const isEs = locale === "es";
    const [items, setItems] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(!embedded);
    return (_jsx(CatalogPage, { eyebrow: "Reference Data", title: "Surcharge Catalog", description: "Industry-standard surcharges and fees for tariff line building (THC, BAF, VGM, FSC\u2026).", endpoint: "/surcharge-catalog/", searchFields: (s) => `${s.code} ${s.name} ${s.mode} ${s.description}`, columns: [
            { key: "code", label: "Code" },
            { key: "name", label: "Name" },
            { key: "mode", label: "Mode" },
            { key: "unit", label: "Unit" },
            { key: "mandatory", label: "Mandatory" },
            { key: "desc", label: "Description" },
        ], canCreate: true, canEdit: true, emptyForm: { code: "", name: "", mode: "", unit: "per_container", is_mandatory: false, description: "" }, formTitle: "Surcharge", renderForm: (form, set) => (_jsxs(_Fragment, { children: [_jsx("input", { className: "w-full border rounded px-3 py-2 font-mono", placeholder: "Code (e.g. THC)", value: form.code ?? "", onChange: (e) => set((p) => ({ ...p, code: e.target.value.toUpperCase() })) }), _jsx("input", { className: "w-full border rounded px-3 py-2", placeholder: "Name", value: form.name ?? "", onChange: (e) => set((p) => ({ ...p, name: e.target.value })) }), _jsxs("select", { className: "w-full border rounded px-3 py-2", value: form.mode ?? "", onChange: (e) => set((p) => ({ ...p, mode: e.target.value })), children: [_jsx("option", { value: "", children: "All modes" }), ["SEA", "AIR", "ROAD", "RAIL"].map((m) => _jsx("option", { value: m, children: m }, m))] }), _jsx("select", { className: "w-full border rounded px-3 py-2", value: form.unit ?? "per_container", onChange: (e) => set((p) => ({ ...p, unit: e.target.value })), children: ["per_bl", "per_container", "per_teu", "per_kg", "per_cbm", "flat", "percent"].map((u) => _jsx("option", { value: u, children: u }, u)) }), _jsxs("label", { className: "flex items-center gap-2 text-sm", children: [_jsx("input", { type: "checkbox", checked: form.is_mandatory ?? false, onChange: (e) => set((p) => ({ ...p, is_mandatory: e.target.checked })) }), "Mandatory"] }), _jsx("textarea", { className: "w-full border rounded px-3 py-2 text-sm", rows: 2, placeholder: "Description", value: form.description ?? "", onChange: (e) => set((p) => ({ ...p, description: e.target.value })) })] })), renderRow: (s, onEdit) => (_jsxs("tr", { className: "border-b last:border-0", children: [_jsx("td", { className: "px-4 py-3 font-mono font-bold", children: s.code }), _jsx("td", { className: "px-4 py-3 text-sm", children: s.name }), _jsx("td", { className: "px-4 py-3", children: _jsx("span", { className: `rounded-full px-2 py-0.5 text-xs font-medium ${modeColor[s.mode] ?? modeColor[""]}`, children: s.mode || "ALL" }) }), _jsx("td", { className: "px-4 py-3 font-mono text-xs text-muted-foreground", children: s.unit }), _jsx("td", { className: "px-4 py-3", children: s.is_mandatory
                        ? _jsx("span", { className: "rounded-full bg-red-100 text-red-700 px-2 py-0.5 text-xs", children: "Required" })
                        : _jsx("span", { className: "rounded-full bg-gray-100 text-gray-500 px-2 py-0.5 text-xs", children: "Optional" }) }), _jsx("td", { className: "px-4 py-3 text-xs text-muted-foreground", children: s.description }), onEdit && _jsx("td", { className: "px-4 py-3", children: _jsx("button", { className: "text-xs border rounded px-2 py-1", onClick: () => onEdit(s), children: "Edit" }) })] }, s.id)) }));
}
