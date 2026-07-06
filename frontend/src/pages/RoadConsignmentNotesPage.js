import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "@/lib/api";
import { downloadPdf } from "@/lib/download-pdf";
import { PaginaListaGen } from "@/components/PaginaListaGen";
import { GenericModal } from "@/components/modals/GenericModal";
import { useI18n } from "@/i18n";
import { Plus, Truck } from "lucide-react";
const emptyForm = {
    cmr_number: "",
    shipment: "",
    carrier_party: "",
    sender_party: "",
    consignee_party: "",
    place_of_taking_over: "",
    taking_over_date: "",
    place_of_delivery: "",
    vehicle_registration: "",
    successive_carriers: "",
    package_count: "",
    gross_weight: "",
    volume: "",
    goods_description: "",
    carrier_instructions: "",
    special_agreements: "",
    issue_date: "",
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
        cmr_number: form.cmr_number.trim(),
        shipment: form.shipment || null,
        carrier_party: form.carrier_party || null,
        sender_party: form.sender_party || null,
        consignee_party: form.consignee_party || null,
        place_of_taking_over: form.place_of_taking_over.trim(),
        taking_over_date: form.taking_over_date || null,
        place_of_delivery: form.place_of_delivery.trim(),
        vehicle_registration: form.vehicle_registration.trim(),
        successive_carriers: form.successive_carriers.trim(),
        package_count: num(form.package_count),
        gross_weight: num(form.gross_weight),
        volume: num(form.volume),
        goods_description: form.goods_description.trim(),
        carrier_instructions: form.carrier_instructions.trim(),
        special_agreements: form.special_agreements.trim(),
        issue_date: form.issue_date || null,
        notes: form.notes.trim(),
    };
}
const actionLinkClass = "rounded-md border px-3 py-2 text-sm hover:bg-muted";
export default function RoadConsignmentNotesPage() {
    const { locale } = useI18n();
    const isEs = locale === "es";
    const ui = {
        eyebrow: isEs ? "Documentación" : "Documentation",
        title: isEs ? "Cartas de porte (CMR)" : "Road consignment notes (CMR)",
        description: isEs ? "Cartas de porte por carretera vinculadas a shipments." : "Road consignment notes linked to shipments.",
        total: "CMR",
        newDoc: isEs ? "Nuevo CMR" : "New CMR",
        tableTitle: isEs ? "Directorio de CMR" : "CMR directory",
        tableDescription: isEs ? "Listado de cartas de porte con acciones rápidas." : "Consignment note list with quick actions.",
        number: isEs ? "Número" : "Number",
        shipment: "Shipment",
        vehicle: isEs ? "Vehículo" : "Vehicle",
        delivery: isEs ? "Entrega" : "Delivery",
        edit: isEs ? "Editar" : "Edit",
        detail: isEs ? "Detalle" : "Detail",
        pdf: isEs ? "Descargar PDF" : "Download PDF",
        createTitle: isEs ? "Crear CMR" : "Create CMR",
        editTitle: isEs ? "Editar CMR" : "Edit CMR",
        cancelEdit: isEs ? "Cancelar edición" : "Cancel edit",
        save: isEs ? "Guardar cambios" : "Save changes",
        noShipment: isEs ? "Sin shipment" : "No shipment",
        optional: isEs ? "(opcional)" : "(optional)",
    };
    const [notes, setNotes] = useState([]);
    const [shipments, setShipments] = useState([]);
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
            const [notesRes, shipmentsRes, partiesRes] = await Promise.all([
                api.get("/road-consignment-notes/", { params }).catch(() => ({ data: [] })),
                api.get("/shipments/", { params: { page_size: 200 } }).catch(() => ({ data: [] })),
                api.get("/parties/", { params: { page_size: 200, summary: 1 } }).catch(() => ({ data: [] })),
            ]);
            setNotes(unwrap(notesRes.data));
            setShipments(unwrap(shipmentsRes.data));
            setParties(unwrap(partiesRes.data));
        }
        catch (e) {
            setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error loading CMRs");
        }
        finally {
            setLoading(false);
        }
    }
    useEffect(() => {
        void load();
    }, []);
    function editNote(note) {
        setViewing(null);
        setFormOpen(true);
        setEditing(note);
        setForm({
            cmr_number: note.cmr_number ?? "",
            shipment: note.shipment ?? "",
            carrier_party: note.carrier_party ?? "",
            sender_party: note.sender_party ?? "",
            consignee_party: note.consignee_party ?? "",
            place_of_taking_over: note.place_of_taking_over ?? "",
            taking_over_date: note.taking_over_date ?? "",
            place_of_delivery: note.place_of_delivery ?? "",
            vehicle_registration: note.vehicle_registration ?? "",
            successive_carriers: note.successive_carriers ?? "",
            package_count: note.package_count?.toString() ?? "",
            gross_weight: note.gross_weight ?? "",
            volume: note.volume ?? "",
            goods_description: note.goods_description ?? "",
            carrier_instructions: note.carrier_instructions ?? "",
            special_agreements: note.special_agreements ?? "",
            issue_date: note.issue_date ?? "",
            notes: note.notes ?? "",
        });
    }
    function resetForm() {
        setEditing(null);
        setForm(emptyForm);
        setFormOpen(false);
    }
    async function saveNote() {
        setError(null);
        if (!form.cmr_number.trim()) {
            setError("CMR number is required");
            return;
        }
        try {
            if (editing) {
                await api.patch(`/road-consignment-notes/${editing.id}/`, payload(form));
            }
            else {
                await api.post("/road-consignment-notes/", payload(form));
            }
            resetForm();
            await load();
        }
        catch (e) {
            setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error saving CMR");
        }
    }
    return (_jsxs(_Fragment, { children: [_jsx(PaginaListaGen, { eyebrow: ui.eyebrow, title: ui.title, icon: _jsx(Truck, {}), description: ui.description, stats: [{ label: ui.total, value: notes.length }], actions: [{ label: ui.newDoc, onClick: () => { resetForm(); setFormOpen(true); }, icon: _jsx(Plus, { className: "h-4 w-4" }) }], searchValue: search, onSearchChange: setSearch, pageSize: 15, onPageSizeChange: () => { }, onReset: () => setSearch(""), tableTitle: ui.tableTitle, tableDescription: ui.tableDescription, totalCount: notes.length, page: 1, totalPages: 1, onPrevPage: () => { }, onNextPage: () => { }, columns: [
                    { key: "cmr_number", label: ui.number, sortable: true },
                    { key: "shipment", label: ui.shipment, sortable: true },
                    { key: "vehicle", label: ui.vehicle, sortable: true },
                    { key: "delivery", label: ui.delivery, sortable: true },
                ], onRowDoubleClick: (index) => { const n = notes[index]; if (n)
                    setViewing(n); }, onRowLongPress: (index) => { const n = notes[index]; if (n)
                    editNote(n); }, children: notes.map((note) => (_jsxs("tr", { className: "border-b last:border-0", children: [_jsx("td", { className: "px-4 py-4", children: _jsx("div", { className: "font-medium", children: note.cmr_number }) }), _jsx("td", { className: "px-4 py-4 text-sm text-muted-foreground", children: note.shipment_number || ui.noShipment }), _jsx("td", { className: "px-4 py-4 text-sm text-muted-foreground", children: note.vehicle_registration || "—" }), _jsx("td", { className: "px-4 py-4 text-sm text-muted-foreground", children: note.place_of_delivery || "—" }), _jsx("td", { className: "px-4 py-4", children: _jsxs("div", { className: "flex flex-wrap justify-end gap-2", children: [note.shipment ? _jsx(Link, { className: actionLinkClass, to: `/shipments/${note.shipment}`, children: "Shipment" }) : null, _jsx("button", { className: "px-3 py-2 rounded border text-sm", onClick: () => editNote(note), children: ui.edit }), _jsx("button", { className: "px-3 py-2 rounded border text-sm", onClick: () => setViewing(note), children: ui.detail }), _jsx("button", { className: "px-3 py-2 rounded border text-sm", onClick: () => downloadPdf(`/road-consignment-notes/${note.id}/pdf/`, `CMR-${note.cmr_number}.pdf`), children: ui.pdf })] }) })] }, note.id))) }), _jsx(GenericModal, { open: formOpen, onOpenChange: (open) => { if (!open)
                    resetForm();
                else
                    setFormOpen(true); }, title: editing ? ui.editTitle : ui.createTitle, maxWidth: "sm:max-w-4xl", children: _jsxs("div", { className: "max-h-[75vh] overflow-y-auto space-y-4", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsx("h2", { className: "font-medium", children: editing ? ui.editTitle : ui.createTitle }), editing ? _jsx("button", { className: "text-sm underline", onClick: resetForm, children: ui.cancelEdit }) : null] }), error ? _jsx("div", { className: "rounded border border-destructive/40 bg-destructive/10 p-2 text-sm text-destructive", children: error }) : null, _jsxs("div", { className: "grid grid-cols-1 md:grid-cols-3 gap-3", children: [_jsx("input", { className: "border rounded px-3 py-2", placeholder: "CMR number *", value: form.cmr_number, onChange: (e) => setForm((p) => ({ ...p, cmr_number: e.target.value })) }), _jsxs("select", { className: "border rounded px-3 py-2", value: form.shipment, onChange: (e) => setForm((p) => ({ ...p, shipment: e.target.value })), children: [_jsx("option", { value: "", children: `Shipment ${ui.optional}` }), shipments.map((s) => _jsx("option", { value: s.id, children: s.shipment_number }, s.id))] }), _jsxs("select", { className: "border rounded px-3 py-2", value: form.carrier_party, onChange: (e) => setForm((p) => ({ ...p, carrier_party: e.target.value })), children: [_jsx("option", { value: "", children: `Carrier ${ui.optional}` }), parties.map((p) => _jsx("option", { value: p.id, children: p.name }, p.id))] }), _jsxs("select", { className: "border rounded px-3 py-2", value: form.sender_party, onChange: (e) => setForm((p) => ({ ...p, sender_party: e.target.value })), children: [_jsx("option", { value: "", children: `Sender ${ui.optional}` }), parties.map((p) => _jsx("option", { value: p.id, children: p.name }, p.id))] }), _jsxs("select", { className: "border rounded px-3 py-2", value: form.consignee_party, onChange: (e) => setForm((p) => ({ ...p, consignee_party: e.target.value })), children: [_jsx("option", { value: "", children: `Consignee ${ui.optional}` }), parties.map((p) => _jsx("option", { value: p.id, children: p.name }, p.id))] }), _jsx("input", { className: "border rounded px-3 py-2", placeholder: "Place of taking over", value: form.place_of_taking_over, onChange: (e) => setForm((p) => ({ ...p, place_of_taking_over: e.target.value })) }), _jsx("input", { className: "border rounded px-3 py-2", type: "date", value: form.taking_over_date, onChange: (e) => setForm((p) => ({ ...p, taking_over_date: e.target.value })) }), _jsx("input", { className: "border rounded px-3 py-2", placeholder: "Place of delivery", value: form.place_of_delivery, onChange: (e) => setForm((p) => ({ ...p, place_of_delivery: e.target.value })) }), _jsx("input", { className: "border rounded px-3 py-2", placeholder: "Vehicle registration", value: form.vehicle_registration, onChange: (e) => setForm((p) => ({ ...p, vehicle_registration: e.target.value })) }), _jsx("input", { className: "border rounded px-3 py-2", type: "number", placeholder: "Package count", value: form.package_count, onChange: (e) => setForm((p) => ({ ...p, package_count: e.target.value })) }), _jsx("input", { className: "border rounded px-3 py-2", type: "number", placeholder: "Gross weight (kg)", value: form.gross_weight, onChange: (e) => setForm((p) => ({ ...p, gross_weight: e.target.value })) }), _jsx("input", { className: "border rounded px-3 py-2", type: "number", placeholder: "Volume (m3)", value: form.volume, onChange: (e) => setForm((p) => ({ ...p, volume: e.target.value })) }), _jsx("input", { className: "border rounded px-3 py-2", type: "date", value: form.issue_date, onChange: (e) => setForm((p) => ({ ...p, issue_date: e.target.value })) })] }), _jsx("textarea", { className: "border rounded px-3 py-2 w-full", placeholder: "Successive carriers", value: form.successive_carriers, onChange: (e) => setForm((p) => ({ ...p, successive_carriers: e.target.value })) }), _jsx("textarea", { className: "border rounded px-3 py-2 w-full", placeholder: "Goods description", value: form.goods_description, onChange: (e) => setForm((p) => ({ ...p, goods_description: e.target.value })) }), _jsx("textarea", { className: "border rounded px-3 py-2 w-full", placeholder: "Carrier instructions", value: form.carrier_instructions, onChange: (e) => setForm((p) => ({ ...p, carrier_instructions: e.target.value })) }), _jsx("textarea", { className: "border rounded px-3 py-2 w-full", placeholder: "Special agreements", value: form.special_agreements, onChange: (e) => setForm((p) => ({ ...p, special_agreements: e.target.value })) }), _jsx("textarea", { className: "border rounded px-3 py-2 w-full", placeholder: "Notes", value: form.notes, onChange: (e) => setForm((p) => ({ ...p, notes: e.target.value })) }), _jsx("button", { className: "px-4 py-2 rounded bg-primary text-primary-foreground disabled:opacity-50", onClick: () => void saveNote(), disabled: loading, children: editing ? ui.save : ui.newDoc })] }) }), _jsx(GenericModal, { open: !!viewing, onOpenChange: (open) => !open && setViewing(null), title: ui.detail, maxWidth: "sm:max-w-2xl", children: viewing ? (_jsxs("div", { className: "max-h-[70vh] space-y-4 overflow-y-auto", children: [_jsxs("div", { className: "rounded-lg border bg-card p-4", children: [_jsx("h2", { className: "text-lg font-semibold", children: viewing.cmr_number }), _jsxs("p", { className: "text-sm text-muted-foreground", children: [viewing.place_of_taking_over, " \u2192 ", viewing.place_of_delivery] }), _jsx("p", { className: "text-sm text-muted-foreground", children: viewing.vehicle_registration })] }), _jsxs("div", { className: "flex flex-wrap gap-2", children: [viewing.shipment ? _jsx(Link, { className: actionLinkClass, to: `/shipments/${viewing.shipment}`, children: "Shipment" }) : null, _jsx("button", { className: actionLinkClass, onClick: () => downloadPdf(`/road-consignment-notes/${viewing.id}/pdf/`, `CMR-${viewing.cmr_number}.pdf`), children: ui.pdf })] })] })) : null })] }));
}
