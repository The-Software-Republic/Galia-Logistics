import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState, useCallback, useEffect } from "react";
import api from "@/lib/api";
import { useToast } from "@/components/ui/toast";
import { PlantillaListaGen } from "@/components/PlantillaListaGen";
import { GenericModal } from "@/components/modals/GenericModal";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import * as XLSX from "xlsx";
import { Code } from "lucide-react";
import { useCatalog } from "@/i18n/hooks";
import { useI18n } from "@/i18n";
export default function HSCodesPage({ embedded = false }) {
    const catalog = useCatalog();
    const { locale } = useI18n();
    const isEs = locale === "es";
    const { success, error } = useToast();
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [dgFilter, setDgFilter] = useState("__all__");
    // Modal states
    const [modalOpen, setModalOpen] = useState(false);
    const [editItem, setEditItem] = useState(null);
    const [form, setForm] = useState({});
    const [saving, setSaving] = useState(false);
    // View modal
    const [viewOpen, setViewOpen] = useState(false);
    const [viewItem, setViewItem] = useState(null);
    const columns = [
        {
            key: "code",
            label: "HS Code",
            width: 120,
            sortable: true,
            render: (v) => _jsx("span", { className: "font-mono font-bold text-primary", children: v }),
        },
        {
            key: "chapter",
            label: "Ch.",
            width: 80,
            sortable: true,
            render: (v) => _jsx("span", { className: "font-mono text-xs text-muted-foreground", children: v }),
        },
        {
            key: "heading",
            label: "Heading",
            width: 100,
            sortable: true,
            render: (v) => _jsx("span", { className: "font-mono text-xs text-muted-foreground", children: v }),
        },
        { key: "description", label: isEs ? "Descripción" : "Description", sortable: true },
        {
            key: "dg_related",
            label: "DG",
            width: 60,
            render: (v) => (v ? _jsx(Badge, { variant: "destructive", className: "text-xs", children: "DG" }) : _jsx("span", { className: "text-muted-foreground text-xs", children: "\u2014" })),
        },
        {
            key: "restriction_notes",
            label: "Restrictions",
            sortable: true,
            render: (v) => _jsx("span", { className: "text-xs text-muted-foreground truncate", children: v || "—" }),
        },
    ];
    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const params = { page_size: 10000 };
            if (dgFilter !== "__all__")
                params.dg_related = dgFilter === "dg" ? "true" : "false";
            const res = await api.get("/hs-codes/", { params });
            setItems(res.data.results);
        }
        catch {
            error("Failed to load HS codes");
        }
        finally {
            setLoading(false);
        }
    }, [dgFilter, error]);
    useEffect(() => {
        fetchData();
    }, [fetchData]);
    const handleSave = async (e) => {
        e.preventDefault();
        if (!form.code?.trim()) {
            error("HS Code is required");
            return;
        }
        setSaving(true);
        try {
            const payload = {
                code: form.code,
                chapter: form.code.slice(0, 2),
                heading: form.code.slice(0, 4),
                description: form.description || "",
                dg_related: form.dg_related || false,
                restriction_notes: form.restriction_notes || "",
            };
            if (editItem) {
                await api.patch(`/hs-codes/${editItem.id}/`, payload);
                success("HS Code updated");
            }
            else {
                await api.post("/hs-codes/", payload);
                success("HS Code created");
            }
            setModalOpen(false);
            setEditItem(null);
            setForm({});
            fetchData();
        }
        catch (err) {
            error(err.message || "Error saving HS Code");
        }
        finally {
            setSaving(false);
        }
    };
    const handleDelete = async (item, _items) => {
        if (!window.confirm(`Delete HS Code ${item.code}?`))
            return;
        setSaving(true);
        try {
            await api.delete(`/hs-codes/${item.id}/`);
            success("HS Code deleted");
            fetchData();
        }
        catch (err) {
            error(err.message || "Error deleting HS Code");
        }
        finally {
            setSaving(false);
        }
    };
    const openCreate = () => {
        setEditItem(null);
        setForm({ code: "", description: "", dg_related: false, restriction_notes: "" });
        setModalOpen(true);
    };
    const openEdit = (item) => {
        setEditItem(item);
        setForm(item);
        setModalOpen(true);
    };
    const openView = (item) => {
        setViewItem(item);
        setViewOpen(true);
    };
    const handleExport = (fmt, rows) => {
        const stamp = new Date().toISOString().slice(0, 10);
        if (fmt === "json") {
            const blob = new Blob([JSON.stringify(rows, null, 2)], { type: "application/json" });
            const a = document.createElement("a");
            a.href = URL.createObjectURL(blob);
            a.download = `hs-codes-${stamp}.json`;
            a.click();
        }
        else if (fmt === "csv") {
            const headers = ["code", "chapter", "heading", "description", "dg_related", "restriction_notes"];
            const csv = [headers.join(","), ...rows.map((r) => headers.map((h) => JSON.stringify(r[h] ?? "")).join(","))].join("\n");
            const blob = new Blob([csv], { type: "text/csv" });
            const a = document.createElement("a");
            a.href = URL.createObjectURL(blob);
            a.download = `hs-codes-${stamp}.csv`;
            a.click();
        }
        else {
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), isEs ? "Códigos HS" : "HS Codes");
            XLSX.writeFile(wb, `hs-codes-${stamp}.xlsx`);
        }
    };
    const content = (_jsx(PlantillaListaGen, { items: items, loading: loading, columns: columns, title: catalog.ui.pages.hsCodes.title, description: catalog.ui.pages.hsCodes.description, icon: _jsx(Code, { className: "h-6 w-6" }), getItemId: (i) => i.id, onSearch: (q) => {
            if (!q) {
                fetchData();
                return;
            }
            const filtered = items.filter((i) => `${i.code} ${i.chapter} ${i.heading} ${i.description} ${i.restriction_notes}`.toLowerCase().includes(q.toLowerCase()));
            setItems(filtered);
        }, onCreate: openCreate, onEdit: openEdit, onView: openView, onDelete: handleDelete, onExport: handleExport, labels: { noResults: "No HS codes found" } }));
    if (embedded)
        return content;
    return (_jsxs("div", { className: "space-y-4", children: [_jsxs("div", { className: "rounded-lg border bg-muted/30 p-4 flex flex-wrap items-center gap-3", children: [_jsx(Label, { className: "text-sm font-medium", children: "DG Filter:" }), _jsxs("select", { value: dgFilter, onChange: (e) => setDgFilter(e.target.value), className: "border rounded px-2 py-1 text-sm", children: [_jsx("option", { value: "__all__", children: "All" }), _jsx("option", { value: "dg", children: "DG Related" }), _jsx("option", { value: "no_dg", children: "No DG" })] })] }), content, _jsx(GenericModal, { open: modalOpen, onOpenChange: setModalOpen, title: editItem ? isEs ? "Editar Código HS" : "Edit HS Code" : isEs ? "Nuevo Código HS" : "New HS Code", size: "lg", loading: saving, onConfirm: (e) => handleSave(e || {}), children: _jsxs("form", { onSubmit: handleSave, className: "space-y-4 p-6", children: [_jsxs("div", { children: [_jsx(Label, { htmlFor: "code", children: "HS Code *" }), _jsx(Input, { id: "code", placeholder: "e.g. 720810", value: form.code ?? "", onChange: (e) => setForm((p) => ({ ...p, code: e.target.value, chapter: e.target.value.slice(0, 2), heading: e.target.value.slice(0, 4) })), className: "font-mono mt-1" })] }), _jsxs("div", { children: [_jsx(Label, { htmlFor: "desc", children: "Description" }), _jsx("textarea", { id: "desc", placeholder: "Description", value: form.description ?? "", onChange: (e) => setForm((p) => ({ ...p, description: e.target.value })), className: "w-full border rounded px-3 py-2 text-sm mt-1", rows: 2 })] }), _jsxs("label", { className: "flex items-center gap-2 text-sm", children: [_jsx("input", { type: "checkbox", checked: form.dg_related ?? false, onChange: (e) => setForm((p) => ({ ...p, dg_related: e.target.checked })), className: "rounded" }), "DG / IMDG related"] }), _jsxs("div", { children: [_jsx(Label, { htmlFor: "notes", children: "Restriction Notes" }), _jsx("textarea", { id: "notes", placeholder: "Restriction notes", value: form.restriction_notes ?? "", onChange: (e) => setForm((p) => ({ ...p, restriction_notes: e.target.value })), className: "w-full border rounded px-3 py-2 text-sm mt-1", rows: 2 })] })] }) }), _jsx(GenericModal, { open: viewOpen, onOpenChange: setViewOpen, title: `HS Code: ${viewItem?.code || ""}`, size: "md", confirmLabel: "TARIC Lookup", cancelLabel: "Close", onConfirm: () => {
                    if (viewItem?.code) {
                        window.open(`https://ec.europa.eu/taxation_customs/dds2/taric/taric_consultation.jsp?Lang=en&Taric=${viewItem.code}`, "_blank");
                    }
                }, children: viewItem && (_jsxs("div", { className: "space-y-3 p-6", children: [_jsxs("div", { children: [_jsx("p", { className: "text-xs text-muted-foreground", children: "Code" }), _jsx("p", { className: "font-mono font-bold text-primary", children: viewItem.code })] }), _jsxs("div", { className: "grid grid-cols-2 gap-3", children: [_jsxs("div", { children: [_jsx("p", { className: "text-xs text-muted-foreground", children: "Chapter" }), _jsx("p", { className: "font-mono text-sm", children: viewItem.chapter })] }), _jsxs("div", { children: [_jsx("p", { className: "text-xs text-muted-foreground", children: "Heading" }), _jsx("p", { className: "font-mono text-sm", children: viewItem.heading })] })] }), _jsxs("div", { children: [_jsx("p", { className: "text-xs text-muted-foreground", children: "Description" }), _jsx("p", { className: "text-sm", children: viewItem.description || "—" })] }), _jsxs("div", { children: [_jsx("p", { className: "text-xs text-muted-foreground", children: "DG Related" }), _jsx("p", { children: viewItem.dg_related ? _jsx(Badge, { variant: "destructive", children: "Yes" }) : _jsx("span", { className: "text-muted-foreground", children: "No" }) })] }), _jsxs("div", { children: [_jsx("p", { className: "text-xs text-muted-foreground", children: "Restrictions" }), _jsx("p", { className: "text-sm text-muted-foreground", children: viewItem.restriction_notes || "—" })] })] })) })] }));
}
