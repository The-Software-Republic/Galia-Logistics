import { useState, useEffect, useCallback, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import api from "@/lib/api";
import type { PaginatedResponse, Payment, Invoice } from "@/lib/types";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { PlantillaListaGen } from "@/components/PlantillaListaGen";
import { GenericModal } from "@/components/modals/GenericModal";
import { useI18n } from "@/i18n";
import { useCatalog } from "@/i18n/hooks";
import {
  DollarSign, FileText, CreditCard, Banknote, Building2,
} from "lucide-react";
import { useToast } from "@/components/ui/toast";

// === Config ===
const METHOD_BADGE: Record<Payment["method"], "default" | "secondary" | "success"> = {
  TRANSFER: "default",
  CASH: "secondary",
  CARD: "success",
};
const METHOD_ICON: Record<Payment["method"], typeof Building2> = {
  TRANSFER: Building2,
  CASH: Banknote,
  CARD: CreditCard,
};

const STATUS_BADGE: Record<Payment["status"], "warning" | "success" | "danger"> = {
  PENDING: "warning",
  COMPLETED: "success",
  FAILED: "danger",
};

interface PaymentForm {
  invoice: string;
  amount: string;
  date: string;
  method: string;
}
const emptyForm: PaymentForm = { invoice: "", amount: "", date: "", method: "TRANSFER" };

export default function PaymentsPage({ embedded = false }: { embedded?: boolean } = {}) {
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
  const [data, setData] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("__all__");
  const [methodFilter, setMethodFilter] = useState("__all__");

  // Crear dialog
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<PaymentForm>(emptyForm);
  const [saving, setSaving] = useState(false);

  // Invoices lookup
  const [invoices, setInvoices] = useState<Invoice[]>([]);

  // Eliminar dialog
  const [deleteOpen, setEliminarOpen] = useState(false);
  const [deletingPayment, setDeletingPayment] = useState<Payment | null>(null);

  const navigate = useNavigate();
  const { success, error } = useToast();

  const methodLabel = (method: Payment["method"]) => {
    if (method === "TRANSFER") return isEs ? "Transferencia" : "Transfer";
    if (method === "CASH") return isEs ? "Efectivo" : "Cash";
    return isEs ? "Tarjeta" : "Card";
  };

  const statusLabel = (status: Payment["status"]) => {
    if (status === "PENDING") return isEs ? "Pendiente" : "Pending";
    if (status === "COMPLETED") return isEs ? "Completado" : "Completed";
    return isEs ? "Fallido" : "Failed";
  };

  // === Fetch ===
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = {};
      if (statusFilter !== "__all__") params.status = statusFilter;
      if (methodFilter !== "__all__") params.method = methodFilter;
      if (search.trim()) params.search = search.trim();
      const res = await api.get<PaginatedResponse<Payment>>("/payments/", { params });
      setData(res.data.results || []);
    } catch { /* */ }
    finally { setLoading(false); }
  }, [search, statusFilter, methodFilter]);

  const fetchInvoices = useCallback(async () => {
    try {
      const res = await api.get<PaginatedResponse<Invoice>>("/invoices/", { params: { page_size: 1000000 } });
      setInvoices(res.data.results || []);
    } catch { /* */ }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => { fetchInvoices(); }, [fetchInvoices]);

  // === Actions ===
  const openCrear = () => { setForm(emptyForm); setFormOpen(true); };

  const openDetail = (p: Payment) => {
    navigate(`/payments/${p.id}`);
  };

  const openEliminar = (p: Payment) => {
    setDeletingPayment(p);
    setEliminarOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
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
    } catch (err: any) {
      error(err.message);
    }
    finally { setSaving(false); }
  };

  const handleEliminar = async () => {
    if (!deletingPayment) return;
    try {
      await api.delete(`/payments/${deletingPayment.id}/`);
      setEliminarOpen(false);
      setDeletingPayment(null);
      fetchData();
      success(isEs ? "El pago se ha eliminado correctamente" : "Payment deleted successfully");
    } catch (err: any) {
      error(err.message);
    }
  };

  // === Render ===
  return (
    <>
      <div className="space-y-4 p-6">
        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3">
          <Select value={statusFilter} onValueChange={v => setStatusFilter(v)}>
            <SelectTrigger className="w-[160px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__all__">{ui.allStatuses}</SelectItem>
              <SelectItem value="PENDING">{isEs ? "Pendiente" : "Pending"}</SelectItem>
              <SelectItem value="COMPLETED">{isEs ? "Completado" : "Completed"}</SelectItem>
              <SelectItem value="FAILED">{isEs ? "Fallido" : "Failed"}</SelectItem>
            </SelectContent>
          </Select>
          <Select value={methodFilter} onValueChange={v => setMethodFilter(v)}>
            <SelectTrigger className="w-[170px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__all__">{ui.allMethods}</SelectItem>
              <SelectItem value="TRANSFER">{methodLabel("TRANSFER")}</SelectItem>
              <SelectItem value="CASH">{methodLabel("CASH")}</SelectItem>
              <SelectItem value="CARD">{methodLabel("CARD")}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <PlantillaListaGen<Payment>
          items={data}
          loading={loading}
          hideHeader={embedded}
          columns={[
            {
              key: "invoice_number",
              label: ui.invoice,
              sortable: true,
              render: (v, p) => (
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-muted-foreground" />
                  {v}
                </div>
              ),
            },
            { key: "amount", label: ui.amount, sortable: true, render: (v) => <span className="font-medium">{formatCurrency(v)}</span> },
            {
              key: "method",
              label: ui.method,
              sortable: true,
              render: (v: Payment["method"]) => {
                const MethodIcon = METHOD_ICON[v];
                return (
                  <Badge variant={METHOD_BADGE[v]} className="gap-1">
                    <MethodIcon className="h-3 w-3" />
                    {methodLabel(v)}
                  </Badge>
                );
              },
            },
            {
              key: "status",
              label: ui.status,
              sortable: true,
              render: (v: Payment["status"]) => <Badge variant={STATUS_BADGE[v]}>{statusLabel(v)}</Badge>,
            },
            { key: "date", label: ui.date, sortable: true, render: (v) => <span className="text-sm text-muted-foreground">{formatDate(v)}</span> },
          ]}
          title={ui.title}
          description={ui.description}
          icon={<DollarSign className="h-6 w-6" />}
          onSearch={setSearch}
          onCreate={openCrear}
          onView={openDetail}
          onDelete={openEliminar}
          getItemId={(p) => p.id}
          labels={{
            search: ui.searchInvoice,
            create: ui.newPayment,
          }}
        />
      </div>



      <GenericModal
        open={formOpen}
        onOpenChange={setFormOpen}
        title={ui.newDialogTitle}
        description={ui.newDialogDescription}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-2">
            <Label>{ui.invoiceLabel}</Label>
            <Select value={form.invoice} onValueChange={val => setForm({ ...form, invoice: val })}>
              <SelectTrigger>
                <SelectValue placeholder={ui.invoicePlaceholder} />
              </SelectTrigger>
              <SelectContent>
                {invoices.filter(inv => inv.status === "SENT" || inv.status === "OVERDUE").map(inv => (
                  <SelectItem key={inv.id} value={inv.id}>
                    {inv.invoice_number} - {formatCurrency(inv.total)} ({inv.status === "OVERDUE" ? (isEs ? "Vencida" : "Overdue") : (isEs ? "Enviada" : "Sent")})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {invoices.filter(inv => inv.status === "SENT" || inv.status === "OVERDUE").length === 0 && <p className="text-xs text-amber-600">{ui.pendingInvoices}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="pay_amount">{ui.amountLabel}</Label>
            <Input
              id="pay_amount"
              type="number"
              step="0.01"
              min="0.01"
              placeholder="0.00"
              value={form.amount}
              onChange={e => setForm({ ...form, amount: e.target.value })}
              required
              disabled={saving}
            />
            {form.amount && parseFloat(form.amount) <= 0 && <p className="text-xs text-red-600">{ui.greaterThanZero}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="pay_date">{ui.dateLabel}</Label>
            <Input
              id="pay_date"
              type="date"
              value={form.date}
              onChange={e => setForm({ ...form, date: e.target.value })}
              required
              disabled={saving}
            />
          </div>
          <div className="space-y-2">
            <Label>{ui.paymentMethod}</Label>
            <Select value={form.method} onValueChange={val => setForm({ ...form, method: val })}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="TRANSFER">{methodLabel("TRANSFER")}</SelectItem>
                <SelectItem value="CASH">{methodLabel("CASH")}</SelectItem>
                <SelectItem value="CARD">{methodLabel("CARD")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setFormOpen(false)} disabled={saving}>
              {ui.cancel}
            </Button>
            <Button type="submit" disabled={saving || !form.invoice || !form.amount || parseFloat(form.amount) <= 0 || !form.date} className="gap-2">
              {saving ? (isEs ? "Guardando..." : "Saving...") : ui.createPayment}
            </Button>
          </div>
        </form>
      </GenericModal>

      <GenericModal
        open={deleteOpen}
        onOpenChange={v => { if (!v) { setEliminarOpen(false); setDeletingPayment(null); } }}
        title={ui.deletingTitle}
        confirmVariant="destructive"
        confirmLabel={ui.deletingTitle}
        description={<>{ui.deleteWarning}{deletingPayment ? <> de la factura <strong>{deletingPayment.invoice_number}</strong> por <strong>{formatCurrency(deletingPayment.amount)}</strong></> : ""}.</>}
        onConfirm={handleEliminar}
      />
    </>
  );
}
