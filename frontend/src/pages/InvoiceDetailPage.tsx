import { useState, useEffect, useCallback, type FormEvent } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "@/lib/api";
import type { Invoice, InvoiceLine, Payment, PaginatedResponse } from "@/lib/types";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Table, TableHeader, TableBody, TableRow, TableHead, TableCell,
} from "@/components/ui/table";
import {
  Tabs, TabsList, TabsTrigger, TabsContent,
} from "@/components/ui/tabs";
import { GenericModal } from "@/components/modals/GenericModal";
import {
  ArrowLeft, FileText, DollarSign, AlertTriangle, Clock,
  Building2, Calendar, Receipt, Download, Trash2,
  TrendingUp, Activity, CheckCircle, XCircle, Send,
  CreditCard, Banknote, Plus, ExternalLink,
} from "lucide-react";
import { RoundedDisplay } from "@/components/RoundedDisplay";
import { useToast } from "@/components/ui/toast";
import { useI18n } from "@/i18n";
import { useCatalog } from "@/i18n/hooks";

// ─── Config ─────────────────────────────────────────────────────────────────────
type InvoiceStatus = Invoice["status"];

const STATUS_BADGE: Record<InvoiceStatus, "secondary" | "default" | "success" | "danger" | "destructive"> = {
  DRAFT: "secondary",
  SENT: "default",
  PAID: "success",
  OVERDUE: "danger",
  CANCELLED: "destructive",
};

const STATUS_ICON: Record<InvoiceStatus, typeof FileText> = {
  DRAFT: FileText,
  SENT: Send,
  PAID: CheckCircle,
  OVERDUE: AlertTriangle,
  CANCELLED: XCircle,
};

const METHOD_ICON: Record<Payment["method"], typeof CreditCard> = {
  TRANSFER: Building2,
  CASH: Banknote,
  CARD: CreditCard,
};

const PAYMENT_STATUS_BADGE: Record<Payment["status"], "secondary" | "success" | "danger"> = {
  PENDING: "secondary",
  COMPLETED: "success",
  FAILED: "danger",
};

