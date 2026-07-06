import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "@/lib/api";
import { downloadPdf } from "@/lib/download-pdf";
import { PaginaListaGen } from "@/components/PaginaListaGen";
import { GenericModal } from "@/components/modals/GenericModal";
import { useI18n } from "@/i18n";
import { getBadgeClass } from "@/lib/badge-utils";
import { Plus, Stamp } from "lucide-react";
const emptyForm = {
    authorization_number: "",
    booking: "",
    shipment: "",
    customs_regime: "",
    broker_party: "",
    status: "draft",
    valid_from: "",
    valid_to: "",
    notes: "",
};
function unwrap(data) {
    return Array.isArray(data) ? data : data.results;
}
function payload(form) {
    return {
        authorization_number: form.authorization_number.trim(),
        booking: form.booking || null,
        shipment: form.shipment || null,
        customs_regime: form.customs_regime || null,
        broker_party: form.broker_party || null,
        status: form.status,
        valid_from: form.valid_from || null,
        valid_to: form.valid_to || null,
        notes: form.notes.trim(),
    };
}
const actionLinkClass = "rounded-md border px-3 py-2 text-sm hover:bg-muted";
export default function CustomsAuthorizationsPage() {
    const { locale } = useI18n();
    const isEs = locale === "es";
    const ui = {
        eyebrow: isEs ? "Documentación" : "Documentation",
        title: isEs ? "Autorizaciones aduaneras" : "Customs authorizations",
        description: isEs ? "Autorizaciones aduaneras vinculadas a shipments y bookings." : "Customs authorizations linked to shipments and bookings.",
        total: isEs ? "Autorizaciones" : "Authorizations",
        newDoc: isEs ? "Nueva autorización" : "New authorization",
        tableTitle: isEs ? "Directorio de autorizaciones" : "Authorization directory",
        tableDescription: isEs ? "Listado con acciones rápidas." : "List with quick actions.",
        number: isEs ? "Número" : "Number",
        shipment: "Shipment",
        regime: isEs ? "Régimen" : "Regime",
        status: isEs ? "Estado" : "Status",
        edit: isEs ? "Editar" : "Edit",
        detail: isEs ? "Detalle" : "Detail",
        pdf: isEs ? "Descargar PDF" : "Download PDF",
        createTitle: isEs ? "Crear autorización" : "Create authorization",
        editTitle: isEs ? "Editar autorización" : "Edit authorization",
        cancelEdit: isEs ? "Cancelar edición" : "Cancel edit",
        save: isEs ? "Guardar cambios" : "Save changes",
        noShipment: isEs ? "Sin shipment" : "No shipment",
        optional: isEs ? "(opcional)" : "(optional)",
    };
    const [items, setItems] = useState([]);
    const [shipments, setShipments] = useState([]);
    const [bookings, setBookings] = useState([]);
    const [regimes, setRegimes] = useState([]);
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
            const [itemsRes, shipmentsRes, bookingsRes, regimesRes, partiesRes] = await Promise.all([
                api.get("/customs-authorizations/", { params }).catch(() => ({ data: [] })),
                api.get("/shipments/", { params: { page_size: 200 } }).catch(() => ({ data: [] })),
                api.get("/bookings/", { params: { page_size: 200 } }).catch(() => ({ data: [] })),
                api.get("/customs-regimes/", { params: { page_size: 200 } }).catch(() => ({ data: [] })),
                api.get("/parties/", { params: { page_size: 200, summary: 1 } }).catch(() => ({ data: [] })),
            ]);
            setItems(unwrap(itemsRes.data));
            setShipments(unwrap(shipmentsRes.data));
            setBookings(unwrap(bookingsRes.data));
            setRegimes(unwrap(regimesRes.data));
            setParties(unwrap(partiesRes.data));
        }
        catch (e) {
            setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error loading customs authorizations");
        }
        finally {
            setLoading(false);
        }
    }
    useEffect(() => {
        void load();
    }, []);
    function editItem(ca) {
        setViewing(null);
        setFormOpen(true);
        setEditing(ca);
        setForm({
            authorization_number: ca.authorization_number ?? "",
            booking: ca.booking ?? "",
            shipment: ca.shipment ?? "",
            customs_regime: ca.customs_regime ?? "",
            broker_party: ca.broker_party ?? "",
            status: ca.status ?? "draft",
            valid_from: ca.valid_from ?? "",
            valid_to: ca.valid_to ?? "",
            notes: ca.notes ?? "",
        });
    }
    function resetForm() {
        setEditing(null);
        setForm(emptyForm);
        setFormOpen(false);
    }
    async function saveItem() {
        setError(null);
        if (!form.authorization_number.trim()) {
            setError("Authorization number is required");
            return;
        }
        try {
            if (editing) {
                await api.patch(`/customs-authorizations/${editing.id}/`, payload(form));
            }
            else {
                await api.post("/customs-authorizations/", payload(form));
            }
            resetForm();
            await load();
        }
        catch (e) {
            setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error saving customs authorization");
        }
    }
    return (_jsxs(_Fragment, { children: [_jsx(PaginaListaGen, { eyebrow: ui.eyebrow, title: ui.title, icon: _jsx(Stamp, {}), description: ui.description, stats: [{ label: ui.total, value: items.length }], actions: [{ label: ui.newDoc, onClick: () => { resetForm(); setFormOpen(true); }, icon: _jsx(Plus, { className: "h-4 w-4" }) }], searchValue: search, onSearchChange: setSearch, pageSize: 15, onPageSizeChange: () => { }, onReset: () => setSearch(""), tableTitle: ui.tableTitle, tableDescription: ui.tableDescription, totalCount: items.length, page: 1, totalPages: 1, onPrevPage: () => { }, onNextPage: () => { }, columns: [
                    { key: "authorization_number", label: ui.number, sortable: true },
                    { key: "shipment", label: ui.shipment, sortable: true },
                    { key: "regime", label: ui.regime, sortable: true },
                    { key: "status", label: ui.status, sortable: true },
                ], onRowDoubleClick: (index) => { const ca = items[index]; if (ca)
                    setViewing(ca); }, onRowLongPress: (index) => { const ca = items[index]; if (ca)
                    editItem(ca); }, children: items.map((ca) => (_jsxs("tr", { className: "border-b last:border-0", children: [_jsx("td", { className: "px-4 py-4", children: _jsx("div", { className: "font-medium", children: ca.authorization_number }) }), _jsx("td", { className: "px-4 py-4 text-sm text-muted-foreground", children: ca.shipment_number || ui.noShipment }), _jsx("td", { className: "px-4 py-4 text-sm text-muted-foreground", children: ca.customs_regime_name || "—" }), _jsx("td", { className: "px-4 py-4", children: _jsx("span", { className: `rounded-full px-2 py-1 text-xs font-medium ${getBadgeClass(ca.status, "status")}`, children: ca.status }) }), _jsx("td", { className: "px-4 py-4", children: _jsxs("div", { className: "flex flex-wrap justify-end gap-2", children: [ca.shipment ? _jsx(Link, { className: actionLinkClass, to: `/shipments/${ca.shipment}`, children: "Shipment" }) : null, _jsx("button", { className: "px-3 py-2 rounded border text-sm", onClick: () => editItem(ca), children: ui.edit }), _jsx("button", { className: "px-3 py-2 rounded border text-sm", onClick: () => setViewing(ca), children: ui.detail }), _jsx("button", { className: "px-3 py-2 rounded border text-sm", onClick: () => downloadPdf(`/customs-authorizations/${ca.id}/pdf/`, `CA-${ca.authorization_number}.pdf`), children: ui.pdf })] }) })] }, ca.id))) }), _jsx(GenericModal, { open: formOpen, onOpenChange: (open) => { if (!open)
                    resetForm();
                else
                    setFormOpen(true); }, title: editing ? ui.editTitle : ui.createTitle, maxWidth: "sm:max-w-4xl", children: _jsxs("div", { className: "max-h-[75vh] overflow-y-auto space-y-4", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsx("h2", { className: "font-medium", children: editing ? ui.editTitle : ui.createTitle }), editing ? _jsx("button", { className: "text-sm underline", onClick: resetForm, children: ui.cancelEdit }) : null] }), error ? _jsx("div", { className: "rounded border border-destructive/40 bg-destructive/10 p-2 text-sm text-destructive", children: error }) : null, _jsxs("div", { className: "grid grid-cols-1 md:grid-cols-3 gap-3", children: [_jsx("input", { className: "border rounded px-3 py-2", placeholder: "Authorization number *", value: form.authorization_number, onChange: (e) => setForm((p) => ({ ...p, authorization_number: e.target.value })) }), _jsxs("select", { className: "border rounded px-3 py-2", value: form.booking, onChange: (e) => setForm((p) => ({ ...p, booking: e.target.value })), children: [_jsx("option", { value: "", children: `Booking ${ui.optional}` }), bookings.map((b) => _jsx("option", { value: b.id, children: b.booking_number }, b.id))] }), _jsxs("select", { className: "border rounded px-3 py-2", value: form.shipment, onChange: (e) => setForm((p) => ({ ...p, shipment: e.target.value })), children: [_jsx("option", { value: "", children: `Shipment ${ui.optional}` }), shipments.map((s) => _jsx("option", { value: s.id, children: s.shipment_number }, s.id))] }), _jsxs("select", { className: "border rounded px-3 py-2", value: form.customs_regime, onChange: (e) => setForm((p) => ({ ...p, customs_regime: e.target.value })), children: [_jsx("option", { value: "", children: `Customs regime ${ui.optional}` }), regimes.map((r) => _jsxs("option", { value: r.id, children: [r.code, " \u2014 ", r.name] }, r.id))] }), _jsxs("select", { className: "border rounded px-3 py-2", value: form.broker_party, onChange: (e) => setForm((p) => ({ ...p, broker_party: e.target.value })), children: [_jsx("option", { value: "", children: `Broker ${ui.optional}` }), parties.map((p) => _jsx("option", { value: p.id, children: p.name }, p.id))] }), _jsxs("select", { className: "border rounded px-3 py-2", value: form.status, onChange: (e) => setForm((p) => ({ ...p, status: e.target.value })), children: [_jsx("option", { value: "draft", children: "Draft" }), _jsx("option", { value: "requested", children: "Requested" }), _jsx("option", { value: "approved", children: "Approved" }), _jsx("option", { value: "rejected", children: "Rejected" }), _jsx("option", { value: "expired", children: "Expired" })] }), _jsx("input", { className: "border rounded px-3 py-2", type: "date", placeholder: "Valid from", value: form.valid_from, onChange: (e) => setForm((p) => ({ ...p, valid_from: e.target.value })) }), _jsx("input", { className: "border rounded px-3 py-2", type: "date", placeholder: "Valid to", value: form.valid_to, onChange: (e) => setForm((p) => ({ ...p, valid_to: e.target.value })) })] }), _jsx("textarea", { className: "border rounded px-3 py-2 w-full", placeholder: "Notes", value: form.notes, onChange: (e) => setForm((p) => ({ ...p, notes: e.target.value })) }), _jsx("button", { className: "px-4 py-2 rounded bg-primary text-primary-foreground disabled:opacity-50", onClick: () => void saveItem(), disabled: loading, children: editing ? ui.save : ui.newDoc })] }) }), _jsx(GenericModal, { open: !!viewing, onOpenChange: (open) => !open && setViewing(null), title: ui.detail, maxWidth: "sm:max-w-2xl", children: viewing ? (_jsxs("div", { className: "max-h-[70vh] space-y-4 overflow-y-auto", children: [_jsxs("div", { className: "rounded-lg border bg-card p-4", children: [_jsx("h2", { className: "text-lg font-semibold", children: viewing.authorization_number }), _jsx("p", { className: "text-sm text-muted-foreground", children: viewing.customs_regime_name || "—" }), _jsx("span", { className: `rounded-full px-2 py-1 text-xs font-medium ${getBadgeClass(viewing.status, "status")}`, children: viewing.status })] }), _jsxs("div", { className: "flex flex-wrap gap-2", children: [viewing.shipment ? _jsx(Link, { className: actionLinkClass, to: `/shipments/${viewing.shipment}`, children: "Shipment" }) : null, _jsx("button", { className: actionLinkClass, onClick: () => downloadPdf(`/customs-authorizations/${viewing.id}/pdf/`, `CA-${viewing.authorization_number}.pdf`), children: ui.pdf })] })] })) : null })] }));
}
