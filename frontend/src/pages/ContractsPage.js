import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import api from "@/lib/api";
import { PaginaListaGen } from "@/components/PaginaListaGen";
import { useToast } from "@/components/ui/toast";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, } from "@/components/ui/select";
import { GenericModal } from "@/components/modals/GenericModal";
import { Plus, AlertTriangle, FileSignature } from "lucide-react";
import { usePagination } from "@/hooks/usePagination";
import { useI18n } from "@/i18n/I18nProvider";
// === Config ===
const STATUS_BADGE = {
    DRAFT: "secondary",
    ACTIVE: "success",
    EXPIRED: "danger",
    CANCELLED: "destructive",
    RENEWED: "default",
};
function statusLabel(status, isEs) {
    const labels = {
        DRAFT: ["Borrador", "Draft"],
        ACTIVE: ["Activo", "Active"],
        EXPIRED: ["Expirado", "Expired"],
        CANCELLED: ["Cancelado", "Cancelled"],
        RENEWED: ["Renovado", "Renewed"],
    };
    return isEs ? labels[status][0] : labels[status][1];
}
const ALL_STATUSES = ["DRAFT", "ACTIVE", "EXPIRED", "CANCELLED", "RENEWED"];
const emptyForm = {
    client: "", contract_number: "", title: "", start_date: "", end_date: "",
    value: "", auto_renew: false, conditions: "", status: "DRAFT",
};
function computeDuration(start, end, isEs) {
    const s = new Date(start);
    const e = new Date(end);
    const diffMs = e.getTime() - s.getTime();
    const days = Math.round(diffMs / (1000 * 60 * 60 * 24));
    if (days < 0)
        return isEs ? "Fechas inválidas" : "Invalid dates";
    const months = Math.floor(days / 30);
    const remainDays = days % 30;
    if (months === 0)
        return `${days} ${isEs ? "días" : "days"}`;
    if (remainDays === 0)
        return `${months} ${isEs ? `mes${months > 1 ? "es" : ""}` : `month${months > 1 ? "s" : ""}`}`;
    return `${months} ${isEs ? `mes${months > 1 ? "es" : ""}` : `month${months > 1 ? "s" : ""}`} ${isEs ? "y" : "and"} ${remainDays} ${isEs ? "días" : "days"}`;
}
export default function ContractsPage() {
    const navigate = useNavigate();
    const { locale } = useI18n();
    const isEs = locale === "es";
    const { success, error } = useToast();
    const ui = {
        section: isEs ? "Commercial & Pricing" : "Commercial & Pricing",
        title: isEs ? "Contracts / agreements" : "Contracts / agreements",
        description: isEs ? "Contratos de cliente con control de vigencia, valor y renovación." : "Customer contracts with validity, value and renewal control.",
        active: isEs ? "Activos" : "Active",
        activeValue: isEs ? "Valor activo" : "Active value",
        expiringSoon: isEs ? "Próximos a vencer" : "Expiring soon",
        expired: isEs ? "Expirados" : "Expired",
        newContract: isEs ? "Nuevo contrato" : "New Contract",
        allStatuses: isEs ? "Todos los estados" : "All statuses",
        contractDirectory: isEs ? "Directorio de contratos" : "Contract directory",
        tableDescription: isEs ? "Listado de contratos de cliente con acciones rápidas." : "List of customer contracts with quick actions.",
        contract: isEs ? "Contrato" : "Contract",
        titleCol: isEs ? "Título" : "Title",
        client: isEs ? "Cliente" : "Client",
        value: isEs ? "Valor" : "Value",
        start: isEs ? "Inicio" : "Start",
        end: isEs ? "Fin" : "End",
        renew: isEs ? "Renovar" : "Renew",
        status: isEs ? "Estado" : "Status",
        noContracts: isEs ? "No se encontraron contratos" : "No contracts found",
        view: isEs ? "Ver" : "View",
        edit: isEs ? "Editar" : "Edit",
        delete: isEs ? "Eliminar" : "Delete",
        createTitle: isEs ? "Nuevo contrato" : "New contract",
        editTitle: isEs ? "Editar contrato" : "Editar contrato",
        createDesc: isEs ? "Crea un nuevo contrato para un cliente." : "Crea un nuevo contrato para un cliente.",
        editDesc: isEs ? "Modifica los datos del contrato." : "Editar contrato details.",
        selectClient: isEs ? "Seleccionar cliente" : "Select client",
        contractNumber: isEs ? "Número de contrato" : "Contract number",
        titleField: isEs ? "Título" : "Title",
        startDate: isEs ? "Fecha de inicio" : "Start date",
        endDate: isEs ? "Fecha de fin" : "End date",
        valueField: isEs ? "Valor" : "Value",
        statusField: isEs ? "Estado" : "Status",
        autoRenew: isEs ? "Auto-renovación" : "Auto-renewal",
        conditions: isEs ? "Condiciones" : "Conditions",
        cancel: isEs ? "Cancelar" : "Cancel",
        saving: isEs ? "Guardando..." : "Saving...",
        saveChanges: isEs ? "Guardar cambios" : "Save changes",
        create: isEs ? "Crear" : "Create",
        deleteTitle: isEs ? "Eliminar contrato" : "Eliminar contrato",
        deleteConfirm: isEs ? "Eliminar" : "Delete",
        deleteDesc: isEs ? "Esta acción no se puede deshacer." : "This action cannot be undone.",
        successUpdated: isEs ? "Contrato actualizado correctamente" : "Contract updated successfully",
        successCreated: isEs ? "Contrato creado correctamente" : "Contract created successfully",
        successDeleted: isEs ? "Contrato eliminado correctamente" : "Contract deleted successfully",
        errorSave: isEs ? "Error al guardar el contrato" : "Error saving the contract",
        errorDelete: isEs ? "Error al eliminar el contrato" : "Error deleting the contract",
        searchPlaceholder: isEs ? "Buscar por título o cliente....." : "Search by title or client...",
        endDateValidation: isEs ? "La fecha de fin debe ser posterior a la de inicio" : "End date must be later than start date",
    };
    // Data
    const [data, setData] = useState([]);
    const pagination = usePagination();
    const { count, page, pageSize, setCount, setPage, setPageSize } = pagination;
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    // Filters
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("__all__");
    // Lookups
    const [clients, setClients] = useState([]);
    // Create/Edit dialog
    const [formOpen, setFormOpen] = useState(false);
    const [editingContract, setEditingContract] = useState(null);
    const [form, setForm] = useState(emptyForm);
    const [saving, setSaving] = useState(false);
    // Delete dialog
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deletingContract, setDeletingContract] = useState(null);
    const [deleting, setDeleting] = useState(false);
    // Actions menu
    const [menuId, setMenuId] = useState(null);
    // KPIs
    const [kpis, setKpis] = useState({ active: 0, activeValue: 0, expiringSoon: 0, expired: 0 });
    // === Fetch ===
    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const params = { page, page_size: pageSize };
            if (statusFilter !== "__all__")
                params.status = statusFilter;
            if (search.trim())
                params.search = search.trim();
            const res = await api.get("/contracts/", { params });
            setData(res.data.results);
            setCount(res.data.count);
        }
        catch { /* */ }
        finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [page, pageSize, statusFilter, search]);
    const fetchLookups = useCallback(async () => {
        try {
            const c = await api.get("/clients/", { params: { page_size: 200 } });
            setClients(c.data.results);
        }
        catch { /* */ }
    }, []);
    const fetchKpis = useCallback(async () => {
        try {
            const res = await api.get("/contracts/", { params: { page_size: 1000 } });
            const all = res.data.results;
            const activeContracts = all.filter(c => c.status === "ACTIVE");
            const active = activeContracts.length;
            const activeValue = activeContracts.reduce((s, c) => s + parseFloat(c.value), 0);
            const now = new Date();
            const sixtyDaysLater = new Date();
            sixtyDaysLater.setDate(now.getDate() + 60);
            const expiringSoon = activeContracts.filter(c => {
                const end = new Date(c.end_date);
                return end >= now && end <= sixtyDaysLater;
            }).length;
            const expired = all.filter(c => c.status === "EXPIRED").length;
            setKpis({ active, activeValue, expiringSoon, expired });
        }
        catch { /* */ }
    }, []);
    useEffect(() => { fetchData(); }, [fetchData]);
    useEffect(() => { fetchLookups(); fetchKpis(); }, [fetchLookups, fetchKpis]);
    useEffect(() => { setPage(1); }, [search, statusFilter, pageSize]);
    // === Actions ===
    const contractToForm = (c) => ({
        client: c.client,
        contract_number: c.contract_number,
        title: c.title,
        start_date: c.start_date,
        end_date: c.end_date,
        value: c.value,
        auto_renew: c.auto_renew,
        conditions: c.conditions,
        status: c.status,
    });
    const openCreate = () => { setEditingContract(null); setForm(emptyForm); setFormOpen(true); };
    const openEdit = (c) => {
        setEditingContract(c);
        setForm(contractToForm(c));
        setFormOpen(true);
        setMenuId(null);
    };
    const openDetail = (c) => {
        navigate(`/contracts/${c.id}`);
        setMenuId(null);
    };
    const openDelete = (c) => {
        setDeletingContract(c);
        setDeleteOpen(true);
        setMenuId(null);
    };
    const handleSave = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            const payload = {
                client: form.client, contract_number: form.contract_number, title: form.title,
                start_date: form.start_date, end_date: form.end_date, value: form.value,
                auto_renew: form.auto_renew, conditions: form.conditions, status: form.status,
            };
            if (editingContract) {
                await api.patch(`/contracts/${editingContract.id}/`, payload);
                success(ui.successUpdated);
            }
            else {
                await api.post("/contracts/", payload);
                success(ui.successCreated);
            }
            setFormOpen(false);
            fetchData();
            fetchKpis();
        }
        catch (err) {
            error(err.message || ui.errorSave);
        }
        finally {
            setSaving(false);
        }
    };
    const handleDelete = async () => {
        if (!deletingContract)
            return;
        setDeleting(true);
        try {
            await api.delete(`/contracts/${deletingContract.id}/`);
            setDeleteOpen(false);
            setDeletingContract(null);
            success(ui.successDeleted);
            fetchData();
            fetchKpis();
        }
        catch (err) {
            error(err.message || ui.errorDelete);
        }
        finally {
            setDeleting(false);
        }
    };
    // === Render ===
    const totalPages = Math.max(1, Math.ceil((count || 0) / pageSize));
    return (_jsxs(_Fragment, { children: [_jsx(PaginaListaGen, { eyebrow: ui.section, title: ui.title, icon: _jsx(FileSignature, {}), description: ui.description, stats: [
                    { label: ui.active, value: kpis.active },
                    { label: ui.activeValue, value: formatCurrency(kpis.activeValue) },
                    { label: ui.expiringSoon, value: kpis.expiringSoon },
                    { label: ui.expired, value: kpis.expired },
                ], actions: [
                    { label: ui.newContract, onClick: openCreate, icon: _jsx(Plus, { className: "h-4 w-4" }) },
                ], searchValue: search, onSearchChange: setSearch, searchPlaceholder: ui.searchPlaceholder, filters: [
                    {
                        key: "status",
                        node: (_jsxs(Select, { value: statusFilter, onValueChange: setStatusFilter, children: [_jsx(SelectTrigger, { className: "w-full", children: _jsx(SelectValue, {}) }), _jsxs(SelectContent, { children: [_jsx(SelectItem, { value: "__all__", children: ui.allStatuses }), _jsx(SelectItem, { value: "DRAFT", children: statusLabel("DRAFT", isEs) }), _jsx(SelectItem, { value: "ACTIVE", children: statusLabel("ACTIVE", isEs) }), _jsx(SelectItem, { value: "EXPIRED", children: statusLabel("EXPIRED", isEs) }), _jsx(SelectItem, { value: "CANCELLED", children: statusLabel("CANCELLED", isEs) }), _jsx(SelectItem, { value: "RENEWED", children: statusLabel("RENEWED", isEs) })] })] })),
                    },
                ], pageSize: pageSize, onPageSizeChange: setPageSize, onReset: () => { setSearch(""); setStatusFilter("__all__"); }, tableTitle: ui.contractDirectory, tableDescription: ui.tableDescription, totalCount: count, page: page, totalPages: totalPages, onPrevPage: () => setPage(Math.max(1, page - 1)), onNextPage: () => setPage(Math.min(totalPages, page + 1)), columns: [
                    { key: "contract_number", label: ui.contract, sortable: true },
                    { key: "title", label: ui.titleCol, sortable: true },
                    { key: "client", label: ui.client, sortable: true },
                    { key: "value", label: ui.value, sortable: true },
                    { key: "start_date", label: ui.start, sortable: true },
                    { key: "end_date", label: ui.end, sortable: true },
                    { key: "auto_renew", label: ui.renew, sortable: true },
                    { key: "status", label: ui.status, sortable: true },
                ], onRowLongPress: (index) => {
                    const contract = data[index];
                    if (contract)
                        openEdit(contract);
                }, children: loading ? (Array.from({ length: 5 }).map((_, i) => (_jsx("tr", { className: "border-b last:border-0", children: Array.from({ length: 9 }).map((_, j) => (_jsx("td", { className: "px-4 py-4", children: _jsx("div", { className: "h-4 w-full animate-pulse rounded bg-muted" }) }, j))) }, i)))) : data.length === 0 ? (_jsx("tr", { children: _jsx("td", { colSpan: 9, className: "px-4 py-10 text-center text-muted-foreground", children: ui.noContracts }) })) : (data.map((c) => (_jsxs("tr", { className: "border-b last:border-0 hover:bg-muted/40/70 cursor-pointer", onDoubleClick: () => openDetail(c), children: [_jsx("td", { className: "px-4 py-4 font-medium", children: c.contract_number }), _jsx("td", { className: "px-4 py-4", children: c.title }), _jsx("td", { className: "px-4 py-4", children: c.client_name }), _jsx("td", { className: "px-4 py-4 text-right font-medium", children: formatCurrency(c.value) }), _jsx("td", { className: "px-4 py-4 text-sm text-muted-foreground", children: formatDate(c.start_date) }), _jsx("td", { className: "px-4 py-4 text-sm text-muted-foreground", children: formatDate(c.end_date) }), _jsx("td", { className: "px-4 py-4", children: _jsx(Badge, { variant: c.auto_renew ? "success" : "secondary", children: c.auto_renew ? "Yes" : "No" }) }), _jsx("td", { className: "px-4 py-4", children: _jsx(Badge, { variant: STATUS_BADGE[c.status], children: statusLabel(c.status, isEs) }) }), _jsx("td", { className: "px-4 py-4 text-right", onClick: (e) => e.stopPropagation(), children: _jsxs("div", { className: "flex justify-end gap-2", children: [_jsx("button", { className: "px-3 py-2 rounded border text-sm", onClick: () => openDetail(c), children: ui.view }), _jsx("button", { className: "px-3 py-2 rounded border text-sm", onClick: () => openEdit(c), children: ui.edit }), _jsx("button", { className: "px-3 py-2 rounded border text-sm", onClick: () => openDelete(c), children: ui.delete })] }) })] }, c.id)))) }), _jsx(GenericModal, { open: formOpen, onOpenChange: setFormOpen, title: editingContract ? ui.editTitle : ui.createTitle, description: editingContract ? ui.editDesc : ui.createDesc, maxWidth: "sm:max-w-lg", children: _jsxs("form", { onSubmit: handleSave, className: "space-y-4 max-h-[60vh] overflow-y-auto pr-1", children: [_jsxs("div", { className: "space-y-2", children: [_jsx(Label, { children: ui.client }), _jsxs(Select, { value: form.client, onValueChange: v => setForm({ ...form, client: v }), children: [_jsx(SelectTrigger, { children: _jsx(SelectValue, { placeholder: ui.selectClient }) }), _jsx(SelectContent, { children: clients.map(cl => _jsx(SelectItem, { value: cl.id, children: cl.business_name }, cl.id)) })] })] }), _jsxs("div", { className: "grid grid-cols-2 gap-4", children: [_jsxs("div", { className: "space-y-2", children: [_jsx(Label, { children: ui.contractNumber }), _jsx(Input, { value: form.contract_number, onChange: e => setForm({ ...form, contract_number: e.target.value }), required: true, disabled: saving })] }), _jsxs("div", { className: "space-y-2", children: [_jsx(Label, { children: ui.titleField }), _jsx(Input, { value: form.title, onChange: e => setForm({ ...form, title: e.target.value }), required: true, disabled: saving })] })] }), _jsxs("div", { className: "grid grid-cols-2 gap-4", children: [_jsxs("div", { className: "space-y-2", children: [_jsx(Label, { children: ui.startDate }), _jsx(Input, { type: "date", value: form.start_date, onChange: e => setForm({ ...form, start_date: e.target.value }), required: true, disabled: saving })] }), _jsxs("div", { className: "space-y-2", children: [_jsx(Label, { children: ui.endDate }), _jsx(Input, { type: "date", value: form.end_date, onChange: e => setForm({ ...form, end_date: e.target.value }), required: true, disabled: saving, min: form.start_date || undefined, className: form.start_date && form.end_date && new Date(form.end_date) <= new Date(form.start_date) ? "border-red-500" : "" }), form.start_date && form.end_date && new Date(form.end_date) <= new Date(form.start_date) && (_jsx("p", { className: "text-xs text-red-600", children: ui.endDateValidation }))] })] }), _jsxs("div", { className: "space-y-2", children: [_jsxs(Label, { children: [ui.valueField, " (EUR)"] }), _jsx(Input, { type: "number", step: "0.01", min: "0.01", value: form.value, onChange: e => setForm({ ...form, value: e.target.value }), required: true, disabled: saving }), form.value && parseFloat(form.value) <= 0 && (_jsx("p", { className: "text-xs text-red-600", children: isEs ? "El valor debe ser mayor que 0" : "Value must be greater than 0" }))] }), _jsxs("div", { className: "space-y-2", children: [_jsx(Label, { children: ui.statusField }), _jsxs(Select, { value: form.status, onValueChange: v => setForm({ ...form, status: v }), children: [_jsx(SelectTrigger, { children: _jsx(SelectValue, {}) }), _jsx(SelectContent, { children: ALL_STATUSES.map(s => _jsx(SelectItem, { value: s, children: statusLabel(s, isEs) }, s)) })] })] }), _jsxs("div", { className: "flex items-center gap-2", children: [_jsx("input", { type: "checkbox", id: "auto_renew", checked: form.auto_renew, onChange: e => setForm({ ...form, auto_renew: e.target.checked }), className: "h-4 w-4 rounded border-border", disabled: saving }), _jsx(Label, { htmlFor: "auto_renew", className: "cursor-pointer", children: ui.autoRenew })] }), _jsxs("div", { className: "space-y-2", children: [_jsx(Label, { children: ui.conditions }), _jsx("textarea", { className: "w-full rounded-md border border-input bg-background px-3 py-2 text-sm min-h-[80px] resize-y focus:outline-none focus:ring-2 focus:ring-ring", value: form.conditions, onChange: e => setForm({ ...form, conditions: e.target.value }), disabled: saving })] }), _jsxs("div", { className: "flex justify-end gap-2 pt-2", children: [_jsx(Button, { type: "button", variant: "outline", onClick: () => setFormOpen(false), disabled: saving, children: ui.cancel }), _jsx(Button, { type: "submit", disabled: saving || (!!form.start_date && !!form.end_date && new Date(form.end_date) <= new Date(form.start_date)) || (!!form.value && parseFloat(form.value) <= 0), children: saving ? ui.saving : editingContract ? ui.saveChanges : ui.create })] })] }) }), _jsx(GenericModal, { open: deleteOpen, onOpenChange: setDeleteOpen, title: ui.deleteTitle, icon: _jsx(AlertTriangle, { className: "h-5 w-5" }), confirmVariant: "destructive", confirmLabel: deleting ? (isEs ? "Eliminando..." : "Deleting...") : ui.deleteConfirm, description: _jsxs(_Fragment, { children: [" ", ui.deleteDesc, " ", isEs ? "Se eliminará permanentemente el contrato" : "The contract will be permanently deleted", deletingContract && _jsxs("strong", { children: [" ", deletingContract.contract_number, " - ", deletingContract.title] }), " ", isEs ? "por valor de" : "with a value of", " ", " ", deletingContract && _jsx("strong", { children: formatCurrency(deletingContract.value) }), "."] }), onConfirm: handleDelete })] }));
}