function InvoiceStepper({ currentStatus }: { currentStatus: InvoiceStatus }) {
  const { locale } = useI18n();
  // Map status to step index
  const statusOrder: Record<InvoiceStatus, number> = {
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
  const timelineSteps: { status: Exclude<InvoiceStatus, "OVERDUE">; label: string }[] = [
    { status: "DRAFT", label: stepLabels.DRAFT },
    { status: "SENT", label: stepLabels.SENT },
    { status: "PAID", label: stepLabels.PAID },
  ];
  const overdueLabel = isEs ? "Vencida" : "Overdue";

  if (isCancelled) {
    return (
      <div className="flex items-center justify-center gap-2 py-4 px-6 rounded-lg bg-muted/50 border border-dashed">
        <XCircle className="h-5 w-5 text-destructive" />
        <span className="text-sm font-medium text-destructive">{isEs ? "Factura anulada" : "Invoice cancelled"}</span>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center py-4">
      {timelineSteps.map((step, idx) => {
        const StepIcon = STATUS_ICON[step.status];
        const isCompleted = idx < currentIdx;
        const isActive = idx === currentIdx;
        const isOverdueStep = isOverdue && idx === 1;

        return (
          <div key={step.status} className="flex items-center">
            <div className="flex flex-col items-center gap-1.5">
              <div
                className={cn(
                  "flex items-center justify-center w-10 h-10 rounded-full border-2 transition-all",
                  isCompleted && "bg-emerald-500 border-emerald-500 text-primary-foreground",
                  isActive && !isOverdueStep && "border-primary bg-primary/10 text-primary ring-4 ring-primary/20",
                  isOverdueStep && "border-red-500 bg-red-50 text-red-600 ring-4 ring-red-500/20 dark:bg-red-950/30",
                  !isActive && !isCompleted && "border-muted-foreground/30 text-muted-foreground/40"
                )}
              >
                {isCompleted ? (
                  <CheckCircle className="h-5 w-5" />
                ) : isOverdueStep ? (
                  <AlertTriangle className="h-5 w-5" />
                ) : (
                  <StepIcon className="h-5 w-5" />
                )}
              </div>
              <span
                className={cn(
                  "text-xs font-medium",
                  isCompleted && "text-emerald-600 dark:text-emerald-400",
                  isActive && !isOverdueStep && "text-primary",
                  isOverdueStep && "text-red-600",
                  !isActive && !isCompleted && "text-muted-foreground/50"
                )}
              >
                {isOverdueStep ? overdueLabel : step.label}
              </span>
            </div>
            {idx < timelineSteps.length - 1 && (
              <div
                className={cn(
                  "w-20 h-0.5 mx-3 mb-5 transition-colors",
                  idx < currentIdx ? "bg-emerald-500" : "bg-muted-foreground/20"
                )}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── Main Component ─────────────────────────────────────────────────────────────
export default function InvoiceDetailPage() {
  const { id } = useParams<{ id: string }>();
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
        immutableNotice:
          "Las facturas emitidas son documentos fiscales inmutables. Para corregir una factura emitida, utiliza una Nota de Credito.",
        paymentModalTitle: "Registrar Pago",
        paymentModalDescription: (invoiceNumber: string) => `Factura ${invoiceNumber} - Saldo pendiente:`,
        paymentAmount: "Importe (EUR) *",
        paymentDate: "Fecha *",
        paymentMethod: "Metodo de pago *",
        paymentReference: "Referencia",
        paymentReferencePlaceholder: "Ej: Transferencia #12345, Recibo TPV...",
        cancel: "Cancelar",
        savingPayment: "Registrando...",
        savePayment: "Registrar pago",
        markPaidTitle: "Marcar como pagada",
        markPaidDescription: (invoiceNumber: string) =>
          `Se registrara el cobro completo de la factura ${invoiceNumber} y se actualizara su estado a Pagada.`,
        totalInvoice: "Total factura",
        alreadyPaid: "Ya cobrado",
        paymentToRecord: "Pago a registrar",
        createPaymentNotice: "Se creara un pago por el saldo pendiente y se conciliara automaticamente.",
        confirmPaid: "Confirmar pago completo",
        processing: "Procesando...",
        deleteTitle: "Eliminar factura",
        deleteDescription: (invoiceNumber: string, total: string) =>
          `Esta accion no se puede deshacer. Se eliminara permanentemente la factura ${invoiceNumber} por ${total}.`,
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
        immutableNotice:
          "Issued invoices are immutable fiscal documents. To correct an issued invoice, use a Credit Note.",
        paymentModalTitle: "Register payment",
        paymentModalDescription: (invoiceNumber: string) => `Invoice ${invoiceNumber} - Outstanding balance:`,
        paymentAmount: "Amount (EUR) *",
        paymentDate: "Date *",
        paymentMethod: "Payment method *",
        paymentReference: "Reference",
        paymentReferencePlaceholder: "E.g. Bank transfer #12345, POS receipt...",
        cancel: "Cancel",
        savingPayment: "Saving...",
        savePayment: "Register payment",
        markPaidTitle: "Mark as paid",
        markPaidDescription: (invoiceNumber: string) =>
          `The full payment for invoice ${invoiceNumber} will be recorded and its status updated to Paid.`,
        totalInvoice: "Invoice total",
        alreadyPaid: "Already paid",
        paymentToRecord: "Payment to record",
        createPaymentNotice: "A payment will be created for the outstanding balance and reconciled automatically.",
        confirmPaid: "Confirm full payment",
        processing: "Processing...",
        deleteTitle: "Delete invoice",
        deleteDescription: (invoiceNumber: string, total: string) =>
          `This action cannot be undone. Invoice ${invoiceNumber} for ${total} will be permanently deleted.`,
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

  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [invoiceLines, setInvoiceLines] = useState<InvoiceLine[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteOpen, setDeleteOpen] = useState(false);

  // Mark as paid dialog
  const [markPaidOpen, setMarkPaidOpen] = useState(false);
  const [markingPaid, setMarkingPaid] = useState(false);

  // Register payment dialog
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<Payment["method"]>("TRANSFER");
  const [paymentDate, setPaymentDate] = useState("");
  const [paymentReference, setPaymentReference] = useState("");
  const [savingPayment, setSavingPayment] = useState(false);

  const fetchInvoice = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const res = await api.get<Invoice>(`/invoices/${id}/`);
      setInvoice(res.data);
    } catch (err) {
      console.error(ui.loadingError, err);
    } finally {
      setLoading(false);
    }
  }, [id, ui.loadingError]);

  const fetchLines = useCallback(async () => {
    if (!id) return;
    try {
      const res = await api.get<PaginatedResponse<InvoiceLine>>("/invoice-lines/", {
        params: { invoice: id, page_size: 1000000 },
      });
      setInvoiceLines(res.data.results);
    } catch {
      // endpoint might not exist yet, graceful fallback
      setInvoiceLines([]);
    }
  }, [id]);

  const fetchPayments = useCallback(async () => {
    if (!id) return;
    try {
      const res = await api.get<PaginatedResponse<Payment>>("/payments/", {
        params: { invoice: id, page_size: 1000000 },
      });
      setPayments(res.data.results);
    } catch { /* */ }
  }, [id]);

  useEffect(() => {
    fetchInvoice();
    fetchLines();
    fetchPayments();
  }, [fetchInvoice, fetchLines, fetchPayments]);

  const handleDelete = async () => {
    if (!invoice) return;
    try {
      await api.delete(`/invoices/${invoice.id}/`);
      navigate("/invoices");
      toastSuccess(ui.invoiceDeleted);
    } catch (err: any) {
      toastError(err.message || ui.invoiceDeleteError);
      console.error(ui.invoiceDeleteError, err);
    }
  };

  const handleSend = async () => {
    if (!invoice) return;
    try {
      await api.post(`/invoices/${invoice.id}/send-email/`);
      fetchInvoice();
      toastSuccess(ui.sendSuccess);
    } catch (err) {
      console.error(ui.invoiceSendError, err);
      toastError(ui.invoiceSendError);
    }
  };

  // Register payment
  const openRegisterPayment = () => {
    if (!invoice) return;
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

  const handleSavePayment = async (e: FormEvent) => {
    e.preventDefault();
    if (!invoice) return;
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
      } catch { /* reconcile might not exist */ }
      setPaymentOpen(false);
      fetchInvoice();
      fetchPayments();
      toastSuccess(ui.paymentSuccess);
    } catch (err) {
      console.error(ui.paymentError, err);
      toastError(ui.paymentError);
    } finally {
      setSavingPayment(false);
    }
  };

  // Mark as paid
  const handleMarkPaid = async () => {
    if (!invoice) return;
    setMarkingPaid(true);
    try {
      await api.post(`/invoices/${invoice.id}/mark-paid/`);
      setMarkPaidOpen(false);
      fetchInvoice();
      fetchPayments();
      toastSuccess(ui.paidSuccess);
    } catch (err) {
      console.error(ui.markPaidError, err);
      toastError(ui.markPaidError);
    } finally {
      setMarkingPaid(false);
    }
  };

  // ─── Render ───────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <div className="h-10 w-10 bg-muted animate-pulse rounded" />
          <div className="space-y-2">
            <div className="h-8 w-64 bg-muted animate-pulse rounded" />
            <div className="h-4 w-40 bg-muted animate-pulse rounded" />
          </div>
        </div>
        <div className="h-16 bg-muted animate-pulse rounded-lg" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-24 bg-muted animate-pulse rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="flex flex-col items-center justify-center py-20 space-y-4">
        <p className="text-muted-foreground text-lg">{ui.notFound}</p>
        <Button variant="outline" onClick={() => navigate("/invoices")}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          {ui.back}
        </Button>
      </div>
    );
  }

  const StatusIcon = STATUS_ICON[invoice.status];
  const isOverdue = invoice.status === "OVERDUE" || (invoice.status === "SENT" && new Date(invoice.due_date) < new Date());

  const totalPaid = payments
    .filter(p => p.status === "COMPLETED")
    .reduce((s, p) => s + parseFloat(p.amount), 0);
  const invoiceTotal = parseFloat(invoice.total);
  const paymentProgress = invoiceTotal > 0 ? Math.min((totalPaid / invoiceTotal) * 100, 100) : 0;
  const remainingBalance = invoiceTotal - totalPaid;

  return (
    <div className="space-y-6">
      {/* ── HEADER ──────────────────────────────────────────────────────── */}
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
        <div className="flex items-start gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-bold tracking-tight">
                {ui.invoice}: {invoice.invoice_number}
              </h1>
              <Badge variant={STATUS_BADGE[invoice.status]} className="flex items-center gap-1">
                <StatusIcon className="h-3 w-3" />
                {isEs
                  ? { DRAFT: "Borrador", SENT: "Enviada", PAID: "Pagada", OVERDUE: "Vencida", CANCELLED: "Anulada" }[invoice.status]
                  : { DRAFT: "Draft", SENT: "Sent", PAID: "Paid", OVERDUE: "Overdue", CANCELLED: "Cancelled" }[invoice.status]}
              </Badge>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
              <span className="flex items-center gap-1">
                <Building2 className="h-3.5 w-3.5" />
                {invoice.customer_name_frozen}
              </span>
              <span className="flex items-center gap-1">
                <DollarSign className="h-3.5 w-3.5" />
                {formatCurrency(invoice.total)}
              </span>
              <span className="flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                {formatDate(invoice.date)}
              </span>
            </div>
            {isOverdue && (
              <div className="mt-2 p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-lg">
                <div className="flex items-center gap-2 text-red-800 dark:text-red-300">
                  <AlertTriangle className="h-4 w-4" />
                  <span className="font-medium">{ui.overdue} {formatDate(invoice.due_date)}</span>
                </div>
              </div>
            )}
          </div>
        </div>

        <RoundedDisplay
          value={invoice.total}
          label={ui.totalBilled}
          colorClass={cn(
            invoice.status === "PAID" && "border-green-500 bg-green-50 dark:bg-green-950/30",
            isOverdue && invoice.status !== "PAID" && "border-red-500 bg-red-50 dark:bg-red-950/30",
            invoice.status === "SENT" && !isOverdue && "border-blue-500 bg-blue-50 dark:bg-blue-950/30",
            invoice.status === "DRAFT" && "border-border bg-muted/40 dark:bg-gray-950/30",
            invoice.status === "CANCELLED" && "border-border bg-muted/40 dark:bg-gray-950/30",
          )}
        />
      </div>

      {/* ── TIMELINE STEPPER ────────────────────────────────────────────── */}
      <Card>
        <CardContent className="pt-4 pb-2">
          <InvoiceStepper currentStatus={isOverdue && invoice.status === "SENT" ? "OVERDUE" : invoice.status} />
        </CardContent>
      </Card>

      {/* ── TABS ────────────────────────────────────────────────────────── */}
      <Tabs defaultValue="resumen" className="space-y-4">
        <TabsList>
          <TabsTrigger value="resumen">{isEs ? "Resumen" : "Summary"}</TabsTrigger>
          <TabsTrigger value="lineas">{isEs ? "Lineas" : "Lines"}</TabsTrigger>
          <TabsTrigger value="payments">{isEs ? "Pagos" : "Payments"} ({payments.length})</TabsTrigger>
          <TabsTrigger value="acciones">{isEs ? "Acciones" : "Actions"}</TabsTrigger>
        </TabsList>

        {/* ── TAB: Resumen ──────────────────────────────────────────────── */}
        <TabsContent value="resumen" className="space-y-6">
          {/* KPI Row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="hover:shadow-md transition-shadow">
              <CardContent className="pt-4 pb-4">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-blue-100 dark:bg-blue-900/30 p-2.5">
                    <DollarSign className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground font-medium">{ui.subtotal}</p>
                    <p className="text-lg font-bold">{formatCurrency(invoice.subtotal)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="hover:shadow-md transition-shadow">
              <CardContent className="pt-4 pb-4">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-amber-100 dark:bg-amber-900/30 p-2.5">
                    <TrendingUp className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground font-medium">{ui.tax}</p>
                    <p className="text-lg font-bold">{formatCurrency(invoice.tax)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="hover:shadow-md transition-shadow">
              <CardContent className="pt-4 pb-4">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-green-100 dark:bg-green-900/30 p-2.5">
                    <DollarSign className="h-5 w-5 text-green-600 dark:text-green-400" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground font-medium">{ui.total}</p>
                    <p className="text-lg font-bold">{formatCurrency(invoice.total)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="hover:shadow-md transition-shadow">
              <CardContent className="pt-4 pb-4">
                <div className="flex items-center gap-3">
                  <div className={cn(
                    "rounded-lg p-2.5",
                    remainingBalance <= 0 ? "bg-green-100 dark:bg-green-900/30" : "bg-amber-100 dark:bg-amber-900/30",
                  )}>
                    <CreditCard className={cn(
                      "h-5 w-5",
                      remainingBalance <= 0 ? "text-green-600 dark:text-green-400" : "text-amber-600 dark:text-amber-400",
                    )} />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground font-medium">{ui.pendingBalance}</p>
                    <p className={cn("text-lg font-bold", remainingBalance <= 0 ? "text-green-600" : "text-amber-600")}>
                      {formatCurrency(Math.max(0, remainingBalance))}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Payment progress bar */}
          {invoice.status !== "DRAFT" && invoice.status !== "CANCELLED" && (
            <Card>
              <CardContent className="pt-4 pb-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">{ui.paymentProgress}</span>
                  <span className="text-sm text-muted-foreground">
                    {formatCurrency(totalPaid)} / {formatCurrency(invoiceTotal)}
                  </span>
                </div>
                <div className="h-3 bg-muted rounded-full overflow-hidden">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-500",
                      paymentProgress >= 100 ? "bg-emerald-500" : paymentProgress > 0 ? "bg-blue-500" : "bg-muted-foreground/20"
                    )}
                    style={{ width: `${paymentProgress}%` }}
                  />
                </div>
                <div className="flex items-center justify-between mt-1">
              <span className="text-xs text-muted-foreground">{paymentProgress.toFixed(0)}% {ui.paidText}</span>
                  {remainingBalance > 0 && (
                    <span className="text-xs text-muted-foreground">
                      {ui.remaining}: {formatCurrency(remainingBalance)}
                    </span>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Details Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Building2 className="h-5 w-5 text-primary" />
                  {ui.clientFrozen}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-xs text-muted-foreground">{ui.legalName}</p>
                  <p className="font-medium">{invoice.customer_name_frozen}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">{ui.taxId}</p>
                  <p className="font-medium font-mono">{invoice.customer_tax_id_frozen}</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-primary" />
                  {isEs ? "Fechas" : "Dates"}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-xs text-muted-foreground">{ui.issueDate}</p>
                  <p className="font-medium">{formatDate(invoice.date)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">{ui.dueDate}</p>
                  <p className={cn("font-medium", isOverdue && "text-red-600")}>{formatDate(invoice.due_date)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">{ui.updatedAt}</p>
                  <p className="font-medium">{formatDate(invoice.updated_at)}</p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Quick Actions */}
          {(invoice.status === "DRAFT" || invoice.status === "SENT" || isOverdue) && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-5 w-5 text-primary" />
                  {ui.quickActions}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-3">
                  {invoice.status === "DRAFT" && (
                    <Button onClick={handleSend} className="gap-2">
                      <Send className="h-4 w-4" />
                      {ui.sendInvoice}
                    </Button>
                  )}
                  {(invoice.status === "SENT" || isOverdue) && remainingBalance > 0 && (
                    <Button onClick={openRegisterPayment} className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-primary-foreground">
                      <Plus className="h-4 w-4" />
                      {ui.registerPayment}
                    </Button>
                  )}
                  {invoice.pdf_file && (
                    <Button variant="outline" asChild className="gap-2">
                      <a href={invoice.pdf_file} target="_blank" rel="noreferrer">
                        <Download className="h-4 w-4" />
                        {ui.downloadPdf}
                      </a>
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* ── TAB: Lineas ───────────────────────────────────────────────── */}
        <TabsContent value="lineas" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-primary" />
                {ui.invoiceLines} ({invoiceLines.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {invoiceLines.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  {ui.noInvoiceLines}
                </div>
              ) : (
                <>
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/50">
                        <TableHead className="w-[5%]">#</TableHead>
                        <TableHead className="w-[40%]">{ui.concept}</TableHead>
                        <TableHead className="text-right w-[12%]">{ui.quantity}</TableHead>
                        <TableHead className="text-right w-[15%]">{ui.unitPrice}</TableHead>
                        <TableHead className="text-right w-[10%]">{ui.discount}</TableHead>
                        <TableHead className="text-right w-[18%]">{ui.total}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {invoiceLines.map((line, idx) => (
                        <TableRow key={line.id}>
                          <TableCell className="text-muted-foreground">{idx + 1}</TableCell>
                          <TableCell className="font-medium">{line.description}</TableCell>
                          <TableCell className="text-right">{line.quantity}</TableCell>
                          <TableCell className="text-right">{formatCurrency(line.unit_price)}</TableCell>
                          <TableCell className="text-right">
                            {parseFloat(line.discount_pct) > 0 ? `${line.discount_pct}%` : "-"}
                          </TableCell>
                          <TableCell className="text-right font-medium">{formatCurrency(line.line_total)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  <div className="border-t p-4">
                    <div className="flex justify-end">
                      <div className="w-64 space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">{ui.subtotal}</span>
                          <span className="font-medium">{formatCurrency(invoice.subtotal)}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">{ui.tax}</span>
                          <span className="font-medium">{formatCurrency(invoice.tax)}</span>
                        </div>
                        <div className="flex justify-between border-t pt-2">
                          <span className="font-semibold">{ui.total}</span>
                          <span className="text-xl font-bold">{formatCurrency(invoice.total)}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── TAB: Pagos ────────────────────────────────────────────────── */}
        <TabsContent value="payments" className="space-y-6">
          {/* Payment progress */}
          <Card>
            <CardContent className="pt-4 pb-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">{ui.paymentProgress}</span>
                <span className="text-sm font-medium">
                  {formatCurrency(totalPaid)} / {formatCurrency(invoiceTotal)}
                </span>
              </div>
              <div className="h-4 bg-muted rounded-full overflow-hidden">
                <div
                  className={cn(
                    "h-full rounded-full transition-all duration-500",
                    paymentProgress >= 100 ? "bg-emerald-500" : paymentProgress > 0 ? "bg-blue-500" : "bg-muted-foreground/20"
                  )}
                  style={{ width: `${paymentProgress}%` }}
                />
              </div>
              <div className="flex items-center justify-between mt-2">
            <span className="text-sm text-muted-foreground">{paymentProgress.toFixed(0)}% {ui.paidText}</span>
                {remainingBalance > 0 && invoice.status !== "DRAFT" && invoice.status !== "CANCELLED" && (
                  <Button size="sm" onClick={openRegisterPayment} className="gap-1">
                    <Plus className="h-3.5 w-3.5" />
                    {ui.registerPayment}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Payments table */}
          <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CreditCard className="h-5 w-5 text-primary" />
                {ui.registeredPayments} ({payments.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {payments.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  {ui.noPayments}
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{ui.date}</TableHead>
                      <TableHead>{ui.method}</TableHead>
                      <TableHead>{ui.reference}</TableHead>
                      <TableHead className="text-right">{ui.amount}</TableHead>
                      <TableHead>{ui.status}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {payments.map((payment) => {
                      const MethodIcon = METHOD_ICON[payment.method];
                      return (
                        <TableRow key={payment.id}>
                          <TableCell className="text-sm">{formatDate(payment.date)}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1.5 text-sm">
                              <MethodIcon className="h-3.5 w-3.5 text-muted-foreground" />
                              {isEs
                                ? { TRANSFER: "Transferencia", CASH: "Efectivo", CARD: "Tarjeta" }[payment.method]
                                : { TRANSFER: "Bank transfer", CASH: "Cash", CARD: "Card" }[payment.method]}
                            </div>
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {payment.reference || "-"}
                          </TableCell>
                          <TableCell className="text-right font-medium">{formatCurrency(payment.amount)}</TableCell>
                          <TableCell>
                            <Badge variant={PAYMENT_STATUS_BADGE[payment.status]}>
                              {isEs
                                ? { PENDING: "Pendiente", COMPLETED: "Completado", FAILED: "Fallido" }[payment.status]
                                : { PENDING: "Pending", COMPLETED: "Completed", FAILED: "Failed" }[payment.status]}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── TAB: Acciones ─────────────────────────────────────────────── */}
        <TabsContent value="acciones" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5 text-primary" />
                {ui.invoiceActions}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {invoice.status === "DRAFT" && (
                <Button onClick={handleSend} className="w-full justify-start gap-2">
                  <Send className="h-4 w-4" />
                  {ui.sendInvoice}
                </Button>
              )}
              {(invoice.status === "SENT" || isOverdue) && remainingBalance > 0 && (
                <>
                  <Button onClick={openRegisterPayment} className="w-full justify-start gap-2 bg-emerald-600 hover:bg-emerald-700 text-primary-foreground">
                    <Plus className="h-4 w-4" />
                    {ui.registerPayment} ({formatCurrency(remainingBalance)} {ui.outstanding})
                  </Button>
                  <Button
                    onClick={() => setMarkPaidOpen(true)}
                    variant="outline"
                    className="w-full justify-start gap-2 border-emerald-300 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-700 dark:text-emerald-400 dark:hover:bg-emerald-950/30"
                  >
                    <CheckCircle className="h-4 w-4" />
                    {ui.markPaidTitle}
                  </Button>
                </>
              )}
              {invoice.pdf_file && (
                <Button variant="outline" asChild className="w-full justify-start gap-2">
                  <a href={invoice.pdf_file} target="_blank" rel="noreferrer">
                    <Download className="h-4 w-4" />
                    {ui.downloadPdf}
                  </a>
                </Button>
              )}

              {invoice.quotation && (
                <Button variant="outline" className="w-full justify-start gap-2" onClick={() => navigate(`/quotations/${invoice.quotation}`)}>
                  <FileText className="h-4 w-4" />
                  {ui.sourceQuote}
                </Button>
              )}

              {/* Delete only for DRAFT */}
              {invoice.status === "DRAFT" && (
                <div className="pt-4 border-t">
                  <Button variant="destructive" onClick={() => setDeleteOpen(true)} className="w-full justify-start gap-2">
                    <Trash2 className="h-4 w-4" />
                    {ui.deleteInvoice}
                  </Button>
                </div>
              )}

              {invoice.status !== "DRAFT" && (
                <div className="pt-4 border-t">
                  <p className="text-xs text-muted-foreground">
                    {ui.immutableNotice}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* ═══════════════════════════════════════════════════════════════════════
          DIALOGS
      ═══════════════════════════════════════════════════════════════════════ */}

      {/* Register Payment */}
      <GenericModal
        open={paymentOpen}
        onOpenChange={setPaymentOpen}
        title={ui.paymentModalTitle}
        icon={<CreditCard className="h-5 w-5 text-emerald-600" />}
        description={`${ui.paymentModalDescription(invoice.invoice_number)} ${formatCurrency(remainingBalance)}`}
      >
        <form onSubmit={handleSavePayment} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>{ui.paymentAmount}</Label>
              <Input
                type="number"
                step="0.01"
                min="0.01"
                max={remainingBalance.toFixed(2)}
                value={paymentAmount}
                onChange={e => setPaymentAmount(e.target.value)}
                required
              />
              {parseFloat(paymentAmount) > remainingBalance && remainingBalance > 0 && (
                <p className="text-xs text-amber-600">
                  {isEs ? "El importe supera el saldo pendiente" : "Amount exceeds outstanding balance"} ({formatCurrency(remainingBalance)})
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label>{ui.paymentDate}</Label>
              <Input
                type="date"
                value={paymentDate}
                onChange={e => setPaymentDate(e.target.value)}
                required
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label>{ui.paymentMethod}</Label>
            <Select value={paymentMethod} onValueChange={v => setPaymentMethod(v as Payment["method"])}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="TRANSFER">{isEs ? "Transferencia bancaria" : "Bank transfer"}</SelectItem>
                <SelectItem value="CARD">{isEs ? "Tarjeta" : "Card"}</SelectItem>
                <SelectItem value="CASH">{isEs ? "Efectivo" : "Cash"}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>{ui.paymentReference}</Label>
            <Input
              type="text"
              placeholder={ui.paymentReferencePlaceholder}
              value={paymentReference}
              onChange={e => setPaymentReference(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setPaymentOpen(false)} disabled={savingPayment}>
              {ui.cancel}
            </Button>
            <Button type="submit" disabled={savingPayment || !paymentAmount || parseFloat(paymentAmount) <= 0} className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-primary-foreground">
              {savingPayment ? ui.savingPayment : ui.savePayment}
            </Button>
          </div>
        </form>
      </GenericModal>

      {/* Mark as Paid Confirmation */}
      <GenericModal
        open={markPaidOpen}
        onOpenChange={setMarkPaidOpen}
        title={ui.markPaidTitle}
        icon={<CheckCircle className="h-5 w-5 text-emerald-600" />}
        description={ui.markPaidDescription(invoice.invoice_number)}
      >
        <div className="space-y-4">
          <div className="rounded-lg bg-muted/50 p-4 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">{ui.totalInvoice}</span>
              <span className="font-medium">{formatCurrency(invoiceTotal)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">{ui.alreadyPaid}</span>
              <span className="font-medium">{formatCurrency(totalPaid)}</span>
            </div>
            <div className="flex justify-between border-t pt-2">
              <span className="font-semibold">{ui.paymentToRecord}</span>
              <span className="text-lg font-bold text-emerald-600">{formatCurrency(remainingBalance)}</span>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            {ui.createPaymentNotice}
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setMarkPaidOpen(false)} disabled={markingPaid}>
              {ui.cancel}
            </Button>
            <Button onClick={handleMarkPaid} disabled={markingPaid} className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-primary-foreground">
              <CheckCircle className="h-4 w-4" />
              {markingPaid ? ui.processing : ui.confirmPaid}
            </Button>
          </div>
        </div>
      </GenericModal>

      {/* Delete onfirmation */}
      <GenericModal
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={ui.deleteTitle}
        icon={<AlertTriangle className="h-5 w-5" />}
        confirmVariant="destructive"
        confirmLabel={catalog.actions.delete}
        description={<>{ui.deleteDescription(invoice.invoice_number, formatCurrency(invoice.total))}</>}
        onConfirm={handleDelete}
      />
    </div>
  );
}
