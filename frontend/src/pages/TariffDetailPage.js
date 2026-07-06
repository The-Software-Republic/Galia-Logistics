import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "@/lib/api";
function unwrap(data) {
    return Array.isArray(data) ? data : data.results;
}
function money(value, currency) {
    if (!value)
        return "No informado";
    const amount = Number(value);
    const suffix = currency ? ` ${currency}` : "";
    return Number.isFinite(amount) ? `${amount.toFixed(2)}${suffix}` : `${value}${suffix}`;
}
function unitLabel(value) {
    if (!value)
        return "Fijo";
    const labels = {
        fixed: "Fijo",
        wm: "W/M",
        kg: "kg",
        ton: "Tonelada",
        cbm: "CBM",
        container: "Contenedor",
        document: "Documento",
        shipment: "Expediente",
        bl: "B/L",
        package: "Bulto",
    };
    return labels[value] ?? value;
}
export default function TariffDetailPage() {
    const { id } = useParams();
    const [tariff, setTariff] = useState(null);
    const [lines, setLines] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    async function load() {
        if (!id)
            return;
        setLoading(true);
        setError(null);
        try {
            const [tariffRes, linesRes] = await Promise.all([
                api.get(`/tariffs/${id}/`).catch(() => ({ data: [] })),
                api.get("/tariff-lines/", { params: { tariff: id } }).catch(() => ({ data: [] })),
            ]);
            setTariff(tariffRes.data);
            setLines(tariffRes.data.lines ?? unwrap(linesRes.data));
        }
        catch (e) {
            const detail = e?.response?.data?.detail;
            setError(typeof detail === "string" ? detail : e?.message ?? "Error cargando tarifa");
        }
        finally {
            setLoading(false);
        }
    }
    useEffect(() => {
        void load();
    }, [id]);
    if (!id) {
        return _jsx("div", { className: "p-6 text-sm text-red-600", children: "Tarifa no especificada." });
    }
    return (_jsxs("div", { className: "p-6 space-y-6", children: [_jsxs("div", { children: [_jsx(Link, { to: "/tariffs", className: "text-sm underline", children: "Volver a tarifas" }), _jsx("h1", { className: "mt-2 text-2xl font-semibold", children: tariff?.name ?? "Tarifa" }), _jsx("p", { className: "text-sm text-muted-foreground", children: tariff ? `${tariff.trade_lane_name || "Sin ruta"} · ${tariff.shipment_mode} · ${tariff.operation_direction}` : "Cargando..." })] }), error ? _jsx("div", { className: "text-sm text-red-600", children: error }) : null, tariff ? (_jsxs("div", { className: "rounded-lg border bg-card p-4 grid grid-cols-1 md:grid-cols-4 gap-3 text-sm text-card-foreground", children: [_jsxs("div", { children: [_jsx("div", { className: "text-muted-foreground", children: "Vigencia" }), _jsxs("div", { children: [tariff.valid_from, " - ", tariff.valid_to] })] }), _jsxs("div", { children: [_jsx("div", { className: "text-muted-foreground", children: "Proveedor" }), _jsx("div", { children: tariff.provider_party_name || "Sin proveedor" })] }), _jsxs("div", { children: [_jsx("div", { className: "text-muted-foreground", children: "Cliente" }), _jsx("div", { children: tariff.customer_party_name || "General" })] }), _jsxs("div", { children: [_jsx("div", { className: "text-muted-foreground", children: "Estado" }), _jsx("div", { children: tariff.is_active ? "Activa" : "Inactiva" })] })] })) : null, _jsxs("div", { className: "rounded-lg border bg-card text-card-foreground", children: [_jsxs("div", { className: "p-4 flex items-center justify-between", children: [_jsx("h2", { className: "font-medium", children: "L\u00EDneas" }), _jsx("button", { className: "text-sm underline", onClick: () => void load(), disabled: loading, children: "Recargar" })] }), _jsxs("div", { className: "divide-y", children: [lines.map((line) => (_jsxs("div", { className: "p-4 space-y-3", children: [_jsxs("div", { className: "flex flex-col gap-3 md:flex-row md:items-center md:justify-between", children: [_jsxs("div", { className: "space-y-1 flex-1", children: [_jsx("div", { className: "font-medium", children: line.rate_concept_name || line.rate_concept_code || line.description || "Línea de tarifa" }), line.description ? _jsx("div", { className: "text-sm text-muted-foreground", children: line.description }) : null, _jsxs("div", { className: "text-sm text-muted-foreground", children: [unitLabel(line.charge_unit), " \u00B7 cantidad ", line.quantity ?? "1", " \u00B7 venta ", money(line.sell_amount || line.unit_price, line.currency_code || line.currency), " \u00B7 total ", money(line.total_amount, line.currency_code || line.currency)] }), line.notes ? _jsx("div", { className: "text-xs text-muted-foreground", children: line.notes }) : null] }), _jsxs("div", { className: "text-sm text-muted-foreground md:text-right", children: [_jsx("div", { children: line.rate_concept_code || "Sin código" }), _jsxs("div", { children: ["M\u00EDnimo ", money(line.minimum_amount, line.currency_code || line.currency)] })] })] }), (line.wm_ratio_kg_per_cbm || line.freight_terms) && (_jsxs("div", { className: "pt-2 border-t text-xs space-y-1 text-muted-foreground", children: [line.wm_ratio_kg_per_cbm && _jsxs("div", { children: ["W/M ratio: 1 m\u00B3 = ", line.wm_ratio_kg_per_cbm, " kg"] }), line.freight_terms && _jsxs("div", { children: ["T\u00E9rminos: ", line.freight_terms.toUpperCase()] })] })), line.conditions && line.conditions.length > 0 && (_jsxs("div", { className: "pt-2 border-t", children: [_jsxs("div", { className: "text-xs font-medium mb-2", children: ["Condiciones (", line.conditions.length, "):"] }), _jsx("div", { className: "flex flex-wrap gap-2", children: line.conditions.map((cond) => (_jsx("div", { className: `px-2 py-1 rounded text-xs ${cond.severity === "blocking" ? "bg-red-100 text-red-800" :
                                                        cond.severity === "mandatory" ? "bg-yellow-100 text-yellow-800" :
                                                            "bg-blue-100 text-blue-800"}`, children: cond.code }, cond.id))) })] }))] }, line.id))), lines.length === 0 && !loading ? (_jsx("div", { className: "p-4 text-sm text-muted-foreground", children: "Esta tarifa todav\u00EDa no tiene l\u00EDneas" })) : null] })] })] }));
}
