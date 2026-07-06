import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "@/lib/api";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent, } from "@/components/ui/tabs";
import { GenericModal } from "@/components/modals/GenericModal";
import { ArrowLeft, DollarSign, AlertTriangle, Clock, Building2, Calendar, Activity, Trash2, CheckCircle, XCircle, CreditCard, Banknote, Receipt, } from "lucide-react";
import { RoundedDisplay } from "@/components/RoundedDisplay";
import { useToast } from "@/components/ui/toast";
import { useI18n } from "@/i18n";
const STATUS_BADGE = {
    PENDING: "secondary",
    COMPLETED: "success",
    FAILED: "danger",
};
const STATUS_LABEL = {
    PENDING: "Pendiente",
    COMPLETED: "Completado",
    FAILED: "Fallido",
};
const STATUS_ICON = {
    PENDING: Clock,
    COMPLETED: CheckCircle,
    FAILED: XCircle,
};
const METHOD_BADGE = {
    TRANSFER: "default",
    CASH: "secondary",
    CARD: "outline",
};
const METHOD_LABEL = {
    TRANSFER: "Transferencia",
    CASH: "Efectivo",
    CARD: "Tarjeta",
};
const METHOD_ICON = {
    TRANSFER: Building2,
    CASH: Banknote,
    CARD: CreditCard,
};
export default function PaymentDetailPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { success, error } = useToast();
    const { locale } = useI18n();
    const [payment, setPayment] = useState(null);
    const [loading, setLoading] = useState(true);
    const [deleteOpen, setEliminarOpen] = useState(false);
    const fetchPayment = useCallback(async () => {
        if (!id)
            return;
        setLoading(true);
        try {
            const res = await api.get(`/payments/${id}/`);
            setPayment(res.data);
        }
        catch (err) {
            console.error("Error loading payment:", err);
        }
        finally {
            setLoading(false);
        }
    }, [id]);
    useEffect(() => {
        fetchPayment();
    }, [fetchPayment]);
    const handleReconcile = async () => {
        if (!payment)
            return;
        try {
            await api.post("/payments/reconcile/", { payment_id: payment.id });
            success("Pago conciliado correctamente");
        }
        catch (err) {
            error(err.message || "Error al conciliar el pago");
        }
    };
    const handleEliminar = async () => {
        if (!payment)
            return;
        try {
            await api.delete(`/payments/${payment.id}/`);
            success("El pago se ha eliminado correctamente");
            navigate("/payments");
        }
        catch (err) {
            error(err.message || "Error al eliminar el pago");
        }
    };
    if (loading) {
        return (_jsxs("div", { className: "space-y-6", children: [_jsxs("div", { className: "flex items-center gap-4", children: [_jsx("div", { className: "h-10 w-10 bg-muted animate-pulse rounded" }), _jsxs("div", { className: "space-y-2", children: [_jsx("div", { className: "h-8 w-64 bg-muted animate-pulse rounded" }), _jsx("div", { className: "h-4 w-40 bg-muted animate-pulse rounded" })] })] }), _jsx("div", { className: "grid grid-cols-1 md:grid-cols-3 gap-4", children: Array.from({ length: 6 }).map((_, i) => (_jsx("div", { className: "h-32 bg-muted animate-pulse rounded-lg" }, i))) })] }));
    }
    if (!payment) {
        return (_jsxs("div", { className: "flex flex-col items-center justify-center py-20 space-y-4", children: [_jsx("p", { className: "text-muted-foreground text-lg", children: "Payment not found" }), _jsxs(Button, { variant: "outline", onClick: () => navigate("/payments"), children: [_jsx(ArrowLeft, { className: "h-4 w-4 mr-2" }), "Back to payments"] })] }));
    }
    const StatusIcon = STATUS_ICON[payment.status];
    const MethodIcon = METHOD_ICON[payment.method];
    return (_jsxs("div", { className: "space-y-6", children: [_jsxs("div", { className: "flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6", children: [_jsxs("div", { className: "flex items-start gap-4", children: [_jsx(Button, { variant: "ghost", size: "icon", onClick: () => navigate(-1), children: _jsx(ArrowLeft, { className: "h-5 w-5" }) }), _jsxs("div", { className: "space-y-2", children: [_jsxs("div", { className: "flex items-center gap-3", children: [_jsxs("h1", { className: "text-3xl font-bold tracking-tight", children: ["Pago: ", formatCurrency(payment.amount)] }), _jsxs(Badge, { variant: STATUS_BADGE[payment.status], className: "flex items-center gap-1", children: [_jsx(StatusIcon, { className: "h-3 w-3" }), STATUS_LABEL[payment.status]] })] }), _jsxs("div", { className: "flex flex-wrap items-center gap-4 text-sm text-muted-foreground", children: [_jsxs("span", { className: "flex items-center gap-1", children: [_jsx(Receipt, { className: "h-3.5 w-3.5" }), isEs ? "Factura" : "Invoice", ": ", payment.invoice_number] }), _jsxs(Badge, { variant: METHOD_BADGE[payment.method], className: "flex items-center gap-1", children: [_jsx(MethodIcon, { className: "h-3 w-3" }), METHOD_LABEL[payment.method]] }), _jsxs("span", { className: "flex items-center gap-1", children: [_jsx(Calendar, { className: "h-3.5 w-3.5" }), formatDate(payment.date)] })] })] })] }), _jsx(RoundedDisplay, { value: payment.amount, label: isEs ? "Importe del pago" : "Payment amount", colorClass: cn(payment.status === "COMPLETED" && "border-green-500 bg-green-50", payment.status === "PENDING" && "border-amber-500 bg-amber-50", payment.status === "FAILED" && "border-red-500 bg-red-50") })] }), _jsxs(Tabs, { defaultValue: "resumen", className: "space-y-4", children: [_jsxs(TabsList, { children: [_jsx(TabsTrigger, { value: "resumen", children: isEs ? "Resumen" : "Summary" }), _jsx(TabsTrigger, { value: "detalles", children: isEs ? "Detalles" : "Details" }), _jsx(TabsTrigger, { value: "acciones", children: isEs ? "Acciones" : "Actions" })] }), _jsxs(TabsContent, { value: "resumen", className: "space-y-6", children: [_jsxs("div", { className: "grid grid-cols-2 lg:grid-cols-4 gap-4", children: [_jsx(Card, { className: "hover:shadow-md transition-shadow", children: _jsx(CardContent, { className: "pt-4 pb-4", children: _jsxs("div", { className: "flex items-center gap-3", children: [_jsx("div", { className: "rounded-lg bg-blue-100 dark:bg-blue-900/30 p-2.5", children: _jsx(DollarSign, { className: "h-5 w-5 text-blue-600 dark:text-blue-400" }) }), _jsxs("div", { children: [_jsx("p", { className: "text-xs text-muted-foreground font-medium", children: isEs ? "Importe" : "Amount" }), _jsx("p", { className: "text-lg font-bold", children: formatCurrency(payment.amount) })] })] }) }) }), _jsx(Card, { className: "hover:shadow-md transition-shadow", children: _jsx(CardContent, { className: "pt-4 pb-4", children: _jsxs("div", { className: "flex items-center gap-3", children: [_jsx("div", { className: "rounded-lg bg-amber-100 dark:bg-amber-900/30 p-2.5", children: _jsx(MethodIcon, { className: "h-5 w-5 text-amber-600 dark:text-amber-400" }) }), _jsxs("div", { children: [_jsx("p", { className: "text-xs text-muted-foreground font-medium", children: isEs ? "Método" : "Method" }), _jsx("p", { className: "text-lg font-bold", children: METHOD_LABEL[payment.method] })] })] }) }) }), _jsx(Card, { className: "hover:shadow-md transition-shadow", children: _jsx(CardContent, { className: "pt-4 pb-4", children: _jsxs("div", { className: "flex items-center gap-3", children: [_jsx("div", { className: cn("rounded-lg p-2.5", payment.status === "COMPLETED" && "bg-green-100 dark:bg-green-900/30", payment.status === "PENDING" && "bg-amber-100 dark:bg-amber-900/30", payment.status === "FAILED" && "bg-red-100 dark:bg-red-900/30"), children: _jsx(StatusIcon, { className: cn("h-5 w-5", payment.status === "COMPLETED" && "text-green-600 dark:text-green-400", payment.status === "PENDING" && "text-amber-600 dark:text-amber-400", payment.status === "FAILED" && "text-red-600 dark:text-red-400") }) }), _jsxs("div", { children: [_jsx("p", { className: "text-xs text-muted-foreground font-medium", children: isEs ? "Estado" : "Status" }), _jsx("p", { className: "text-lg font-bold", children: STATUS_LABEL[payment.status] })] })] }) }) }), _jsx(Card, { className: "hover:shadow-md transition-shadow", children: _jsx(CardContent, { className: "pt-4 pb-4", children: _jsxs("div", { className: "flex items-center gap-3", children: [_jsx("div", { className: "rounded-lg bg-purple-100 dark:bg-purple-900/30 p-2.5", children: _jsx(Calendar, { className: "h-5 w-5 text-purple-600 dark:text-purple-400" }) }), _jsxs("div", { children: [_jsx("p", { className: "text-xs text-muted-foreground font-medium", children: isEs ? "Fecha" : "Date" }), _jsx("p", { className: "text-lg font-bold", children: formatDate(payment.date) })] })] }) }) })] }), _jsxs("div", { className: "grid grid-cols-1 lg:grid-cols-2 gap-6", children: [_jsxs(Card, { children: [_jsx(CardHeader, { children: _jsxs(CardTitle, { className: "flex items-center gap-2", children: [_jsx(Receipt, { className: "h-5 w-5 text-primary" }), "Factura Asociada"] }) }), _jsxs(CardContent, { className: "space-y-4", children: [_jsx("div", { className: "flex items-start gap-3", children: _jsxs("div", { className: "flex-1", children: [_jsx("p", { className: "text-xs text-muted-foreground", children: "Numero de factura" }), _jsx("p", { className: "font-medium font-mono", children: payment.invoice_number })] }) }), _jsxs(Button, { variant: "outline", size: "sm", className: "gap-1", onClick: () => navigate(`/invoices/${payment.invoice}`), children: [_jsx(Receipt, { className: "h-3.5 w-3.5" }), " Ver factura"] })] })] }), _jsxs(Card, { children: [_jsx(CardHeader, { children: _jsxs(CardTitle, { className: "flex items-center gap-2", children: [_jsx(Calendar, { className: "h-5 w-5 text-primary" }), "Fechas"] }) }), _jsxs(CardContent, { className: "space-y-4", children: [_jsx("div", { className: "flex items-start gap-3", children: _jsxs("div", { className: "flex-1", children: [_jsx("p", { className: "text-xs text-muted-foreground", children: "Fecha del pago" }), _jsx("p", { className: "font-medium", children: formatDate(payment.date) })] }) }), _jsx("div", { className: "flex items-start gap-3", children: _jsxs("div", { className: "flex-1", children: [_jsx("p", { className: "text-xs text-muted-foreground", children: "\u00DAltima actualizaci\u00F3n" }), _jsx("p", { className: "font-medium", children: formatDate(payment.updated_at) })] }) })] })] })] })] }), _jsx(TabsContent, { value: "detalles", className: "space-y-6", children: _jsxs(Card, { children: [_jsx(CardHeader, { children: _jsxs(CardTitle, { className: "flex items-center gap-2", children: [_jsx(DollarSign, { className: "h-5 w-5 text-primary" }), "Detalles del Pago"] }) }), _jsx(CardContent, { className: "space-y-6", children: _jsxs("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-6", children: [_jsxs("div", { className: "space-y-2", children: [_jsx("p", { className: "text-xs text-muted-foreground", children: "Importe" }), _jsx("p", { className: "font-medium", children: formatCurrency(payment.amount) })] }), _jsxs("div", { className: "space-y-2", children: [_jsx("p", { className: "text-xs text-muted-foreground", children: "Estado" }), _jsx(Badge, { variant: STATUS_BADGE[payment.status], children: STATUS_LABEL[payment.status] })] }), _jsxs("div", { className: "space-y-2", children: [_jsx("p", { className: "text-xs text-muted-foreground", children: "M\u00E9todo de pago" }), _jsxs("div", { className: "flex items-center gap-2", children: [_jsx(MethodIcon, { className: "h-4 w-4" }), _jsx("span", { className: "font-medium", children: METHOD_LABEL[payment.method] })] })] }), _jsxs("div", { className: "space-y-2", children: [_jsx("p", { className: "text-xs text-muted-foreground", children: "Factura asociada" }), _jsx("p", { className: "font-medium font-mono", children: payment.invoice_number })] }), _jsxs("div", { className: "space-y-2", children: [_jsx("p", { className: "text-xs text-muted-foreground", children: "Fecha del pago" }), _jsx("p", { className: "font-medium", children: formatDate(payment.date) })] }), _jsxs("div", { className: "space-y-2", children: [_jsx("p", { className: "text-xs text-muted-foreground", children: "\u00DAltima actualizaci\u00F3n" }), _jsx("p", { className: "font-medium", children: formatDate(payment.updated_at) })] })] }) })] }) }), _jsx(TabsContent, { value: "acciones", className: "space-y-4", children: _jsxs(Card, { children: [_jsx(CardHeader, { children: _jsxs(CardTitle, { className: "flex items-center gap-2", children: [_jsx(Activity, { className: "h-5 w-5 text-primary" }), "Acciones del Pago"] }) }), _jsxs(CardContent, { className: "space-y-4", children: [payment.status === "PENDING" && (_jsxs(_Fragment, { children: [_jsxs("div", { className: "p-4 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg", children: [_jsxs("div", { className: "flex items-center gap-2 text-amber-800 dark:text-amber-300 mb-2", children: [_jsx(Clock, { className: "h-4 w-4" }), _jsx("span", { className: "font-medium", children: "Pago pendiente de reconciliacion" })] }), _jsx("p", { className: "text-sm text-amber-700 dark:text-amber-400", children: "Reconcilia el pago para actualizar el estado de la factura asociada." })] }), _jsxs(Button, { onClick: handleReconcile, className: "w-full justify-start gap-2 bg-emerald-600 hover:bg-emerald-700 text-primary-foreground", children: [_jsx(CheckCircle, { className: "h-4 w-4" }), "Reconciliar pago"] })] })), payment.status === "FAILED" && (_jsxs("div", { className: "p-4 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-lg", children: [_jsxs("div", { className: "flex items-center gap-2 text-red-800 dark:text-red-300 mb-2", children: [_jsx(XCircle, { className: "h-4 w-4" }), _jsx("span", { className: "font-medium", children: "Pago fallido" })] }), _jsx("p", { className: "text-sm text-red-700 dark:text-red-400", children: "Este pago ha fallado. Revisa los detalles." })] })), _jsxs(Button, { variant: "outline", onClick: () => navigate(`/invoices/${payment.invoice}`), className: "w-full justify-start gap-2", children: [_jsx(Receipt, { className: "h-4 w-4" }), "Ver factura asociada"] }), payment.status !== "COMPLETED" && (_jsx("div", { className: "pt-4 border-t", children: _jsxs(Button, { variant: "destructive", onClick: () => setEliminarOpen(true), className: "w-full justify-start gap-2", children: [_jsx(Trash2, { className: "h-4 w-4" }), "Eliminar pago"] }) })), payment.status === "COMPLETED" && (_jsx("div", { className: "pt-4 border-t", children: _jsx("p", { className: "text-xs text-muted-foreground", children: "Los pagos completados no se pueden eliminar ya que afectan el estado de la factura." }) }))] })] }) })] }), _jsx(GenericModal, { open: deleteOpen, onOpenChange: setEliminarOpen, title: "Eliminar pago", icon: _jsx(AlertTriangle, { className: "h-5 w-5" }), confirmVariant: "destructive", confirmLabel: "Eliminar", description: _jsxs(_Fragment, { children: ["Esta accion no se puede deshacer. Se eliminara permanentemente el pago de", " ", _jsx("strong", { children: formatCurrency(payment.amount) }), " para la factura ", _jsx("strong", { children: payment.invoice_number }), "."] }), onConfirm: handleEliminar })] }));
}
