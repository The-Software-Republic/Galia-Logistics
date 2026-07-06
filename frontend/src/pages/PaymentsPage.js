import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import api from "@/lib/api";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, } from "@/components/ui/select";
import { PlantillaListaGen } from "@/components/PlantillaListaGen";
import { GenericModal } from "@/components/modals/GenericModal";
import { useI18n } from "@/i18n";
import { DollarSign, FileText, CreditCard, Banknote, Building2, } from "lucide-react";
import { useToast } from "@/components/ui/toast";
// === Config ===
const METHOD_BADGE = {
    TRANSFER: "default",
    CASH: "secondary",
    CARD: "success",
};
const METHOD_ICON = {
    TRANSFER: Building2,
    CASH: Banknote,
    CARD: CreditCard,
};
const STATUS_BADGE = {
    PENDING: "warning",
    COMPLETED: "success",
    FAILED: "danger",
};
const emptyForm = { invoice: "", amount: "", date: "", method: "TRANSFER" };
export default function PaymentsPage({ embedded = false } = {}) {
    const { locale } = useI18n();
    const isEs = locale === "es";
    const ui = {
        title: isEs ? "Pagos" : "Payments",
        description: isEs ? "Seguimiento y control de cobros y pagos." : "Collections and payments tracking.",
        newPayment: isEs ? "Nuevo pago" : "New payment",
        searchInvoice: isEs ? "Buscar por número de factura..." : "Search by invoice number...",
        allStatuses: isEs ? "Todos los estados" : "All statuses",
        allMethods: isEs ? "Todos los métodos" : "All methods",
        invoice: isEs ? "Factura" : "Invoice",
        amount: isEs ? "Importe" : "Amount",
        method: isEs ? "Método" : "Method",
        status: isEs ? "Estado" : "Status",
        date: isEs ? "Fecha" : "Date",
        newDialogTitle: isEs ? "Nuevo pago" : "New payment",
        newDialogDescription: isEs ? "Registra un nuevo pago asociado a una factura." : "Register a new payment linked to an invoice.",
        invoiceLabel: isEs ? "Factura *" : "Invoice *",
        invoicePlaceholder: isEs ? "Seleccionar factura" : "Select invoice",
        amountLabel: isEs ? "Importe (EUR) *" : "Amount (EUR) *",
        dateLabel: isEs ? "Fecha" : "Date",
        paymentMethod: isEs ? "Método de pago" : "Payment method",
        cancel: isEs ? "Cancelar" : "Cancel",
        createPayment: isEs ? "Crear pago" : "Create payment",
        deletingTitle: isEs ? "Eliminar pago" : "Delete payment",
        deleteWarning: isEs ? "Esta accion no se puede deshacer. Se eliminara permanentemente el pago" : "This action cannot be undone. The payment will be permanently deleted",
        pendingInvoices: isEs ? "No hay facturas enviadas pendientes de pago" : "No sent invoices pending payment",
        greaterThanZero: isEs ? "El importe debe ser mayor que 0" : "Amount must be greater than 0",
    };
    // Data
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);
    // Filters
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("__all__");
    const [methodFilter, setMethodFilter] = useState("__all__");
    // Crear dialog
    const [formOpen, setFormOpen] = useState(false);
    const [form, setForm] = useState(emptyForm);
    const [saving, setSaving] = useState(false);
    // Invoices lookup
    const [invoices, setInvoices] = useState([]);
    // Eliminar dialog
    const [deleteOpen, setEliminarOpen] = useState(false);
    const [deletingPayment, setDeletingPayment] = useState(null);
    const navigate = useNavigate();
    const { success, error } = useToast();
    const methodLabel = (method) => {
        if (method === "TRANSFER")
            return isEs ? "Transferencia" : "Transfer";
        if (method === "CASH")
            return isEs ? "Efectivo" : "Cash";
        return isEs ? "Tarjeta" : "Card";
    };
    const statusLabel = (status) => {
        if (status === "PENDING")
            return isEs ? "Pendiente" : "Pending";
        if (status === "COMPLETED")
            return isEs ? "Completado" : "Completed";
        return isEs ? "Fallido" : "Failed";
    };
    // === Fetch ===
    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const params = {};
            if (statusFilter !== "__all__")
                params.status = statusFilter;
            if (methodFilter !== "__all__")
                params.method = methodFilter;
            if (search.trim())
                params.search = search.trim();
            const res = await api.get("/payments/", { params });
            setData(res.data.results || []);
        }
        catch { /* */ }
        finally {
            setLoading(false);
        }
    }, [search, statusFilter, methodFilter]);
    const fetchInvoices = useCallback(async () => {
        try {
            const res = await api.get("/invoices/", { params: { page_size: 1000000 } });
            setInvoices(res.data.results || []);
        }
        catch { /* */ }
    }, []);
    useEffect(() => { fetchData(); }, [fetchData]);
    useEffect(() => { fetchInvoices(); }, [fetchInvoices]);
    // === Actions ===
    const openCrear = () => { setForm(emptyForm); setFormOpen(true); };
    const openDetail = (p) => {
        navigate(`/payments/${p.id}`);
    };
    const openEliminar = (p) => {
        setDeletingPayment(p);
        setEliminarOpen(true);
    };
    const handleSave = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            await api.post("/payments/", {
                invoice: form.invoice,
                amount: form.amount,
                date: form.date,
                method: form.method,
            });
            setFormOpen(false);
            fetchData();
            success(isEs ? "El pago se ha creado correctamente" : "Payment created successfully");
        }
        catch (err) {
            error(err.message);
        }
        finally {
            setSaving(false);
        }
    };
    const handleEliminar = async () => {
        if (!deletingPayment)
            return;
        try {
            await api.delete(`/payments/${deletingPayment.id}/`);
            setEliminarOpen(false);
            setDeletingPayment(null);
            fetchData();
            success(isEs ? "El pago se ha eliminado correctamente" : "Payment deleted successfully");
        }
        catch (err) {
            error(err.message);
        }
    };
    // === Render ===
    return (_jsxs(_Fragment, { children: [_jsxs("div", { className: "space-y-4 p-6", children: [_jsxs("div", { className: "flex flex-wrap items-center gap-3", children: [_jsxs(Select, { value: statusFilter, onValueChange: v => setStatusFilter(v), children: [_jsx(SelectTrigger, { className: "w-[160px]", children: _jsx(SelectValue, {}) }), _jsxs(SelectContent, { children: [_jsx(SelectItem, { value: "__all__", children: ui.allStatuses }), _jsx(SelectItem, { value: "PENDING", children: isEs ? "Pendiente" : "Pending" }), _jsx(SelectItem, { value: "COMPLETED", children: isEs ? "Completado" : "Completed" }), _jsx(SelectItem, { value: "FAILED", children: isEs ? "Fallido" : "Failed" })] })] }), _jsxs(Select, { value: methodFilter, onValueChange: v => setMethodFilter(v), children: [_jsx(SelectTrigger, { className: "w-[170px]", children: _jsx(SelectValue, {}) }), _jsxs(SelectContent, { children: [_jsx(SelectItem, { value: "__all__", children: ui.allMethods }), _jsx(SelectItem, { value: "TRANSFER", children: methodLabel("TRANSFER") }), _jsx(SelectItem, { value: "CASH", children: methodLabel("CASH") }), _jsx(SelectItem, { value: "CARD", children: methodLabel("CARD") })] })] })] }), _jsx(PlantillaListaGen, { items: data, loading: loading, hideHeader: embedded, columns: [
                            {
                                key: "invoice_number",
                                label: ui.invoice,
                                sortable: true,
                                render: (v, p) => (_jsxs("div", { className: "flex items-center gap-2", children: [_jsx(FileText, { className: "h-4 w-4 text-muted-foreground" }), v] })),
                            },
                            { key: "amount", label: ui.amount, sortable: true, render: (v) => _jsx("span", { className: "font-medium", children: formatCurrency(v) }) },
                            {
                                key: "method",
                                label: ui.method,
                                sortable: true,
                                render: (v) => {
                                    const MethodIcon = METHOD_ICON[v];
                                    return (_jsxs(Badge, { variant: METHOD_BADGE[v], className: "gap-1", children: [_jsx(MethodIcon, { className: "h-3 w-3" }), methodLabel(v)] }));
                                },
                            },
                            {
                                key: "status",
                                label: ui.status,
                                sortable: true,
                                render: (v) => _jsx(Badge, { variant: STATUS_BADGE[v], children: statusLabel(v) }),
                            },
                            { key: "date", label: ui.date, sortable: true, render: (v) => _jsx("span", { className: "text-sm text-muted-foreground", children: formatDate(v) }) },
                        ], title: ui.title, description: ui.description, icon: _jsx(DollarSign, { className: "h-6 w-6" }), onSearch: setSearch, onCreate: openCrear, onView: openDetail, onDelete: openEliminar, getItemId: (p) => p.id, labels: {
                            search: ui.searchInvoice,
                            create: ui.newPayment,
                        } })] }), _jsx(GenericModal, { open: formOpen, onOpenChange: setFormOpen, title: ui.newDialogTitle, description: ui.newDialogDescription, children: _jsxs("form", { onSubmit: handleSave, className: "space-y-4", children: [_jsxs("div", { className: "space-y-2", children: [_jsx(Label, { children: ui.invoiceLabel }), _jsxs(Select, { value: form.invoice, onValueChange: val => setForm({ ...form, invoice: val }), children: [_jsx(SelectTrigger, { children: _jsx(SelectValue, { placeholder: ui.invoicePlaceholder }) }), _jsx(SelectContent, { children: invoices.filter(inv => inv.status === "SENT" || inv.status === "OVERDUE").map(inv => (_jsxs(SelectItem, { value: inv.id, children: [inv.invoice_number, " - ", formatCurrency(inv.total), " (", inv.status === "OVERDUE" ? (isEs ? "Vencida" : "Overdue") : (isEs ? "Enviada" : "Sent"), ")"] }, inv.id))) })] }), invoices.filter(inv => inv.status === "SENT" || inv.status === "OVERDUE").length === 0 && _jsx("p", { className: "text-xs text-amber-600", children: ui.pendingInvoices })] }), _jsxs("div", { className: "space-y-2", children: [_jsx(Label, { htmlFor: "pay_amount", children: ui.amountLabel }), _jsx(Input, { id: "pay_amount", type: "number", step: "0.01", min: "0.01", placeholder: "0.00", value: form.amount, onChange: e => setForm({ ...form, amount: e.target.value }), required: true, disabled: saving }), form.amount && parseFloat(form.amount) <= 0 && _jsx("p", { className: "text-xs text-red-600", children: ui.greaterThanZero })] }), _jsxs("div", { className: "space-y-2", children: [_jsx(Label, { htmlFor: "pay_date", children: ui.dateLabel }), _jsx(Input, { id: "pay_date", type: "date", value: form.date, onChange: e => setForm({ ...form, date: e.target.value }), required: true, disabled: saving })] }), _jsxs("div", { className: "space-y-2", children: [_jsx(Label, { children: ui.paymentMethod }), _jsxs(Select, { value: form.method, onValueChange: val => setForm({ ...form, method: val }), children: [_jsx(SelectTrigger, { children: _jsx(SelectValue, {}) }), _jsxs(SelectContent, { children: [_jsx(SelectItem, { value: "TRANSFER", children: methodLabel("TRANSFER") }), _jsx(SelectItem, { value: "CASH", children: methodLabel("CASH") }), _jsx(SelectItem, { value: "CARD", children: methodLabel("CARD") })] })] })] }), _jsxs("div", { className: "flex justify-end gap-2 pt-2", children: [_jsx(Button, { type: "button", variant: "outline", onClick: () => setFormOpen(false), disabled: saving, children: ui.cancel }), _jsx(Button, { type: "submit", disabled: saving || !form.invoice || !form.amount || parseFloat(form.amount) <= 0 || !form.date, className: "gap-2", children: saving ? (isEs ? "Guardando..." : "Saving...") : ui.createPayment })] })] }) }), _jsx(GenericModal, { open: deleteOpen, onOpenChange: v => { if (!v) {
                    setEliminarOpen(false);
                    setDeletingPayment(null);
                } }, title: ui.deletingTitle, confirmVariant: "destructive", confirmLabel: ui.deletingTitle, description: _jsxs(_Fragment, { children: [ui.deleteWarning, deletingPayment ? _jsxs(_Fragment, { children: [" de la factura ", _jsx("strong", { children: deletingPayment.invoice_number }), " por ", _jsx("strong", { children: formatCurrency(deletingPayment.amount) })] }) : "", "."] }), onConfirm: handleEliminar })] }));
}
