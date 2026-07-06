import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useMemo, useState } from "react";
import api from "@/lib/api";
import * as XLSX from "xlsx";
import { PlantillaListaGen } from "@/components/PlantillaListaGen";
import { GenericModal } from "@/components/modals/GenericModal";
import { useI18n } from "@/i18n";
import { Plus, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
function unwrap(data) {
    return Array.isArray(data) ? data : data.results;
}
function statusBadge(status) {
    const colors = {
        open: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
        in_transit: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
        arrived: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
        closed: "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400",
    };
    return colors[status] ?? "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400";
}
export default function FilesPage() {
    const { locale } = useI18n();
    const [files, setFiles] = useState([]);
    const [parties, setParties] = useState([]);
    const [loading, setLoading] = useState(false);
    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [viewing, setViewing] = useState(null);
    const [error, setError] = useState(null);
    const [form, setForm] = useState({ file_number: "", customer_party: "", status: "open" });
    const [statusFilter, setStatusFilter] = useState("");
    const [customerFilter, setCustomerFilter] = useState("");
    async function load() {
        setLoading(true);
        try {
            const [fr, pr] = await Promise.all([
                api.get("/files/"),
                api.get("/parties/?page_size=200"),
            ]);
            setFiles(unwrap(fr.data));
            setParties(unwrap(pr.data));
        }
        catch {
            /* ignore */
        }
        finally {
            setLoading(false);
        }
    }
    useEffect(() => { void load(); }, []);
    const filtered = useMemo(() => files.filter((f) => {
        if (statusFilter && f.status !== statusFilter)
            return false;
        if (customerFilter && f.customer_party !== customerFilter)
            return false;
        return true;
    }), [files, statusFilter, customerFilter]);
    function resetForm() {
        setForm({ file_number: "", customer_party: "", status: "open" });
        setEditing(null);
        setFormOpen(false);
        setError(null);
    }
    function editFile(f) {
        setEditing(f);
        setForm({ file_number: f.file_number, customer_party: f.customer_party ?? "", status: f.status });
        setFormOpen(true);
    }
    async function save() {
        if (!form.file_number.trim()) {
            setError(isEs ? "Número de expediente obligatorio" : "File number required");
            return;
        }
        try {
            const payload = { file_number: form.file_number.trim(), customer_party: form.customer_party || null, status: form.status };
            if (editing)
                await api.patch(`/files/${editing.id}/`, payload);
            else
                await api.post("/files/", payload);
            resetForm();
            await load();
        }
        catch (e) {
            setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error");
        }
    }
    async function deleteFile(f) {
        try {
            await api.delete(`/files/${f.id}/`);
            await load();
        }
        catch (e) {
            console.error("Delete failed:", e);
        }
    }
    const ui = {
        title: isEs ? "Expedientes" : "Files",
        description: isEs ? "Expedientes operativos que agrupan partidas, contenedores, documentos y BLs." : "Operational files grouping shipments, containers, documents and BLs.",
        newFile: isEs ? "Nuevo" : "New",
        createTitle: isEs ? "Nuevo expediente" : "New file",
        editTitle: isEs ? "Editar expediente" : "Edit file",
    };
    const uniqueStatuses = Array.from(new Set(files.map((f) => f.status))).sort();
    const uniqueCustomers = Array.from(new Set(files.map((f) => f.customer_party).filter(Boolean)));
    return (_jsxs(_Fragment, { children: [_jsxs("div", { className: "space-y-4 p-6", children: [_jsxs("div", { className: "flex flex-col gap-3 sm:flex-row sm:items-center", children: [_jsx(Filter, { className: "w-4 h-4 text-muted-foreground" }), _jsxs("select", { value: statusFilter, onChange: (e) => setStatusFilter(e.target.value), className: "rounded border bg-background px-3 py-2 text-sm", children: [_jsx("option", { value: "", children: isEs ? "Todos los estados" : "All statuses" }), uniqueStatuses.map((s) => (_jsx("option", { value: s, children: s }, s)))] }), _jsxs("select", { value: customerFilter, onChange: (e) => setCustomerFilter(e.target.value), className: "rounded border bg-background px-3 py-2 text-sm", children: [_jsx("option", { value: "", children: isEs ? "Todos los clientes" : "All customers" }), uniqueCustomers.map((cid) => {
                                        const party = parties.find((p) => p.id === cid);
                                        return (_jsx("option", { value: cid, children: party?.name ?? cid }, cid));
                                    })] }), (statusFilter || customerFilter) && (_jsx(Button, { variant: "ghost", size: "sm", onClick: () => { setStatusFilter(""); setCustomerFilter(""); }, className: "text-xs", children: isEs ? "Limpiar" : "Clear" }))] }), _jsx(PlantillaListaGen, { items: filtered, loading: loading, columns: [
                            {
                                key: "file_number",
                                label: isEs ? "Expediente" : "File #",
                                width: 180,
                                sortable: true,
                                render: (v, f) => (_jsxs("div", { children: [_jsx("div", { className: "font-medium", children: v }), _jsx("div", { className: "text-xs text-muted-foreground", children: new Date(f.created_at).toLocaleDateString() })] })),
                            },
                            {
                                key: "customer_party_name",
                                label: isEs ? "Cliente" : "Customer",
                                width: 200,
                                sortable: false,
                                render: (v) => _jsx("span", { className: "text-sm text-muted-foreground", children: v ?? "—" }),
                            },
                            {
                                key: "status",
                                label: isEs ? "Estado" : "Status",
                                width: 120,
                                sortable: false,
                                render: (v) => (_jsx("span", { className: `inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${statusBadge(v)}`, children: v })),
                            },
                            {
                                key: "updated_at",
                                label: isEs ? "Actualizado" : "Updated",
                                width: 120,
                                sortable: true,
                                render: (v) => _jsx("span", { className: "text-xs text-muted-foreground", children: new Date(v).toLocaleDateString() }),
                            },
                        ], title: ui.title, description: ui.description, icon: _jsx(Plus, { className: "w-5 h-5" }), onCreate: () => {
                            resetForm();
                            setFormOpen(true);
                        }, onEdit: editFile, onView: setViewing, onDelete: deleteFile, onExport: (format, items) => {
                            const stamp = new Date().toISOString().slice(0, 10);
                            const rows = items.map((f) => ({
                                file_number: f.file_number,
                                customer_party_name: f.customer_party_name ?? "",
                                status: f.status,
                                created_at: f.created_at,
                                updated_at: f.updated_at,
                            }));
                            if (format === "json") {
                                const blob = new Blob([JSON.stringify(rows, null, 2)], { type: "application/json" });
                                const a = document.createElement("a");
                                a.href = URL.createObjectURL(blob);
                                a.download = `files-${stamp}.json`;
                                a.click();
                            }
                            else if (format === "csv") {
                                const headers = ["file_number", "customer_party_name", "status", "created_at", "updated_at"];
                                const csv = [
                                    headers.join(","),
                                    ...rows.map((r) => headers.map((h) => JSON.stringify(r[h] ?? "")).join(",")),
                                ].join("\n");
                                const blob = new Blob([csv], { type: "text/csv" });
                                const a = document.createElement("a");
                                a.href = URL.createObjectURL(blob);
                                a.download = `files-${stamp}.csv`;
                                a.click();
                            }
                            else {
                                const ws = XLSX.utils.json_to_sheet(rows);
                                const wb = XLSX.utils.book_new();
                                XLSX.utils.book_append_sheet(wb, ws, "Files");
                                XLSX.writeFile(wb, `files-${stamp}.xlsx`);
                            }
                        }, getItemId: (f) => f.id, labels: {
                            search: isEs ? "Buscar expediente..." : "Search file...",
                            create: ui.newFile,
                            export: catalog.actions.export,
                            selected: isEs ? "seleccionados" : "selected",
                            deleteSelected: isEs ? "Eliminar selección" : "Delete selection",
                            noResults: isEs ? "No se encontraron expedientes" : "No files found",
                        } })] }), _jsx(GenericModal, { open: formOpen, onOpenChange: (open) => {
                    if (!open)
                        resetForm();
                }, title: editing ? ui.editTitle : ui.createTitle, size: "lg", children: _jsxs("div", { className: "space-y-4 px-6 py-4", children: [_jsxs("div", { children: [_jsx("label", { className: "block text-sm font-medium mb-1.5", children: isEs ? "Número de expediente" : "File number" }), _jsx("input", { type: "text", className: "w-full rounded border bg-background px-3 py-2", placeholder: isEs ? "EXP-2026-001" : "FILE-2026-001", value: form.file_number, onChange: (e) => setForm((p) => ({ ...p, file_number: e.target.value })) })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-sm font-medium mb-1.5", children: isEs ? "Cliente" : "Customer" }), _jsxs("select", { className: "w-full rounded border bg-background px-3 py-2", value: form.customer_party, onChange: (e) => setForm((p) => ({ ...p, customer_party: e.target.value })), children: [_jsx("option", { value: "", children: isEs ? "Sin cliente" : "No customer" }), parties.map((p) => (_jsx("option", { value: p.id, children: p.name }, p.id)))] })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-sm font-medium mb-1.5", children: isEs ? "Estado" : "Status" }), _jsxs("select", { className: "w-full rounded border bg-background px-3 py-2", value: form.status, onChange: (e) => setForm((p) => ({ ...p, status: e.target.value })), children: [_jsx("option", { value: "open", children: isEs ? "Abierto" : "Open" }), _jsx("option", { value: "in_transit", children: isEs ? "En tránsito" : "In transit" }), _jsx("option", { value: "arrived", children: isEs ? "Llegado" : "Arrived" }), _jsx("option", { value: "closed", children: isEs ? "Cerrado" : "Closed" })] })] }), error && _jsx("p", { className: "text-sm text-destructive", children: error }), _jsxs("div", { className: "flex gap-2", children: [_jsx(Button, { variant: "outline", onClick: () => resetForm(), disabled: loading, className: "flex-1", children: catalog.actions.cancel }), _jsx(Button, { onClick: () => void save(), disabled: loading, className: "flex-1", children: editing ? (catalog.actions.save) : (catalog.actions.create) })] })] }) }), _jsx(GenericModal, { open: !!viewing, onOpenChange: (open) => !open && setViewing(null), title: isEs ? "Expediente" : "File details", size: "lg", children: viewing && (_jsxs("div", { className: "space-y-4 px-6 py-4", children: [_jsx("div", { className: "rounded-lg border bg-muted/50 p-4 dark:bg-muted/20", children: _jsxs("div", { className: "grid gap-4 sm:grid-cols-2", children: [_jsxs("div", { children: [_jsx("p", { className: "text-xs font-semibold uppercase text-muted-foreground", children: isEs ? "Expediente" : "File" }), _jsx("p", { className: "text-lg font-semibold", children: viewing.file_number })] }), _jsxs("div", { children: [_jsx("p", { className: "text-xs font-semibold uppercase text-muted-foreground", children: isEs ? "Cliente" : "Customer" }), _jsx("p", { className: "text-lg font-semibold", children: viewing.customer_party_name ?? "—" })] }), _jsxs("div", { children: [_jsx("p", { className: "text-xs font-semibold uppercase text-muted-foreground", children: isEs ? "Estado" : "Status" }), _jsx("span", { className: `mt-1 inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${statusBadge(viewing.status)}`, children: viewing.status })] }), _jsxs("div", { children: [_jsx("p", { className: "text-xs font-semibold uppercase text-muted-foreground", children: isEs ? "Creado" : "Created" }), _jsx("p", { className: "text-sm", children: new Date(viewing.created_at).toLocaleDateString() })] })] }) }), _jsxs("div", { className: "flex gap-2", children: [_jsx(Button, { variant: "outline", onClick: () => setViewing(null), className: "flex-1", children: catalog.actions.close }), _jsx(Button, { onClick: () => {
                                        editFile(viewing);
                                        setViewing(null);
                                    }, className: "flex-1", children: catalog.actions.edit })] })] })) })] }));
}
