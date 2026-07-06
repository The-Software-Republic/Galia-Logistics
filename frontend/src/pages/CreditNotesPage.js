import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import api from "@/lib/api";
import { useToast } from "@/components/ui/toast";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, } from "@/components/ui/dialog";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, } from "@/components/ui/table";
import { FileText, DollarSign, CheckCircle2, Clock, Plus, Search, RefreshCw, ChevronLeft, ChevronRight, MoreHorizontal, Eye, Trash2, AlertTriangle, } from "lucide-react";
import { useI18n } from "@/i18n";
const STATUS_BADGE = {
    DRAFT: "secondary",
    ISSUED: "warning",
    APPLIED: "success",
};
const emptyForm = {
    invoice: "",
    credit_note_number: "",
    date: "",
    reason: "",
    amount: "",
    status: "DRAFT",
};
export default function CreditNotesPage({ embedded = false }) {
    const navigate = useNavigate();
    const { success, error } = useToast();
    const { locale } = useI18n();
    const isEs = locale === "es";
    const STATUS_LABEL = {
        DRAFT: isEs ? "Borrador" : "Draft",
        ISSUED: isEs ? "Emitida" : "Issued",
        APPLIED: isEs ? "Aplicada" : "Applied",
    };
    const ui = {
        title: isEs ? "Notas de crédito" : "Credit notes",
        description: isEs ? "Gestión de notas de crédito asociadas a facturas" : "Credit note management linked to invoices",
        create: isEs ? "Crear nota de crédito" : "Create credit note",
        totalNotes: isEs ? "Total notas" : "Total notes",
        notesCount: isEs ? "Notas registradas" : "Recorded notes",
        totalAmount: isEs ? "Importe total" : "Total amount",
        totalSum: isEs ? "Suma de todas las notas" : "Sum of all notes",
        applied: isEs ? "Aplicadas" : "Applied",
        appliedCount: isEs ? "Notas aplicadas" : "Applied notes",
        pending: isEs ? "Pendientes" : "Pending",
        pendingDesc: isEs ? "Borrador + Emitida" : "Draft + Issued",
        search: isEs ? "Buscar notas de crédito..." : "Search credit notes...",
        all: isEs ? "Todos" : "All",
        draft: isEs ? "Borrador" : "Draft",
        issued: isEs ? "Emitida" : "Issued",
        appliedStatus: isEs ? "Aplicada" : "Applied",
        pageSize: isEs ? "pag" : "page",
        number: isEs ? "N. Nota" : "Note #",
        invoiceRef: isEs ? "Factura Ref" : "Invoice ref",
        date: isEs ? "Fecha" : "Date",
        reason: isEs ? "Motivo" : "Reason",
        amount: isEs ? "Importe" : "Amount",
        status: isEs ? "Estado" : "Status",
        actions: isEs ? "Acciones" : "Actions",
        noResults: isEs ? "No se encontraron notas de crédito" : "No credit notes found",
        viewDetail: isEs ? "View details" : "View detail",
        delete: isEs ? "Eliminar" : "Delete",
        createTitle: isEs ? "Crear nota de crédito" : "Create credit note",
        createDesc: isEs ? "Complete los datos para crear una nueva nota de crédito." : "Fill in the data to create a new credit note.",
        invoice: isEs ? "Factura" : "Invoice",
        selectInvoice: isEs ? "Seleccionar factura" : "Select invoice",
        noteNumber: isEs ? "Número de nota" : "Note number",
        dateLabel: isEs ? "Fecha" : "Date",
        reasonLabel: isEs ? "Motivo" : "Reason",
        amountLabel: isEs ? "Importe" : "Amount",
        statusLabel: isEs ? "Estado" : "Status",
        cancel: isEs ? "Cancelar" : "Cancel",
        creating: isEs ? "Creando..." : "Creating...",
        deleteTitle: isEs ? "Eliminar nota de crédito" : "Delete credit note",
        deleteDesc: isEs ? "Esta acción no se puede deshacer. Se eliminará permanentemente la nota de crédito" : "This action cannot be undone. The credit note will be permanently deleted",
        showing: isEs ? "Mostrando" : "Showing",
        of: isEs ? "de" : "of",
        page: isEs ? "Pag." : "Page",
    };
    const [data, setData] = useState([]);
    const [count, setCount] = useState(0);
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [search, setSearch] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("__all__");
    const [createOpen, setCreateOpen] = useState(false);
    const [form, setForm] = useState(emptyForm);
    const [saving, setSaving] = useState(false);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deletingNote, setDeletingNote] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const [menuId, setMenuId] = useState(null);
    const [invoices, setInvoices] = useState([]);
    const [kpis, setKpis] = useState({ totalCount: 0, totalAmount: 0, applied: 0, pending: 0 });
    const totalPages = Math.max(1, Math.ceil(count / pageSize));
    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const params = { page, page_size: pageSize };
            if (statusFilter !== "__all__")
                params.status = statusFilter;
            if (debouncedSearch.trim())
                params.search = debouncedSearch.trim();
            const res = await api.get("/credit-notes/", { params });
            setData(res.data.results);
            setCount(res.data.count);
        }
        catch { /* */ }
        finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [page, pageSize, statusFilter, debouncedSearch]);
    const fetchKpis = useCallback(async () => {
        try {
            const res = await api.get("/credit-notes/", { params: { page_size: 1000 } });
            const all = res.data.results;
            const totalAmount = all.reduce((s, n) => s + parseFloat(n.amount), 0);
            const applied = all.filter(n => n.status === "APPLIED").length;
            const pending = all.filter(n => n.status === "DRAFT" || n.status === "ISSUED").length;
            setKpis({ totalCount: all.length, totalAmount, applied, pending });
        }
        catch { /* */ }
    }, []);
    useEffect(() => { fetchData(); }, [fetchData]);
    useEffect(() => { fetchKpis(); }, [fetchKpis]);
    useEffect(() => { setPage(1); }, [search, statusFilter, pageSize]);
    useEffect(() => {
        const timeout = window.setTimeout(() => {
            setDebouncedSearch(search);
        }, 450);
        return () => window.clearTimeout(timeout);
    }, [search]);
    useEffect(() => {
        api.get("/invoices/", { params: { page_size: 200 } })
            .then(res => setInvoices(res.data.results))
            .catch(() => { });
    }, []);
    const openDetail = (n) => {
        navigate(`/credit-notes/${n.id}`);
        setMenuId(null);
    };
    const openDelete = (n) => {
        setDeletingNote(n);
        setDeleteOpen(true);
        setMenuId(null);
    };
    const handleSave = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            await api.post("/credit-notes/", {
                invoice: form.invoice,
                credit_note_number: form.credit_note_number,
                date: form.date,
                reason: form.reason,
                amount: form.amount,
                status: form.status,
            });
            setCreateOpen(false);
            setForm(emptyForm);
            fetchData();
            fetchKpis();
            success(isEs ? "Nota de crédito creada correctamente" : "Credit note created successfully");
        }
        catch (err) {
            error(err.message || (isEs ? "Error al crear la nota de crédito" : "Error creating credit note"));
        }
        finally {
            setSaving(false);
        }
    };
    const handleDelete = async () => {
        if (!deletingNote)
            return;
        setDeleting(true);
        try {
            await api.delete(`/credit-notes/${deletingNote.id}/`);
            setDeleteOpen(false);
            setDeletingNote(null);
            fetchData();
            fetchKpis();
            success(isEs ? "Nota de crédito eliminada correctamente" : "Credit note deleted successfully");
        }
        catch (err) {
            error(err.message || (isEs ? "Error al eliminar la nota de crédito" : "Error deleting credit note"));
        }
        finally {
            setDeleting(false);
        }
    };
    function truncate(text, max) {
        if (text.length <= max)
            return text;
        return text.slice(0, max) + "...";
    }
    return (_jsxs("div", { className: "space-y-6", children: [!embedded && (_jsxs("div", { className: "rounded-2xl border bg-gradient-to-r from-primary/5 to-primary/10 p-6 shadow-sm flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between", children: [_jsxs("div", { children: [_jsxs("h1", { className: "text-2xl font-bold tracking-tight flex items-center gap-2", children: [_jsx(FileText, { className: "h-7 w-7 text-primary" }), ui.title] }), _jsx("p", { className: "text-sm text-muted-foreground mt-1", children: ui.description })] }), _jsxs("div", { className: "flex items-center gap-2", children: [_jsx(Button, { variant: "outline", size: "icon", onClick: () => { setRefreshing(true); fetchData(); fetchKpis(); }, children: _jsx(RefreshCw, { className: cn("h-4 w-4", refreshing && "animate-spin") }) }), _jsxs(Button, { onClick: () => { setForm(emptyForm); setCreateOpen(true); }, className: "gap-2", children: [_jsx(Plus, { className: "h-4 w-4" }), ui.create] })] })] })), _jsxs("div", { className: "grid gap-4 grid-cols-2 lg:grid-cols-4", children: [_jsx(Card, { children: _jsx(CardContent, { className: "p-4", children: _jsxs("div", { className: "flex items-center gap-3", children: [_jsx("div", { className: "rounded-lg bg-blue-100 dark:bg-blue-900/30 p-2.5", children: _jsx(FileText, { className: "h-5 w-5 text-blue-600 dark:text-blue-400" }) }), _jsxs("div", { children: [_jsx("p", { className: "text-xs text-muted-foreground font-medium", children: ui.totalNotes }), _jsx("p", { className: "text-lg font-bold", children: kpis.totalCount }), _jsx("p", { className: "text-xs text-muted-foreground", children: ui.notesCount })] })] }) }) }), _jsx(Card, { children: _jsx(CardContent, { className: "p-4", children: _jsxs("div", { className: "flex items-center gap-3", children: [_jsx("div", { className: "rounded-lg bg-green-100 dark:bg-green-900/30 p-2.5", children: _jsx(DollarSign, { className: "h-5 w-5 text-green-600 dark:text-green-400" }) }), _jsxs("div", { children: [_jsx("p", { className: "text-xs text-muted-foreground font-medium", children: ui.totalAmount }), _jsx("p", { className: "text-lg font-bold", children: formatCurrency(kpis.totalAmount) }), _jsx("p", { className: "text-xs text-muted-foreground", children: ui.totalSum })] })] }) }) }), _jsx(Card, { children: _jsx(CardContent, { className: "p-4", children: _jsxs("div", { className: "flex items-center gap-3", children: [_jsx("div", { className: "rounded-lg bg-emerald-100 dark:bg-emerald-900/30 p-2.5", children: _jsx(CheckCircle2, { className: "h-5 w-5 text-emerald-600 dark:text-emerald-400" }) }), _jsxs("div", { children: [_jsx("p", { className: "text-xs text-muted-foreground font-medium", children: ui.applied }), _jsx("p", { className: "text-lg font-bold", children: kpis.applied }), _jsx("p", { className: "text-xs text-muted-foreground", children: ui.appliedCount })] })] }) }) }), _jsx(Card, { children: _jsx(CardContent, { className: "p-4", children: _jsxs("div", { className: "flex items-center gap-3", children: [_jsx("div", { className: "rounded-lg bg-amber-100 dark:bg-amber-900/30 p-2.5", children: _jsx(Clock, { className: "h-5 w-5 text-amber-600 dark:text-amber-400" }) }), _jsxs("div", { children: [_jsx("p", { className: "text-xs text-muted-foreground font-medium", children: ui.pending }), _jsx("p", { className: "text-lg font-bold", children: kpis.pending }), _jsx("p", { className: "text-xs text-muted-foreground", children: ui.pendingDesc })] })] }) }) })] }), _jsxs("div", { className: "flex flex-wrap items-center gap-3", children: [_jsxs("div", { className: "relative flex-1 min-w-[200px] max-w-sm", children: [_jsx(Search, { className: "absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" }), _jsx(Input, { placeholder: ui.search, className: "pl-9", value: search, onChange: e => setSearch(e.target.value) })] }), _jsxs(Select, { value: statusFilter, onValueChange: v => setStatusFilter(v), children: [_jsx(SelectTrigger, { className: "w-[160px]", children: _jsx(SelectValue, {}) }), _jsxs(SelectContent, { children: [_jsx(SelectItem, { value: "__all__", children: ui.all }), _jsx(SelectItem, { value: "DRAFT", children: ui.draft }), _jsx(SelectItem, { value: "ISSUED", children: ui.issued }), _jsx(SelectItem, { value: "APPLIED", children: ui.appliedStatus })] })] }), _jsxs(Select, { value: String(pageSize), onValueChange: v => setPageSize(Number(v)), children: [_jsx(SelectTrigger, { className: "w-[110px]", children: _jsx(SelectValue, {}) }), _jsxs(SelectContent, { children: [_jsxs(SelectItem, { value: "10", children: ["10 / ", ui.pageSize] }), _jsxs(SelectItem, { value: "25", children: ["25 / ", ui.pageSize] }), _jsxs(SelectItem, { value: "50", children: ["50 / ", ui.pageSize] })] })] })] }), _jsxs(Card, { children: [_jsx("div", { className: "overflow-x-auto", children: _jsxs(Table, { children: [_jsx(TableHeader, { children: _jsxs(TableRow, { children: [_jsx(TableHead, { children: ui.number }), _jsx(TableHead, { children: ui.invoiceRef }), _jsx(TableHead, { children: ui.date }), _jsx(TableHead, { children: ui.reason }), _jsx(TableHead, { className: "text-right", children: ui.amount }), _jsx(TableHead, { children: ui.status }), _jsx(TableHead, { className: "text-right w-[80px]", children: ui.actions })] }) }), _jsx(TableBody, { children: loading ? (Array.from({ length: 5 }).map((_, i) => (_jsx(TableRow, { children: Array.from({ length: 7 }).map((_, j) => (_jsx(TableCell, { children: _jsx("div", { className: "h-4 w-full animate-pulse rounded bg-muted" }) }, j))) }, i)))) : data.length === 0 ? (_jsx(TableRow, { children: _jsx(TableCell, { colSpan: 7, className: "text-center py-10 text-muted-foreground", children: ui.noResults }) })) : (data.map(n => (_jsxs(TableRow, { className: "cursor-pointer hover:bg-muted/50", onClick: () => openDetail(n), children: [_jsx(TableCell, { className: "font-medium", children: n.credit_note_number }), _jsx(TableCell, { children: n.invoice_number }), _jsx(TableCell, { className: "text-sm text-muted-foreground", children: formatDate(n.date) }), _jsx(TableCell, { title: n.reason, children: truncate(n.reason, 40) }), _jsx(TableCell, { className: "text-right font-medium", children: formatCurrency(n.amount) }), _jsx(TableCell, { children: _jsx(Badge, { variant: STATUS_BADGE[n.status], children: STATUS_LABEL[n.status] }) }), _jsx(TableCell, { className: "text-right", onClick: e => e.stopPropagation(), children: _jsxs("div", { className: "relative", children: [_jsx(Button, { variant: "ghost", size: "icon", onClick: () => setMenuId(menuId === n.id ? null : n.id), children: _jsx(MoreHorizontal, { className: "h-4 w-4" }) }), menuId === n.id && (_jsxs("div", { className: "absolute right-0 top-full z-50 mt-1 w-48 rounded-md border bg-card shadow-lg py-1", children: [_jsxs("button", { className: "flex w-full items-center gap-2 px-3 py-2 text-sm hover:bg-accent", onClick: () => openDetail(n), children: [_jsx(Eye, { className: "h-4 w-4" }), " ", ui.viewDetail] }), _jsx("div", { className: "my-1 border-t" }), _jsxs("button", { className: "flex w-full items-center gap-2 px-3 py-2 text-sm hover:bg-accent text-destructive", onClick: () => openDelete(n), children: [_jsx(Trash2, { className: "h-4 w-4" }), " ", ui.delete] })] }))] }) })] }, n.id)))) })] }) }), _jsxs("div", { className: "flex items-center justify-between border-t px-4 py-3", children: [_jsxs("p", { className: "text-sm text-muted-foreground", children: [ui.showing, " ", count === 0 ? 0 : (page - 1) * pageSize + 1, "-", Math.min(page * pageSize, count), " ", ui.of, " ", count] }), _jsxs("div", { className: "flex items-center gap-1", children: [_jsx(Button, { variant: "outline", size: "icon", disabled: page <= 1, onClick: () => setPage(p => p - 1), children: _jsx(ChevronLeft, { className: "h-4 w-4" }) }), _jsxs("span", { className: "px-3 text-sm", children: [ui.page, " ", page, " ", ui.of, " ", totalPages] }), _jsx(Button, { variant: "outline", size: "icon", disabled: page >= totalPages, onClick: () => setPage(p => p + 1), children: _jsx(ChevronRight, { className: "h-4 w-4" }) })] })] })] }), menuId && _jsx("div", { className: "fixed inset-0 z-40", onClick: () => setMenuId(null) }), _jsx(Dialog, { open: createOpen, onOpenChange: setCreateOpen, children: _jsxs(DialogContent, { className: "sm:max-w-lg", children: [_jsxs(DialogHeader, { children: [_jsx(DialogTitle, { children: ui.createTitle }), _jsx(DialogDescription, { children: ui.createDesc })] }), _jsxs("form", { onSubmit: handleSave, className: "space-y-4", children: [_jsxs("div", { className: "space-y-2", children: [_jsx(Label, { children: ui.invoice }), _jsxs(Select, { value: form.invoice, onValueChange: val => setForm({ ...form, invoice: val }), children: [_jsx(SelectTrigger, { children: _jsx(SelectValue, { placeholder: ui.selectInvoice }) }), _jsx(SelectContent, { children: invoices.map(inv => (_jsxs(SelectItem, { value: inv.id, children: [inv.invoice_number, " - ", formatCurrency(inv.total)] }, inv.id))) })] })] }), _jsxs("div", { className: "space-y-2", children: [_jsx(Label, { htmlFor: "cn_number", children: ui.noteNumber }), _jsx(Input, { id: "cn_number", value: form.credit_note_number, onChange: e => setForm({ ...form, credit_note_number: e.target.value }), required: true, disabled: saving })] }), _jsxs("div", { className: "space-y-2", children: [_jsx(Label, { htmlFor: "cn_date", children: ui.dateLabel }), _jsx(Input, { id: "cn_date", type: "date", value: form.date, onChange: e => setForm({ ...form, date: e.target.value }), required: true, disabled: saving })] }), _jsxs("div", { className: "space-y-2", children: [_jsx(Label, { htmlFor: "cn_reason", children: ui.reasonLabel }), _jsx("textarea", { id: "cn_reason", className: "flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50", value: form.reason, onChange: e => setForm({ ...form, reason: e.target.value }), required: true, disabled: saving })] }), _jsxs("div", { className: "space-y-2", children: [_jsx(Label, { htmlFor: "cn_amount", children: ui.amountLabel }), _jsx(Input, { id: "cn_amount", type: "number", step: "0.01", value: form.amount, onChange: e => setForm({ ...form, amount: e.target.value }), required: true, disabled: saving })] }), _jsxs("div", { className: "space-y-2", children: [_jsx(Label, { children: ui.statusLabel }), _jsxs(Select, { value: form.status, onValueChange: val => setForm({ ...form, status: val }), children: [_jsx(SelectTrigger, { children: _jsx(SelectValue, {}) }), _jsxs(SelectContent, { children: [_jsx(SelectItem, { value: "DRAFT", children: ui.draft }), _jsx(SelectItem, { value: "ISSUED", children: ui.issued }), _jsx(SelectItem, { value: "APPLIED", children: ui.appliedStatus })] })] })] }), _jsxs("div", { className: "flex justify-end gap-2 pt-2", children: [_jsx(Button, { type: "button", variant: "outline", onClick: () => setCreateOpen(false), disabled: saving, children: ui.cancel }), _jsx(Button, { type: "submit", disabled: saving || !form.invoice || !form.credit_note_number, children: saving ? ui.creating : ui.create })] })] })] }) }), _jsx(Dialog, { open: deleteOpen, onOpenChange: setDeleteOpen, children: _jsxs(DialogContent, { className: "sm:max-w-md", children: [_jsxs(DialogHeader, { children: [_jsxs(DialogTitle, { className: "flex items-center gap-2 text-destructive", children: [_jsx(AlertTriangle, { className: "h-5 w-5" }), " ", ui.deleteTitle] }), _jsxs(DialogDescription, { children: [ui.deleteDesc, deletingNote && _jsxs("strong", { children: [" ", deletingNote.credit_note_number] }), " por importe de", " ", deletingNote && _jsx("strong", { children: formatCurrency(deletingNote.amount) }), "."] })] }), _jsxs("div", { className: "flex justify-end gap-2 pt-2", children: [_jsx(Button, { variant: "outline", onClick: () => setDeleteOpen(false), disabled: deleting, children: ui.cancel }), _jsx(Button, { variant: "destructive", onClick: handleDelete, disabled: deleting, children: deleting ? (isEs ? "Eliminando..." : "Deleting...") : ui.delete })] })] }) })] }));
}
