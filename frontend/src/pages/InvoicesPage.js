import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import api from "@/lib/api";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, } from "@/components/ui/select";
import { GenericModal } from "@/components/modals/GenericModal";
import { useI18n } from "@/i18n";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, } from "@/components/ui/table";
import { Plus, Search, RefreshCw, MoreHorizontal, Trash2, X, Eye, Download, FileText, DollarSign, AlertTriangle, Clock, Receipt, } from "lucide-react";
import { usePagination } from "@/hooks/usePagination";
import { Pagination } from "@/common/pagination";
import { useToast } from "@/components/ui/toast";
// === Config ===
const STATUS_BADGE = {
    DRAFT: "secondary",
    SENT: "default",
    PAID: "success",
    OVERDUE: "danger",
    CANCELLED: "destructive",
};
const STATUS_ICON = {
    DRAFT: FileText,
    SENT: Clock,
    PAID: DollarSign,
    OVERDUE: AlertTriangle,
    CANCELLED: X,
};
export default function InvoicesPage({ embedded = false }) {
    const navigate = useNavigate();
    const { locale } = useI18n();
    const isEs = locale === "es";
    const { success, error } = useToast();
    const ui = {
        export: isEs ? "Exportar" : "Export",
        create: isEs ? "Nueva factura" : "New invoice",
        pageSize: isEs ? "página" : "page",
        pdf: "PDF",
        search: isEs ? "Buscar por número, cliente..." : "Search by number, customer...",
        allStatuses: isEs ? "Todos los estados" : "All statuses",
        draft: isEs ? "Borrador" : "Draft",
        sent: isEs ? "Enviada" : "Sent",
        paid: isEs ? "Pagada" : "Paid",
        overdue: isEs ? "Vencida" : "Overdue",
        cancelled: isEs ? "Anulada" : "Cancelled",
        status: isEs ? "Estado" : "Status",
        noResults: isEs ? "No se encontraron facturas" : "No invoices found",
        viewDetail: isEs ? "View details" : "View detail",
        downloadPdf: isEs ? "Descargar PDF" : "Download PDF",
        delete: isEs ? "Eliminar" : "Delete",
        createTitle: isEs ? "Nueva factura" : "New invoice",
        createDesc: isEs ? "Selecciona un booking confirmado para generar la factura con sus líneas reales." : "Select a confirmed booking to generate the invoice with its real lines.",
        approvedQuotation: isEs ? "Booking" : "Booking",
        selectQuotation: isEs ? "Seleccionar booking" : "Select booking",
        cancel: isEs ? "Cancelar" : "Cancel",
        creating: isEs ? "Creando..." : "Creating...",
        createButton: isEs ? "Crear factura" : "Create invoice",
        sendEmail: isEs ? "Enviar por email" : "Send by email",
        sending: isEs ? "Enviando..." : "Sending...",
        sentQueued: isEs ? "Factura en cola de envío" : "Invoice queued for sending",
        sendError: isEs ? "Error al enviar la factura" : "Error sending invoice",
        sendStatusLabel: {
            NOT_SENT: isEs ? "No enviada" : "Not sent",
            PENDING: isEs ? "Enviando" : "Sending",
            SENT: isEs ? "Enviada" : "Sent",
            FAILED: isEs ? "Fallo de envío" : "Send failed",
        },
        deleteTitle: isEs ? "Eliminar factura" : "Delete invoice",
        deleteDesc: isEs ? "Esta accion no se puede deshacer. Se eliminara permanentemente la factura" : "This action cannot be undone. The invoice will be permanently deleted",
        deleteConfirm: isEs ? "Eliminar" : "Delete",
        showing: isEs ? "Mostrando" : "Showing",
        of: isEs ? "de" : "of",
        page: isEs ? "Pag." : "Page",
        created: isEs ? "La factura se ha creado correctamente" : "Invoice created successfully",
        createError: isEs ? "Error al crear la factura" : "Error creating invoice",
        deleted: isEs ? "La factura se ha eliminado correctamente" : "Invoice deleted successfully",
        deleteError: isEs ? "Error al eliminar la factura" : "Error deleting invoice",
        totalInvoiced: isEs ? "Facturado total" : "Total invoiced",
        paidLabel: isEs ? "Cobrado" : "Paid",
        pendingCollection: isEs ? "Pendiente de cobro" : "Pending collection",
        overdueInvoices: isEs ? "Facturas vencidas" : "Overdue invoices",
    };
    const statusLabel = (status) => ({
        DRAFT: ui.draft,
        SENT: ui.sent,
        PAID: ui.paid,
        OVERDUE: ui.overdue,
        CANCELLED: ui.cancelled,
    }[status]);
    // Data
    const [data, setData] = useState([]);
    const pagination = usePagination();
    const { count, page, pageSize, setCount, setPage, setPageSize } = pagination;
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    // Filters
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("__all__");
    // KPIs
    const [kpis, setKpis] = useState({
        totalInvoiced: 0,
        totalPaid: 0,
        pendingAmount: 0,
        overdueCount: 0,
        totalInvoices: 0,
    });
    // Create dialog
    const [createOpen, setCreateOpen] = useState(false);
    const [selectedBooking, setSelectedBooking] = useState("");
    const [confirmedBookings, setConfirmedBookings] = useState([]);
    const [saving, setSaving] = useState(false);
    const [sendingId, setSendingId] = useState(null);
    // Delete dialog
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deletingInvoice, setDeletingInvoice] = useState(null);
    const [deleting, setDeleting] = useState(false);
    // Actions menu
    const [menuInvoiceId, setMenuInvoiceId] = useState(null);
    // === Fetch ===
    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const params = { page, page_size: pageSize };
            if (statusFilter !== "__all__")
                params.status = statusFilter;
            if (search.trim())
                params.search = search.trim();
            const res = await api.get("/invoices/", { params });
            setData(res.data.results);
            setCount(res.data.count);
        }
        catch { /* */ }
        finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [page, pageSize, statusFilter, search]);
    const fetchKpis = useCallback(async () => {
        try {
            const res = await api.get("/invoices/", { params: { page_size: 1000 } });
            const all = res.data.results;
            const totalInvoiced = all
                .filter(i => i.status !== "CANCELLED")
                .reduce((s, i) => s + parseFloat(i.total), 0);
            const totalPaid = all
                .filter(i => i.status === "PAID")
                .reduce((s, i) => s + parseFloat(i.total), 0);
            const pendingAmount = all
                .filter(i => i.status === "SENT" || i.status === "OVERDUE")
                .reduce((s, i) => s + parseFloat(i.total), 0);
            const overdueCount = all.filter(i => i.status === "OVERDUE").length;
            setKpis({
                totalInvoiced,
                totalPaid,
                pendingAmount,
                overdueCount,
                totalInvoices: res.data.count,
            });
        }
        catch { /* */ }
    }, []);
    const fetchConfirmedBookings = useCallback(async () => {
        try {
            const res = await api.get("/bookings/", {
                params: { status: "confirmed", page_size: 200 },
            });
            setConfirmedBookings(res.data.results);
        }
        catch { /* */ }
    }, []);
    useEffect(() => { fetchData(); }, [fetchData]);
    useEffect(() => { fetchKpis(); fetchConfirmedBookings(); }, [fetchKpis, fetchConfirmedBookings]);
    useEffect(() => { setPage(1); }, [search, statusFilter, pageSize]);
    const handleExportCSV = async () => {
        try {
            const res = await api.get("/invoices/", { params: { page_size: 10000 } });
            const rows = res.data.results;
            const header = isEs ? "Numero;Fecha;Vencimiento;Cliente;Subtotal;IVA;Total;Estado\n" : "Number;Date;Due date;Customer;Subtotal;VAT;Total;Status\n";
            const csv = header + rows.map(r => `${r.invoice_number};${r.date};${r.due_date};${r.customer_name_frozen};${r.subtotal};${r.tax};${r.total};${r.status}`).join("\n");
            const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = "facturas.csv";
            a.click();
            URL.revokeObjectURL(url);
        }
        catch { /* */ }
    };
    // === Actions ===
    const openCreate = () => {
        setSelectedBooking("");
        setCreateOpen(true);
    };
    const openDetail = (inv) => {
        navigate(`/invoices/${inv.id}`);
        setMenuInvoiceId(null);
    };
    const openDelete = (inv) => {
        setDeletingInvoice(inv);
        setDeleteOpen(true);
        setMenuInvoiceId(null);
    };
    const handleCreate = async (e) => {
        e.preventDefault();
        if (!selectedBooking)
            return;
        setSaving(true);
        try {
            await api.post("/invoices/generate-from-booking/", { booking: selectedBooking });
            setCreateOpen(false);
            fetchData();
            fetchKpis();
            success(ui.created);
        }
        catch (err) {
            error(err.message || ui.createError);
        }
        finally {
            setSaving(false);
        }
    };
    const handleSendEmail = async (inv) => {
        setSendingId(inv.id);
        setMenuInvoiceId(null);
        try {
            await api.post(`/invoices/${inv.id}/send-email/`);
            success(ui.sentQueued);
            fetchData();
        }
        catch (err) {
            error(err.message || ui.sendError);
        }
        finally {
            setSendingId(null);
        }
    };
    const handleDelete = async () => {
        if (!deletingInvoice)
            return;
        setDeleting(true);
        try {
            await api.delete(`/invoices/${deletingInvoice.id}/`);
            setDeleteOpen(false);
            setDeletingInvoice(null);
            fetchData();
            fetchKpis();
            success(ui.deleted);
        }
        catch (err) {
            error(err.message || ui.deleteError);
        }
        finally {
            setDeleting(false);
        }
    };
    // === Render ===
    return (_jsxs("div", { className: "space-y-6", children: [!embedded && (_jsxs("div", { className: "rounded-2xl border bg-gradient-to-r from-primary/5 to-primary/10 p-6 shadow-sm flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between", children: [_jsxs("div", { children: [_jsxs("h1", { className: "text-2xl font-bold tracking-tight flex items-center gap-2", children: [_jsx(Receipt, { className: "h-7 w-7 text-primary" }), isEs ? "Facturas" : "Invoices"] }), _jsx("p", { className: "text-sm text-muted-foreground mt-1", children: isEs ? "Gestión de facturación y cobros" : "Billing and collections management" })] }), _jsxs("div", { className: "flex items-center gap-2", children: [_jsx(Button, { variant: "outline", size: "icon", onClick: () => { setRefreshing(true); fetchData(); fetchKpis(); }, children: _jsx(RefreshCw, { className: cn("h-4 w-4", refreshing && "animate-spin") }) }), _jsxs(Button, { variant: "outline", onClick: handleExportCSV, className: "gap-2", children: [_jsx(Download, { className: "h-4 w-4" }), " ", ui.export] }), _jsxs(Button, { onClick: openCreate, className: "gap-2", children: [_jsx(Plus, { className: "h-4 w-4" }), ui.create] })] })] })), _jsxs("div", { className: "grid gap-4 grid-cols-2 lg:grid-cols-4", children: [_jsx(Card, { children: _jsx(CardContent, { className: "p-4", children: _jsxs("div", { className: "flex items-center gap-3", children: [_jsx("div", { className: "rounded-lg bg-green-100 dark:bg-green-900/30 p-2.5", children: _jsx(DollarSign, { className: "h-5 w-5 text-green-600 dark:text-green-400" }) }), _jsxs("div", { children: [_jsx("p", { className: "text-xs text-muted-foreground font-medium", children: ui.totalInvoiced }), _jsx("p", { className: "text-lg font-bold", children: formatCurrency(kpis.totalInvoiced) }), _jsxs("p", { className: "text-xs text-muted-foreground", children: [ui.paidLabel, ": ", formatCurrency(kpis.totalPaid)] })] })] }) }) }), _jsx(Card, { children: _jsx(CardContent, { className: "p-4", children: _jsxs("div", { className: "flex items-center gap-3", children: [_jsx("div", { className: "rounded-lg bg-blue-100 dark:bg-blue-900/30 p-2.5", children: _jsx(Clock, { className: "h-5 w-5 text-blue-600 dark:text-blue-400" }) }), _jsxs("div", { children: [_jsx("p", { className: "text-xs text-muted-foreground font-medium", children: ui.pendingCollection }), _jsx("p", { className: "text-lg font-bold", children: formatCurrency(kpis.pendingAmount) }), _jsx("p", { className: "text-xs text-muted-foreground", children: isEs ? "Enviadas + vencidas" : "Sent + overdue" })] })] }) }) }), _jsx(Card, { children: _jsx(CardContent, { className: "p-4", children: _jsxs("div", { className: "flex items-center gap-3", children: [_jsx("div", { className: "rounded-lg bg-red-100 dark:bg-red-900/30 p-2.5", children: _jsx(AlertTriangle, { className: "h-5 w-5 text-red-600 dark:text-red-400" }) }), _jsxs("div", { children: [_jsx("p", { className: "text-xs text-muted-foreground font-medium", children: ui.overdueInvoices }), _jsx("p", { className: "text-lg font-bold text-red-600 dark:text-red-400", children: kpis.overdueCount }), _jsx("p", { className: "text-xs text-muted-foreground", children: isEs ? "Requieren atención" : "Require attention" })] })] }) }) }), _jsx(Card, { children: _jsx(CardContent, { className: "p-4", children: _jsxs("div", { className: "flex items-center gap-3", children: [_jsx("div", { className: "rounded-lg bg-purple-100 dark:bg-purple-900/30 p-2.5", children: _jsx(FileText, { className: "h-5 w-5 text-purple-600 dark:text-purple-400" }) }), _jsxs("div", { children: [_jsx("p", { className: "text-xs text-muted-foreground font-medium", children: isEs ? "Total facturas" : "Total invoices" }), _jsx("p", { className: "text-lg font-bold", children: kpis.totalInvoices }), _jsx("p", { className: "text-xs text-muted-foreground", children: isEs ? "Registradas en el sistema" : "Registered in the system" })] })] }) }) })] }), _jsxs("div", { className: "flex flex-wrap items-center gap-3", children: [_jsxs("div", { className: "relative flex-1 min-w-[200px] max-w-sm", children: [_jsx(Search, { className: "absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" }), _jsx(Input, { placeholder: ui.search, className: "pl-9", value: search, onChange: e => setSearch(e.target.value) })] }), _jsxs(Select, { value: statusFilter, onValueChange: v => setStatusFilter(v), children: [_jsx(SelectTrigger, { className: "w-[160px]", children: _jsx(SelectValue, {}) }), _jsxs(SelectContent, { children: [_jsx(SelectItem, { value: "__all__", children: ui.allStatuses }), _jsx(SelectItem, { value: "DRAFT", children: ui.draft }), _jsx(SelectItem, { value: "SENT", children: ui.sent }), _jsx(SelectItem, { value: "PAID", children: ui.paid }), _jsx(SelectItem, { value: "OVERDUE", children: ui.overdue }), _jsx(SelectItem, { value: "CANCELLED", children: ui.cancelled })] })] }), _jsxs(Select, { value: String(pageSize), onValueChange: v => setPageSize(Number(v)), children: [_jsx(SelectTrigger, { className: "w-[110px]", children: _jsx(SelectValue, {}) }), _jsxs(SelectContent, { children: [_jsxs(SelectItem, { value: "10", children: ["10 / ", ui.pageSize] }), _jsxs(SelectItem, { value: "25", children: ["25 / ", ui.pageSize] }), _jsxs(SelectItem, { value: "50", children: ["50 / ", ui.pageSize] })] })] })] }), _jsxs(Card, { children: [_jsx("div", { className: "overflow-x-auto", children: _jsxs(Table, { children: [_jsx(TableHeader, { children: _jsxs(TableRow, { children: [_jsx(TableHead, { children: isEs ? "N. factura" : "Invoice #" }), _jsx(TableHead, { children: isEs ? "Cliente" : "Customer" }), _jsx(TableHead, { children: isEs ? "NIF" : "Tax ID" }), _jsx(TableHead, { className: "text-right", children: "Total" }), _jsx(TableHead, { children: ui.status }), _jsx(TableHead, { children: isEs ? "Fecha" : "Date" }), _jsx(TableHead, { children: isEs ? "Vencimiento" : "Due date" }), _jsx(TableHead, { children: ui.pdf }), _jsx(TableHead, { children: isEs ? "Envío" : "Send" }), _jsx(TableHead, { className: "text-right w-[80px]", children: isEs ? "Acciones" : "Actions" })] }) }), _jsx(TableBody, { children: loading ? (Array.from({ length: 5 }).map((_, i) => (_jsx(TableRow, { children: Array.from({ length: 10 }).map((_, j) => (_jsx(TableCell, { children: _jsx("div", { className: "h-4 w-full animate-pulse rounded bg-muted" }) }, j))) }, i)))) : data.length === 0 ? (_jsx(TableRow, { children: _jsx(TableCell, { colSpan: 10, className: "text-center py-10 text-muted-foreground", children: ui.noResults }) })) : (data.map(inv => {
                                        const StatusIcon = STATUS_ICON[inv.status];
                                        return (_jsxs(TableRow, { className: "cursor-pointer hover:bg-muted/50", onClick: () => openDetail(inv), children: [_jsx(TableCell, { className: "font-medium font-mono", children: inv.invoice_number }), _jsx(TableCell, { className: "font-medium", children: inv.customer_name_frozen }), _jsx(TableCell, { className: "text-sm text-muted-foreground", children: inv.customer_tax_id_frozen }), _jsxs(TableCell, { className: "text-right font-medium", children: [formatCurrency(inv.total), " ", inv.currency_code] }), _jsx(TableCell, { children: _jsxs(Badge, { variant: STATUS_BADGE[inv.status], className: "gap-1", children: [_jsx(StatusIcon, { className: "h-3 w-3" }), statusLabel(inv.status)] }) }), _jsx(TableCell, { className: "text-sm text-muted-foreground", children: formatDate(inv.date) }), _jsx(TableCell, { className: "text-sm text-muted-foreground", children: formatDate(inv.due_date) }), _jsx(TableCell, { onClick: e => e.stopPropagation(), children: inv.pdf_file ? (_jsx("a", { href: inv.pdf_file, target: "_blank", rel: "noopener noreferrer", children: _jsx(Button, { variant: "ghost", size: "icon", title: ui.downloadPdf, children: _jsx(Download, { className: "h-4 w-4" }) }) })) : (_jsx("span", { className: "text-xs text-muted-foreground", children: "--" })) }), _jsx(TableCell, { onClick: e => e.stopPropagation(), children: _jsx(Badge, { variant: inv.send_status === "SENT" ? "success" : inv.send_status === "FAILED" ? "destructive" : "secondary", children: ui.sendStatusLabel[inv.send_status] }) }), _jsx(TableCell, { className: "text-right", onClick: e => e.stopPropagation(), children: _jsxs("div", { className: "relative", children: [_jsx(Button, { variant: "ghost", size: "icon", onClick: () => setMenuInvoiceId(menuInvoiceId === inv.id ? null : inv.id), children: _jsx(MoreHorizontal, { className: "h-4 w-4" }) }), menuInvoiceId === inv.id && (_jsxs("div", { className: "absolute right-0 top-full z-50 mt-1 w-48 rounded-md border bg-card shadow-lg py-1", children: [_jsxs("button", { className: "flex w-full items-center gap-2 px-3 py-2 text-sm hover:bg-accent", onClick: () => openDetail(inv), children: [_jsx(Eye, { className: "h-4 w-4" }), " ", ui.viewDetail] }), _jsxs("button", { className: "flex w-full items-center gap-2 px-3 py-2 text-sm hover:bg-accent disabled:opacity-50", disabled: sendingId === inv.id, onClick: () => handleSendEmail(inv), children: [_jsx(FileText, { className: "h-4 w-4" }), " ", sendingId === inv.id ? ui.sending : ui.sendEmail] }), inv.pdf_file && (_jsxs("a", { href: inv.pdf_file, target: "_blank", rel: "noopener noreferrer", className: "flex w-full items-center gap-2 px-3 py-2 text-sm hover:bg-accent", onClick: () => setMenuInvoiceId(null), children: [_jsx(Download, { className: "h-4 w-4" }), " ", ui.downloadPdf] })), _jsx("div", { className: "my-1 border-t" }), _jsxs("button", { className: "flex w-full items-center gap-2 px-3 py-2 text-sm hover:bg-accent text-destructive", onClick: () => openDelete(inv), children: [_jsx(Trash2, { className: "h-4 w-4" }), " ", ui.delete] })] }))] }) })] }, inv.id));
                                    })) })] }) }), _jsx(Pagination, { pagination: pagination })] }), menuInvoiceId && _jsx("div", { className: "fixed inset-0 z-40", onClick: () => setMenuInvoiceId(null) }), _jsx(GenericModal, { open: createOpen, onOpenChange: setCreateOpen, title: ui.createTitle, description: ui.createDesc, maxWidth: "sm:max-w-lg", children: _jsxs("form", { onSubmit: handleCreate, className: "space-y-4", children: [_jsxs("div", { className: "space-y-2", children: [_jsx(Label, { children: ui.approvedQuotation }), _jsxs(Select, { value: selectedBooking, onValueChange: v => setSelectedBooking(v), children: [_jsx(SelectTrigger, { children: _jsx(SelectValue, { placeholder: ui.selectQuotation }) }), _jsx(SelectContent, { children: confirmedBookings.map(b => (_jsxs(SelectItem, { value: b.id, children: [b.booking_number, " - ", b.customer_party_name] }, b.id))) })] })] }), _jsxs("div", { className: "flex justify-end gap-2 pt-2", children: [_jsx(Button, { type: "button", variant: "outline", onClick: () => setCreateOpen(false), disabled: saving, children: ui.cancel }), _jsx(Button, { type: "submit", disabled: saving || !selectedBooking, children: saving ? ui.creating : ui.createButton })] })] }) }), _jsx(GenericModal, { open: deleteOpen, onOpenChange: setDeleteOpen, title: ui.deleteTitle, icon: _jsx(AlertTriangle, { className: "h-5 w-5" }), confirmVariant: "destructive", confirmLabel: ui.deleteConfirm, description: _jsxs(_Fragment, { children: [ui.deleteDesc, deletingInvoice && _jsxs("strong", { children: [" ", deletingInvoice.invoice_number] }), " de", " ", deletingInvoice && _jsx("strong", { children: deletingInvoice.customer_name_frozen }), " por un total de", " ", deletingInvoice && _jsx("strong", { children: formatCurrency(deletingInvoice.total) }), "."] }), onConfirm: handleDelete })] }));
}
