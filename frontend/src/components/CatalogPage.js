import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
/**
 * CatalogPage — wrapper genérico para páginas de catálogos/maestros de referencia.
 * Carga datos de un endpoint, permite búsqueda y renderiza filas via render prop.
 * Para catálogos estáticos (Incoterms, Containers…) canCreate=false.
 */
import { useEffect, useMemo, useState } from "react";
import { Plus } from "lucide-react";
import api from "@/lib/api";
import { PaginaListaGen } from "@/components/PaginaListaGen";
import { GenericModal } from "@/components/modals/GenericModal";
export function CatalogPage({ eyebrow = "Catálogos", title, description = "", endpoint, columns, renderRow, searchFields, stats, canCreate = false, canEdit = false, renderForm, emptyForm = {}, formTitle, embedded = false, }) {
    const [items, setItems] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(false);
    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [form, setForm] = useState(emptyForm);
    const [error, setError] = useState(null);
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(15);
    async function load() {
        setLoading(true);
        try {
            const res = await api.get(`${endpoint}?page_size=10000`);
            setItems(res.data.results ?? res.data);
        }
        catch { /* ignore */ }
        finally {
            setLoading(false);
        }
    }
    useEffect(() => { void load(); }, [endpoint]);
    const filtered = useMemo(() => {
        if (!search)
            return items;
        const q = search.toLowerCase();
        return items.filter((item) => searchFields
            ? searchFields(item).toLowerCase().includes(q)
            : JSON.stringify(item).toLowerCase().includes(q));
    }, [items, search, searchFields]);
    useEffect(() => { setPage(1); }, [filtered]);
    const totalPages = Math.ceil(filtered.length / pageSize);
    const start = (page - 1) * pageSize;
    const visible = useMemo(() => filtered.slice(start, start + pageSize), [filtered, page, pageSize, start]);
    function openCreate() {
        setEditing(null);
        setForm(emptyForm);
        setError(null);
        setFormOpen(true);
    }
    function openEdit(item) {
        setEditing(item);
        setForm(item);
        setError(null);
        setFormOpen(true);
    }
    async function save() {
        try {
            if (editing)
                await api.patch(`${endpoint}${editing.id}/`, form);
            else
                await api.post(endpoint, form);
            setFormOpen(false);
            await load();
        }
        catch (e) {
            setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error");
        }
    }
    const computedStats = stats ?? [{ label: "Total", value: items.length }];
    const actions = canCreate
        ? [{ label: "New", onClick: openCreate, icon: _jsx(Plus, { className: "h-4 w-4" }) }]
        : [];
    return (_jsxs(_Fragment, { children: [_jsx(PaginaListaGen, { hideHeader: embedded, eyebrow: eyebrow, title: title, description: description, stats: computedStats, actions: actions, searchValue: search, onSearchChange: setSearch, pageSize: pageSize, onPageSizeChange: setPageSize, onReset: () => { setSearch(""); setPage(1); }, tableTitle: title, tableDescription: `${visible.length} of ${filtered.length}`, totalCount: filtered.length, page: page, totalPages: totalPages, onPrevPage: () => setPage(p => Math.max(1, p - 1)), onNextPage: () => setPage(p => Math.min(totalPages, p + 1)), columns: columns, onRowDoubleClick: canEdit ? (i) => { const it = visible[i]; if (it)
                    openEdit(it); } : undefined, onRowLongPress: canEdit ? (i) => { const it = visible[i]; if (it)
                    openEdit(it); } : undefined, children: visible.map((item) => renderRow(item, canEdit ? openEdit : undefined)) }), (canCreate || canEdit) && renderForm && (_jsx(GenericModal, { open: formOpen, onOpenChange: (o) => !o && setFormOpen(false), title: formTitle ?? title, maxWidth: "sm:max-w-lg", children: _jsxs("div", { className: "space-y-3", children: [renderForm(form, setForm, editing), error && _jsx("p", { className: "text-sm text-red-500", children: error }), _jsx("button", { className: "w-full rounded bg-primary px-4 py-2 text-primary-foreground", onClick: () => void save(), disabled: loading, children: editing ? "Save" : "Create" })] }) }))] }));
}
