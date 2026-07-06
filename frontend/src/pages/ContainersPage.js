import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api from "@/lib/api";
import { PaginaListaGen } from "@/components/PaginaListaGen";
import { GenericModal } from "@/components/modals/GenericModal";
import { useI18n } from "@/i18n";
import { getBadgeClass } from "@/lib/badge-utils";
import { Plus, Box } from "lucide-react";
const emptyForm = {
    container_number: "",
    container_type: "",
    seal_number: "",
    shipment: "",
    status: "planned",
    notes: "",
};
function unwrap(data) {
    return Array.isArray(data) ? data : data.results;
}
function containerPayload(form) {
    return {
        container_number: form.container_number.trim(),
        container_type: form.container_type.trim(),
        seal_number: form.seal_number.trim(),
        shipment: form.shipment || null,
        status: form.status,
        notes: form.notes.trim(),
    };
}
const actionLinkClass = "rounded-md border px-3 py-2 text-sm hover:bg-muted";
function statusLabel(status, isEs) {
    const labels = isEs
        ? {
            planned: "Planificado",
            empty_released: "Vacío liberado",
            loaded: "Cargado",
            gated_in: "Gate in",
            on_board: "A bordo",
            discharged: "Descargado",
            delivered: "Entregado",
            returned: "Devuelto",
            cancelled: "Cancelado",
        }
        : {
            planned: "Planned",
            empty_released: "Empty released",
            loaded: "Loaded",
            gated_in: "Gated in",
            on_board: "On board",
            discharged: "Discharged",
            delivered: "Delivered",
            returned: "Returned",
            cancelled: "Cancelled",
        };
    return labels[status];
}
function renderStatusBadge(status, isEs) {
    return (_jsx("span", { className: `rounded-full px-2.5 py-0.5 text-xs font-medium ${getBadgeClass(status, "status")}`, children: statusLabel(status, isEs) }));
}
export default function ContainersPage() {
    const { locale } = useI18n();
    const ui = {
        title: "Containers",
        description: isEs ? "Asignación de contenedores y seguimiento de precintos para shipments." : "Container assignment and seal tracking for shipments.",
        containers: isEs ? "Contenedores" : "Containers",
        linkedShipments: isEs ? "Shipments vinculados" : "Linked shipments",
        loadedOrOnboard: isEs ? "Cargados o a bordo" : "Loaded or onboard",
        visible: isEs ? "Visibles" : "Visible",
        newContainer: isEs ? "Nuevo contenedor" : "New container",
        directory: isEs ? "Directorio de containers" : "Container directory",
        directoryDesc: isEs ? "Listado de containers con enlaces a shipments y acciones rápidas." : "Container list with shipment links and quick actions.",
        container: "Container",
        type: isEs ? "Tipo" : "Type",
        seal: isEs ? "Sello" : "Seal",
        status: isEs ? "Estado" : "Status",
        viewFile: isEs ? "Ver expediente" : "View file",
        viewShipment: isEs ? "Ver shipment" : "View shipment",
        viewTimeline: isEs ? "Ver timeline" : "View timeline",
        assignment: isEs ? "Asignación" : "Assignment",
        viewBl: isEs ? "Ver BL" : "View",
        edit: catalog.actions.edit,
        detail: isEs ? "Detalle" : "Detail",
        createTitle: isEs ? "Crear container" : "Create container",
        editTitle: isEs ? "Editar container" : "Edit container",
        cancelEdit: isEs ? "Cancelar edición" : "Cancel edit",
        containerNumber: isEs ? "Número de container *" : "Container number *",
        isoType: isEs ? "Tipo ISO *" : "ISO type *",
        sealNumber: isEs ? "Número de sello" : "Seal number",
        shipmentOptional: isEs ? "Shipment opcional" : "Shipment optional",
        notes: isEs ? "Notas del contenedor" : "Container notes",
        saveChanges: catalog.actions.save,
        createContainer: isEs ? "Crear container" : "Create container",
        viewContainer: isEs ? "Ver container" : "View container",
        noShipmentLinked: "Sin shipment vinculado",
        pending: isEs ? "pendiente" : "pending",
    };
    const [containers, setContainers] = useState([]);
    const [shipments, setShipments] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [editing, setEditing] = useState(null);
    const [viewing, setViewing] = useState(null);
    const [formOpen, setFormOpen] = useState(false);
    const [form, setForm] = useState(emptyForm);
    const linkedCount = useMemo(() => containers.filter((container) => container.shipment).length, [containers]);
    async function load() {
        setLoading(true);
        setError(null);
        try {
            const params = search.trim() ? { search: search.trim(), page_size: 10000 } : { page_size: 10000 };
            const [containersRes, shipmentsRes] = await Promise.all([
                api.get("/containers/", { params }).catch(() => ({ data: [] })), api.get("/shipments/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] })),
            ]);
            setContainers(unwrap(containersRes.data));
            setShipments(unwrap(shipmentsRes.data));
        }
        catch (e) {
            setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error loading containers");
        }
        finally {
            setLoading(false);
        }
    }
    useEffect(() => {
        void load();
    }, []);
    function editContainer(container) {
        setViewing(null);
        setFormOpen(true);
        setEditing(container);
        setForm({
            container_number: container.container_number ?? "",
            container_type: container.container_type ?? "",
            seal_number: container.seal_number ?? "",
            shipment: container.shipment ?? "",
            status: container.status ?? "planned",
            notes: container.notes ?? "",
        });
    }
    function resetForm() {
        setEditing(null);
        setForm(emptyForm);
        setFormOpen(false);
    }
    async function saveContainer() {
        setError(null);
        if (!form.container_number.trim() || !form.container_type.trim()) {
            setError("Container number and type are required");
            return;
        }
        try {
            if (editing) {
                await api.patch(`/containers/${editing.id}/`, containerPayload(form));
            }
            else {
                await api.post("/containers/", containerPayload(form));
            }
            resetForm();
            await load();
        }
        catch (e) {
            setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error saving container");
        }
    }
    return (_jsxs(_Fragment, { children: [_jsx(PaginaListaGen, { eyebrow: "Operations", title: ui.title, icon: _jsx(Box, {}), description: ui.description, stats: [
                    { label: ui.containers, value: containers.length },
                    { label: ui.linkedShipments, value: linkedCount },
                    { label: ui.loadedOrOnboard, value: containers.filter((container) => ["loaded", "on_board"].includes(container.status)).length },
                    { label: ui.visible, value: containers.length },
                ], actions: [{ label: ui.newContainer, onClick: () => { resetForm(); setFormOpen(true); }, icon: _jsx(Plus, { className: "h-4 w-4" }) }], searchValue: search, onSearchChange: setSearch, pageSize: 15, onPageSizeChange: () => { }, onReset: () => setSearch(""), tableTitle: ui.directory, tableDescription: ui.directoryDesc, totalCount: containers.length, page: 1, totalPages: 1, onPrevPage: () => { }, onNextPage: () => { }, columns: [
                    { key: "container_number", label: ui.container, sortable: true },
                    { key: "container_type", label: ui.type, sortable: true },
                    { key: "seal_number", label: ui.seal, sortable: true },
                    { key: "status", label: ui.status, sortable: true },
                ], onRowDoubleClick: (index) => {
                    const container = containers[index];
                    if (container)
                        setViewing(container);
                }, onRowLongPress: (index) => {
                    const container = containers[index];
                    if (container)
                        editContainer(container);
                }, children: containers.map((container) => (_jsxs("tr", { className: "border-b last:border-0", children: [_jsxs("td", { className: "px-4 py-4", children: [_jsx("div", { className: "font-medium", children: container.container_number }), _jsx("div", { className: "text-xs text-muted-foreground", children: container.shipment_number || ui.noShipmentLinked })] }), _jsx("td", { className: "px-4 py-4 text-sm text-muted-foreground", children: container.container_type }), _jsx("td", { className: "px-4 py-4 text-sm text-muted-foreground", children: container.seal_number || ui.pending }), _jsx("td", { className: "px-4 py-4 text-sm", children: renderStatusBadge(container.status, isEs) }), _jsx("td", { className: "px-4 py-4", children: _jsxs("div", { className: "flex gap-2 flex-wrap justify-end", children: [_jsx(Link, { className: actionLinkClass, to: `/containers/${container.id}`, children: ui.viewFile }), container.shipment ? _jsx(Link, { className: actionLinkClass, to: `/shipments/${container.shipment}`, children: ui.viewShipment }) : null, container.shipment ? _jsx(Link, { className: actionLinkClass, to: `/shipments/${container.shipment}/timeline`, children: ui.viewTimeline }) : null, _jsx(Link, { className: actionLinkClass, to: `/shipment-containers?search=${encodeURIComponent(container.container_number)}`, children: ui.assignment }), _jsx(Link, { className: actionLinkClass, to: `/bills-of-lading?search=${encodeURIComponent(container.container_number)}`, children: ui.viewBl }), _jsx("button", { className: "px-3 py-2 rounded border text-sm", onClick: () => editContainer(container), children: ui.edit }), _jsx("button", { className: "px-3 py-2 rounded border text-sm", onClick: () => setViewing(container), children: ui.detail })] }) })] }, container.id))) }), _jsx(GenericModal, { open: formOpen, onOpenChange: (open) => { if (!open)
                    resetForm();
                else
                    setFormOpen(true); }, title: editing ? ui.editTitle : ui.createTitle, maxWidth: "sm:max-w-3xl", children: _jsxs("div", { className: "max-h-[75vh] overflow-y-auto space-y-4", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsx("h2", { className: "font-medium", children: editing ? ui.editTitle : ui.createTitle }), editing ? (_jsx("button", { className: "text-sm underline", onClick: resetForm, children: ui.cancelEdit })) : null] }), _jsxs("div", { className: "grid grid-cols-1 md:grid-cols-3 gap-3", children: [_jsx("input", { className: "border rounded px-3 py-2", placeholder: ui.containerNumber, value: form.container_number, onChange: (event) => setForm((prev) => ({ ...prev, container_number: event.target.value })) }), _jsx("input", { className: "border rounded px-3 py-2", placeholder: ui.isoType, value: form.container_type, onChange: (event) => setForm((prev) => ({ ...prev, container_type: event.target.value })) }), _jsx("input", { className: "border rounded px-3 py-2", placeholder: ui.sealNumber, value: form.seal_number, onChange: (event) => setForm((prev) => ({ ...prev, seal_number: event.target.value })) }), _jsxs("select", { className: "border rounded px-3 py-2", value: form.shipment, onChange: (event) => setForm((prev) => ({ ...prev, shipment: event.target.value })), children: [_jsx("option", { value: "", children: ui.shipmentOptional }), shipments.map((shipment) => (_jsx("option", { value: shipment.id, children: shipment.shipment_number }, shipment.id)))] }), _jsx("select", { className: "border rounded px-3 py-2", value: form.status, onChange: (event) => setForm((prev) => ({ ...prev, status: event.target.value })), children: Object.entries(statusLabelMap(isEs)).map(([value, label]) => (_jsx("option", { value: value, children: label }, value))) })] }), _jsx("textarea", { className: "border rounded px-3 py-2 w-full", placeholder: ui.notes, value: form.notes, onChange: (event) => setForm((prev) => ({ ...prev, notes: event.target.value })) }), _jsx("button", { className: "px-4 py-2 rounded bg-primary text-primary-foreground disabled:opacity-50", onClick: () => void saveContainer(), disabled: loading, children: editing ? (catalog.actions.save) : ui.createContainer })] }) }), _jsx(GenericModal, { open: !!viewing, onOpenChange: (open) => !open && setViewing(null), title: ui.viewContainer, maxWidth: "sm:max-w-2xl", children: viewing ? (_jsxs("div", { className: "max-h-[70vh] space-y-4 overflow-y-auto", children: [_jsxs("div", { className: "rounded-lg border bg-card p-4", children: [_jsx("h2", { className: "text-lg font-semibold", children: viewing.container_number }), _jsxs("p", { className: "text-sm text-muted-foreground", children: [viewing.container_type, " \u00B7 Seal ", viewing.seal_number || ui.pending, " \u00B7 ", statusLabel(viewing.status, isEs)] })] }), _jsxs("div", { className: "flex flex-wrap gap-2", children: [_jsx(Link, { className: actionLinkClass, to: `/containers/${viewing.id}`, children: ui.viewFile }), viewing.shipment ? _jsx(Link, { className: actionLinkClass, to: `/shipments/${viewing.shipment}`, children: ui.viewShipment }) : null, viewing.shipment ? _jsx(Link, { className: actionLinkClass, to: `/shipments/${viewing.shipment}/timeline`, children: ui.viewTimeline }) : null, _jsx(Link, { className: actionLinkClass, to: `/shipment-containers?search=${encodeURIComponent(viewing.container_number)}`, children: ui.assignment }), _jsx(Link, { className: actionLinkClass, to: `/bills-of-lading?search=${encodeURIComponent(viewing.container_number)}`, children: ui.viewBl })] })] })) : null })] }));
}
function statusLabelMap(isEs) {
    return isEs
        ? {
            planned: "Planificado",
            empty_released: "Vacío liberado",
            loaded: "Cargado",
            gated_in: "Gate in",
            on_board: "A bordo",
            discharged: "Descargado",
            delivered: "Entregado",
            returned: "Devuelto",
            cancelled: "Cancelado",
        }
        : {
            planned: "Planned",
            empty_released: "Empty released",
            loaded: "Loaded",
            gated_in: "Gated in",
            on_board: "On board",
            discharged: "Discharged",
            delivered: "Delivered",
            returned: "Returned",
            cancelled: "Cancelled",
        };
}
