import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "@/lib/api";
import type { Payment, Invoice, PaginatedResponse } from "@/lib/types";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Tabs, TabsList, TabsTrigger, TabsContent,
} from "@/components/ui/tabs";
import { GenericModal } from "@/components/modals/GenericModal";
import {
  ArrowLeft, DollarSign, AlertTriangle, Clock,
  Building2, Calendar, Activity, Trash2, CheckCircle, XCircle,
  CreditCard, Banknote, Receipt,
} from "lucide-react";
import { RoundedDisplay } from "@/components/RoundedDisplay";
import { useToast } from "@/components/ui/toast";
import { useI18n } from "@/i18n";
import { useCatalog } from "@/i18n/hooks";

const STATUS_BADGE: Record<Payment["status"], "secondary" | "success" | "danger"> = {
  PENDING: "secondary",
  COMPLETED: "success",
  FAILED: "danger",
};

const STATUS_LABEL: Record<Payment["status"], string> = {
  PENDING: "Pendiente",
  COMPLETED: "Completado",
  FAILED: "Fallido",
};

const STATUS_ICON: Record<Payment["status"], typeof Clock> = {
  PENDING: Clock,
  COMPLETED: CheckCircle,
  FAILED: XCircle,
};

const METHOD_BADGE: Record<Payment["method"], "default" | "secondary" | "outline"> = {
  TRANSFER: "default",
  CASH: "secondary",
  CARD: "outline",
};

const METHOD_LABEL: Record<Payment["method"], string> = {
  TRANSFER: "Transferencia",
  CASH: "Efectivo",
  CARD: "Tarjeta",
};

const METHOD_ICON: Record<Payment["method"], typeof CreditCard> = {
  TRANSFER: Building2,
  CASH: Banknote,
  CARD: CreditCard,
};

