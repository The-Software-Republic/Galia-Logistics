import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "@/lib/api";
import { PaginaListaGen } from "@/components/PaginaListaGen";
import { GenericModal } from "@/components/modals/GenericModal";
import { useI18n } from "@/i18n";
import { getBadgeClass } from "@/lib/badge-utils";
import { Stamp } from "lucide-react";
function unwrap(data) {
    return Array.isArray(data) ? data : data.results;
}
const actionLinkClass = "rounded-md border px-3 py-2 text-sm hover:bg-muted";
export default function CustomsDeclarationsPage() {
    const { locale } = useI18n();
    const isEs = locale === "es";
    const ui = {
        eyebrow: isEs ? "Aduanas" : "Customs",
        title: isEs ? "Declaraciones aduaneras" : "Customs declarations",
        description: isEs
            ? "Declaraciones con líneas por HS code y resultado de canal (GREEN/RED) simulado por riesgo."
            : "Declarations with HS-code lines and a simulated risk-based GREEN/RED lane result.",
        total: isEs ? "Total" : "Total",
        submitted: isEs ? "Enviadas" : "Submitted",
        redLane: isEs ? "Canal rojo" : "Red lane",
        tableTitle: isEs ? "Directorio de declaraciones" : "Declaration directory",
        tableDescription: isEs ? "Declaraciones con acciones rápidas." : "Declarations with quick actions.",
        number: isEs ? "N.º declaración" : "Declaration #",
        shipment: "Shipment",
        status: isEs ? "Estado" : "Status",
        lane: isEs ? "Canal" : "Lane",
        submit: isEs ? "Enviar" : "Submit",
        detail: isEs ? "Detalle" : "Detail",
        noShipment: isEs ? "Sin shipment" : "No shipment",
        lines: isEs ? "Líneas" : "Lines",
        forcedByDenylist: isEs ? "Forzado por denylist interno" : "Forced by internal denylist",
        hsCode: "HS code",
        value: isEs ? "Valor" : "Value",
        duty: isEs ? "Derechos" : "Duty",
    };
    const [rows, setRows] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [viewing, setViewing] = useState(null);
    async function load() {
        setLoading(true);
        setError(null);
        try {
            const params = search.trim() ? { search: search.trim(), page_size: 100 } : { page_size: 100 };
            const res = await api.get("/customs-declarations/", { params });
            setRows(unwrap(res.data));
        }
        catch (e) {
            setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error loading customs declarations");
        }
        finally {
            setLoading(false);
        }
    }
    useEffect(() => {
        void load();
    }, []);
    async function submitDeclaration(row) {
        setError(null);
        try {
            await api.post(`/customs-declarations/${row.id}/submit/`);
            await load();
        }
        catch (e) {
            setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error submitting declaration");
        }
    }
    const submittedCount = rows.filter((r) => r.status !== "DRAFT").length;
    const redLaneCount = rows.filter((r) => r.lane_result === "RED").length;
    return (_jsxs(_Fragment, { children: [_jsxs(PaginaListaGen, { eyebrow: ui.eyebrow, title: ui.title, icon: _jsx(Stamp, {}), description: ui.description, stats: [
                    { label: ui.total, value: rows.length },
                    { label: ui.submitted, value: submittedCount },
                    { label: ui.redLane, value: redLaneCount },
                ], actions: [], searchValue: search, onSearchChange: setSearch, pageSize: 15, onPageSizeChange: () => { }, onReset: () => setSearch(""), tableTitle: ui.tableTitle, tableDescription: ui.tableDescription, totalCount: rows.length, page: 1, totalPages: 1, onPrevPage: () => { }, onNextPage: () => { }, columns: [
                    { key: "declaration_number", label: ui.number, sortable: true },
                    { key: "shipment", label: ui.shipment, sortable: true },
                    { key: "status", label: ui.status, sortable: true },
                    { key: "lane_result", label: ui.lane, sortable: true },
                ], onRowDoubleClick: (index) => { const row = rows[index]; if (row)
                    setViewing(row); }, onRowLongPress: () => { }, children: [error ? (_jsx("tr", { children: _jsx("td", { colSpan: 5, className: "px-4 py-3 text-sm text-destructive", children: error }) })) : null, rows.map((row) => (_jsxs("tr", { className: "border-b last:border-0", children: [_jsx("td", { className: "px-4 py-4", children: _jsx("div", { className: "font-medium", children: row.declaration_number }) }), _jsx("td", { className: "px-4 py-4 text-sm text-muted-foreground", children: row.shipment_number || ui.noShipment }), _jsx("td", { className: "px-4 py-4 text-sm", children: _jsx("span", { className: `rounded-full px-2.5 py-0.5 text-xs font-medium ${getBadgeClass(row.status, "status")}`, children: row.status }) }), _jsx("td", { className: "px-4 py-4 text-sm", children: row.lane_result ? (_jsx("span", { className: `rounded-full px-2.5 py-0.5 text-xs font-medium ${row.lane_result === "RED"
                                        ? "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300"
                                        : "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300"}`, children: row.lane_result })) : ("—") }), _jsx("td", { className: "px-4 py-4", children: _jsxs("div", { className: "flex flex-wrap justify-end gap-2", children: [row.shipment ? _jsx(Link, { className: actionLinkClass, to: `/shipments/${row.shipment}`, children: "Shipment" }) : null, row.status === "DRAFT" ? (_jsx("button", { className: "px-3 py-2 rounded border text-sm", onClick: () => void submitDeclaration(row), disabled: loading, children: ui.submit })) : null, _jsx("button", { className: "px-3 py-2 rounded border text-sm", onClick: () => setViewing(row), children: ui.detail })] }) })] }, row.id)))] }), _jsx(GenericModal, { open: !!viewing, onOpenChange: (open) => !open && setViewing(null), title: ui.detail, maxWidth: "sm:max-w-2xl", children: viewing ? (_jsxs("div", { className: "max-h-[70vh] space-y-4 overflow-y-auto", children: [_jsxs("div", { className: "rounded-lg border bg-card p-4", children: [_jsxs("h2", { className: "text-lg font-semibold", children: [viewing.declaration_number, " \u2014 ", viewing.shipment_number || ui.noShipment] }), _jsxs("p", { className: "text-sm text-muted-foreground", children: [ui.status, ": ", viewing.status] }), viewing.lane_result ? (_jsxs("p", { className: "text-sm text-muted-foreground", children: [ui.lane, ": ", viewing.lane_result, " (", viewing.lane_probability, ")", viewing.lane_forced_by_denylist ? ` — ${ui.forcedByDenylist}` : ""] })) : null] }), viewing.lines?.length ? (_jsxs("div", { className: "rounded-lg border bg-card p-4", children: [_jsx("h3", { className: "mb-2 text-sm font-semibold", children: ui.lines }), _jsxs("table", { className: "w-full text-sm", children: [_jsx("thead", { children: _jsxs("tr", { className: "text-left text-xs text-muted-foreground", children: [_jsx("th", { className: "pb-1", children: ui.hsCode }), _jsx("th", { className: "pb-1", children: ui.value }), _jsx("th", { className: "pb-1", children: ui.duty })] }) }), _jsx("tbody", { children: viewing.lines.map((line) => (_jsxs("tr", { className: "border-t", children: [_jsx("td", { className: "py-1", children: line.hs_code_display || "—" }), _jsx("td", { className: "py-1", children: line.customs_value }), _jsx("td", { className: "py-1", children: line.duty_amount })] }, line.id))) })] })] })) : null] })) : null })] }));
}
