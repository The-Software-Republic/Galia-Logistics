import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "@/lib/api";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, } from "@/components/ui/select";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger, TabsContent, } from "@/components/ui/tabs";
import { GenericModal } from "@/components/modals/GenericModal";
import { ArrowLeft, FileText, DollarSign, AlertTriangle, Building2, Calendar, Download, Trash2, TrendingUp, Activity, CheckCircle, XCircle, Send, CreditCard, Banknote, Plus, } from "lucide-react";
import { RoundedDisplay } from "@/components/RoundedDisplay";
import { useToast } from "@/components/ui/toast";
import { useI18n } from "@/i18n";
const STATUS_BADGE = {
    DRAFT: "secondary",
    SENT: "default",
    PAID: "success",
    OVERDUE: "danger",
    CANCELLED: "destructive",
};
const STATUS_ICON = {
    DRAFT: FileText,
    SENT: Send,
    PAID: CheckCircle,
    OVERDUE: AlertTriangle,
    CANCELLED: XCircle,
};
const METHOD_ICON = {
    TRANSFER: Building2,
    CASH: Banknote,
    CARD: CreditCard,
};
const PAYMENT_STATUS_BADGE = {
    PENDING: "secondary",
    COMPLETED: "success",
    FAILED: "danger",
};
function InvoiceStepper({ currentStatus }) {
    const { locale } = useI18n();
    // Map status to step index
    const statusOrder = {
        DRAFT: 0,
        SENT: 1,
        PAID: 2,
        OVERDUE: 1, // Overdue is a variant of SENT (waiting payment)
        CANCELLED: -1,
    };
    const currentIdx = statusOrder[currentStatus];
    const isCancelled = currentStatus === "CANCELLED";
    const isOverdue = currentStatus === "OVERDUE";
    const stepLabels = isEs
        ? {
            DRAFT: "Borrador",
            SENT: "Enviada",
            PAID: "Pagada",
            CANCELLED: "Anulada",
        }
        : {
            DRAFT: "Draft",
            SENT: "Sent",
            PAID: "Paid",
            CANCELLED: "Cancelled",
        };
    const timelineSteps = [
        { status: "DRAFT", label: stepLabels.DRAFT },
        { status: "SENT", label: stepLabels.SENT },
        { status: "PAID", label: stepLabels.PAID },
    ];
    const overdueLabel = isEs ? "Vencida" : "Overdue";
    if (isCancelled) {
        return (_jsxs("div", { className: "flex items-center justify-center gap-2 py-4 px-6 rounded-lg bg-muted/50 border border-dashed", children: [_jsx(XCircle, { className: "h-5 w-5 text-destructive" }), _jsx("span", { className: "text-sm font-medium text-destructive", children: isEs ? "Factura anulada" : "Invoice cancelled" })] }));
    }
    return (_jsx("div", { className: "flex items-center justify-center py-4", children: timelineSteps.map((step, idx) => {
            const StepIcon = STATUS_ICON[step.status];
            const isCompleted = idx < currentIdx;
            const isActive = idx === currentIdx;
            const isOverdueStep = isOverdue && idx === 1;
            return (_jsxs("div", { className: "flex items-center", children: [_jsxs("div", { className: "flex flex-col items-center gap-1.5", children: [_jsx("div", { className: cn("flex items-center justify-center w-10 h-10 rounded-full border-2 transition-all", isCompleted && "bg-emerald-500 border-emerald-500 text-primary-foreground", isActive && !isOverdueStep && "border-primary bg-primary/10 text-primary ring-4 ring-primary/20", isOverdueStep && "border-red-500 bg-red-50 text-red-600 ring-4 ring-red-500/20 dark:bg-red-950/30", !isActive && !isCompleted && "border-muted-foreground/30 text-muted-foreground/40"), children: isCompleted ? (_jsx(CheckCircle, { className: "h-5 w-5" })) : isOverdueStep ? (_jsx(AlertTriangle, { className: "h-5 w-5" })) : (_jsx(StepIcon, { className: "h-5 w-5" })) }), _jsx("span", { className: cn("text-xs font-medium", isCompleted && "text-emerald-600 dark:text-emerald-400", isActive && !isOverdueStep && "text-primary", isOverdueStep && "text-red-600", !isActive && !isCompleted && "text-muted-foreground/50"), children: isOverdueStep ? overdueLabel : step.label })] }), idx < timelineSteps.length - 1 && (_jsx("div", { className: cn("w-20 h-0.5 mx-3 mb-5 transition-colors", idx < currentIdx ? "bg-emerald-500" : "bg-muted-foreground/20") }))] }, step.status));
        }) }));
}
// ─── Main Component ─────────────────────────────────────────────────────────────
export default function InvoiceDetailPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { locale } = useI18n();
    const { success: toastSuccess, error: toastError } = useToast();
    const ui = isEs
        ? {
            invoice: "Factura",
            notFound: "Factura no encontrada",
            back: "Volver a facturas",
            totalBilled: "Total facturado",
            overdue: "Factura vencida: vencio el",
            subtotal: "Subtotal",
            tax: "IVA",
            total: "Total",
            pendingBalance: "Saldo Pendiente",
            paymentProgress: "Progreso de cobro",
            remaining: "Resta",
            clientFrozen: "Cliente (datos congelados)",
            legalName: "Razon social",
            taxId: "NIF/CIF",
            issueDate: "Fecha de emision",
            dueDate: "Fecha de vencimiento",
            updatedAt: "Ultima actualizacion",
            paidText: "cobrado",
            outstanding: "pendiente",
            quickActions: "Acciones Rapidas",
            sendInvoice: "Enviar factura",
            registerPayment: "Registrar pago",
            downloadPdf: "Descargar PDF",
            invoiceLines: "Lineas de la Factura",
            noInvoiceLines: "No hay lineas de detalle disponibles",
            concept: "Concepto",
            quantity: "Cantidad",
            unitPrice: "Precio Ud.",
            discount: "Dto. %",
            registeredPayments: "Pagos Registrados",
            noPayments: "No hay pagos registrados para esta factura",
            date: "Fecha",
            method: "Metodo",
            reference: "Referencia",
            amount: "Importe",
            status: "Estado",
            invoiceActions: "Acciones de la Factura",
            sourceQuote: "Ver presupuesto de origen",
            deleteInvoice: "Eliminar factura",
            immutableNotice: "Las facturas emitidas son documentos fiscales inmutables. Para corregir una factura emitida, utiliza una Nota de Credito.",
            paymentModalTitle: "Registrar Pago",
            paymentModalDescription: (invoiceNumber) => `Factura ${invoiceNumber} - Saldo pendiente:`,
            paymentAmount: "Importe (EUR) *",
            paymentDate: "Fecha *",
            paymentMethod: "Metodo de pago *",
            paymentReference: "Referencia",
            paymentReferencePlaceholder: "Ej: Transferencia #12345, Recibo TPV...",
            cancel: "Cancelar",
            savingPayment: "Registrando...",
            savePayment: "Registrar pago",
            markPaidTitle: "Marcar como pagada",
            markPaidDescription: (invoiceNumber) => `Se registrara el cobro completo de la factura ${invoiceNumber} y se actualizara su estado a Pagada.`,
            totalInvoice: "Total factura",
            alreadyPaid: "Ya cobrado",
            paymentToRecord: "Pago a registrar",
            createPaymentNotice: "Se creara un pago por el saldo pendiente y se conciliara automaticamente.",
            confirmPaid: "Confirmar pago completo",
            processing: "Procesando...",
            deleteTitle: "Eliminar factura",
            deleteDescription: (invoiceNumber, total) => `Esta accion no se puede deshacer. Se eliminara permanentemente la factura ${invoiceNumber} por ${total}.`,
            paidSuccess: "Factura marcada como pagada correctamente",
            sendSuccess: "Factura enviada correctamente",
            paymentSuccess: "Pago registrado correctamente",
            invoiceDeleted: "Factura eliminada correctamente",
            invoiceDeleteError: "Error al eliminar la factura",
            invoiceSendError: "Error al enviar la factura",
            paymentError: "Error al registrar el pago",
            markPaidError: "Error al marcar la factura como pagada",
            loadingError: "Error loading invoice:",
        }
        : {
            invoice: "Invoice",
            notFound: "Invoice not found",
            back: "Volver a facturas",
            totalBilled: "Total billed",
            overdue: "Invoice overdue: due on",
            subtotal: "Subtotal",
            tax: "VAT",
            total: "Total",
            pendingBalance: "Pending balance",
            paymentProgress: "Payment progress",
            remaining: "Remaining",
            clientFrozen: "Client (frozen data)",
            legalName: "Legal name",
            taxId: "Tax ID",
            issueDate: "Issue date",
            dueDate: "Due date",
            updatedAt: "Last updated",
            paidText: "paid",
            outstanding: "outstanding",
            quickActions: "Quick actions",
            sendInvoice: "Send invoice",
            registerPayment: "Register payment",
            downloadPdf: "Download PDF",
            invoiceLines: "Invoice lines",
            noInvoiceLines: "No detail lines available",
            concept: "Concept",
            quantity: "Quantity",
            unitPrice: "Unit price",
            discount: "Disc. %",
            registeredPayments: "Registered payments",
            noPayments: "No payments registered for this invoice",
            date: "Date",
            method: "Method",
            reference: "Reference",
            amount: "Amount",
            status: "Status",
            invoiceActions: "Invoice actions",
            sourceQuote: "View source quotation",
            deleteInvoice: "Delete invoice",
            immutableNotice: "Issued invoices are immutable fiscal documents. To correct an issued invoice, use a Credit Note.",
            paymentModalTitle: "Register payment",
            paymentModalDescription: (invoiceNumber) => `Invoice ${invoiceNumber} - Outstanding balance:`,
            paymentAmount: "Amount (EUR) *",
            paymentDate: "Date *",
            paymentMethod: "Payment method *",
            paymentReference: "Reference",
            paymentReferencePlaceholder: "E.g. Bank transfer #12345, POS receipt...",
            cancel: "Cancel",
            savingPayment: "Saving...",
            savePayment: "Register payment",
            markPaidTitle: "Mark as paid",
            markPaidDescription: (invoiceNumber) => `The full payment for invoice ${invoiceNumber} will be recorded and its status updated to Paid.`,
            totalInvoice: "Invoice total",
            alreadyPaid: "Already paid",
            paymentToRecord: "Payment to record",
            createPaymentNotice: "A payment will be created for the outstanding balance and reconciled automatically.",
            confirmPaid: "Confirm full payment",
            processing: "Processing...",
            deleteTitle: "Delete invoice",
            deleteDescription: (invoiceNumber, total) => `This action cannot be undone. Invoice ${invoiceNumber} for ${total} will be permanently deleted.`,
            paidSuccess: "Invoice marked as paid",
            sendSuccess: "Invoice sent successfully",
            paymentSuccess: "Payment recorded successfully",
            invoiceDeleted: "Invoice deleted successfully",
            invoiceDeleteError: "Error deleting invoice",
            invoiceSendError: "Error sending invoice",
            paymentError: "Error recording payment",
            markPaidError: "Error marking invoice as paid",
            loadingError: "Error loading invoice:",
        };
    const [invoice, setInvoice] = useState(null);
    const [invoiceLines, setInvoiceLines] = useState([]);
    const [payments, setPayments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [deleteOpen, setDeleteOpen] = useState(false);
    // Mark as paid dialog
    const [markPaidOpen, setMarkPaidOpen] = useState(false);
    const [markingPaid, setMarkingPaid] = useState(false);
    // Register payment dialog
    const [paymentOpen, setPaymentOpen] = useState(false);
    const [paymentAmount, setPaymentAmount] = useState("");
    const [paymentMethod, setPaymentMethod] = useState("TRANSFER");
    const [paymentDate, setPaymentDate] = useState("");
    const [paymentReference, setPaymentReference] = useState("");
    const [savingPayment, setSavingPayment] = useState(false);
    const fetchInvoice = useCallback(async () => {
        if (!id)
            return;
        setLoading(true);
        try {
            const res = await api.get(`/invoices/${id}/`);
            setInvoice(res.data);
        }
        catch (err) {
            console.error(ui.loadingError, err);
        }
        finally {
            setLoading(false);
        }
    }, [id, ui.loadingError]);
    const fetchLines = useCallback(async () => {
        if (!id)
            return;
        try {
            const res = await api.get("/invoice-lines/", {
                params: { invoice: id, page_size: 1000000 },
            });
            setInvoiceLines(res.data.results);
        }
        catch {
            // endpoint might not exist yet, graceful fallback
            setInvoiceLines([]);
        }
    }, [id]);
    const fetchPayments = useCallback(async () => {
        if (!id)
            return;
        try {
            const res = await api.get("/payments/", {
                params: { invoice: id, page_size: 1000000 },
            });
            setPayments(res.data.results);
        }
        catch { /* */ }
    }, [id]);
    useEffect(() => {
        fetchInvoice();
        fetchLines();
        fetchPayments();
    }, [fetchInvoice, fetchLines, fetchPayments]);
    const handleDelete = async () => {
        if (!invoice)
            return;
        try {
            await api.delete(`/invoices/${invoice.id}/`);
            navigate("/invoices");
            toastSuccess(ui.invoiceDeleted);
        }
        catch (err) {
            toastError(err.message || ui.invoiceDeleteError);
            console.error(ui.invoiceDeleteError, err);
        }
    };
    const handleSend = async () => {
        if (!invoice)
            return;
        try {
            await api.post(`/invoices/${invoice.id}/send-email/`);
            fetchInvoice();
            toastSuccess(ui.sendSuccess);
        }
        catch (err) {
            console.error(ui.invoiceSendError, err);
            toastError(ui.invoiceSendError);
        }
    };
    // Register payment
    const openRegisterPayment = () => {
        if (!invoice)
            return;
        const totalPaid = payments
            .filter(p => p.status === "COMPLETED" || p.status === "PENDING")
            .reduce((s, p) => s + parseFloat(p.amount), 0);
        const remaining = parseFloat(invoice.total) - totalPaid;
        setPaymentAmount(remaining > 0 ? remaining.toFixed(2) : "0");
        setPaymentMethod("TRANSFER");
        setPaymentDate(new Date().toISOString().split("T")[0]);
        setPaymentReference("");
        setPaymentOpen(true);
    };
    const handleSavePayment = async (e) => {
        e.preventDefault();
        if (!invoice)
            return;
        setSavingPayment(true);
        try {
            const res = await api.post("/payments/", {
                invoice: invoice.id,
                amount: paymentAmount,
                method: paymentMethod,
                date: paymentDate || new Date().toISOString().split("T")[0],
                reference: paymentReference,
            });
            // Auto-reconcile
            try {
                await api.post("/payments/reconcile/", { payment_id: res.data.id });
            }
            catch { /* reconcile might not exist */ }
            setPaymentOpen(false);
            fetchInvoice();
            fetchPayments();
            toastSuccess(ui.paymentSuccess);
        }
        catch (err) {
            console.error(ui.paymentError, err);
            toastError(ui.paymentError);
        }
        finally {
            setSavingPayment(false);
        }
    };
    // Mark as paid
    const handleMarkPaid = async () => {
        if (!invoice)
            return;
        setMarkingPaid(true);
        try {
            await api.post(`/invoices/${invoice.id}/mark-paid/`);
            setMarkPaidOpen(false);
            fetchInvoice();
            fetchPayments();
            toastSuccess(ui.paidSuccess);
        }
        catch (err) {
            console.error(ui.markPaidError, err);
            toastError(ui.markPaidError);
        }
        finally {
            setMarkingPaid(false);
        }
    };
    // ─── Render ───────────────────────────────────────────────────────────────
    if (loading) {
        return (_jsxs("div", { className: "space-y-6", children: [_jsxs("div", { className: "flex items-center gap-4", children: [_jsx("div", { className: "h-10 w-10 bg-muted animate-pulse rounded" }), _jsxs("div", { className: "space-y-2", children: [_jsx("div", { className: "h-8 w-64 bg-muted animate-pulse rounded" }), _jsx("div", { className: "h-4 w-40 bg-muted animate-pulse rounded" })] })] }), _jsx("div", { className: "h-16 bg-muted animate-pulse rounded-lg" }), _jsx("div", { className: "grid grid-cols-1 md:grid-cols-4 gap-4", children: Array.from({ length: 4 }).map((_, i) => (_jsx("div", { className: "h-24 bg-muted animate-pulse rounded-lg" }, i))) })] }));
    }
    if (!invoice) {
        return (_jsxs("div", { className: "flex flex-col items-center justify-center py-20 space-y-4", children: [_jsx("p", { className: "text-muted-foreground text-lg", children: ui.notFound }), _jsxs(Button, { variant: "outline", onClick: () => navigate("/invoices"), children: [_jsx(ArrowLeft, { className: "h-4 w-4 mr-2" }), ui.back] })] }));
    }
    const StatusIcon = STATUS_ICON[invoice.status];
    const isOverdue = invoice.status === "OVERDUE" || (invoice.status === "SENT" && new Date(invoice.due_date) < new Date());
    const totalPaid = payments
        .filter(p => p.status === "COMPLETED")
        .reduce((s, p) => s + parseFloat(p.amount), 0);
    const invoiceTotal = parseFloat(invoice.total);
    const paymentProgress = invoiceTotal > 0 ? Math.min((totalPaid / invoiceTotal) * 100, 100) : 0;
    const remainingBalance = invoiceTotal - totalPaid;
    return (_jsxs("div", { className: "space-y-6", children: [_jsxs("div", { className: "flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6", children: [_jsxs("div", { className: "flex items-start gap-4", children: [_jsx(Button, { variant: "ghost", size: "icon", onClick: () => navigate(-1), children: _jsx(ArrowLeft, { className: "h-5 w-5" }) }), _jsxs("div", { className: "space-y-2", children: [_jsxs("div", { className: "flex items-center gap-3", children: [_jsxs("h1", { className: "text-3xl font-bold tracking-tight", children: [ui.invoice, ": ", invoice.invoice_number] }), _jsxs(Badge, { variant: STATUS_BADGE[invoice.status], className: "flex items-center gap-1", children: [_jsx(StatusIcon, { className: "h-3 w-3" }), isEs
                                                        ? { DRAFT: "Borrador", SENT: "Enviada", PAID: "Pagada", OVERDUE: "Vencida", CANCELLED: "Anulada" }[invoice.status]
                                                        : { DRAFT: "Draft", SENT: "Sent", PAID: "Paid", OVERDUE: "Overdue", CANCELLED: "Cancelled" }[invoice.status]] })] }), _jsxs("div", { className: "flex flex-wrap items-center gap-4 text-sm text-muted-foreground", children: [_jsxs("span", { className: "flex items-center gap-1", children: [_jsx(Building2, { className: "h-3.5 w-3.5" }), invoice.customer_name_frozen] }), _jsxs("span", { className: "flex items-center gap-1", children: [_jsx(DollarSign, { className: "h-3.5 w-3.5" }), formatCurrency(invoice.total)] }), _jsxs("span", { className: "flex items-center gap-1", children: [_jsx(Calendar, { className: "h-3.5 w-3.5" }), formatDate(invoice.date)] })] }), isOverdue && (_jsx("div", { className: "mt-2 p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-lg", children: _jsxs("div", { className: "flex items-center gap-2 text-red-800 dark:text-red-300", children: [_jsx(AlertTriangle, { className: "h-4 w-4" }), _jsxs("span", { className: "font-medium", children: [ui.overdue, " ", formatDate(invoice.due_date)] })] }) }))] })] }), _jsx(RoundedDisplay, { value: invoice.total, label: ui.totalBilled, colorClass: cn(invoice.status === "PAID" && "border-green-500 bg-green-50 dark:bg-green-950/30", isOverdue && invoice.status !== "PAID" && "border-red-500 bg-red-50 dark:bg-red-950/30", invoice.status === "SENT" && !isOverdue && "border-blue-500 bg-blue-50 dark:bg-blue-950/30", invoice.status === "DRAFT" && "border-border bg-muted/40 dark:bg-gray-950/30", invoice.status === "CANCELLED" && "border-border bg-muted/40 dark:bg-gray-950/30") })] }), _jsx(Card, { children: _jsx(CardContent, { className: "pt-4 pb-2", children: _jsx(InvoiceStepper, { currentStatus: isOverdue && invoice.status === "SENT" ? "OVERDUE" : invoice.status }) }) }), _jsxs(Tabs, { defaultValue: "resumen", className: "space-y-4", children: [_jsxs(TabsList, { children: [_jsx(TabsTrigger, { value: "resumen", children: isEs ? "Resumen" : "Summary" }), _jsx(TabsTrigger, { value: "lineas", children: isEs ? "Lineas" : "Lines" }), _jsxs(TabsTrigger, { value: "payments", children: [isEs ? "Pagos" : "Payments", " (", payments.length, ")"] }), _jsx(TabsTrigger, { value: "acciones", children: isEs ? "Acciones" : "Actions" })] }), _jsxs(TabsContent, { value: "resumen", className: "space-y-6", children: [_jsxs("div", { className: "grid grid-cols-2 lg:grid-cols-4 gap-4", children: [_jsx(Card, { className: "hover:shadow-md transition-shadow", children: _jsx(CardContent, { className: "pt-4 pb-4", children: _jsxs("div", { className: "flex items-center gap-3", children: [_jsx("div", { className: "rounded-lg bg-blue-100 dark:bg-blue-900/30 p-2.5", children: _jsx(DollarSign, { className: "h-5 w-5 text-blue-600 dark:text-blue-400" }) }), _jsxs("div", { children: [_jsx("p", { className: "text-xs text-muted-foreground font-medium", children: ui.subtotal }), _jsx("p", { className: "text-lg font-bold", children: formatCurrency(invoice.subtotal) })] })] }) }) }), _jsx(Card, { className: "hover:shadow-md transition-shadow", children: _jsx(CardContent, { className: "pt-4 pb-4", children: _jsxs("div", { className: "flex items-center gap-3", children: [_jsx("div", { className: "rounded-lg bg-amber-100 dark:bg-amber-900/30 p-2.5", children: _jsx(TrendingUp, { className: "h-5 w-5 text-amber-600 dark:text-amber-400" }) }), _jsxs("div", { children: [_jsx("p", { className: "text-xs text-muted-foreground font-medium", children: ui.tax }), _jsx("p", { className: "text-lg font-bold", children: formatCurrency(invoice.tax) })] })] }) }) }), _jsx(Card, { className: "hover:shadow-md transition-shadow", children: _jsx(CardContent, { className: "pt-4 pb-4", children: _jsxs("div", { className: "flex items-center gap-3", children: [_jsx("div", { className: "rounded-lg bg-green-100 dark:bg-green-900/30 p-2.5", children: _jsx(DollarSign, { className: "h-5 w-5 text-green-600 dark:text-green-400" }) }), _jsxs("div", { children: [_jsx("p", { className: "text-xs text-muted-foreground font-medium", children: ui.total }), _jsx("p", { className: "text-lg font-bold", children: formatCurrency(invoice.total) })] })] }) }) }), _jsx(Card, { className: "hover:shadow-md transition-shadow", children: _jsx(CardContent, { className: "pt-4 pb-4", children: _jsxs("div", { className: "flex items-center gap-3", children: [_jsx("div", { className: cn("rounded-lg p-2.5", remainingBalance <= 0 ? "bg-green-100 dark:bg-green-900/30" : "bg-amber-100 dark:bg-amber-900/30"), children: _jsx(CreditCard, { className: cn("h-5 w-5", remainingBalance <= 0 ? "text-green-600 dark:text-green-400" : "text-amber-600 dark:text-amber-400") }) }), _jsxs("div", { children: [_jsx("p", { className: "text-xs text-muted-foreground font-medium", children: ui.pendingBalance }), _jsx("p", { className: cn("text-lg font-bold", remainingBalance <= 0 ? "text-green-600" : "text-amber-600"), children: formatCurrency(Math.max(0, remainingBalance)) })] })] }) }) })] }), invoice.status !== "DRAFT" && invoice.status !== "CANCELLED" && (_jsx(Card, { children: _jsxs(CardContent, { className: "pt-4 pb-4", children: [_jsxs("div", { className: "flex items-center justify-between mb-2", children: [_jsx("span", { className: "text-sm font-medium", children: ui.paymentProgress }), _jsxs("span", { className: "text-sm text-muted-foreground", children: [formatCurrency(totalPaid), " / ", formatCurrency(invoiceTotal)] })] }), _jsx("div", { className: "h-3 bg-muted rounded-full overflow-hidden", children: _jsx("div", { className: cn("h-full rounded-full transition-all duration-500", paymentProgress >= 100 ? "bg-emerald-500" : paymentProgress > 0 ? "bg-blue-500" : "bg-muted-foreground/20"), style: { width: `${paymentProgress}%` } }) }), _jsxs("div", { className: "flex items-center justify-between mt-1", children: [_jsxs("span", { className: "text-xs text-muted-foreground", children: [paymentProgress.toFixed(0), "% ", ui.paidText] }), remainingBalance > 0 && (_jsxs("span", { className: "text-xs text-muted-foreground", children: [ui.remaining, ": ", formatCurrency(remainingBalance)] }))] })] }) })), _jsxs("div", { className: "grid grid-cols-1 lg:grid-cols-2 gap-6", children: [_jsxs(Card, { children: [_jsx(CardHeader, { children: _jsxs(CardTitle, { className: "flex items-center gap-2", children: [_jsx(Building2, { className: "h-5 w-5 text-primary" }), ui.clientFrozen] }) }), _jsxs(CardContent, { className: "space-y-4", children: [_jsxs("div", { children: [_jsx("p", { className: "text-xs text-muted-foreground", children: ui.legalName }), _jsx("p", { className: "font-medium", children: invoice.customer_name_frozen })] }), _jsxs("div", { children: [_jsx("p", { className: "text-xs text-muted-foreground", children: ui.taxId }), _jsx("p", { className: "font-medium font-mono", children: invoice.customer_tax_id_frozen })] })] })] }), _jsxs(Card, { children: [_jsx(CardHeader, { children: _jsxs(CardTitle, { className: "flex items-center gap-2", children: [_jsx(Calendar, { className: "h-5 w-5 text-primary" }), isEs ? "Fechas" : "Dates"] }) }), _jsxs(CardContent, { className: "space-y-4", children: [_jsxs("div", { children: [_jsx("p", { className: "text-xs text-muted-foreground", children: ui.issueDate }), _jsx("p", { className: "font-medium", children: formatDate(invoice.date) })] }), _jsxs("div", { children: [_jsx("p", { className: "text-xs text-muted-foreground", children: ui.dueDate }), _jsx("p", { className: cn("font-medium", isOverdue && "text-red-600"), children: formatDate(invoice.due_date) })] }), _jsxs("div", { children: [_jsx("p", { className: "text-xs text-muted-foreground", children: ui.updatedAt }), _jsx("p", { className: "font-medium", children: formatDate(invoice.updated_at) })] })] })] })] }), (invoice.status === "DRAFT" || invoice.status === "SENT" || isOverdue) && (_jsxs(Card, { children: [_jsx(CardHeader, { children: _jsxs(CardTitle, { className: "flex items-center gap-2", children: [_jsx(Activity, { className: "h-5 w-5 text-primary" }), ui.quickActions] }) }), _jsx(CardContent, { children: _jsxs("div", { className: "flex flex-wrap gap-3", children: [invoice.status === "DRAFT" && (_jsxs(Button, { onClick: handleSend, className: "gap-2", children: [_jsx(Send, { className: "h-4 w-4" }), ui.sendInvoice] })), (invoice.status === "SENT" || isOverdue) && remainingBalance > 0 && (_jsxs(Button, { onClick: openRegisterPayment, className: "gap-2 bg-emerald-600 hover:bg-emerald-700 text-primary-foreground", children: [_jsx(Plus, { className: "h-4 w-4" }), ui.registerPayment] })), invoice.pdf_file && (_jsx(Button, { variant: "outline", asChild: true, className: "gap-2", children: _jsxs("a", { href: invoice.pdf_file, target: "_blank", rel: "noreferrer", children: [_jsx(Download, { className: "h-4 w-4" }), ui.downloadPdf] }) }))] }) })] }))] }), _jsx(TabsContent, { value: "lineas", className: "space-y-6", children: _jsxs(Card, { children: [_jsx(CardHeader, { children: _jsxs(CardTitle, { className: "flex items-center gap-2", children: [_jsx(FileText, { className: "h-5 w-5 text-primary" }), ui.invoiceLines, " (", invoiceLines.length, ")"] }) }), _jsx(CardContent, { className: "p-0", children: invoiceLines.length === 0 ? (_jsx("div", { className: "text-center py-12 text-muted-foreground", children: ui.noInvoiceLines })) : (_jsxs(_Fragment, { children: [_jsxs(Table, { children: [_jsx(TableHeader, { children: _jsxs(TableRow, { className: "bg-muted/50", children: [_jsx(TableHead, { className: "w-[5%]", children: "#" }), _jsx(TableHead, { className: "w-[40%]", children: ui.concept }), _jsx(TableHead, { className: "text-right w-[12%]", children: ui.quantity }), _jsx(TableHead, { className: "text-right w-[15%]", children: ui.unitPrice }), _jsx(TableHead, { className: "text-right w-[10%]", children: ui.discount }), _jsx(TableHead, { className: "text-right w-[18%]", children: ui.total })] }) }), _jsx(TableBody, { children: invoiceLines.map((line, idx) => (_jsxs(TableRow, { children: [_jsx(TableCell, { className: "text-muted-foreground", children: idx + 1 }), _jsx(TableCell, { className: "font-medium", children: line.description }), _jsx(TableCell, { className: "text-right", children: line.quantity }), _jsx(TableCell, { className: "text-right", children: formatCurrency(line.unit_price) }), _jsx(TableCell, { className: "text-right", children: parseFloat(line.discount_pct) > 0 ? `${line.discount_pct}%` : "-" }), _jsx(TableCell, { className: "text-right font-medium", children: formatCurrency(line.line_total) })] }, line.id))) })] }), _jsx("div", { className: "border-t p-4", children: _jsx("div", { className: "flex justify-end", children: _jsxs("div", { className: "w-64 space-y-2", children: [_jsxs("div", { className: "flex justify-between text-sm", children: [_jsx("span", { className: "text-muted-foreground", children: ui.subtotal }), _jsx("span", { className: "font-medium", children: formatCurrency(invoice.subtotal) })] }), _jsxs("div", { className: "flex justify-between text-sm", children: [_jsx("span", { className: "text-muted-foreground", children: ui.tax }), _jsx("span", { className: "font-medium", children: formatCurrency(invoice.tax) })] }), _jsxs("div", { className: "flex justify-between border-t pt-2", children: [_jsx("span", { className: "font-semibold", children: ui.total }), _jsx("span", { className: "text-xl font-bold", children: formatCurrency(invoice.total) })] })] }) }) })] })) })] }) }), _jsxs(TabsContent, { value: "payments", className: "space-y-6", children: [_jsx(Card, { children: _jsxs(CardContent, { className: "pt-4 pb-4", children: [_jsxs("div", { className: "flex items-center justify-between mb-2", children: [_jsx("span", { className: "text-sm font-medium", children: ui.paymentProgress }), _jsxs("span", { className: "text-sm font-medium", children: [formatCurrency(totalPaid), " / ", formatCurrency(invoiceTotal)] })] }), _jsx("div", { className: "h-4 bg-muted rounded-full overflow-hidden", children: _jsx("div", { className: cn("h-full rounded-full transition-all duration-500", paymentProgress >= 100 ? "bg-emerald-500" : paymentProgress > 0 ? "bg-blue-500" : "bg-muted-foreground/20"), style: { width: `${paymentProgress}%` } }) }), _jsxs("div", { className: "flex items-center justify-between mt-2", children: [_jsxs("span", { className: "text-sm text-muted-foreground", children: [paymentProgress.toFixed(0), "% ", ui.paidText] }), remainingBalance > 0 && invoice.status !== "DRAFT" && invoice.status !== "CANCELLED" && (_jsxs(Button, { size: "sm", onClick: openRegisterPayment, className: "gap-1", children: [_jsx(Plus, { className: "h-3.5 w-3.5" }), ui.registerPayment] }))] })] }) }), _jsxs(Card, { children: [_jsx(CardHeader, { children: _jsxs(CardTitle, { className: "flex items-center gap-2", children: [_jsx(CreditCard, { className: "h-5 w-5 text-primary" }), ui.registeredPayments, " (", payments.length, ")"] }) }), _jsx(CardContent, { className: "p-0", children: payments.length === 0 ? (_jsx("div", { className: "text-center py-12 text-muted-foreground", children: ui.noPayments })) : (_jsxs(Table, { children: [_jsx(TableHeader, { children: _jsxs(TableRow, { children: [_jsx(TableHead, { children: ui.date }), _jsx(TableHead, { children: ui.method }), _jsx(TableHead, { children: ui.reference }), _jsx(TableHead, { className: "text-right", children: ui.amount }), _jsx(TableHead, { children: ui.status })] }) }), _jsx(TableBody, { children: payments.map((payment) => {
                                                        const MethodIcon = METHOD_ICON[payment.method];
                                                        return (_jsxs(TableRow, { children: [_jsx(TableCell, { className: "text-sm", children: formatDate(payment.date) }), _jsx(TableCell, { children: _jsxs("div", { className: "flex items-center gap-1.5 text-sm", children: [_jsx(MethodIcon, { className: "h-3.5 w-3.5 text-muted-foreground" }), isEs
                                                                                ? { TRANSFER: "Transferencia", CASH: "Efectivo", CARD: "Tarjeta" }[payment.method]
                                                                                : { TRANSFER: "Bank transfer", CASH: "Cash", CARD: "Card" }[payment.method]] }) }), _jsx(TableCell, { className: "text-sm text-muted-foreground", children: payment.reference || "-" }), _jsx(TableCell, { className: "text-right font-medium", children: formatCurrency(payment.amount) }), _jsx(TableCell, { children: _jsx(Badge, { variant: PAYMENT_STATUS_BADGE[payment.status], children: isEs
                                                                            ? { PENDING: "Pendiente", COMPLETED: "Completado", FAILED: "Fallido" }[payment.status]
                                                                            : { PENDING: "Pending", COMPLETED: "Completed", FAILED: "Failed" }[payment.status] }) })] }, payment.id));
                                                    }) })] })) })] })] }), _jsx(TabsContent, { value: "acciones", className: "space-y-4", children: _jsxs(Card, { children: [_jsx(CardHeader, { children: _jsxs(CardTitle, { className: "flex items-center gap-2", children: [_jsx(Activity, { className: "h-5 w-5 text-primary" }), ui.invoiceActions] }) }), _jsxs(CardContent, { className: "space-y-4", children: [invoice.status === "DRAFT" && (_jsxs(Button, { onClick: handleSend, className: "w-full justify-start gap-2", children: [_jsx(Send, { className: "h-4 w-4" }), ui.sendInvoice] })), (invoice.status === "SENT" || isOverdue) && remainingBalance > 0 && (_jsxs(_Fragment, { children: [_jsxs(Button, { onClick: openRegisterPayment, className: "w-full justify-start gap-2 bg-emerald-600 hover:bg-emerald-700 text-primary-foreground", children: [_jsx(Plus, { className: "h-4 w-4" }), ui.registerPayment, " (", formatCurrency(remainingBalance), " ", ui.outstanding, ")"] }), _jsxs(Button, { onClick: () => setMarkPaidOpen(true), variant: "outline", className: "w-full justify-start gap-2 border-emerald-300 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-700 dark:text-emerald-400 dark:hover:bg-emerald-950/30", children: [_jsx(CheckCircle, { className: "h-4 w-4" }), ui.markPaidTitle] })] })), invoice.pdf_file && (_jsx(Button, { variant: "outline", asChild: true, className: "w-full justify-start gap-2", children: _jsxs("a", { href: invoice.pdf_file, target: "_blank", rel: "noreferrer", children: [_jsx(Download, { className: "h-4 w-4" }), ui.downloadPdf] }) })), invoice.quotation && (_jsxs(Button, { variant: "outline", className: "w-full justify-start gap-2", onClick: () => navigate(`/quotations/${invoice.quotation}`), children: [_jsx(FileText, { className: "h-4 w-4" }), ui.sourceQuote] })), invoice.status === "DRAFT" && (_jsx("div", { className: "pt-4 border-t", children: _jsxs(Button, { variant: "destructive", onClick: () => setDeleteOpen(true), className: "w-full justify-start gap-2", children: [_jsx(Trash2, { className: "h-4 w-4" }), ui.deleteInvoice] }) })), invoice.status !== "DRAFT" && (_jsx("div", { className: "pt-4 border-t", children: _jsx("p", { className: "text-xs text-muted-foreground", children: ui.immutableNotice }) }))] })] }) })] }), _jsx(GenericModal, { open: paymentOpen, onOpenChange: setPaymentOpen, title: ui.paymentModalTitle, icon: _jsx(CreditCard, { className: "h-5 w-5 text-emerald-600" }), description: `${ui.paymentModalDescription(invoice.invoice_number)} ${formatCurrency(remainingBalance)}`, children: _jsxs("form", { onSubmit: handleSavePayment, className: "space-y-4", children: [_jsxs("div", { className: "grid grid-cols-2 gap-4", children: [_jsxs("div", { className: "space-y-2", children: [_jsx(Label, { children: ui.paymentAmount }), _jsx(Input, { type: "number", step: "0.01", min: "0.01", max: remainingBalance.toFixed(2), value: paymentAmount, onChange: e => setPaymentAmount(e.target.value), required: true }), parseFloat(paymentAmount) > remainingBalance && remainingBalance > 0 && (_jsxs("p", { className: "text-xs text-amber-600", children: [isEs ? "El importe supera el saldo pendiente" : "Amount exceeds outstanding balance", " (", formatCurrency(remainingBalance), ")"] }))] }), _jsxs("div", { className: "space-y-2", children: [_jsx(Label, { children: ui.paymentDate }), _jsx(Input, { type: "date", value: paymentDate, onChange: e => setPaymentDate(e.target.value), required: true })] })] }), _jsxs("div", { className: "space-y-2", children: [_jsx(Label, { children: ui.paymentMethod }), _jsxs(Select, { value: paymentMethod, onValueChange: v => setPaymentMethod(v), children: [_jsx(SelectTrigger, { children: _jsx(SelectValue, {}) }), _jsxs(SelectContent, { children: [_jsx(SelectItem, { value: "TRANSFER", children: isEs ? "Transferencia bancaria" : "Bank transfer" }), _jsx(SelectItem, { value: "CARD", children: isEs ? "Tarjeta" : "Card" }), _jsx(SelectItem, { value: "CASH", children: isEs ? "Efectivo" : "Cash" })] })] })] }), _jsxs("div", { className: "space-y-2", children: [_jsx(Label, { children: ui.paymentReference }), _jsx(Input, { type: "text", placeholder: ui.paymentReferencePlaceholder, value: paymentReference, onChange: e => setPaymentReference(e.target.value) })] }), _jsxs("div", { className: "flex justify-end gap-2 pt-2", children: [_jsx(Button, { type: "button", variant: "outline", onClick: () => setPaymentOpen(false), disabled: savingPayment, children: ui.cancel }), _jsx(Button, { type: "submit", disabled: savingPayment || !paymentAmount || parseFloat(paymentAmount) <= 0, className: "gap-2 bg-emerald-600 hover:bg-emerald-700 text-primary-foreground", children: savingPayment ? ui.savingPayment : ui.savePayment })] })] }) }), _jsx(GenericModal, { open: markPaidOpen, onOpenChange: setMarkPaidOpen, title: ui.markPaidTitle, icon: _jsx(CheckCircle, { className: "h-5 w-5 text-emerald-600" }), description: ui.markPaidDescription(invoice.invoice_number), children: _jsxs("div", { className: "space-y-4", children: [_jsxs("div", { className: "rounded-lg bg-muted/50 p-4 space-y-2", children: [_jsxs("div", { className: "flex justify-between text-sm", children: [_jsx("span", { className: "text-muted-foreground", children: ui.totalInvoice }), _jsx("span", { className: "font-medium", children: formatCurrency(invoiceTotal) })] }), _jsxs("div", { className: "flex justify-between text-sm", children: [_jsx("span", { className: "text-muted-foreground", children: ui.alreadyPaid }), _jsx("span", { className: "font-medium", children: formatCurrency(totalPaid) })] }), _jsxs("div", { className: "flex justify-between border-t pt-2", children: [_jsx("span", { className: "font-semibold", children: ui.paymentToRecord }), _jsx("span", { className: "text-lg font-bold text-emerald-600", children: formatCurrency(remainingBalance) })] })] }), _jsx("p", { className: "text-xs text-muted-foreground", children: ui.createPaymentNotice }), _jsxs("div", { className: "flex justify-end gap-2 pt-2", children: [_jsx(Button, { variant: "outline", onClick: () => setMarkPaidOpen(false), disabled: markingPaid, children: ui.cancel }), _jsxs(Button, { onClick: handleMarkPaid, disabled: markingPaid, className: "gap-2 bg-emerald-600 hover:bg-emerald-700 text-primary-foreground", children: [_jsx(CheckCircle, { className: "h-4 w-4" }), markingPaid ? ui.processing : ui.confirmPaid] })] })] }) }), _jsx(GenericModal, { open: deleteOpen, onOpenChange: setDeleteOpen, title: ui.deleteTitle, icon: _jsx(AlertTriangle, { className: "h-5 w-5" }), confirmVariant: "destructive", confirmLabel: catalog.actions.delete, description: _jsx(_Fragment, { children: ui.deleteDescription(invoice.invoice_number, formatCurrency(invoice.total)) }), onConfirm: handleDelete })] }));
}
