import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from "react";
import api from "@/lib/api";
import { useI18n } from "@/i18n/I18nProvider";
const MODE_OPTIONS = ["SEA", "AIR", "ROAD", "RAIL", "CABOTAGE", "MULTIMODAL"];
const TRANSPORT_OPTIONS = [
    "FCL",
    "LCL",
    "AIR_PALLET",
    "AIR_CARGO",
    "ROAD_FTL",
    "ROAD_LTL",
    "RAIL_CONTAINER",
    "RAIL_BULK",
    "CABOTAGE_FERRY",
    "PROJECT",
];
const selectClass = "w-full rounded border bg-background px-2 py-1.5 text-sm";
export function TransportOperationCard({ resource, id, value, onUpdated, }) {
    const { locale } = useI18n();
    const isEs = locale === "es";
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState(null);
    const directionLabels = {
        "": "—",
        EXPORT: isEs ? "Exportación" : "Export",
        IMPORT: isEs ? "Importación" : "Import",
        CROSS_TRADE: "Cross-trade",
    };
    const scopeLabels = {
        door_door: isEs ? "Puerta-Puerta" : "Door-Door",
        door_port: isEs ? "Puerta-Puerto" : "Door-Port",
        port_port: isEs ? "Puerto-Puerto" : "Port-Port",
        port_door: isEs ? "Puerto-Puerta" : "Port-Door",
    };
    async function patchField(field, fieldValue) {
        setSaving(true);
        setError(null);
        try {
            const response = await api.patch(`/${resource}/${id}/`, { [field]: fieldValue });
            onUpdated(response.data);
        }
        catch (e) {
            setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error");
        }
        finally {
            setSaving(false);
        }
    }
    return (_jsxs("section", { className: "rounded-lg border bg-background p-4 space-y-3", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsx("h2", { className: "font-medium", children: isEs ? "Transporte y operación" : "Transport & operation" }), saving ? (_jsx("span", { className: "text-xs text-muted-foreground", children: isEs ? "Guardando..." : "Saving..." })) : null] }), _jsxs("div", { className: "grid grid-cols-1 md:grid-cols-4 gap-3 text-sm", children: [_jsxs("div", { children: [_jsx("div", { className: "text-muted-foreground mb-1", children: isEs ? "Modo" : "Mode" }), _jsx("select", { className: selectClass, value: value.mode || "SEA", disabled: saving, onChange: (e) => void patchField("mode", e.target.value), children: MODE_OPTIONS.map((option) => (_jsx("option", { value: option, children: option }, option))) })] }), _jsxs("div", { children: [_jsx("div", { className: "text-muted-foreground mb-1", children: isEs ? "Dirección" : "Direction" }), _jsx("select", { className: selectClass, value: value.operation_direction || "", disabled: saving, onChange: (e) => void patchField("operation_direction", e.target.value), children: ["", "EXPORT", "IMPORT", "CROSS_TRADE"].map((option) => (_jsx("option", { value: option, children: directionLabels[option] }, option))) })] }), _jsxs("div", { children: [_jsx("div", { className: "text-muted-foreground mb-1", children: isEs ? "Transporte" : "Transport" }), _jsx("select", { className: selectClass, value: value.transport || "FCL", disabled: saving, onChange: (e) => void patchField("transport", e.target.value), children: TRANSPORT_OPTIONS.map((option) => (_jsx("option", { value: option, children: option.replace(/_/g, " ") }, option))) })] }), _jsxs("div", { children: [_jsx("div", { className: "text-muted-foreground mb-1", children: isEs ? "Alcance del servicio" : "Service scope" }), _jsx("select", { className: selectClass, value: value.service_scope || "port_port", disabled: saving, onChange: (e) => void patchField("service_scope", e.target.value), children: Object.keys(scopeLabels).map((option) => (_jsx("option", { value: option, children: scopeLabels[option] }, option))) })] })] }), error ? _jsx("div", { className: "text-xs text-red-600", children: error }) : null] }));
}
