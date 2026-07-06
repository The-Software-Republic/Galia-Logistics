import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useMemo, useState } from "react";
import api from "@/lib/api";
import { PaginaListaGen } from "@/components/PaginaListaGen";
import { GenericModal } from "@/components/modals/GenericModal";
import { useI18n } from "@/i18n";
import { Plus, Boxes } from "lucide-react";
const emptyForm = {
    shipment: "",
    container: "",
    role: "main",
    status: "planned",
    gross_weight: "",
    seal_number: "",
    package_count: "",
    notes: "",
};
const roleLabels = {
    main: "Main",
    transshipment: "Transshipment",
    empty_positioning: "Empty positioning",
};
const statusLabels = {
    planned: "Planned",
    assigned: "Assigned",
    loaded: "Loaded",
    gated_in: "Gated in",
    on_board: "On board",
    discharged: "Discharged",
    delivered: "Delivered",
    cancelled: "Cancelled",
};
function unwrap(data) {
    return Array.isArray(data) ? data : data.results;
}
function shipmentContainerPayload(form) {
    return {
        shipment: form.shipment,
        container: form.container,
        role: form.role,
        status: form.status,
        gross_weight: form.gross_weight || null,
        seal_number: form.seal_number.trim(),
        package_count: form.package_count ? Number(form.package_count) : null,
        notes: form.notes.trim(),
    };
}
export default function ShipmentContainersPage() {
    const { locale } = useI18n();
    const ui = {
        title: isEs ? "Contenedores de shipment" : "Shipment containers",
        description: isEs ? "Asignaciones de contenedores y bases de carga para operaciones de shipment." : "Container assignments and load basics for shipment operations.",
        assignments: isEs ? "Asignaciones" : "Assignments",
        loaded: isEs ? "Cargados o a bordo" : "Loaded or onboard",
        packageCount: isEs ? "Cantidad de packages" : "Package count",
        visible: isEs ? "Visibles" : "Visible",
        newAssignment: isEs ? "Nueva asignación" : "New assignment",
        shipment: "Shipment",
        container: isEs ? "Contenedor" : "Container",
        role: isEs ? "Rol" : "Role",
        status: isEs ? "Estado" : "Status",
        createTitle: isEs ? "Crear asignación" : "Create assignment",
        editTitle: isEs ? "Editar asignación" : "Edit assignment",
        cancelEdit: isEs ? "Cancelar edición" : "Cancel edit",
        edit: catalog.actions.edit,
        viewAssignment: isEs ? "Ver asignación" : "View assignment",
        saveChanges: catalog.actions.save,
        shipmentField: "Shipment *",
        containerField: isEs ? "Contenedor *" : "Container *",
        roleField: isEs ? "Rol" : "Role",
        statusField: isEs ? "Estado" : "Status",
        grossWeight: isEs ? "Peso bruto" : "Gross weight",
        sealNumber: isEs ? "Número de sello" : "Seal number",
        packageCountField: isEs ? "Cantidad de packages" : "Package count",
        notes: isEs ? "Notas de la asignación" : "Assignment notes",
    };
    const [assignments, setAssignments] = useState([]);
    const [shipments, setShipments] = useState([]);
    const [containers, setContainers] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [editing, setEditing] = useState(null);
    const [viewing, setViewing] = useState(null);
    const [formOpen, setFormOpen] = useState(false);
    const [form, setForm] = useState(emptyForm);
    const loadedCount = useMemo(() => assignments.filter((assignment) => ["loaded", "on_board"].includes(assignment.status)).length, [assignments]);
    async function load() {
        setLoading(true);
        setError(null);
        try {
            const params = search.trim() ? { search: search.trim(), page_size: 10000 } : { page_size: 10000 };
            const [assignmentsRes, shipmentsRes, containersRes] = await Promise.all([
                api.get("/shipment-containers/", { params }).catch(() => ({ data: [] })), api.get("/shipments/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] })), api.get("/containers/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] })),
            ]);
            setAssignments(unwrap(assignmentsRes.data));
            setShipments(unwrap(shipmentsRes.data));
            setContainers(unwrap(containersRes.data));
        }
        catch (e) {
            setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error loading shipment containers");
        }
        finally {
            setLoading(false);
        }
    }
    useEffect(() => {
        void load();
    }, []);
    function editAssignment(assignment) {
        setViewing(null);
        setFormOpen(true);
        setEditing(assignment);
        setForm({
            shipment: assignment.shipment ?? "",
            container: assignment.container ?? "",
            role: assignment.role ?? "main",
            status: assignment.status ?? "planned",
            gross_weight: assignment.gross_weight ?? "",
            seal_number: assignment.seal_number ?? "",
            package_count: assignment.package_count == null ? "" : String(assignment.package_count),
            notes: assignment.notes ?? "",
        });
    }
    function resetForm() {
        setEditing(null);
        setForm(emptyForm);
        setFormOpen(false);
    }
    async function saveAssignment() {
        setError(null);
        if (!form.shipment || !form.container) {
            setError(isEs ? "Shipment y contenedor son requeridos" : "Shipment and container are required");
            return;
        }
        try {
            if (editing) {
                await api.patch(`/shipment-containers/${editing.id}/`, shipmentContainerPayload(form));
            }
            else {
                await api.post("/shipment-containers/", shipmentContainerPayload(form));
            }
            resetForm();
            await load();
        }
        catch (e) {
            setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error saving shipment container");
        }
    }
    return (_jsxs(_Fragment, { children: [_jsx(PaginaListaGen, { eyebrow: "Operations", title: isEs ? "Shipment containers" : "Shipment containers", icon: _jsx(Boxes, {}), description: isEs ? "Asignaciones de contenedores y bases de carga para operaciones de shipment." : "Container assignments and load basics for shipment operations.", stats: [
                    { label: isEs ? "Asignaciones" : "Assignments", value: assignments.length },
                    { label: isEs ? "Cargados o a bordo" : "Loaded or onboard", value: loadedCount },
                    { label: isEs ? "Cantidad de packages" : "Package count", value: assignments.reduce((total, assignment) => total + (assignment.package_count ?? 0), 0) },
                    { label: isEs ? "Visibles" : "Visible", value: assignments.length },
                ], actions: [
                    { label: isEs ? "Nueva asignación" : "New Assignment", onClick: () => { resetForm(); setFormOpen(true); }, icon: _jsx(Plus, { className: "h-4 w-4" }) },
                ], searchValue: search, onSearchChange: setSearch, pageSize: 15, onPageSizeChange: () => { }, onReset: () => setSearch(""), tableTitle: isEs ? "Directorio de asignaciones" : "Assignment directory", tableDescription: isEs ? "Asignaciones de contenedores para shipments con acciones rápidas." : "Container assignments for shipments and quick actions.", totalCount: assignments.length, page: 1, totalPages: 1, onPrevPage: () => { }, onNextPage: () => { }, columns: [
                    { key: "shipment", label: "Shipment", sortable: true },
                    { key: "container", label: "Container", sortable: true },
                    { key: "role", label: isEs ? "Rol" : "Role", sortable: true },
                    { key: "status", label: isEs ? "Estado" : "Status", sortable: true },
                ], onRowDoubleClick: (index) => {
                    const assignment = assignments[index];
                    if (assignment)
                        setViewing(assignment);
                }, onRowLongPress: (index) => {
                    const assignment = assignments[index];
                    if (assignment)
                        editAssignment(assignment);
                }, children: assignments.map((assignment) => (_jsxs("tr", { className: "border-b last:border-0", children: [_jsxs("td", { className: "px-4 py-4", children: [_jsx("div", { className: "font-medium", children: assignment.shipment_number || "Shipment" }), _jsxs("div", { className: "text-xs text-muted-foreground", children: [assignment.package_count ?? 0, " packages"] })] }), _jsx("td", { className: "px-4 py-4 text-sm text-muted-foreground", children: assignment.container_number || "Container" }), _jsx("td", { className: "px-4 py-4 text-sm text-muted-foreground", children: roleLabels[assignment.role] }), _jsx("td", { className: "px-4 py-4 text-sm text-muted-foreground", children: statusLabels[assignment.status] }), _jsx("td", { className: "px-4 py-4", children: _jsxs("div", { className: "flex gap-2 flex-wrap justify-end", children: [_jsx("button", { className: "px-3 py-2 rounded border text-sm", onClick: () => editAssignment(assignment), children: isEs ? "Editar" : "Edit" }), _jsx("button", { className: "px-3 py-2 rounded border text-sm", onClick: () => setViewing(assignment), children: isEs ? "Detalle" : "Detail" })] }) })] }, assignment.id))) }), _jsx(GenericModal, { open: formOpen, onOpenChange: (open) => { if (!open)
                    resetForm();
                else
                    setFormOpen(true); }, title: editing ? ui.editTitle : ui.createTitle, maxWidth: "sm:max-w-3xl", children: _jsxs("div", { className: "max-h-[75vh] overflow-y-auto space-y-4", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsx("h2", { className: "font-medium", children: editing ? ui.editTitle : ui.createTitle }), editing ? _jsx("button", { className: "text-sm underline", onClick: resetForm, children: ui.cancelEdit }) : null] }), _jsxs("div", { className: "grid grid-cols-1 md:grid-cols-3 gap-3", children: [_jsxs("select", { className: "border rounded px-3 py-2", value: form.shipment, onChange: (event) => setForm((prev) => ({ ...prev, shipment: event.target.value })), children: [_jsx("option", { value: "", children: ui.shipmentField }), shipments.map((shipment) => (_jsx("option", { value: shipment.id, children: shipment.shipment_number }, shipment.id)))] }), _jsxs("select", { className: "border rounded px-3 py-2", value: form.container, onChange: (event) => setForm((prev) => ({ ...prev, container: event.target.value })), children: [_jsx("option", { value: "", children: ui.containerField }), containers.map((container) => (_jsxs("option", { value: container.id, children: [container.container_number, " \u00B7 ", container.container_type] }, container.id)))] }), _jsx("select", { className: "border rounded px-3 py-2", value: form.role, onChange: (event) => setForm((prev) => ({ ...prev, role: event.target.value })), children: Object.entries(roleLabels).map(([value, label]) => (_jsx("option", { value: value, children: label }, value))) }), _jsx("select", { className: "border rounded px-3 py-2", value: form.status, onChange: (event) => setForm((prev) => ({ ...prev, status: event.target.value })), children: Object.entries(statusLabels).map(([value, label]) => (_jsx("option", { value: value, children: label }, value))) }), _jsx("input", { className: "border rounded px-3 py-2", type: "number", step: "0.001", min: "0", placeholder: ui.grossWeight, value: form.gross_weight, onChange: (event) => setForm((prev) => ({ ...prev, gross_weight: event.target.value })) }), _jsx("input", { className: "border rounded px-3 py-2", placeholder: ui.sealNumber, value: form.seal_number, onChange: (event) => setForm((prev) => ({ ...prev, seal_number: event.target.value })) }), _jsx("input", { className: "border rounded px-3 py-2", type: "number", min: "0", placeholder: ui.packageCountField, value: form.package_count, onChange: (event) => setForm((prev) => ({ ...prev, package_count: event.target.value })) })] }), _jsx("textarea", { className: "border rounded px-3 py-2 w-full", placeholder: ui.notes, value: form.notes, onChange: (event) => setForm((prev) => ({ ...prev, notes: event.target.value })) }), _jsx("button", { className: "px-4 py-2 rounded bg-primary text-primary-foreground disabled:opacity-50", onClick: () => void saveAssignment(), disabled: loading, children: editing ? ui.saveChanges : ui.createTitle }), error ? _jsx("p", { className: "text-sm text-destructive", children: error }) : null] }) }), _jsx(GenericModal, { open: !!viewing, onOpenChange: (open) => !open && setViewing(null), title: ui.viewAssignment, maxWidth: "sm:max-w-2xl", children: viewing ? (_jsxs("div", { className: "max-h-[70vh] space-y-4 overflow-y-auto", children: [_jsxs("div", { className: "rounded-lg border bg-card p-4", children: [_jsx("h2", { className: "text-lg font-semibold", children: viewing.shipment_number || ui.shipment }), _jsxs("p", { className: "text-sm text-muted-foreground", children: [viewing.container_number || ui.container, " \u00B7 ", statusLabels[viewing.status]] })] }), _jsxs("div", { className: "grid grid-cols-2 gap-4 text-sm", children: [_jsxs("div", { children: [_jsx("div", { className: "font-medium text-muted-foreground", children: ui.role }), _jsx("div", { children: roleLabels[viewing.role] })] }), _jsxs("div", { children: [_jsx("div", { className: "font-medium text-muted-foreground", children: ui.status }), _jsx("div", { children: statusLabels[viewing.status] })] }), _jsxs("div", { children: [_jsx("div", { className: "font-medium text-muted-foreground", children: ui.packageCount }), _jsx("div", { children: viewing.package_count ?? 0 })] }), _jsxs("div", { children: [_jsx("div", { className: "font-medium text-muted-foreground", children: ui.sealNumber }), _jsx("div", { children: viewing.seal_number || "—" })] }), _jsxs("div", { children: [_jsx("div", { className: "font-medium text-muted-foreground", children: ui.grossWeight }), _jsx("div", { children: viewing.gross_weight || "—" })] })] }), viewing.notes && (_jsxs("div", { children: [_jsx("div", { className: "font-medium text-muted-foreground", children: ui.notes }), _jsx("div", { className: "text-sm whitespace-pre-wrap", children: viewing.notes })] }))] })) : null })] }));
}
