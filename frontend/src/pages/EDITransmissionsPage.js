import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "@/lib/api";
import { PaginaListaGen } from "@/components/PaginaListaGen";
import { GenericModal } from "@/components/modals/GenericModal";
import { useI18n } from "@/i18n";
import { getBadgeClass } from "@/lib/badge-utils";
import { Radio } from "lucide-react";
function unwrap(data) {
    return Array.isArray(data) ? data : data.results;
}
const actionLinkClass = "rounded-md border px-3 py-2 text-sm hover:bg-muted";
export default function EDITransmissionsPage() {
    const { locale } = useI18n();
    const isEs = locale === "es";
    const ui = {
        eyebrow: isEs ? "Documentación" : "Documentation",
        title: isEs ? "Transmisiones EDI" : "EDI transmissions",
        description: isEs
            ? "AMS/ISF autogenerados para embarques marítimos con destino/origen EE.UU. — costes obligatorios no opcionales."
            : "Auto-generated AMS/ISF filings for ocean shipments to/from the US — mandatory, non-optional costs.",
        total: isEs ? "Total" : "Total",
        queued: isEs ? "En cola" : "Queued",
        sent: isEs ? "Enviados" : "Sent",
        tableTitle: isEs ? "Cola de transmisiones" : "Transmission queue",
        tableDescription: isEs ? "AMS/ISF por shipment con acción de envío simulado." : "AMS/ISF per shipment with a simulated transmit action.",
        shipment: "Shipment",
        type: isEs ? "Tipo" : "Type",
        status: isEs ? "Estado" : "Status",
        fee: isEs ? "Coste obligatorio" : "Mandatory fee",
        transmit: isEs ? "Transmitir" : "Transmit",
        detail: isEs ? "Detalle" : "Detail",
        noShipment: isEs ? "Sin shipment" : "No shipment",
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
            const res = await api.get("/edi-transmissions/", { params });
            setRows(unwrap(res.data));
        }
        catch (e) {
            setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error loading EDI transmissions");
        }
        finally {
            setLoading(false);
        }
    }
    useEffect(() => {
        void load();
    }, []);
    async function transmit(row) {
        setError(null);
        try {
            await api.post(`/edi-transmissions/${row.id}/transmit/`);
            await load();
        }
        catch (e) {
            setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error transmitting");
        }
    }
    const queuedCount = rows.filter((r) => r.status === "QUEUED").length;
    const sentCount = rows.filter((r) => r.status !== "QUEUED").length;
    return (_jsxs(_Fragment, { children: [_jsxs(PaginaListaGen, { eyebrow: ui.eyebrow, title: ui.title, icon: _jsx(Radio, {}), description: ui.description, stats: [
                    { label: ui.total, value: rows.length },
                    { label: ui.queued, value: queuedCount },
                    { label: ui.sent, value: sentCount },
                ], actions: [], searchValue: search, onSearchChange: setSearch, pageSize: 15, onPageSizeChange: () => { }, onReset: () => setSearch(""), tableTitle: ui.tableTitle, tableDescription: ui.tableDescription, totalCount: rows.length, page: 1, totalPages: 1, onPrevPage: () => { }, onNextPage: () => { }, columns: [
                    { key: "shipment", label: ui.shipment, sortable: true },
                    { key: "transmission_type", label: ui.type, sortable: true },
                    { key: "status", label: ui.status, sortable: true },
                    { key: "fee_amount", label: ui.fee, sortable: false },
                ], onRowDoubleClick: (index) => { const row = rows[index]; if (row)
                    setViewing(row); }, onRowLongPress: () => { }, children: [error ? (_jsx("tr", { children: _jsx("td", { colSpan: 5, className: "px-4 py-3 text-sm text-destructive", children: error }) })) : null, rows.map((row) => (_jsxs("tr", { className: "border-b last:border-0", children: [_jsx("td", { className: "px-4 py-4 text-sm text-muted-foreground", children: row.shipment_number || ui.noShipment }), _jsx("td", { className: "px-4 py-4", children: _jsx("span", { className: "font-medium", children: row.transmission_type }) }), _jsx("td", { className: "px-4 py-4 text-sm", children: _jsx("span", { className: `rounded-full px-2.5 py-0.5 text-xs font-medium ${getBadgeClass(row.status, "status")}`, children: row.status }) }), _jsx("td", { className: "px-4 py-4 text-sm text-muted-foreground", children: row.fee_amount ? `${row.fee_amount} ${row.fee_currency}` : "—" }), _jsx("td", { className: "px-4 py-4", children: _jsxs("div", { className: "flex flex-wrap justify-end gap-2", children: [row.shipment ? _jsx(Link, { className: actionLinkClass, to: `/shipments/${row.shipment}`, children: "Shipment" }) : null, row.status === "QUEUED" ? (_jsx("button", { className: "px-3 py-2 rounded border text-sm", onClick: () => void transmit(row), disabled: loading, children: ui.transmit })) : null, _jsx("button", { className: "px-3 py-2 rounded border text-sm", onClick: () => setViewing(row), children: ui.detail })] }) })] }, row.id)))] }), _jsx(GenericModal, { open: !!viewing, onOpenChange: (open) => !open && setViewing(null), title: ui.detail, maxWidth: "sm:max-w-2xl", children: viewing ? (_jsx("div", { className: "max-h-[70vh] space-y-4 overflow-y-auto", children: _jsxs("div", { className: "rounded-lg border bg-card p-4", children: [_jsxs("h2", { className: "text-lg font-semibold", children: [viewing.transmission_type, " \u2014 ", viewing.shipment_number || ui.noShipment] }), _jsxs("p", { className: "text-sm text-muted-foreground", children: [ui.status, ": ", viewing.status] }), viewing.sent_at ? _jsxs("p", { className: "text-sm text-muted-foreground", children: [isEs ? "Enviado" : "Sent", ": ", viewing.sent_at] }) : null, viewing.response ? _jsx("p", { className: "text-sm text-muted-foreground mt-2", children: viewing.response }) : null, viewing.error_message ? _jsx("p", { className: "text-sm text-destructive mt-2", children: viewing.error_message }) : null] }) })) : null })] }));
}