export default function PaymentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { success, error } = useToast();
  const { locale } = useI18n();

  const [payment, setPayment] = useState<Payment | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleteOpen, setEliminarOpen] = useState(false);

  const fetchPayment = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const res = await api.get<Payment>(`/payments/${id}/`);
      setPayment(res.data);
    } catch (err) {
      console.error("Error loading payment:", err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchPayment();
  }, [fetchPayment]);

  const handleReconcile = async () => {
    if (!payment) return;
    try {
      await api.post("/payments/reconcile/", { payment_id: payment.id });
      success("Pago conciliado correctamente");
    } catch (err: any) {
      error(err.message || "Error al conciliar el pago");
    }
  };

  const handleEliminar = async () => {
    if (!payment) return;
    try {
      await api.delete(`/payments/${payment.id}/`);
      success("El pago se ha eliminado correctamente");
      navigate("/payments");
    } catch (err: any) {
      error(err.message || "Error al eliminar el pago");
    }
  };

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
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-32 bg-muted animate-pulse rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  if (!payment) {
    return (
      <div className="flex flex-col items-center justify-center py-20 space-y-4">
        <p className="text-muted-foreground text-lg">Payment not found</p>
        <Button variant="outline" onClick={() => navigate("/payments")}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to payments
        </Button>
      </div>
    );
  }

  const StatusIcon = STATUS_ICON[payment.status];
  const MethodIcon = METHOD_ICON[payment.method];

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
        <div className="flex items-start gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-bold tracking-tight">
                Pago: {formatCurrency(payment.amount)}
              </h1>
              <Badge variant={STATUS_BADGE[payment.status]} className="flex items-center gap-1">
                <StatusIcon className="h-3 w-3" />
                {STATUS_LABEL[payment.status]}
              </Badge>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
              <span className="flex items-center gap-1">
                <Receipt className="h-3.5 w-3.5" />
                {isEs ? "Factura" : "Invoice"}: {payment.invoice_number}
              </span>
              <Badge variant={METHOD_BADGE[payment.method]} className="flex items-center gap-1">
                <MethodIcon className="h-3 w-3" />
                {METHOD_LABEL[payment.method]}
              </Badge>
              <span className="flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                {formatDate(payment.date)}
              </span>
            </div>
          </div>
        </div>

        <RoundedDisplay
          value={payment.amount}
        label={isEs ? "Importe del pago" : "Payment amount"}
          colorClass={cn(
            payment.status === "COMPLETED" && "border-green-500 bg-green-50",
            payment.status === "PENDING" && "border-amber-500 bg-amber-50",
            payment.status === "FAILED" && "border-red-500 bg-red-50",
          )}
        />
      </div>

      {/* TABS */}
      <Tabs defaultValue="resumen" className="space-y-4">
        <TabsList>
          <TabsTrigger value="resumen">{isEs ? "Resumen" : "Summary"}</TabsTrigger>
          <TabsTrigger value="detalles">{isEs ? "Detalles" : "Details"}</TabsTrigger>
          <TabsTrigger value="acciones">{isEs ? "Acciones" : "Actions"}</TabsTrigger>
        </TabsList>

        {/* TAB: Resumen */}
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
                    <p className="text-xs text-muted-foreground font-medium">{isEs ? "Importe" : "Amount"}</p>
                    <p className="text-lg font-bold">{formatCurrency(payment.amount)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="hover:shadow-md transition-shadow">
              <CardContent className="pt-4 pb-4">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-amber-100 dark:bg-amber-900/30 p-2.5">
                    <MethodIcon className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground font-medium">{isEs ? "Método" : "Method"}</p>
                    <p className="text-lg font-bold">{METHOD_LABEL[payment.method]}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="hover:shadow-md transition-shadow">
              <CardContent className="pt-4 pb-4">
                <div className="flex items-center gap-3">
                  <div className={cn(
                    "rounded-lg p-2.5",
                    payment.status === "COMPLETED" && "bg-green-100 dark:bg-green-900/30",
                    payment.status === "PENDING" && "bg-amber-100 dark:bg-amber-900/30",
                    payment.status === "FAILED" && "bg-red-100 dark:bg-red-900/30",
                  )}>
                    <StatusIcon className={cn(
                      "h-5 w-5",
                      payment.status === "COMPLETED" && "text-green-600 dark:text-green-400",
                      payment.status === "PENDING" && "text-amber-600 dark:text-amber-400",
                      payment.status === "FAILED" && "text-red-600 dark:text-red-400",
                    )} />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground font-medium">{isEs ? "Estado" : "Status"}</p>
                    <p className="text-lg font-bold">{STATUS_LABEL[payment.status]}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="hover:shadow-md transition-shadow">
              <CardContent className="pt-4 pb-4">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-purple-100 dark:bg-purple-900/30 p-2.5">
                    <Calendar className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground font-medium">{isEs ? "Fecha" : "Date"}</p>
                    <p className="text-lg font-bold">{formatDate(payment.date)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Details Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Invoice Info */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Receipt className="h-5 w-5 text-primary" />
                  Factura Asociada
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="flex-1">
                    <p className="text-xs text-muted-foreground">Numero de factura</p>
                    <p className="font-medium font-mono">{payment.invoice_number}</p>
                  </div>
                </div>
                <Button variant="outline" size="sm" className="gap-1" onClick={() => navigate(`/invoices/${payment.invoice}`)}>
                  <Receipt className="h-3.5 w-3.5" /> Ver factura
                </Button>
              </CardContent>
            </Card>

            {/* Dates Info */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-primary" />
                  Fechas
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="flex-1">
                    <p className="text-xs text-muted-foreground">Fecha del pago</p>
                    <p className="font-medium">{formatDate(payment.date)}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="flex-1">
                    <p className="text-xs text-muted-foreground">Última actualización</p>
                    <p className="font-medium">{formatDate(payment.updated_at)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* TAB: Detalles */}
        <TabsContent value="detalles" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <DollarSign className="h-5 w-5 text-primary" />
                Detalles del Pago
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground">Importe</p>
                  <p className="font-medium">{formatCurrency(payment.amount)}</p>
                </div>
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground">Estado</p>
                  <Badge variant={STATUS_BADGE[payment.status]}>{STATUS_LABEL[payment.status]}</Badge>
                </div>
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground">Método de pago</p>
                  <div className="flex items-center gap-2">
                    <MethodIcon className="h-4 w-4" />
                    <span className="font-medium">{METHOD_LABEL[payment.method]}</span>
                  </div>
                </div>
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground">Factura asociada</p>
                  <p className="font-medium font-mono">{payment.invoice_number}</p>
                </div>
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground">Fecha del pago</p>
                  <p className="font-medium">{formatDate(payment.date)}</p>
                </div>
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground">Última actualización</p>
                  <p className="font-medium">{formatDate(payment.updated_at)}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB: Acciones */}
        <TabsContent value="acciones" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5 text-primary" />
                Acciones del Pago
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {payment.status === "PENDING" && (
                <>
                  <div className="p-4 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg">
                    <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300 mb-2">
                      <Clock className="h-4 w-4" />
                      <span className="font-medium">Pago pendiente de reconciliacion</span>
                    </div>
                    <p className="text-sm text-amber-700 dark:text-amber-400">Reconcilia el pago para actualizar el estado de la factura asociada.</p>
                  </div>
                  <Button onClick={handleReconcile} className="w-full justify-start gap-2 bg-emerald-600 hover:bg-emerald-700 text-primary-foreground">
                    <CheckCircle className="h-4 w-4" />
                    Reconciliar pago
                  </Button>
                </>
              )}
              {payment.status === "FAILED" && (
                <div className="p-4 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-lg">
                  <div className="flex items-center gap-2 text-red-800 dark:text-red-300 mb-2">
                    <XCircle className="h-4 w-4" />
                    <span className="font-medium">Pago fallido</span>
                  </div>
                  <p className="text-sm text-red-700 dark:text-red-400">Este pago ha fallado. Revisa los detalles.</p>
                </div>
              )}

              <Button variant="outline" onClick={() => navigate(`/invoices/${payment.invoice}`)} className="w-full justify-start gap-2">
                <Receipt className="h-4 w-4" />
                Ver factura asociada
              </Button>

              {payment.status !== "COMPLETED" && (
                <div className="pt-4 border-t">
                  <Button variant="destructive" onClick={() => setEliminarOpen(true)} className="w-full justify-start gap-2">
                    <Trash2 className="h-4 w-4" />
                    Eliminar pago
                  </Button>
                </div>
              )}
              {payment.status === "COMPLETED" && (
                <div className="pt-4 border-t">
                  <p className="text-xs text-muted-foreground">Los pagos completados no se pueden eliminar ya que afectan el estado de la factura.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Eliminar Confirmation Dialog */}
      <GenericModal
        open={deleteOpen}
        onOpenChange={setEliminarOpen}
        title="Eliminar pago"
        icon={<AlertTriangle className="h-5 w-5" />}
        confirmVariant="destructive"
        confirmLabel="Eliminar"
        description={<>Esta accion no se puede deshacer. Se eliminara permanentemente el pago de{" "}<strong>{formatCurrency(payment.amount)}</strong> para la factura <strong>{payment.invoice_number}</strong>.</>}
        onConfirm={handleEliminar}
      />
    </div>
  );
}
