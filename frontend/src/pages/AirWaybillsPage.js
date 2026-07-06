import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api from "@/lib/api";
import { downloadPdf } from "@/lib/download-pdf";
import { PaginaListaGen } from "@/components/PaginaListaGen";
import { GenericModal } from "@/components/modals/GenericModal";
import { useI18n } from "@/i18n";
import { Plane, Plus } from "lucide-react";
const emptyForm = {
    awb_number: "",
    awb_type: "HAWB",
    charges_code: "PP",
    shipment: "",
    issuing_carrier_party: "",
    issuing_agent_party: "",
    shipper_party: "",
    consignee_party: "",
    notify_party: "",
    airport_of_departure: "",
    airport_of_destination: "",
    flight_number: "",
    flight_date: "",
    pieces: "",
    gross_weight: "",
    chargeable_weight: "",
    volume: "",
    rate_class: "",
    commodity_description: "",
    declared_value_carriage: "",
    declared_value_customs: "",
    freight_charges: "",
    other_charges: "",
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
        awb_number: form.awb_number.trim(),
        awb_type: form.awb_type,
        charges_code: form.charges_code,
        shipment: form.shipment || null,
        issuing_carrier_party: form.issuing_carrier_party || null,
        issuing_agent_party: form.issuing_agent_party || null,
        shipper_party: form.shipper_party || null,
        consignee_party: form.consignee_party || null,
        notify_party: form.notify_party || null,
        airport_of_departure: form.airport_of_departure || null,
        airport_of_destination: form.airport_of_destination || null,
        flight_number: form.flight_number.trim(),
        flight_date: form.flight_date || null,
        pieces: num(form.pieces),
        gross_weight: num(form.gross_weight),
        chargeable_weight: num(form.chargeable_weight),
        volume: num(form.volume),
        rate_class: form.rate_class.trim(),
        commodity_description: form.commodity_description.trim(),
        declared_value_carriage: num(form.declared_value_carriage),
        declared_value_customs: num(form.declared_value_customs),
        freight_charges: num(form.freight_charges),
        other_charges: num(form.other_charges),
        issue_date: form.issue_date || null,
        notes: form.notes.trim(),
    };
}
const actionLinkClass = "rounded-md border px-3 py-2 text-sm hover:bg-muted";
export default function AirWaybillsPage() {
    const { locale } = useI18n();
    const isEs = locale === "es";
    const ui = {
        eyebrow: isEs ? "Documentación" : "Documentation",
        title: "Air Waybills (AWB)",
        description: isEs ? "Cartas de porte aéreo (MAWB/HAWB) vinculadas a shipments." : "Air waybills (MAWB/HAWB) linked to shipments.",
        total: isEs ? "AWB" : "AWB",
        mawb: "MAWB",
        hawb: "HAWB",
        newAwb: isEs ? "Nuevo AWB" : "New AWB",
        tableTitle: isEs ? "Directorio de AWB" : "AWB directory",
        tableDescription: isEs ? "Listado de air waybills con acciones rápidas." : "Air waybill list with quick actions.",
        number: isEs ? "Número" : "Number",
        type: isEs ? "Tipo" : "Type",
        shipment: "Shipment",
        flight: isEs ? "Vuelo" : "Flight",
        edit: isEs ? "Editar" : "Edit",
        detail: isEs ? "Detalle" : "Detail",
        pdf: isEs ? "Descargar PDF" : "Download PDF",
        createTitle: isEs ? "Crear AWB" : "Create AWB",
        editTitle: isEs ? "Editar AWB" : "Edit AWB",
        cancelEdit: isEs ? "Cancelar edición" : "Cancel edit",
        save: isEs ? "Guardar cambios" : "Save changes",
        noShipment: isEs ? "Sin shipment" : "No shipment",
        optional: isEs ? "(opcional)" : "(optional)",
    };
    const [awbs, setAwbs] = useState([]);
    const [shipments, setShipments] = useState([]);
    const [locations, setLocations] = useState([]);
    const [parties, setParties] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [editing, setEditing] = useState(null);
    const [viewing, setViewing] = useState(null);
    const [formOpen, setFormOpen] = useState(false);
    const [form, setForm] = useState(emptyForm);
    const mawbCount = useMemo(() => awbs.filter((a) => a.awb_type === "MAWB").length, [awbs]);
    async function load() {
        setLoading(true);
        setError(null);
        try {
            const params = search.trim() ? { search: search.trim(), page_size: 100 } : { page_size: 100 };
            const [awbRes, shipmentsRes, locationsRes, partiesRes] = await Promise.all([
                api.get("/air-waybills/", { params }).catch(() => ({ data: [] })),
                api.get("/shipments/", { params: { page_size: 200 } }).catch(() => ({ data: [] })),
                api.get("/locations/", { params: { page_size: 300 } }).catch(() => ({ data: [] })),
                api.get("/parties/", { params: { page_size: 200, summary: 1 } }).catch(() => ({ data: [] })),
            ]);
            setAwbs(unwrap(awbRes.data));
            setShipments(unwrap(shipmentsRes.data));
            setLocations(unwrap(locationsRes.data));
            setParties(unwrap(partiesRes.data));
        }
        catch (e) {
            setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error loading AWBs");
        }
        finally {
            setLoading(false);
        }
    }
    useEffect(() => {
        void load();
    }, []);
    function editAwb(awb) {
        setViewing(null);
        setFormOpen(true);
        setEditing(awb);
        setForm({
            awb_number: awb.awb_number ?? "",
            awb_type: awb.awb_type ?? "HAWB",
            charges_code: awb.charges_code ?? "PP",
            shipment: awb.shipment ?? "",
            issuing_carrier_party: awb.issuing_carrier_party ?? "",
            issuing_agent_party: awb.issuing_agent_party ?? "",
            shipper_party: awb.shipper_party ?? "",
            consignee_party: awb.consignee_party ?? "",
            notify_party: awb.notify_party ?? "",
            airport_of_departure: awb.airport_of_departure ?? "",
            airport_of_destination: awb.airport_of_destination ?? "",
            flight_number: awb.flight_number ?? "",
            flight_date: awb.flight_date ?? "",
            pieces: awb.pieces?.toString() ?? "",
            gross_weight: awb.gross_weight ?? "",
            chargeable_weight: awb.chargeable_weight ?? "",
            volume: awb.volume ?? "",
            rate_class: awb.rate_class ?? "",
            commodity_description: awb.commodity_description ?? "",
            declared_value_carriage: awb.declared_value_carriage ?? "",
            declared_value_customs: awb.declared_value_customs ?? "",
            freight_charges: awb.freight_charges ?? "",
            other_charges: awb.other_charges ?? "",
            issue_date: awb.issue_date ?? "",
            notes: awb.notes ?? "",
        });
    }
    function resetForm() {
        setEditing(null);
        setForm(emptyForm);
        setFormOpen(false);
    }
    async function saveAwb() {
        setError(null);
        if (!form.awb_number.trim()) {
            setError("AWB number is required");
            return;
        }
        try {
            if (editing) {
                await api.patch(`/air-waybills/${editing.id}/`, payload(form));
            }
            else {
                await api.post("/air-waybills/", payload(form));
            }
            resetForm();
            await load();
        }
        catch (e) {
            setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error saving AWB");
        }
    }
    return (_jsxs(_Fragment, { children: [_jsx(PaginaListaGen, { eyebrow: ui.eyebrow, title: ui.title, icon: _jsx(Plane, {}), description: ui.description, stats: [
                    { label: ui.total, value: awbs.length },
                    { label: ui.mawb, value: mawbCount },
                    { label: ui.hawb, value: awbs.length - mawbCount },
                ], actions: [{ label: ui.newAwb, onClick: () => { resetForm(); setFormOpen(true); }, icon: _jsx(Plus, { className: "h-4 w-4" }) }], searchValue: search, onSearchChange: setSearch, pageSize: 15, onPageSizeChange: () => { }, onReset: () => setSearch(""), tableTitle: ui.tableTitle, tableDescription: ui.tableDescription, totalCount: awbs.length, page: 1, totalPages: 1, onPrevPage: () => { }, onNextPage: () => { }, columns: [
                    { key: "awb_number", label: ui.number, sortable: true },
                    { key: "type", label: ui.type, sortable: true },
                    { key: "shipment", label: ui.shipment, sortable: true },
                    { key: "flight", label: ui.flight, sortable: true },
                ], onRowDoubleClick: (index) => { const awb = awbs[index]; if (awb)
                    setViewing(awb); }, onRowLongPress: (index) => { const awb = awbs[index]; if (awb)
                    editAwb(awb); }, children: awbs.map((awb) => (_jsxs("tr", { className: "border-b last:border-0", children: [_jsx("td", { className: "px-4 py-4", children: _jsx("div", { className: "font-medium", children: awb.awb_number }) }), _jsx("td", { className: "px-4 py-4 text-sm text-muted-foreground", children: awb.awb_type }), _jsx("td", { className: "px-4 py-4 text-sm text-muted-foreground", children: awb.shipment_number || ui.noShipment }), _jsx("td", { className: "px-4 py-4 text-sm text-muted-foreground", children: awb.flight_number || "—" }), _jsx("td", { className: "px-4 py-4", children: _jsxs("div", { className: "flex flex-wrap justify-end gap-2", children: [awb.shipment ? _jsx(Link, { className: actionLinkClass, to: `/shipments/${awb.shipment}`, children: "Shipment" }) : null, _jsx("button", { className: "px-3 py-2 rounded border text-sm", onClick: () => editAwb(awb), children: ui.edit }), _jsx("button", { className: "px-3 py-2 rounded border text-sm", onClick: () => setViewing(awb), children: ui.detail }), _jsx("button", { className: "px-3 py-2 rounded border text-sm", onClick: () => downloadPdf(`/air-waybills/${awb.id}/pdf/`, `AWB-${awb.awb_number}.pdf`), children: ui.pdf })] }) })] }, awb.id))) }), _jsx(GenericModal, { open: formOpen, onOpenChange: (open) => { if (!open)
                    resetForm();
                else
                    setFormOpen(true); }, title: editing ? ui.editTitle : ui.createTitle, maxWidth: "sm:max-w-4xl", children: _jsxs("div", { className: "max-h-[75vh] overflow-y-auto space-y-4", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsx("h2", { className: "font-medium", children: editing ? ui.editTitle : ui.createTitle }), editing ? _jsx("button", { className: "text-sm underline", onClick: resetForm, children: ui.cancelEdit }) : null] }), error ? _jsx("div", { className: "rounded border border-destructive/40 bg-destructive/10 p-2 text-sm text-destructive", children: error }) : null, _jsxs("div", { className: "grid grid-cols-1 md:grid-cols-3 gap-3", children: [_jsx("input", { className: "border rounded px-3 py-2", placeholder: "AWB number *", value: form.awb_number, onChange: (e) => setForm((p) => ({ ...p, awb_number: e.target.value })) }), _jsxs("select", { className: "border rounded px-3 py-2", value: form.awb_type, onChange: (e) => setForm((p) => ({ ...p, awb_type: e.target.value })), children: [_jsx("option", { value: "HAWB", children: "House Air Waybill" }), _jsx("option", { value: "MAWB", children: "Master Air Waybill" })] }), _jsxs("select", { className: "border rounded px-3 py-2", value: form.charges_code, onChange: (e) => setForm((p) => ({ ...p, charges_code: e.target.value })), children: [_jsx("option", { value: "PP", children: "Prepaid" }), _jsx("option", { value: "CC", children: "Collect" })] }), _jsxs("select", { className: "border rounded px-3 py-2", value: form.shipment, onChange: (e) => setForm((p) => ({ ...p, shipment: e.target.value })), children: [_jsx("option", { value: "", children: `Shipment ${ui.optional}` }), shipments.map((s) => _jsx("option", { value: s.id, children: s.shipment_number }, s.id))] }), _jsxs("select", { className: "border rounded px-3 py-2", value: form.issuing_carrier_party, onChange: (e) => setForm((p) => ({ ...p, issuing_carrier_party: e.target.value })), children: [_jsx("option", { value: "", children: `Issuing carrier ${ui.optional}` }), parties.map((p) => _jsx("option", { value: p.id, children: p.name }, p.id))] }), _jsxs("select", { className: "border rounded px-3 py-2", value: form.issuing_agent_party, onChange: (e) => setForm((p) => ({ ...p, issuing_agent_party: e.target.value })), children: [_jsx("option", { value: "", children: `Issuing agent ${ui.optional}` }), parties.map((p) => _jsx("option", { value: p.id, children: p.name }, p.id))] }), _jsxs("select", { className: "border rounded px-3 py-2", value: form.shipper_party, onChange: (e) => setForm((p) => ({ ...p, shipper_party: e.target.value })), children: [_jsx("option", { value: "", children: `Shipper ${ui.optional}` }), parties.map((p) => _jsx("option", { value: p.id, children: p.name }, p.id))] }), _jsxs("select", { className: "border rounded px-3 py-2", value: form.consignee_party, onChange: (e) => setForm((p) => ({ ...p, consignee_party: e.target.value })), children: [_jsx("option", { value: "", children: `Consignee ${ui.optional}` }), parties.map((p) => _jsx("option", { value: p.id, children: p.name }, p.id))] }), _jsxs("select", { className: "border rounded px-3 py-2", value: form.notify_party, onChange: (e) => setForm((p) => ({ ...p, notify_party: e.target.value })), children: [_jsx("option", { value: "", children: `Notify party ${ui.optional}` }), parties.map((p) => _jsx("option", { value: p.id, children: p.name }, p.id))] }), _jsxs("select", { className: "border rounded px-3 py-2", value: form.airport_of_departure, onChange: (e) => setForm((p) => ({ ...p, airport_of_departure: e.target.value })), children: [_jsx("option", { value: "", children: `Airport of departure ${ui.optional}` }), locations.map((l) => _jsx("option", { value: l.id, children: l.name }, l.id))] }), _jsxs("select", { className: "border rounded px-3 py-2", value: form.airport_of_destination, onChange: (e) => setForm((p) => ({ ...p, airport_of_destination: e.target.value })), children: [_jsx("option", { value: "", children: `Airport of destination ${ui.optional}` }), locations.map((l) => _jsx("option", { value: l.id, children: l.name }, l.id))] }), _jsx("input", { className: "border rounded px-3 py-2", placeholder: "Flight number", value: form.flight_number, onChange: (e) => setForm((p) => ({ ...p, flight_number: e.target.value })) }), _jsx("input", { className: "border rounded px-3 py-2", type: "date", value: form.flight_date, onChange: (e) => setForm((p) => ({ ...p, flight_date: e.target.value })) }), _jsx("input", { className: "border rounded px-3 py-2", type: "number", placeholder: "Pieces", value: form.pieces, onChange: (e) => setForm((p) => ({ ...p, pieces: e.target.value })) }), _jsx("input", { className: "border rounded px-3 py-2", type: "number", placeholder: "Gross weight (kg)", value: form.gross_weight, onChange: (e) => setForm((p) => ({ ...p, gross_weight: e.target.value })) }), _jsx("input", { className: "border rounded px-3 py-2", type: "number", placeholder: "Chargeable weight (kg)", value: form.chargeable_weight, onChange: (e) => setForm((p) => ({ ...p, chargeable_weight: e.target.value })) }), _jsx("input", { className: "border rounded px-3 py-2", type: "number", placeholder: "Volume (m3)", value: form.volume, onChange: (e) => setForm((p) => ({ ...p, volume: e.target.value })) }), _jsx("input", { className: "border rounded px-3 py-2", placeholder: "Rate class", value: form.rate_class, onChange: (e) => setForm((p) => ({ ...p, rate_class: e.target.value })) }), _jsx("input", { className: "border rounded px-3 py-2", type: "number", placeholder: "Declared value (carriage)", value: form.declared_value_carriage, onChange: (e) => setForm((p) => ({ ...p, declared_value_carriage: e.target.value })) }), _jsx("input", { className: "border rounded px-3 py-2", type: "number", placeholder: "Declared value (customs)", value: form.declared_value_customs, onChange: (e) => setForm((p) => ({ ...p, declared_value_customs: e.target.value })) }), _jsx("input", { className: "border rounded px-3 py-2", type: "number", placeholder: "Freight charges", value: form.freight_charges, onChange: (e) => setForm((p) => ({ ...p, freight_charges: e.target.value })) }), _jsx("input", { className: "border rounded px-3 py-2", type: "number", placeholder: "Other charges", value: form.other_charges, onChange: (e) => setForm((p) => ({ ...p, other_charges: e.target.value })) }), _jsx("input", { className: "border rounded px-3 py-2", type: "date", value: form.issue_date, onChange: (e) => setForm((p) => ({ ...p, issue_date: e.target.value })) })] }), _jsx("textarea", { className: "border rounded px-3 py-2 w-full", placeholder: "Commodity description", value: form.commodity_description, onChange: (e) => setForm((p) => ({ ...p, commodity_description: e.target.value })) }), _jsx("textarea", { className: "border rounded px-3 py-2 w-full", placeholder: "Notes", value: form.notes, onChange: (e) => setForm((p) => ({ ...p, notes: e.target.value })) }), _jsx("button", { className: "px-4 py-2 rounded bg-primary text-primary-foreground disabled:opacity-50", onClick: () => void saveAwb(), disabled: loading, children: editing ? ui.save : ui.newAwb })] }) }), _jsx(GenericModal, { open: !!viewing, onOpenChange: (open) => !open && setViewing(null), title: ui.detail, maxWidth: "sm:max-w-2xl", children: viewing ? (_jsxs("div", { className: "max-h-[70vh] space-y-4 overflow-y-auto", children: [_jsxs("div", { className: "rounded-lg border bg-card p-4", children: [_jsx("h2", { className: "text-lg font-semibold", children: viewing.awb_number }), _jsxs("p", { className: "text-sm text-muted-foreground", children: [viewing.awb_type, " \u00B7 ", viewing.charges_code] }), _jsxs("p", { className: "text-sm text-muted-foreground", children: [viewing.flight_number, " ", viewing.flight_date ? `(${viewing.flight_date})` : ""] })] }), _jsxs("div", { className: "flex flex-wrap gap-2", children: [viewing.shipment ? _jsx(Link, { className: actionLinkClass, to: `/shipments/${viewing.shipment}`, children: "Shipment" }) : null, _jsx("button", { className: actionLinkClass, onClick: () => downloadPdf(`/air-waybills/${viewing.id}/pdf/`, `AWB-${viewing.awb_number}.pdf`), children: ui.pdf })] })] })) : null })] }));
}
