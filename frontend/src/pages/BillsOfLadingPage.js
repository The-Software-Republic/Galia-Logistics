import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api from "@/lib/api";
import { PaginaListaGen } from "@/components/PaginaListaGen";
import { GenericModal } from "@/components/modals/GenericModal";
import { useI18n } from "@/i18n";
import { getBadgeClass } from "@/lib/badge-utils";
import { Plus, ScrollText } from "lucide-react";
const emptyForm = {
    bl_number: "",
    bl_type: "HBL",
    release_status: "draft",
    shipment: "",
    customer_party: "",
    shipper_party: "",
    consignee_party: "",
    notify_party: "",
    containers: [],
    issue_date: "",
    notes: "",
};
function unwrap(data) {
    return Array.isArray(data) ? data : data.results;
}
function billOfLadingPayload(form) {
    return {
        bl_number: form.bl_number.trim(),
        bl_type: form.bl_type,
        release_status: form.release_status,
        shipment: form.shipment || null,
        customer_party: form.customer_party || null,
        shipper_party: form.shipper_party || null,
        consignee_party: form.consignee_party || null,
        notify_party: form.notify_party || null,
        containers: form.containers,
        issue_date: form.issue_date || null,
        notes: form.notes.trim(),
    };
}
const actionLinkClass = "rounded-md border px-3 py-2 text-sm hover:bg-muted";
function billTypeLabel(type, isEs) {
    const labels = isEs
        ? { HBL: "House B/L", MBL: "Master B/L", SWB: "Sea Waybill" }
        : { HBL: "House B/L", MBL: "Master B/L", SWB: "Sea Waybill" };
    return labels[type];
}
function releaseLabel(status, isEs) {
    const labels = isEs
        ? {
            draft: "Borrador",
            original_pending: "Original pendiente",
            original_released: "Original liberado",
            surrendered: "Surrendered",
            telex_released: "Telex liberado",
            sea_waybill: "Sea waybill",
            cancelled: "Cancelado",
        }
        : {
            draft: "Draft",
            original_pending: "Original pending",
            original_released: "Original released",
            surrendered: "Surrendered",
            telex_released: "Telex released",
            sea_waybill: "Sea waybill",
            cancelled: "Cancelled",
        };
    return labels[status];
}
function renderReleaseBadge(status, isEs) {
    return (_jsx("span", { className: `rounded-full px-2.5 py-0.5 text-xs font-medium ${getBadgeClass(status, "status")}`, children: releaseLabel(status, isEs) }));
}
export default function BillsOfLadingPage() {
    const { locale } = useI18n();
    const ui = {
        eyebrow: isEs ? "Operaciones" : "Operations",
        title: "Bills of Lading",
        description: isEs ? "Documentos de transporte vinculados a shipments, containers y parties." : "Transport documents linked to shipments, containers and parties.",
        bills: isEs ? "BL" : "Bills",
        released: isEs ? "Liberados" : "Released",
        linkedContainers: isEs ? "Contenedores vinculados" : "Linked containers",
        visible: isEs ? "Visibles" : "Visible",
        newBill: isEs ? "Nuevo BL" : "New bill of lading",
        tableTitle: isEs ? "Directorio de BL" : "Bill directory",
        tableDescription: isEs ? "Listado de bills of lading con acciones rápidas." : "Bill of lading list with quick actions.",
        bl: "B/L",
        type: isEs ? "Tipo" : "Type",
        shipment: "Shipment",
        status: isEs ? "Estado" : "Status",
        viewFile: isEs ? "Ver archivo" : "View file",
        viewShipment: isEs ? "Ver shipment" : "View shipment",
        edit: catalog.actions.edit,
        detail: isEs ? "Detalle" : "Detail",
        createTitle: isEs ? "Crear BL" : "Create bill of lading",
        editTitle: isEs ? "Editar BL" : "Edit bill of lading",
        cancelEdit: isEs ? "Cancelar edición" : "Cancel edit",
        blNumber: isEs ? "Número BL *" : "BL number *",
        shipmentOptional: isEs ? "Shipment opcional" : "Shipment optional",
        customerOptional: isEs ? "Customer opcional" : "Customer optional",
        shipperOptional: isEs ? "Shipper opcional" : "Shipper optional",
        consigneeOptional: isEs ? "Consignee opcional" : "Consignee optional",
        notifyOptional: isEs ? "Notify party opcional" : "Notify party optional",
        documentNotes: isEs ? "Notas del documento" : "Document notes",
        saveChanges: catalog.actions.save,
        createBill: isEs ? "Crear BL" : "Create bill of lading",
        viewBill: isEs ? "Ver BL" : "View bill of lading",
        noShipment: isEs ? "Sin shipment" : "No shipment",
        noRoute: "Sin ruta",
        party: "Party",
        container: "Container",
    };
    const [bills, setBills] = useState([]);
    const [shipments, setShipments] = useState([]);
    const [containers, setContainers] = useState([]);
    const [parties, setParties] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [editing, setEditing] = useState(null);
    const [viewing, setViewing] = useState(null);
    const [formOpen, setFormOpen] = useState(false);
    const [form, setForm] = useState(emptyForm);
    const releasedCount = useMemo(() => bills.filter((bill) => ["original_released", "surrendered", "telex_released", "sea_waybill"].includes(bill.release_status)).length, [bills]);
    async function load() {
        setLoading(true);
        setError(null);
        try {
            const params = search.trim() ? { search: search.trim(), page_size: 10000 } : { page_size: 10000 };
            const [billsRes, shipmentsRes, containersRes, partiesRes] = await Promise.all([
                api.get("/bills-of-lading/", { params }).catch(() => ({ data: [] })), api.get("/shipments/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] })), api.get("/containers/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] })), api.get("/parties/", { params: { page_size: 1000000, summary: 1 } }).catch(() => ({ data: [] })),
            ]);
            setBills(unwrap(billsRes.data));
            setShipments(unwrap(shipmentsRes.data));
            setContainers(unwrap(containersRes.data));
            setParties(unwrap(partiesRes.data));
        }
        catch (e) {
            setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error loading bills of lading");
        }
        finally {
            setLoading(false);
        }
    }
    useEffect(() => {
        void load();
    }, []);
    function editBill(bill) {
        setViewing(null);
        setFormOpen(true);
        setEditing(bill);
        setForm({
            bl_number: bill.bl_number ?? "",
            bl_type: bill.bl_type ?? "HBL",
            release_status: bill.release_status ?? "draft",
            shipment: bill.shipment ?? "",
            customer_party: bill.customer_party ?? "",
            shipper_party: bill.shipper_party ?? "",
            consignee_party: bill.consignee_party ?? "",
            notify_party: bill.notify_party ?? "",
            containers: bill.containers ?? [],
            issue_date: bill.issue_date ?? "",
            notes: bill.notes ?? "",
        });
    }
    function resetForm() {
        setEditing(null);
        setForm(emptyForm);
        setFormOpen(false);
    }
    async function saveBill() {
        setError(null);
        if (!form.bl_number.trim()) {
            setError("BL number is required");
            return;
        }
        try {
            if (editing) {
                await api.patch(`/bills-of-lading/${editing.id}/`, billOfLadingPayload(form));
            }
            else {
                await api.post("/bills-of-lading/", billOfLadingPayload(form));
            }
            resetForm();
            await load();
        }
        catch (e) {
            setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error saving bill of lading");
        }
    }
    return (_jsxs(_Fragment, { children: [_jsx(PaginaListaGen, { eyebrow: ui.eyebrow, title: ui.title, icon: _jsx(ScrollText, {}), description: ui.description, stats: [
                    { label: ui.bills, value: bills.length },
                    { label: ui.released, value: releasedCount },
                    { label: ui.linkedContainers, value: bills.reduce((total, bill) => total + bill.containers.length, 0) },
                    { label: ui.visible, value: bills.length },
                ], actions: [{ label: ui.newBill, onClick: () => { resetForm(); setFormOpen(true); }, icon: _jsx(Plus, { className: "h-4 w-4" }) }], searchValue: search, onSearchChange: setSearch, pageSize: 15, onPageSizeChange: () => { }, onReset: () => setSearch(""), tableTitle: ui.tableTitle, tableDescription: ui.tableDescription, totalCount: bills.length, page: 1, totalPages: 1, onPrevPage: () => { }, onNextPage: () => { }, columns: [
                    { key: "bl_number", label: ui.bl, sortable: true },
                    { key: "type", label: ui.type, sortable: true },
                    { key: "shipment", label: ui.shipment, sortable: true },
                    { key: "status", label: ui.status, sortable: true },
                ], onRowDoubleClick: (index) => {
                    const bill = bills[index];
                    if (bill)
                        setViewing(bill);
                }, onRowLongPress: (index) => {
                    const bill = bills[index];
                    if (bill)
                        editBill(bill);
                }, children: bills.map((bill) => (_jsxs("tr", { className: "border-b last:border-0", children: [_jsxs("td", { className: "px-4 py-4", children: [_jsx("div", { className: "font-medium", children: bill.bl_number }), _jsx("div", { className: "text-xs text-muted-foreground", children: releaseLabel(bill.release_status, isEs) })] }), _jsx("td", { className: "px-4 py-4 text-sm text-muted-foreground", children: billTypeLabel(bill.bl_type, isEs) }), _jsx("td", { className: "px-4 py-4 text-sm text-muted-foreground", children: bill.shipment_number || ui.noShipment }), _jsx("td", { className: "px-4 py-4 text-sm", children: renderReleaseBadge(bill.release_status, isEs) }), _jsx("td", { className: "px-4 py-4", children: _jsxs("div", { className: "flex flex-wrap justify-end gap-2", children: [_jsx(Link, { className: actionLinkClass, to: `/bills-of-lading/${bill.id}`, children: ui.viewFile }), bill.shipment ? _jsx(Link, { className: actionLinkClass, to: `/shipments/${bill.shipment}`, children: ui.viewShipment }) : null, _jsx("button", { className: "px-3 py-2 rounded border text-sm", onClick: () => editBill(bill), children: ui.edit }), _jsx("button", { className: "px-3 py-2 rounded border text-sm", onClick: () => setViewing(bill), children: ui.detail })] }) })] }, bill.id))) }), _jsx(GenericModal, { open: formOpen, onOpenChange: (open) => { if (!open)
                    resetForm();
                else
                    setFormOpen(true); }, title: editing ? ui.editTitle : ui.createTitle, maxWidth: "sm:max-w-3xl", children: _jsxs("div", { className: "max-h-[75vh] overflow-y-auto space-y-4", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsx("h2", { className: "font-medium", children: editing ? ui.editTitle : ui.createTitle }), editing ? (_jsx("button", { className: "text-sm underline", onClick: resetForm, children: ui.cancelEdit })) : null] }), _jsxs("div", { className: "grid grid-cols-1 md:grid-cols-3 gap-3", children: [_jsx("input", { className: "border rounded px-3 py-2", placeholder: ui.blNumber, value: form.bl_number, onChange: (event) => setForm((prev) => ({ ...prev, bl_number: event.target.value })) }), _jsx("select", { className: "border rounded px-3 py-2", value: form.bl_type, onChange: (event) => setForm((prev) => ({ ...prev, bl_type: event.target.value })), children: Object.entries({ HBL: billTypeLabel("HBL", isEs), MBL: billTypeLabel("MBL", isEs), SWB: billTypeLabel("SWB", isEs) }).map(([value, label]) => (_jsx("option", { value: value, children: label }, value))) }), _jsx("select", { className: "border rounded px-3 py-2", value: form.release_status, onChange: (event) => setForm((prev) => ({ ...prev, release_status: event.target.value })), children: Object.entries({
                                        draft: releaseLabel("draft", isEs),
                                        original_pending: releaseLabel("original_pending", isEs),
                                        original_released: releaseLabel("original_released", isEs),
                                        surrendered: releaseLabel("surrendered", isEs),
                                        telex_released: releaseLabel("telex_released", isEs),
                                        sea_waybill: releaseLabel("sea_waybill", isEs),
                                        cancelled: releaseLabel("cancelled", isEs),
                                    }).map(([value, label]) => (_jsx("option", { value: value, children: label }, value))) }), _jsxs("select", { className: "border rounded px-3 py-2", value: form.shipment, onChange: (event) => setForm((prev) => ({ ...prev, shipment: event.target.value })), children: [_jsx("option", { value: "", children: ui.shipmentOptional }), shipments.map((shipment) => (_jsx("option", { value: shipment.id, children: shipment.shipment_number }, shipment.id)))] }), _jsxs("select", { className: "border rounded px-3 py-2", value: form.customer_party, onChange: (event) => setForm((prev) => ({ ...prev, customer_party: event.target.value })), children: [_jsx("option", { value: "", children: ui.customerOptional }), parties.map((party) => (_jsx("option", { value: party.id, children: party.name }, party.id)))] }), _jsxs("select", { className: "border rounded px-3 py-2", value: form.shipper_party, onChange: (event) => setForm((prev) => ({ ...prev, shipper_party: event.target.value })), children: [_jsx("option", { value: "", children: ui.shipperOptional }), parties.map((party) => (_jsx("option", { value: party.id, children: party.name }, party.id)))] }), _jsxs("select", { className: "border rounded px-3 py-2", value: form.consignee_party, onChange: (event) => setForm((prev) => ({ ...prev, consignee_party: event.target.value })), children: [_jsx("option", { value: "", children: ui.consigneeOptional }), parties.map((party) => (_jsx("option", { value: party.id, children: party.name }, party.id)))] }), _jsxs("select", { className: "border rounded px-3 py-2", value: form.notify_party, onChange: (event) => setForm((prev) => ({ ...prev, notify_party: event.target.value })), children: [_jsx("option", { value: "", children: ui.notifyOptional }), parties.map((party) => (_jsx("option", { value: party.id, children: party.name }, party.id)))] }), _jsx("input", { className: "border rounded px-3 py-2", type: "date", value: form.issue_date, onChange: (event) => setForm((prev) => ({ ...prev, issue_date: event.target.value })) }), _jsx("select", { className: "border rounded px-3 py-2 md:col-span-3", multiple: true, value: form.containers, onChange: (event) => setForm((prev) => ({ ...prev, containers: Array.from(event.target.selectedOptions, (option) => option.value) })), children: containers.map((container) => (_jsx("option", { value: container.id, children: container.container_number }, container.id))) })] }), _jsx("textarea", { className: "border rounded px-3 py-2 w-full", placeholder: ui.documentNotes, value: form.notes, onChange: (event) => setForm((prev) => ({ ...prev, notes: event.target.value })) }), _jsx("button", { className: "px-4 py-2 rounded bg-primary text-primary-foreground disabled:opacity-50", onClick: () => void saveBill(), disabled: loading, children: editing ? (catalog.actions.save) : ui.createBill })] }) }), _jsx(GenericModal, { open: !!viewing, onOpenChange: (open) => !open && setViewing(null), title: ui.viewBill, maxWidth: "sm:max-w-2xl", children: viewing ? (_jsxs("div", { className: "max-h-[70vh] space-y-4 overflow-y-auto", children: [_jsxs("div", { className: "rounded-lg border bg-card p-4", children: [_jsx("h2", { className: "text-lg font-semibold", children: viewing.bl_number }), _jsxs("p", { className: "text-sm text-muted-foreground", children: [billTypeLabel(viewing.bl_type, isEs), " \u00B7 ", releaseLabel(viewing.release_status, isEs)] })] }), _jsxs("div", { className: "flex flex-wrap gap-2", children: [_jsx(Link, { className: actionLinkClass, to: `/bills-of-lading/${viewing.id}`, children: ui.viewFile }), viewing.shipment ? _jsx(Link, { className: actionLinkClass, to: `/shipments/${viewing.shipment}`, children: ui.viewShipment }) : null, viewing.shipment ? _jsx(Link, { className: actionLinkClass, to: `/shipments/${viewing.shipment}/timeline`, children: "Timeline" }) : null, viewing.customer_party ? _jsx(Link, { className: actionLinkClass, to: `/parties?search=${encodeURIComponent(viewing.customer_party_name || viewing.customer_party)}`, children: ui.party }) : null, viewing.container_numbers?.[0] ? _jsx(Link, { className: actionLinkClass, to: `/containers?search=${encodeURIComponent(viewing.container_numbers[0])}`, children: ui.container }) : null] })] })) : null })] }));
}
