import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "@/lib/api";
import { downloadPdf } from "@/lib/download-pdf";
import { PaginaListaGen } from "@/components/PaginaListaGen";
import { GenericModal } from "@/components/modals/GenericModal";
import { useI18n } from "@/i18n";
import { ClipboardList, Plus, RefreshCw } from "lucide-react";
const emptyForm = {
    pl_number: "",
    booking: "",
    shipment: "",
    shipper_party: "",
    consignee_party: "",
    issue_date: "",
    total_packages: "",
    total_gross_weight: "",
    total_net_weight: "",
    total_volume: "",
    notes: "",
};
function unwrap(data) {
    return Array.isArray(data) ? data : data.results;
}
function num(value) {
    return value.trim() === "" ? null : Number(value);
}
function payload(form) {
    return {
        pl_number: form.pl_number.trim(),
        booking: form.booking || null,
        shipment: form.shipment || null,
        shipper_party: form.shipper_party || null,
        consignee_party: form.consignee_party || null,
        issue_date: form.issue_date || null,
        total_packages: num(form.total_packages),
        total_gross_weight: num(form.total_gross_weight),
        total_net_weight: num(form.total_net_weight),
        total_volume: num(form.total_volume),
        notes: form.notes.trim(),
    };
}
const actionLinkClass = "rounded-md border px-3 py-2 text-sm hover:bg-muted";
export default function PackingListsPage() {
    const { locale } = useI18n();
    const isEs = locale === "es";
    const ui = {
        eyebrow: isEs ? "Documentación" : "Documentation",
        title: isEs ? "Listas de empaque" : "Packing lists",
        description: isEs ? "Listas de empaque vinculadas a shipments y bookings." : "Packing lists linked to shipments and bookings.",
        total: isEs ? "Listas" : "Lists",
        newDoc: isEs ? "Nueva lista" : "New packing list",
        tableTitle: isEs ? "Directorio de listas de empaque" : "Packing list directory",
        tableDescription: isEs ? "Listado con acciones rápidas." : "List with quick actions.",
        number: isEs ? "Número" : "Number",
        shipment: "Shipment",
        booking: "Booking",
        packages: isEs ? "Bultos" : "Packages",
        edit: isEs ? "Editar" : "Edit",
        detail: isEs ? "Detalle" : "Detail",
        pdf: isEs ? "Descargar PDF" : "Download PDF",
        recalc: isEs ? "Recalcular totales" : "Recalculate totals",
        createTitle: isEs ? "Crear lista de empaque" : "Create packing list",
        editTitle: isEs ? "Editar lista de empaque" : "Edit packing list",
        cancelEdit: isEs ? "Cancelar edición" : "Cancel edit",
        save: isEs ? "Guardar cambios" : "Save changes",
        noShipment: isEs ? "Sin shipment" : "No shipment",
        optional: isEs ? "(opcional)" : "(optional)",
    };
    const [lists, setLists] = useState([]);
    const [shipments, setShipments] = useState([]);
    const [bookings, setBookings] = useState([]);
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
            const params = search.trim() ? { search: search.trim(), page_size: 100 } : { page_size: 100 };
            const [listsRes, shipmentsRes, bookingsRes, partiesRes] = await Promise.all([
                api.get("/packing-lists/", { params }).catch(() => ({ data: [] })),
                api.get("/shipments/", { params: { page_size: 200 } }).catch(() => ({ data: [] })),
                api.get("/bookings/", { params: { page_size: 200 } }).catch(() => ({ data: [] })),
                api.get("/parties/", { params: { page_size: 200, summary: 1 } }).catch(() => ({ data: [] })),
            ]);
            setLists(unwrap(listsRes.data));
            setShipments(unwrap(shipmentsRes.data));
            setBookings(unwrap(bookingsRes.data));
            setParties(unwrap(partiesRes.data));
        }
        catch (e) {
            setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error loading packing lists");
        }
        finally {
            setLoading(false);
        }
    }
    useEffect(() => {
        void load();
    }, []);
    function editList(pl) {
        setViewing(null);
        setFormOpen(true);
        setEditing(pl);
        setForm({
            pl_number: pl.pl_number ?? "",
            booking: pl.booking ?? "",
            shipment: pl.shipment ?? "",
            shipper_party: pl.shipper_party ?? "",
            consignee_party: pl.consignee_party ?? "",
            issue_date: pl.issue_date ?? "",
            total_packages: pl.total_packages?.toString() ?? "",
            total_gross_weight: pl.total_gross_weight ?? "",
            total_net_weight: pl.total_net_weight ?? "",
            total_volume: pl.total_volume ?? "",
            notes: pl.notes ?? "",
        });
    }
    function resetForm() {
        setEditing(null);
        setForm(emptyForm);
        setFormOpen(false);
    }
    async function saveList() {
        setError(null);
        if (!form.pl_number.trim()) {
            setError("Packing list number is required");
            return;
        }
        try {
            if (editing) {
                await api.patch(`/packing-lists/${editing.id}/`, payload(form));
            }
            else {
                await api.post("/packing-lists/", payload(form));
            }
            resetForm();
            await load();
        }
        catch (e) {
            setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error saving packing list");
        }
    }
    async function recalculate(id) {
        try {
            await api.post(`/packing-lists/${id}/recalculate-totals/`);
            await load();
        }
        catch (e) {
            setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error recalculating totals");
        }
    }
    return (_jsxs(_Fragment, { children: [_jsx(PaginaListaGen, { eyebrow: ui.eyebrow, title: ui.title, icon: _jsx(ClipboardList, {}), description: ui.description, stats: [{ label: ui.total, value: lists.length }], actions: [{ label: ui.newDoc, onClick: () => { resetForm(); setFormOpen(true); }, icon: _jsx(Plus, { className: "h-4 w-4" }) }], searchValue: search, onSearchChange: setSearch, pageSize: 15, onPageSizeChange: () => { }, onReset: () => setSearch(""), tableTitle: ui.tableTitle, tableDescription: ui.tableDescription, totalCount: lists.length, page: 1, totalPages: 1, onPrevPage: () => { }, onNextPage: () => { }, columns: [
                    { key: "pl_number", label: ui.number, sortable: true },
                    { key: "shipment", label: ui.shipment, sortable: true },
                    { key: "booking", label: ui.booking, sortable: true },
                    { key: "packages", label: ui.packages, sortable: true },
                ], onRowDoubleClick: (index) => { const pl = lists[index]; if (pl)
                    setViewing(pl); }, onRowLongPress: (index) => { const pl = lists[index]; if (pl)
                    editList(pl); }, children: lists.map((pl) => (_jsxs("tr", { className: "border-b last:border-0", children: [_jsx("td", { className: "px-4 py-4", children: _jsx("div", { className: "font-medium", children: pl.pl_number }) }), _jsx("td", { className: "px-4 py-4 text-sm text-muted-foreground", children: pl.shipment_number || ui.noShipment }), _jsx("td", { className: "px-4 py-4 text-sm text-muted-foreground", children: pl.booking_number || "—" }), _jsx("td", { className: "px-4 py-4 text-sm text-muted-foreground", children: pl.total_packages ?? "—" }), _jsx("td", { className: "px-4 py-4", children: _jsxs("div", { className: "flex flex-wrap justify-end gap-2", children: [pl.shipment ? _jsx(Link, { className: actionLinkClass, to: `/shipments/${pl.shipment}`, children: "Shipment" }) : null, _jsx("button", { className: "px-3 py-2 rounded border text-sm inline-flex items-center gap-1", onClick: () => recalculate(pl.id), title: ui.recalc, children: _jsx(RefreshCw, { className: "h-3.5 w-3.5" }) }), _jsx("button", { className: "px-3 py-2 rounded border text-sm", onClick: () => editList(pl), children: ui.edit }), _jsx("button", { className: "px-3 py-2 rounded border text-sm", onClick: () => setViewing(pl), children: ui.detail }), _jsx("button", { className: "px-3 py-2 rounded border text-sm", onClick: () => downloadPdf(`/packing-lists/${pl.id}/pdf/`, `PL-${pl.pl_number}.pdf`), children: ui.pdf })] }) })] }, pl.id))) }), _jsx(GenericModal, { open: formOpen, onOpenChange: (open) => { if (!open)
                    resetForm();
                else
                    setFormOpen(true); }, title: editing ? ui.editTitle : ui.createTitle, maxWidth: "sm:max-w-4xl", children: _jsxs("div", { className: "max-h-[75vh] overflow-y-auto space-y-4", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsx("h2", { className: "font-medium", children: editing ? ui.editTitle : ui.createTitle }), editing ? _jsx("button", { className: "text-sm underline", onClick: resetForm, children: ui.cancelEdit }) : null] }), error ? _jsx("div", { className: "rounded border border-destructive/40 bg-destructive/10 p-2 text-sm text-destructive", children: error }) : null, _jsxs("div", { className: "grid grid-cols-1 md:grid-cols-3 gap-3", children: [_jsx("input", { className: "border rounded px-3 py-2", placeholder: "Packing list number *", value: form.pl_number, onChange: (e) => setForm((p) => ({ ...p, pl_number: e.target.value })) }), _jsxs("select", { className: "border rounded px-3 py-2", value: form.booking, onChange: (e) => setForm((p) => ({ ...p, booking: e.target.value })), children: [_jsx("option", { value: "", children: `Booking ${ui.optional}` }), bookings.map((b) => _jsx("option", { value: b.id, children: b.booking_number }, b.id))] }), _jsxs("select", { className: "border rounded px-3 py-2", value: form.shipment, onChange: (e) => setForm((p) => ({ ...p, shipment: e.target.value })), children: [_jsx("option", { value: "", children: `Shipment ${ui.optional}` }), shipments.map((s) => _jsx("option", { value: s.id, children: s.shipment_number }, s.id))] }), _jsxs("select", { className: "border rounded px-3 py-2", value: form.shipper_party, onChange: (e) => setForm((p) => ({ ...p, shipper_party: e.target.value })), children: [_jsx("option", { value: "", children: `Shipper ${ui.optional}` }), parties.map((p) => _jsx("option", { value: p.id, children: p.name }, p.id))] }), _jsxs("select", { className: "border rounded px-3 py-2", value: form.consignee_party, onChange: (e) => setForm((p) => ({ ...p, consignee_party: e.target.value })), children: [_jsx("option", { value: "", children: `Consignee ${ui.optional}` }), parties.map((p) => _jsx("option", { value: p.id, children: p.name }, p.id))] }), _jsx("input", { className: "border rounded px-3 py-2", type: "date", value: form.issue_date, onChange: (e) => setForm((p) => ({ ...p, issue_date: e.target.value })) }), _jsx("input", { className: "border rounded px-3 py-2", type: "number", placeholder: "Total packages", value: form.total_packages, onChange: (e) => setForm((p) => ({ ...p, total_packages: e.target.value })) }), _jsx("input", { className: "border rounded px-3 py-2", type: "number", placeholder: "Total gross weight (kg)", value: form.total_gross_weight, onChange: (e) => setForm((p) => ({ ...p, total_gross_weight: e.target.value })) }), _jsx("input", { className: "border rounded px-3 py-2", type: "number", placeholder: "Total net weight (kg)", value: form.total_net_weight, onChange: (e) => setForm((p) => ({ ...p, total_net_weight: e.target.value })) }), _jsx("input", { className: "border rounded px-3 py-2", type: "number", placeholder: "Total volume (m3)", value: form.total_volume, onChange: (e) => setForm((p) => ({ ...p, total_volume: e.target.value })) })] }), _jsx("textarea", { className: "border rounded px-3 py-2 w-full", placeholder: "Notes", value: form.notes, onChange: (e) => setForm((p) => ({ ...p, notes: e.target.value })) }), _jsx("button", { className: "px-4 py-2 rounded bg-primary text-primary-foreground disabled:opacity-50", onClick: () => void saveList(), disabled: loading, children: editing ? ui.save : ui.newDoc })] }) }), _jsx(GenericModal, { open: !!viewing, onOpenChange: (open) => !open && setViewing(null), title: ui.detail, maxWidth: "sm:max-w-2xl", children: viewing ? (_jsxs("div", { className: "max-h-[70vh] space-y-4 overflow-y-auto", children: [_jsxs("div", { className: "rounded-lg border bg-card p-4", children: [_jsx("h2", { className: "text-lg font-semibold", children: viewing.pl_number }), _jsxs("p", { className: "text-sm text-muted-foreground", children: [viewing.total_packages ?? 0, " ", ui.packages.toLowerCase()] })] }), viewing.packages && viewing.packages.length > 0 ? (_jsx("div", { className: "rounded-lg border p-3 text-sm space-y-1", children: viewing.packages.map((pk) => (_jsxs("div", { className: "flex justify-between border-b last:border-0 py-1", children: [_jsx("span", { children: pk.marks_and_numbers || pk.package_type }), _jsxs("span", { children: [pk.quantity, " \u00D7 ", pk.package_type] })] }, pk.id))) })) : null, _jsxs("div", { className: "flex flex-wrap gap-2", children: [viewing.shipment ? _jsx(Link, { className: actionLinkClass, to: `/shipments/${viewing.shipment}`, children: "Shipment" }) : null, _jsx("button", { className: actionLinkClass, onClick: () => recalculate(viewing.id), children: ui.recalc }), _jsx("button", { className: actionLinkClass, onClick: () => downloadPdf(`/packing-lists/${viewing.id}/pdf/`, `PL-${viewing.pl_number}.pdf`), children: ui.pdf })] })] })) : null })] }));
}
