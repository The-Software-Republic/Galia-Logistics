import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState, useEffect, useCallback, useMemo } from "react";
import * as XLSX from "xlsx";
import api from "@/lib/api";
import { PlantillaListaGen } from "@/components/PlantillaListaGen";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem, } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Plus, Trash2, Lock } from "lucide-react";
import { useToast } from "@/components/ui/toast";
import { GenericModal } from "@/components/modals/GenericModal";
import { useI18n } from "@/i18n";
const emptyForm = {
    code: "",
    name: "",
    category: "",
    default_unit: "fixed",
    is_active: true,
    notes: "",
};
function DetailRow({ label, value }) {
    return (_jsxs("div", { className: "flex flex-col gap-1 rounded-md border bg-background p-3 sm:flex-row sm:items-start sm:justify-between", children: [_jsx("dt", { className: "text-xs font-medium uppercase text-muted-foreground", children: label }), _jsx("dd", { className: "text-sm font-medium text-foreground sm:text-right", children: value || "No informado" })] }));
}
function StatusBadge({ active }) {
    return (_jsx("span", { className: `inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${active ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200" : "bg-muted/60 text-muted-foreground dark:bg-muted/70 dark:text-muted-foreground"}`, children: active ? "Activo" : "Inactivo" }));
}
export default function RateConceptsPage({ embedded = false } = {}) {
    const { locale } = useI18n();
    const { success, error: showError } = useToast();
    const [rateConcepts, setRateConcepts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [categoryFilter, setCategoryFilter] = useState("");
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editingRateConcept, setEditingRateConcept] = useState(null);
    const [viewingRateConcept, setViewingRateConcept] = useState(null);
    const [form, setForm] = useState(emptyForm);
    const [saving, setSaving] = useState(false);
    const [deleteDialogOpen, setEliminarDialogOpen] = useState(false);
    const [deletingRateConcept, setDeletingRateConcept] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const fetchRateConcepts = useCallback(async () => {
        try {
            setLoading(true);
            const params = {
                page_size: 10000,
            };
            if (search.trim())
                params.search = search.trim();
            if (categoryFilter)
                params.category = categoryFilter;
            const res = await api.get("/rate-concepts/", { params });
            setRateConcepts(res.data.results);
        }
        catch (err) {
            console.error("Error fetching rate concepts:", err);
        }
        finally {
            setLoading(false);
        }
    }, [search, categoryFilter]);
    useEffect(() => {
        fetchRateConcepts();
    }, [fetchRateConcepts]);
    const handleFormChange = (e) => {
        const { name, value, type } = e.target;
        const val = type === "checkbox" ? e.target.checked : value;
        setForm(prev => ({ ...prev, [name]: val }));
    };
    const openCreateDialog = () => {
        setEditingRateConcept(null);
        setForm(emptyForm);
        setDialogOpen(true);
    };
    const openEditDialog = (rc) => {
        setEditingRateConcept(rc);
        setForm({
            code: rc.code,
            name: rc.name,
            category: rc.category,
            default_unit: rc.default_unit,
            is_active: rc.is_active,
            notes: rc.notes,
        });
        setDialogOpen(true);
    };
    const handleSubmit = async () => {
        setSaving(true);
        try {
            if (editingRateConcept) {
                await api.patch(`/rate-concepts/${editingRateConcept.id}/`, form);
                success("Concepto actualizado correctamente");
            }
            else {
                await api.post("/rate-concepts/", form);
                success("Concepto creado correctamente");
            }
            setDialogOpen(false);
            fetchRateConcepts();
        }
        catch (err) {
            showError(err.message || "Error al guardar");
        }
        finally {
            setSaving(false);
        }
    };
    const handleEliminar = async () => {
        if (!deletingRateConcept)
            return;
        setDeleting(true);
        try {
            await api.delete(`/rate-concepts/${deletingRateConcept.id}/`);
            success("Concepto eliminado correctamente");
            setEliminarDialogOpen(false);
            fetchRateConcepts();
        }
        catch (err) {
            showError(err.message || "Error al eliminar");
        }
        finally {
            setDeleting(false);
        }
    };
    function downloadBlob(filename, mime, content) {
        const blob = new Blob([content], { type: mime });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = filename;
        link.click();
        URL.revokeObjectURL(url);
    }
    function exportRateConcepts(format, exportItems = filteredRateConcepts) {
        const stamp = new Date().toISOString().slice(0, 10);
        const rows = exportItems.map((rc) => ({
            code: rc.code,
            name: rc.name,
            category: rc.category || "",
            default_unit: rc.default_unit,
            is_system: rc.is_system,
            is_active: rc.is_active,
            notes: rc.notes || "",
        }));
        if (format === "json") {
            downloadBlob(`rate-concepts-${stamp}.json`, "application/json;charset=utf-8", JSON.stringify(rows, null, 2));
            return;
        }
        if (format === "csv") {
            const headers = Object.keys(rows[0] ?? {});
            const csv = [headers.join(","), ...rows.map((row) => headers.map((key) => JSON.stringify(row[key] ?? "")).join(","))].join("\n");
            downloadBlob(`rate-concepts-${stamp}.csv`, "text/csv;charset=utf-8", csv);
            return;
        }
        const workbook = XLSX.utils.book_new();
        const sheet = XLSX.utils.json_to_sheet(rows);
        XLSX.utils.book_append_sheet(workbook, sheet, "Rate Concepts");
        XLSX.writeFile(workbook, `rate-concepts-${stamp}.xlsx`);
    }
    const filteredRateConcepts = useMemo(() => {
        return rateConcepts.filter((rc) => {
            const searchTerm = search.trim().toLowerCase();
            if (categoryFilter && rc.category !== categoryFilter)
                return false;
            if (!searchTerm)
                return true;
            const haystack = [rc.code, rc.name, rc.category, rc.notes]
                .filter((v) => v)
                .join(" ")
                .toLowerCase();
            return haystack.includes(searchTerm);
        });
    }, [rateConcepts, search, categoryFilter]);
    return (_jsxs("div", { className: "space-y-4 p-6", children: [_jsxs("div", { className: "flex flex-wrap gap-3 items-center", children: [_jsx(Input, { placeholder: isEs ? "Categoría" : "Category", value: categoryFilter, onChange: (e) => setCategoryFilter(e.target.value), className: "w-[14ch] rounded-lg" }), categoryFilter && (_jsx("button", { className: "text-sm text-muted-foreground hover:text-foreground underline", onClick: () => setCategoryFilter(""), type: "button", children: isEs ? "Limpiar filtros" : "Clear filters" }))] }), _jsx(PlantillaListaGen, { items: filteredRateConcepts, loading: loading, hideHeader: embedded, columns: [
                    {
                        key: "code",
                        label: isEs ? "Código" : "Code",
                        sortable: true,
                        render: (v, rc) => (_jsxs("div", { className: "flex items-center gap-1.5 font-medium", children: [rc.is_system && _jsx(Lock, { className: "h-3 w-3 text-muted-foreground" }), v] })),
                    },
                    { key: "name", label: isEs ? "Nombre" : "Name", sortable: true },
                    {
                        key: "category",
                        label: isEs ? "Categoría" : "Category",
                        sortable: true,
                        render: (v, rc) => rc.is_system ? (_jsx(Badge, { variant: "outline", children: isEs ? "Recargo (sistema)" : "Surcharge (system)" })) : (v || "—"),
                    },
                    { key: "default_unit", label: isEs ? "Unidad" : "Unit", sortable: true, render: (v) => _jsx("span", { className: "capitalize", children: v }) },
                    {
                        key: "is_active",
                        label: isEs ? "Estado" : "Status",
                        width: 80,
                        render: (v) => (_jsx(Badge, { variant: v ? "default" : "secondary", children: v ? (isEs ? "Activo" : "Active") : (isEs ? "Inactivo" : "Inactive") })),
                    },
                ], title: isEs ? "Conceptos de tarifa" : "Rate concepts", description: isEs ? "Gestiona los conceptos usados en quotations y tariffs." : "Manage the concepts used in quotations and tariffs.", icon: _jsx(Plus, { className: "w-7 h-7" }), onSearch: (q) => setSearch(q), onCreate: () => openCreateDialog(), onEdit: (rc) => {
                    if (!rc.is_system)
                        openEditDialog(rc);
                }, onView: setViewingRateConcept, onDelete: (rc) => {
                    if (!rc.is_system) {
                        setDeletingRateConcept(rc);
                        setEliminarDialogOpen(true);
                    }
                }, onExport: exportRateConcepts, getItemId: (rc) => rc.id, labels: { search: isEs ? "Buscar conceptos..." : "Search concepts...", create: isEs ? "Nuevo" : "New" } }), _jsx(GenericModal, { open: !!viewingRateConcept, onOpenChange: (open) => !open && setViewingRateConcept(null), title: isEs ? "Ver concepto" : "View concept", maxWidth: "sm:max-w-2xl", children: viewingRateConcept ? (_jsxs("div", { className: "max-h-[70vh] space-y-4 overflow-y-auto", children: [_jsx("div", { className: "rounded-lg border bg-card p-4", children: _jsxs("div", { className: "flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between", children: [_jsxs("div", { children: [_jsx("p", { className: "text-sm text-muted-foreground", children: isEs ? "Concepto tarifario" : "Pricing concept" }), _jsx("h2", { className: "text-xl font-semibold", children: viewingRateConcept.name })] }), _jsx(StatusBadge, { active: viewingRateConcept.is_active })] }) }), _jsxs("dl", { className: "grid grid-cols-1 gap-3 sm:grid-cols-2", children: [_jsx(DetailRow, { label: isEs ? "Código" : "Code", value: viewingRateConcept.code }), _jsx(DetailRow, { label: isEs ? "Categoría" : "Category", value: viewingRateConcept.category }), _jsx(DetailRow, { label: isEs ? "Unidad por defecto" : "Default unit", value: viewingRateConcept.default_unit })] }), _jsxs("div", { className: "rounded-lg border bg-card p-4", children: [_jsx("h3", { className: "text-sm font-medium", children: isEs ? "Notas" : "Notes" }), _jsx("p", { className: "mt-2 whitespace-pre-wrap text-sm text-muted-foreground", children: viewingRateConcept.notes || (isEs ? "Sin notas registradas." : "No notes recorded.") })] }), _jsxs("details", { className: "rounded-lg border bg-card p-4", children: [_jsx("summary", { className: "cursor-pointer text-sm font-medium", children: isEs ? "Detalles técnicos" : "Technical details" }), _jsx("dl", { className: "mt-3 grid grid-cols-1 gap-3", children: _jsx(DetailRow, { label: "ID", value: viewingRateConcept.id }) })] }), _jsxs("div", { className: "flex justify-end gap-2", children: [_jsx(Button, { variant: "outline", onClick: () => setViewingRateConcept(null), children: catalog.actions.close }), !viewingRateConcept.is_system && (_jsx(Button, { onClick: () => { setViewingRateConcept(null); openEditDialog(viewingRateConcept); }, children: catalog.actions.edit }))] })] })) : null }), _jsx(GenericModal, { open: dialogOpen, onOpenChange: setDialogOpen, title: editingRateConcept ? (isEs ? "Editar concepto" : "Edit concept") : (isEs ? "Nuevo concepto" : "New concept"), children: _jsxs("form", { onSubmit: (e) => { e.preventDefault(); handleSubmit(); }, className: "space-y-4", children: [_jsxs("div", { className: "grid grid-cols-2 gap-4", children: [_jsxs("div", { className: "space-y-2", children: [_jsx(Label, { htmlFor: "code", children: isEs ? "Código (slug)" : "Code (slug)" }), _jsx(Input, { id: "code", name: "code", required: true, value: form.code, onChange: handleFormChange, disabled: !!editingRateConcept })] }), _jsxs("div", { className: "space-y-2", children: [_jsx(Label, { htmlFor: "name", children: isEs ? "Nombre" : "Name" }), _jsx(Input, { id: "name", name: "name", required: true, value: form.name, onChange: handleFormChange })] })] }), _jsxs("div", { className: "space-y-2", children: [_jsx(Label, { htmlFor: "category", children: isEs ? "Categoría" : "Category" }), _jsx(Input, { id: "category", name: "category", placeholder: isEs ? "Ej: origin, freight, destination, customs..." : "e.g. origin, freight, destination, customs...", value: form.category, onChange: handleFormChange })] }), _jsxs("div", { className: "space-y-2", children: [_jsx(Label, { htmlFor: "default_unit", children: isEs ? "Unidad por defecto" : "Default unit" }), _jsxs(Select, { value: form.default_unit, onValueChange: (v) => setForm(prev => ({ ...prev, default_unit: v })), children: [_jsx(SelectTrigger, { children: _jsx(SelectValue, { placeholder: isEs ? "Seleccionar unidad" : "Select unit" }) }), _jsxs(SelectContent, { children: [_jsx(SelectItem, { value: "fixed", children: "Fixed" }), _jsx(SelectItem, { value: "wm", children: "W/M" }), _jsx(SelectItem, { value: "kg", children: "kg" }), _jsx(SelectItem, { value: "ton", children: "ton" }), _jsx(SelectItem, { value: "cbm", children: "cbm" }), _jsx(SelectItem, { value: "container", children: "container" }), _jsx(SelectItem, { value: "document", children: "document" }), _jsx(SelectItem, { value: "shipment", children: "shipment" }), _jsx(SelectItem, { value: "bl", children: "B/L" }), _jsx(SelectItem, { value: "package", children: "package" })] })] })] }), _jsxs("div", { className: "flex items-center gap-2", children: [_jsx("input", { type: "checkbox", id: "is_active", name: "is_active", checked: form.is_active, onChange: handleFormChange, className: "h-4 w-4 rounded border-input" }), _jsx(Label, { htmlFor: "is_active", children: isEs ? "Activo" : "Active" })] }), _jsxs("div", { className: "space-y-2", children: [_jsx(Label, { htmlFor: "notes", children: isEs ? "Notas" : "Notes" }), _jsx("textarea", { id: "notes", name: "notes", rows: 3, value: form.notes, onChange: handleFormChange, className: "w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" })] }), _jsxs("div", { className: "flex justify-end gap-2 pt-2", children: [_jsx(Button, { type: "button", variant: "outline", onClick: () => setDialogOpen(false), disabled: saving, children: catalog.actions.cancel }), _jsx(Button, { type: "submit", disabled: saving, children: saving ? (isEs ? "Guardando..." : "Saving...") : editingRateConcept ? (isEs ? "Actualizar" : "Update") : (catalog.actions.add) })] })] }) }), _jsx(GenericModal, { open: deleteDialogOpen, onOpenChange: setEliminarDialogOpen, title: isEs ? "Eliminar concepto" : "Delete concept", icon: _jsx(Trash2, { className: "h-5 w-5" }), confirmVariant: "destructive", confirmLabel: deleting ? (isEs ? "Eliminando..." : "Deleting...") : (catalog.actions.delete), description: isEs ? "Esta acción no se puede deshacer." : "This action cannot be undone.", onConfirm: handleEliminar, children: _jsx("div", { className: "space-y-3", children: _jsx("div", { className: "rounded-lg border border-destructive/20 bg-destructive/5 p-4", children: _jsxs("p", { className: "text-sm font-medium text-destructive", children: [isEs ? "Se eliminará permanentemente el concepto " : "The concept will be permanently deleted ", _jsx("strong", { children: deletingRateConcept?.name }), "."] }) }) }) })] }));
}
