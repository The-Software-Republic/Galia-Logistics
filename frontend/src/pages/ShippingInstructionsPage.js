import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useMemo, useState } from "react";
import * as XLSX from "xlsx";
import api from "@/lib/api";
import { GenericModal } from "@/components/modals/GenericModal";
import { PlantillaListaGen } from "@/components/PlantillaListaGen";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCatalog } from "@/i18n/hooks";
import { useStatusConfig } from "@/lib/translatable-enums";
import { ClipboardList } from "lucide-react";
const emptyForm = {
    instruction_number: "",
    shipment: "",
    bill_of_lading: "",
    shipper_party: "",
    consignee_party: "",
    notify_party: "",
    cargo_description: "",
    marks_and_numbers: "",
    special_instructions: "",
    status: "draft",
    notes: "",
};
function unwrap(data) {
    return Array.isArray(data) ? data : data.results;
}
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
function shippingInstructionPayload(form) {
    return {
        instruction_number: form.instruction_number.trim(),
        shipment: form.shipment || null,
        bill_of_lading: form.bill_of_lading || null,
        shipper_party: form.shipper_party || null,
        consignee_party: form.consignee_party || null,
        notify_party: form.notify_party || null,
        cargo_description: form.cargo_description.trim(),
        marks_and_numbers: form.marks_and_numbers.trim(),
        special_instructions: form.special_instructions.trim(),
        status: form.status,
        notes: form.notes.trim(),
    };
}
export default function ShippingInstructionsPage() {
    const catalog = useCatalog();
    const statusConfig = useStatusConfig();
    const ui = catalog.pages.shippinginstructions;
    const [data, setData] = useState([]);
    const [shipments, setShipments] = useState([]);
    const [bills, setBills] = useState([]);
    const [parties, setParties] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [editing, setEditing] = useState(null);
    const [viewing, setViewing] = useState(null);
    const [formOpen, setFormOpen] = useState(false);
    const [form, setForm] = useState(emptyForm);
    async function load() {
        setLoading(true);
        setError(null);
        try {
            const [instructionsRes, shipmentsRes, billsRes, partiesRes] = await Promise.all([
                api.get("/shipping-instructions/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] })),
                api.get("/shipments/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] })),
                api.get("/bills-of-lading/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] })),
                api.get("/parties/", { params: { page_size: 1000000, summary: 1 } }).catch(() => ({ data: [] })),
            ]);
            setData(unwrap(instructionsRes.data));
            setShipments(unwrap(shipmentsRes.data));
            setBills(unwrap(billsRes.data));
            setParties(unwrap(partiesRes.data));
        }
        catch (e) {
            setError(errorMessage(e, ui.errorLoading));
        }
        finally {
            setLoading(false);
        }
    }
    useEffect(() => {
        void load();
    }, []);
    const filteredData = useMemo(() => {
        const term = search.trim().toLowerCase();
        return data.filter((instr) => {
            if (!term)
                return true;
            const haystack = [
                instr.instruction_number,
                instr.shipment_number ?? "",
                instr.bl_number ?? "",
                statusConfig.shippingInstructionStatus[instr.status]?.label,
                instr.cargo_description ?? "",
            ].join(" ").toLowerCase();
            return haystack.includes(term);
        });
    }, [data, search]);
    function openCreate(prefill) {
        setViewing(null);
        setEditing(null);
        setForm({
            ...emptyForm,
            ...prefill,
        });
        setFormOpen(true);
    }
    function startEdit(instr) {
        openCreate({
            instruction_number: instr.instruction_number ?? "",
            shipment: instr.shipment ?? "",
            bill_of_lading: instr.bill_of_lading ?? "",
            shipper_party: instr.shipper_party ?? "",
            consignee_party: instr.consignee_party ?? "",
            notify_party: instr.notify_party ?? "",
            cargo_description: instr.cargo_description ?? "",
            marks_and_numbers: instr.marks_and_numbers ?? "",
            special_instructions: instr.special_instructions ?? "",
            status: instr.status,
            notes: instr.notes ?? "",
        });
        setEditing(instr);
    }
    function resetForm() {
        setEditing(null);
        setForm(emptyForm);
        setFormOpen(false);
    }
    async function saveInstruction() {
        setError(null);
        if (!form.instruction_number.trim()) {
            setError(ui.instructionNumber.replace(" *", ""));
            return;
        }
        if (!form.shipment) {
            setError(ui.shipmentRequired.replace(" *", ""));
            return;
        }
        try {
            const payload = shippingInstructionPayload(form);
            if (editing) {
                await api.patch(`/shipping-instructions/${editing.id}/`, payload);
            }
            else {
                await api.post("/shipping-instructions/", payload);
            }
            resetForm();
            await load();
        }
        catch (e) {
            setError(errorMessage(e, ui.errorSaving));
        }
    }
    async function deleteInstruction(instr) {
        setError(null);
        try {
            await api.delete(`/shipping-instructions/${instr.id}/`);
            await load();
        }
        catch (e) {
            setError(errorMessage(e, ui.errorDeleting));
        }
    }
    function downloadBlob(filename, mime, content) {
        const blob = new Blob([content], { type: mime });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = filename;
        link.click();
        URL.revokeObjectURL(url);
    }
    function exportInstructions(format, exportItems = filteredData) {
        const stamp = new Date().toISOString().slice(0, 10);
        const rows = exportItems.map((instr) => ({
            instruction_number: instr.instruction_number,
            shipment_number: instr.shipment_number,
            bl_number: instr.bl_number,
            status: statusConfig.shippingInstructionStatus[instr.status]?.label ?? "",
            cargo_description: instr.cargo_description,
        }));
        if (format === "json") {
            downloadBlob(`shipping-instructions-${stamp}.json`, "application/json;charset=utf-8", JSON.stringify(rows, null, 2));
            return;
        }
        if (format === "csv") {
            const headers = Object.keys(rows[0] ?? {});
            const csv = [headers.join(","), ...rows.map((row) => headers.map((key) => JSON.stringify(row[key] ?? "")).join(","))].join("\n");
            downloadBlob(`shipping-instructions-${stamp}.csv`, "text/csv;charset=utf-8", csv);
            return;
        }
        const workbook = XLSX.utils.book_new();
        const sheet = XLSX.utils.json_to_sheet(rows);
        XLSX.utils.book_append_sheet(workbook, sheet, "Instructions");
        XLSX.writeFile(workbook, `shipping-instructions-${stamp}.xlsx`);
    }
    return (_jsxs("div", { className: "space-y-4 p-6", children: [error && _jsx("div", { className: "rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive", children: error }), _jsx(PlantillaListaGen, { items: filteredData, loading: loading, columns: [
                    {
                        key: "instruction_number",
                        label: ui.tableNumber,
                        sortable: true,
                        render: (v, instr) => (_jsxs("div", { children: [_jsx("div", { className: "font-medium leading-tight", children: v || "—" }), _jsx("div", { className: "text-xs text-muted-foreground mt-0.5", children: statusConfig.shippingInstructionStatus[instr.status]?.label })] })),
                    },
                    {
                        key: "shipment_number",
                        label: ui.tableShipment,
                        sortable: true,
                    },
                    {
                        key: "bl_number",
                        label: ui.tableBL,
                        sortable: true,
                    },
                    {
                        key: "cargo_description",
                        label: ui.tableDescription,
                        sortable: true,
                    },
                ], title: ui.title, icon: _jsx(ClipboardList, {}), description: ui.description, onSearch: (q) => setSearch(q), onCreate: () => openCreate(), onEdit: startEdit, onView: setViewing, onDelete: (instr) => {
                    if (window.confirm(ui.deleteConfirm)) {
                        void deleteInstruction(instr);
                    }
                }, onExport: exportInstructions, getItemId: (instr) => instr.id, labels: { search: ui.searchPlaceholder } }), _jsx(GenericModal, { open: formOpen, onOpenChange: (open) => {
                    if (!open)
                        resetForm();
                    else
                        setFormOpen(true);
                }, title: editing ? ui.editTitle : ui.createTitle, maxWidth: "sm:max-w-4xl", children: _jsxs("div", { className: "max-h-[80vh] overflow-y-auto space-y-4 pr-1", children: [_jsxs("div", { className: "grid grid-cols-1 gap-4 md:grid-cols-2", children: [_jsxs("label", { className: "block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground", children: [ui.instructionNumber, _jsx(Input, { className: "mt-1", value: form.instruction_number, onChange: (e) => setForm((prev) => ({ ...prev, instruction_number: e.target.value })) })] }), _jsxs("label", { className: "block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground", children: [ui.shipmentRequired, _jsxs("select", { className: "mt-1 w-full rounded-lg border bg-background px-3 py-2", value: form.shipment, onChange: (e) => setForm((prev) => ({ ...prev, shipment: e.target.value })), children: [_jsx("option", { value: "", children: ui.shipmentRequired }), shipments.map((shipment) => (_jsx("option", { value: shipment.id, children: shipment.shipment_number }, shipment.id)))] })] }), _jsxs("label", { className: "block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground", children: [ui.billOptional, _jsxs("select", { className: "mt-1 w-full rounded-lg border bg-background px-3 py-2", value: form.bill_of_lading, onChange: (e) => setForm((prev) => ({ ...prev, bill_of_lading: e.target.value })), children: [_jsx("option", { value: "", children: ui.billOptional }), bills.map((bill) => (_jsx("option", { value: bill.id, children: bill.bl_number }, bill.id)))] })] }), _jsxs("label", { className: "block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground", children: ["Status", _jsx("select", { className: "mt-1 w-full rounded-lg border bg-background px-3 py-2", value: form.status, onChange: (e) => setForm((prev) => ({ ...prev, status: e.target.value })), children: Object.entries(statusConfig.shippingInstructionStatus).map(([value, config]) => (_jsx("option", { value: value, children: config.label }, value))) })] }), _jsxs("label", { className: "block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground", children: [ui.shipperOptional, _jsxs("select", { className: "mt-1 w-full rounded-lg border bg-background px-3 py-2", value: form.shipper_party, onChange: (e) => setForm((prev) => ({ ...prev, shipper_party: e.target.value })), children: [_jsx("option", { value: "", children: ui.shipperOptional }), parties.map((party) => (_jsx("option", { value: party.id, children: party.name }, party.id)))] })] }), _jsxs("label", { className: "block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground", children: [ui.consigneeOptional, _jsxs("select", { className: "mt-1 w-full rounded-lg border bg-background px-3 py-2", value: form.consignee_party, onChange: (e) => setForm((prev) => ({ ...prev, consignee_party: e.target.value })), children: [_jsx("option", { value: "", children: ui.consigneeOptional }), parties.map((party) => (_jsx("option", { value: party.id, children: party.name }, party.id)))] })] }), _jsxs("label", { className: "block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground md:col-span-2", children: [ui.notifyOptional, _jsxs("select", { className: "mt-1 w-full rounded-lg border bg-background px-3 py-2", value: form.notify_party, onChange: (e) => setForm((prev) => ({ ...prev, notify_party: e.target.value })), children: [_jsx("option", { value: "", children: ui.notifyOptional }), parties.map((party) => (_jsx("option", { value: party.id, children: party.name }, party.id)))] })] })] }), _jsxs("div", { className: "grid grid-cols-1 gap-4", children: [_jsxs("label", { className: "block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground", children: [ui.cargoDescription, _jsx("textarea", { className: "mt-1 w-full rounded-lg border bg-background px-3 py-2 min-h-24", value: form.cargo_description, onChange: (e) => setForm((prev) => ({ ...prev, cargo_description: e.target.value })) })] }), _jsxs("label", { className: "block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground", children: [ui.marks, _jsx("textarea", { className: "mt-1 w-full rounded-lg border bg-background px-3 py-2 min-h-20", value: form.marks_and_numbers, onChange: (e) => setForm((prev) => ({ ...prev, marks_and_numbers: e.target.value })) })] }), _jsxs("label", { className: "block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground", children: [ui.specialInstructions, _jsx("textarea", { className: "mt-1 w-full rounded-lg border bg-background px-3 py-2 min-h-20", value: form.special_instructions, onChange: (e) => setForm((prev) => ({ ...prev, special_instructions: e.target.value })) })] }), _jsxs("label", { className: "block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground", children: [ui.notes, _jsx("textarea", { className: "mt-1 w-full rounded-lg border bg-background px-3 py-2 min-h-16", value: form.notes, onChange: (e) => setForm((prev) => ({ ...prev, notes: e.target.value })) })] })] }), _jsxs("div", { className: "flex items-center justify-end gap-2", children: [_jsx(Button, { variant: "outline", onClick: resetForm, type: "button", children: ui.cancel }), _jsx(Button, { onClick: () => void saveInstruction(), type: "button", children: editing ? ui.saveChanges : ui.create })] })] }) }), _jsx(GenericModal, { open: !!viewing, onOpenChange: (open) => !open && setViewing(null), title: ui.viewTitle, maxWidth: "sm:max-w-2xl", children: viewing ? (_jsxs("div", { className: "space-y-4", children: [_jsx("div", { className: "rounded-2xl border bg-muted/40 p-4", children: _jsx("div", { className: "flex flex-col gap-3 md:flex-row md:items-start md:justify-between", children: _jsxs("div", { children: [_jsx("div", { className: "text-xs uppercase tracking-wide text-muted-foreground", children: ui.instruction }), _jsx("h2", { className: "mt-1 text-2xl font-semibold", children: viewing.instruction_number }), _jsx("div", { className: "mt-1 text-sm text-muted-foreground", children: statusConfig.shippingInstructionStatus[viewing.status]?.label })] }) }) }), _jsxs("div", { className: "grid grid-cols-2 gap-3 md:grid-cols-4", children: [_jsxs("div", { className: "rounded-xl border bg-background p-3", children: [_jsx("div", { className: "text-xs text-muted-foreground", children: ui.shipment }), _jsx("div", { className: "text-lg font-semibold", children: viewing.shipment_number || "—" })] }), _jsxs("div", { className: "rounded-xl border bg-background p-3", children: [_jsx("div", { className: "text-xs text-muted-foreground", children: "B/L" }), _jsx("div", { className: "text-lg font-semibold", children: viewing.bl_number || "—" })] })] }), _jsxs("div", { className: "grid grid-cols-1 gap-3 md:grid-cols-2", children: [_jsxs("div", { className: "rounded-2xl border bg-background p-4", children: [_jsx("div", { className: "text-sm font-medium mb-3", children: ui.parties }), _jsxs("div", { className: "space-y-2 text-sm text-muted-foreground", children: [_jsxs("div", { children: [_jsxs("span", { className: "font-medium text-foreground", children: [ui.shipper, ":"] }), " ", viewing.shipper_party_name || "—"] }), _jsxs("div", { children: [_jsxs("span", { className: "font-medium text-foreground", children: [ui.consignee, ":"] }), " ", viewing.consignee_party_name || "—"] }), _jsxs("div", { children: [_jsxs("span", { className: "font-medium text-foreground", children: [ui.notify, ":"] }), " ", viewing.notify_party_name || "—"] })] })] }), _jsxs("div", { className: "rounded-2xl border bg-background p-4", children: [_jsx("div", { className: "text-sm font-medium mb-3", children: ui.tableDescription }), _jsx("div", { className: "text-sm text-muted-foreground whitespace-pre-wrap", children: viewing.cargo_description || "—" })] })] }), viewing.marks_and_numbers && (_jsxs("div", { className: "rounded-2xl border bg-background p-4", children: [_jsx("div", { className: "text-sm font-medium mb-2", children: ui.marks }), _jsx("div", { className: "text-sm text-muted-foreground whitespace-pre-wrap", children: viewing.marks_and_numbers })] })), viewing.special_instructions && (_jsxs("div", { className: "rounded-2xl border bg-background p-4", children: [_jsx("div", { className: "text-sm font-medium mb-2", children: ui.specialInstructions }), _jsx("div", { className: "text-sm text-muted-foreground whitespace-pre-wrap", children: viewing.special_instructions })] })), viewing.notes && (_jsxs("div", { className: "rounded-2xl border bg-background p-4", children: [_jsx("div", { className: "text-sm font-medium mb-2", children: ui.notes }), _jsx("div", { className: "text-sm text-muted-foreground whitespace-pre-wrap", children: viewing.notes })] })), _jsxs("div", { className: "flex justify-end gap-2", children: [_jsx(Button, { variant: "outline", onClick: () => setViewing(null), children: ui.cancel }), _jsx(Button, { onClick: () => {
                                        setViewing(null);
                                        startEdit(viewing);
                                    }, children: ui.edit })] })] })) : null })] }));
}
