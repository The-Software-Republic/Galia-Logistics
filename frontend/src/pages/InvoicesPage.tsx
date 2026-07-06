import { useState, useEffect, useCallback, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import api from "@/lib/api";
import type { PaginatedResponse, Invoice, Booking } from "@/lib/types";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { GenericModal } from "@/components/modals/GenericModal";
import { useI18n } from "@/i18n";
import {
  Table, TableHeader, TableBody, TableRow, TableHead, TableCell,
} from "@/components/ui/table";
import {
  Plus, Search, RefreshCw,
  MoreHorizontal, Trash2, X, Eye, Download,
  FileText, DollarSign, AlertTriangle, Clock,
  Building2, Hash, Calendar, Receipt,
} from "lucide-react";
import { usePagination } from "@/hooks/usePagination";
import { Pagination } from "@/common/pagination";
import { useToast } from "@/components/ui/toast";

// === Config ===
const STATUS_BADGE: Record<Invoice["status"], "secondary" | "default" | "success" | "danger" | "destructive"> = {
  DRAFT: "secondary",
  SENT: "default",
  PAID: "success",
  OVERDUE: "danger",
  CANCELLED: "destructive",
};

const STATUS_ICON: Record<Invoice["status"], typeof FileText> = {
  DRAFT: FileText,
  SENT: Clock,
  PAID: DollarSign,
  OVERDUE: AlertTriangle,
  CANCELLED: X,
};

export default function InvoicesPage({ embedded = false }: { embedded?: boolean }) {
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
    } as Record<Invoice["send_status"], string>,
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
  const statusLabel = (status: Invoice["status"]): string => ({
    DRAFT: ui.draft,
    SENT: ui.sent,
    PAID: ui.paid,
    OVERDUE: ui.overdue,
    CANCELLED: ui.cancelled,
  }[status]);
  
  // Data
  const [data, setData] = useState<Invoice[]>([]);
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
  const [confirmedBookings, setConfirmedBookings] = useState<Booking[]>([]);
  const [saving, setSaving] = useState(false);
  const [sendingId, setSendingId] = useState<string | null>(null);

  // Delete dialog
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletingInvoice, setDeletingInvoice] = useState<Invoice | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Actions menu
  const [menuInvoiceId, setMenuInvoiceId] = useState<string | null>(null);



  // === Fetch ===
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string | number> = { page, page_size: pageSize };
      if (statusFilter !== "__all__") params.status = statusFilter;
      if (search.trim()) params.search = search.trim();
      const res = await api.get<PaginatedResponse<Invoice>>("/invoices/", { params });
      setData(res.data.results);
      setCount(res.data.count);
    } catch { /* */ }
    finally { setLoading(false); setRefreshing(false); }
  }, [page, pageSize, statusFilter, search]);

  const fetchKpis = useCallback(async () => {
    try {
      const res = await api.get<PaginatedResponse<Invoice>>("/invoices/", { params: { page_size: 1000 } });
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
    } catch { /* */ }
  }, []);

  const fetchConfirmedBookings = useCallback(async () => {
    try {
      const res = await api.get<PaginatedResponse<Booking>>("/bookings/", {
        params: { status: "confirmed", page_size: 200 },
      });
      setConfirmedBookings(res.data.results);
    } catch { /* */ }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => { fetchKpis(); fetchConfirmedBookings(); }, [fetchKpis, fetchConfirmedBookings]);
  useEffect(() => { setPage(1); }, [search, statusFilter, pageSize]);

  const handleExportCSV = async () => {
    try {
      const res = await api.get<PaginatedResponse<Invoice>>("/invoices/", { params: { page_size: 10000 } });
      const rows = res.data.results;
      const header = isEs ? "Numero;Fecha;Vencimiento;Cliente;Subtotal;IVA;Total;Estado\n" : "Number;Date;Due date;Customer;Subtotal;VAT;Total;Status\n";
      const csv = header + rows.map(r => `${r.invoice_number};${r.date};${r.due_date};${r.customer_name_frozen};${r.subtotal};${r.tax};${r.total};${r.status}`).join("\n");
      const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a"); a.href = url; a.download = "facturas.csv"; a.click();
      URL.revokeObjectURL(url);
    } catch { /* */ }
  };

  // === Actions ===
  const openCreate = () => {
    setSelectedBooking("");
    setCreateOpen(true);
  };

  const openDetail = (inv: Invoice) => {
    navigate(`/invoices/${inv.id}`);
    setMenuInvoiceId(null);
  };

  const openDelete = (inv: Invoice) => {
    setDeletingInvoice(inv);
    setDeleteOpen(true);
    setMenuInvoiceId(null);
  };

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedBooking) return;
    setSaving(true);
    try {
      await api.post("/invoices/generate-from-booking/", { booking: selectedBooking });
      setCreateOpen(false);
      fetchData();
      fetchKpis();
      success(ui.created);
    } catch (err: any) {
      error(err.message || ui.createError);
    }
    finally { setSaving(false); }
  };

  const handleSendEmail = async (inv: Invoice) => {
    setSendingId(inv.id);
    setMenuInvoiceId(null);
    try {
      await api.post(`/invoices/${inv.id}/send-email/`);
      success(ui.sentQueued);
      fetchData();
    } catch (err: any) {
      error(err.message || ui.sendError);
    }
    finally { setSendingId(null); }
  };

  const handleDelete = async () => {
    if (!deletingInvoice) return;
    setDeleting(true);
    try {
      await api.delete(`/invoices/${deletingInvoice.id}/`);
      setDeleteOpen(false);
      setDeletingInvoice(null);
      fetchData();
      fetchKpis();
      success(ui.deleted);
    } catch (err: any) {
      error(err.message || ui.deleteError);
    }
    finally { setDeleting(false); }
  };

  // === Render ===
  return (
    <div className="space-y-6">
      {/* Header */}
      {!embedded && (
        <div className="rounded-2xl border bg-gradient-to-r from-primary/5 to-primary/10 p-6 shadow-sm flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <Receipt className="h-7 w-7 text-primary" />
              {isEs ? "Facturas" : "Invoices"}
            </h1>
            <p className="text-sm text-muted-foreground mt-1">{isEs ? "Gestión de facturación y cobros" : "Billing and collections management"}</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" onClick={() => { setRefreshing(true); fetchData(); fetchKpis(); }}>
              <RefreshCw className={cn("h-4 w-4", refreshing && "animate-spin")} />
            </Button>
            <Button variant="outline" onClick={handleExportCSV} className="gap-2">
              <Download className="h-4 w-4" /> {ui.export}
            </Button>
            <Button onClick={openCreate} className="gap-2">
              <Plus className="h-4 w-4" />
              {ui.create}
            </Button>
          </div>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-green-100 dark:bg-green-900/30 p-2.5">
                <DollarSign className="h-5 w-5 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground font-medium">{ui.totalInvoiced}</p>
                <p className="text-lg font-bold">{formatCurrency(kpis.totalInvoiced)}</p>
                <p className="text-xs text-muted-foreground">{ui.paidLabel}: {formatCurrency(kpis.totalPaid)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-blue-100 dark:bg-blue-900/30 p-2.5">
                <Clock className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground font-medium">{ui.pendingCollection}</p>
                <p className="text-lg font-bold">{formatCurrency(kpis.pendingAmount)}</p>
                <p className="text-xs text-muted-foreground">{isEs ? "Enviadas + vencidas" : "Sent + overdue"}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-red-100 dark:bg-red-900/30 p-2.5">
                <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground font-medium">{ui.overdueInvoices}</p>
                <p className="text-lg font-bold text-red-600 dark:text-red-400">{kpis.overdueCount}</p>
                <p className="text-xs text-muted-foreground">{isEs ? "Requieren atención" : "Require attention"}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-purple-100 dark:bg-purple-900/30 p-2.5">
                <FileText className="h-5 w-5 text-purple-600 dark:text-purple-400" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground font-medium">{isEs ? "Total facturas" : "Total invoices"}</p>
                <p className="text-lg font-bold">{kpis.totalInvoices}</p>
                <p className="text-xs text-muted-foreground">{isEs ? "Registradas en el sistema" : "Registered in the system"}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={ui.search}
            className="pl-9"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <Select value={statusFilter} onValueChange={v => setStatusFilter(v)}>
          <SelectTrigger className="w-[160px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">{ui.allStatuses}</SelectItem>
            <SelectItem value="DRAFT">{ui.draft}</SelectItem>
            <SelectItem value="SENT">{ui.sent}</SelectItem>
            <SelectItem value="PAID">{ui.paid}</SelectItem>
            <SelectItem value="OVERDUE">{ui.overdue}</SelectItem>
            <SelectItem value="CANCELLED">{ui.cancelled}</SelectItem>
          </SelectContent>
        </Select>
        <Select value={String(pageSize)} onValueChange={v => setPageSize(Number(v))}>
          <SelectTrigger className="w-[110px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="10">10 / {ui.pageSize}</SelectItem>
            <SelectItem value="25">25 / {ui.pageSize}</SelectItem>
            <SelectItem value="50">50 / {ui.pageSize}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <Card>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{isEs ? "N. factura" : "Invoice #"}</TableHead>
                <TableHead>{isEs ? "Cliente" : "Customer"}</TableHead>
                <TableHead>{isEs ? "NIF" : "Tax ID"}</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead>{ui.status}</TableHead>
                <TableHead>{isEs ? "Fecha" : "Date"}</TableHead>
                <TableHead>{isEs ? "Vencimiento" : "Due date"}</TableHead>
                <TableHead>{ui.pdf}</TableHead>
                <TableHead>{isEs ? "Envío" : "Send"}</TableHead>
                <TableHead className="text-right w-[80px]">{isEs ? "Acciones" : "Actions"}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 10 }).map((_, j) => (
                      <TableCell key={j}><div className="h-4 w-full animate-pulse rounded bg-muted" /></TableCell>
                    ))}
                  </TableRow>
                ))
              ) : data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={10} className="text-center py-10 text-muted-foreground">
                    {ui.noResults}
                  </TableCell>
                </TableRow>
              ) : (
                data.map(inv => {
                  const StatusIcon = STATUS_ICON[inv.status];
                  return (
                    <TableRow
                      key={inv.id}
                      className="cursor-pointer hover:bg-muted/50"
                      onClick={() => openDetail(inv)}
                    >
                      <TableCell className="font-medium font-mono">{inv.invoice_number}</TableCell>
                      <TableCell className="font-medium">{inv.customer_name_frozen}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{inv.customer_tax_id_frozen}</TableCell>
                      <TableCell className="text-right font-medium">{formatCurrency(inv.total)} {inv.currency_code}</TableCell>
                      <TableCell>
                        <Badge variant={STATUS_BADGE[inv.status]} className="gap-1">
                          <StatusIcon className="h-3 w-3" />
                          {statusLabel(inv.status)}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">{formatDate(inv.date)}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{formatDate(inv.due_date)}</TableCell>
                      <TableCell onClick={e => e.stopPropagation()}>
                        {inv.pdf_file ? (
                          <a href={inv.pdf_file} target="_blank" rel="noopener noreferrer">
                            <Button variant="ghost" size="icon" title={ui.downloadPdf}>
                              <Download className="h-4 w-4" />
                            </Button>
                          </a>
                        ) : (
                          <span className="text-xs text-muted-foreground">--</span>
                        )}
                      </TableCell>
                      <TableCell onClick={e => e.stopPropagation()}>
                        <Badge variant={inv.send_status === "SENT" ? "success" : inv.send_status === "FAILED" ? "destructive" : "secondary"}>
                          {ui.sendStatusLabel[inv.send_status]}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right" onClick={e => e.stopPropagation()}>
                        <div className="relative">
                          <Button variant="ghost" size="icon" onClick={() => setMenuInvoiceId(menuInvoiceId === inv.id ? null : inv.id)}>
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                          {menuInvoiceId === inv.id && (
                            <div className="absolute right-0 top-full z-50 mt-1 w-48 rounded-md border bg-card shadow-lg py-1">
                              <button className="flex w-full items-center gap-2 px-3 py-2 text-sm hover:bg-accent" onClick={() => openDetail(inv)}>
                                <Eye className="h-4 w-4" /> {ui.viewDetail}
                              </button>
                              <button
                                className="flex w-full items-center gap-2 px-3 py-2 text-sm hover:bg-accent disabled:opacity-50"
                                disabled={sendingId === inv.id}
                                onClick={() => handleSendEmail(inv)}
                              >
                                <FileText className="h-4 w-4" /> {sendingId === inv.id ? ui.sending : ui.sendEmail}
                              </button>
                              {inv.pdf_file && (
                                <a
                                  href={inv.pdf_file}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="flex w-full items-center gap-2 px-3 py-2 text-sm hover:bg-accent"
                                  onClick={() => setMenuInvoiceId(null)}
                                >
                                  <Download className="h-4 w-4" /> {ui.downloadPdf}
                                </a>
                              )}
                              <div className="my-1 border-t" />
                              <button className="flex w-full items-center gap-2 px-3 py-2 text-sm hover:bg-accent text-destructive" onClick={() => openDelete(inv)}>
                                <Trash2 className="h-4 w-4" /> {ui.delete}
                              </button>
                            </div>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
        {/* Pagination */}
        <Pagination pagination={pagination} />
      </Card>

      {/* Close menu on outside click */}
      {menuInvoiceId && <div className="fixed inset-0 z-40" onClick={() => setMenuInvoiceId(null)} />}



      {/* === Create ialog === */}
        <GenericModal
          open={createOpen}
          onOpenChange={setCreateOpen}
        title={ui.createTitle}
        description={ui.createDesc}
        maxWidth="sm:max-w-lg"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="space-y-2">
            <Label>{ui.approvedQuotation}</Label>
            <Select value={selectedBooking} onValueChange={v => setSelectedBooking(v)}>
              <SelectTrigger>
                <SelectValue placeholder={ui.selectQuotation} />
              </SelectTrigger>
              <SelectContent>
                {confirmedBookings.map(b => (
                  <SelectItem key={b.id} value={b.id}>
                    {b.booking_number} - {b.customer_party_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)} disabled={saving}>
              {ui.cancel}
            </Button>
            <Button type="submit" disabled={saving || !selectedBooking}>
              {saving ? ui.creating : ui.createButton}
            </Button>
          </div>
        </form>
      </GenericModal>

      {/* === Delete onfirmation === */}
        <GenericModal
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={ui.deleteTitle}
        icon={<AlertTriangle className="h-5 w-5" />}
        confirmVariant="destructive"
        confirmLabel={ui.deleteConfirm}
        description={
          <>
            {ui.deleteDesc}
            {deletingInvoice && <strong> {deletingInvoice.invoice_number}</strong>} de{" "}
            {deletingInvoice && <strong>{deletingInvoice.customer_name_frozen}</strong>} por un total de{" "}
            {deletingInvoice && <strong>{formatCurrency(deletingInvoice.total)}</strong>}.
          </>
        }
        onConfirm={handleDelete}
      />
    </div>
  );
}
