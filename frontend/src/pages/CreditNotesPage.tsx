import { useState, useEffect, useCallback, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import api from "@/lib/api";
import { useToast } from "@/components/ui/toast";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog";
import {
  Table, TableHeader, TableBody, TableRow, TableHead, TableCell,
} from "@/components/ui/table";
import {
  FileText, DollarSign, CheckCircle2, Clock, Plus, Search, RefreshCw,
  ChevronLeft, ChevronRight, MoreHorizontal, Eye, Trash2, AlertTriangle,
} from "lucide-react";
import { useI18n } from "@/i18n";

interface CreditNote {
  id: string;
  invoice: string;
  invoice_number: string;
  credit_note_number: string;
  date: string;
  reason: string;
  amount: string;
  status: "DRAFT" | "ISSUED" | "APPLIED";
  created_at: string;
  updated_at: string;
}

interface Invoice {
  id: string;
  invoice_number: string;
  total: string;
}

interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

const STATUS_BADGE: Record<CreditNote["status"], "secondary" | "warning" | "success"> = {
  DRAFT: "secondary",
  ISSUED: "warning",
  APPLIED: "success",
};

interface CreditNoteForm {
  invoice: string;
  credit_note_number: string;
  date: string;
  reason: string;
  amount: string;
  status: string;
}
const emptyForm: CreditNoteForm = {
  invoice: "",
  credit_note_number: "",
  date: "",
  reason: "",
  amount: "",
  status: "DRAFT",
};

export default function CreditNotesPage({ embedded = false }: { embedded?: boolean }) {
  const navigate = useNavigate();
  const { success, error } = useToast();
  const { locale } = useI18n();
  const isEs = locale === "es";
  const STATUS_LABEL: Record<CreditNote["status"], string> = {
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
  
  const [data, setData] = useState<CreditNote[]>([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("__all__");

  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState<CreditNoteForm>(emptyForm);
  const [saving, setSaving] = useState(false);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletingNote, setDeletingNote] = useState<CreditNote | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [menuId, setMenuId] = useState<string | null>(null);

  const [invoices, setInvoices] = useState<Invoice[]>([]);

  const [kpis, setKpis] = useState({ totalCount: 0, totalAmount: 0, applied: 0, pending: 0 });

  const totalPages = Math.max(1, Math.ceil(count / pageSize));

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string | number> = { page, page_size: pageSize };
      if (statusFilter !== "__all__") params.status = statusFilter;
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      const res = await api.get<PaginatedResponse<CreditNote>>("/credit-notes/", { params });
      setData(res.data.results);
      setCount(res.data.count);
    } catch { /* */ }
    finally { setLoading(false); setRefreshing(false); }
  }, [page, pageSize, statusFilter, debouncedSearch]);

  const fetchKpis = useCallback(async () => {
    try {
      const res = await api.get<PaginatedResponse<CreditNote>>("/credit-notes/", { params: { page_size: 1000 } });
      const all = res.data.results;
      const totalAmount = all.reduce((s, n) => s + parseFloat(n.amount), 0);
      const applied = all.filter(n => n.status === "APPLIED").length;
      const pending = all.filter(n => n.status === "DRAFT" || n.status === "ISSUED").length;
      setKpis({ totalCount: all.length, totalAmount, applied, pending });
    } catch { /* */ }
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
    api.get<PaginatedResponse<Invoice>>("/invoices/", { params: { page_size: 200 } })
      .then(res => setInvoices(res.data.results))
      .catch(() => {});
  }, []);

  const openDetail = (n: CreditNote) => {
    navigate(`/credit-notes/${n.id}`);
    setMenuId(null);
  };

  const openDelete = (n: CreditNote) => {
    setDeletingNote(n);
    setDeleteOpen(true);
    setMenuId(null);
  };

  const handleSave = async (e: FormEvent) => {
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
    } catch (err: any) {
      error(err.message || (isEs ? "Error al crear la nota de crédito" : "Error creating credit note"));
    } finally { setSaving(false); }
  };

  const handleDelete = async () => {
    if (!deletingNote) return;
    setDeleting(true);
    try {
      await api.delete(`/credit-notes/${deletingNote.id}/`);
      setDeleteOpen(false);
      setDeletingNote(null);
      fetchData();
      fetchKpis();
      success(isEs ? "Nota de crédito eliminada correctamente" : "Credit note deleted successfully");
    } catch (err: any) {
      error(err.message || (isEs ? "Error al eliminar la nota de crédito" : "Error deleting credit note"));
    } finally { setDeleting(false); }
  };

  function truncate(text: string, max: number) {
    if (text.length <= max) return text;
    return text.slice(0, max) + "...";
  }

  return (
    <div className="space-y-6">
      {/* Cabecera */}
      {!embedded && (
        <div className="rounded-2xl border bg-gradient-to-r from-primary/5 to-primary/10 p-6 shadow-sm flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <FileText className="h-7 w-7 text-primary" />
              {ui.title}
            </h1>
            <p className="text-sm text-muted-foreground mt-1">{ui.description}</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" onClick={() => { setRefreshing(true); fetchData(); fetchKpis(); }}>
              <RefreshCw className={cn("h-4 w-4", refreshing && "animate-spin")} />
            </Button>
            <Button onClick={() => { setForm(emptyForm); setCreateOpen(true); }} className="gap-2">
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
              <div className="rounded-lg bg-blue-100 dark:bg-blue-900/30 p-2.5">
                <FileText className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground font-medium">{ui.totalNotes}</p>
                <p className="text-lg font-bold">{kpis.totalCount}</p>
                <p className="text-xs text-muted-foreground">{ui.notesCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-green-100 dark:bg-green-900/30 p-2.5">
                <DollarSign className="h-5 w-5 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground font-medium">{ui.totalAmount}</p>
                <p className="text-lg font-bold">{formatCurrency(kpis.totalAmount)}</p>
                <p className="text-xs text-muted-foreground">{ui.totalSum}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-emerald-100 dark:bg-emerald-900/30 p-2.5">
                <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground font-medium">{ui.applied}</p>
                <p className="text-lg font-bold">{kpis.applied}</p>
                <p className="text-xs text-muted-foreground">{ui.appliedCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-amber-100 dark:bg-amber-900/30 p-2.5">
                <Clock className="h-5 w-5 text-amber-600 dark:text-amber-400" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground font-medium">{ui.pending}</p>
                <p className="text-lg font-bold">{kpis.pending}</p>
                <p className="text-xs text-muted-foreground">{ui.pendingDesc}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filtros */}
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
            <SelectItem value="__all__">{ui.all}</SelectItem>
            <SelectItem value="DRAFT">{ui.draft}</SelectItem>
            <SelectItem value="ISSUED">{ui.issued}</SelectItem>
            <SelectItem value="APPLIED">{ui.appliedStatus}</SelectItem>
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

      {/* Tabla */}
      <Card>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{ui.number}</TableHead>
                <TableHead>{ui.invoiceRef}</TableHead>
                <TableHead>{ui.date}</TableHead>
                <TableHead>{ui.reason}</TableHead>
                <TableHead className="text-right">{ui.amount}</TableHead>
                <TableHead>{ui.status}</TableHead>
                <TableHead className="text-right w-[80px]">{ui.actions}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 7 }).map((_, j) => (
                      <TableCell key={j}><div className="h-4 w-full animate-pulse rounded bg-muted" /></TableCell>
                    ))}
                  </TableRow>
                ))
              ) : data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-10 text-muted-foreground">
                    {ui.noResults}
                  </TableCell>
                </TableRow>
              ) : (
                data.map(n => (
                  <TableRow
                    key={n.id}
                    className="cursor-pointer hover:bg-muted/50"
                    onClick={() => openDetail(n)}
                  >
                    <TableCell className="font-medium">{n.credit_note_number}</TableCell>
                    <TableCell>{n.invoice_number}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{formatDate(n.date)}</TableCell>
                    <TableCell title={n.reason}>{truncate(n.reason, 40)}</TableCell>
                    <TableCell className="text-right font-medium">{formatCurrency(n.amount)}</TableCell>
                    <TableCell>
                      <Badge variant={STATUS_BADGE[n.status]}>{STATUS_LABEL[n.status]}</Badge>
                    </TableCell>
                    <TableCell className="text-right" onClick={e => e.stopPropagation()}>
                      <div className="relative">
                        <Button variant="ghost" size="icon" onClick={() => setMenuId(menuId === n.id ? null : n.id)}>
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                        {menuId === n.id && (
                          <div className="absolute right-0 top-full z-50 mt-1 w-48 rounded-md border bg-card shadow-lg py-1">
                            <button className="flex w-full items-center gap-2 px-3 py-2 text-sm hover:bg-accent" onClick={() => openDetail(n)}>
                              <Eye className="h-4 w-4" /> {ui.viewDetail}
                            </button>
                            <div className="my-1 border-t" />
                            <button className="flex w-full items-center gap-2 px-3 py-2 text-sm hover:bg-accent text-destructive" onClick={() => openDelete(n)}>
                              <Trash2 className="h-4 w-4" /> {ui.delete}
                            </button>
                          </div>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
        {/* Paginacion */}
        <div className="flex items-center justify-between border-t px-4 py-3">
          <p className="text-sm text-muted-foreground">
            {ui.showing} {count === 0 ? 0 : (page - 1) * pageSize + 1}-{Math.min(page * pageSize, count)} {ui.of} {count}
          </p>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="icon" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="px-3 text-sm">{ui.page} {page} {ui.of} {totalPages}</span>
            <Button variant="outline" size="icon" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </Card>

      {/* Cerrar menu al hacer clic fuera */}
      {menuId && <div className="fixed inset-0 z-40" onClick={() => setMenuId(null)} />}



      {/* Dialogo Crear Nota de Credito */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{ui.createTitle}</DialogTitle>
            <DialogDescription>{ui.createDesc}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-2">
              <Label>{ui.invoice}</Label>
              <Select value={form.invoice} onValueChange={val => setForm({ ...form, invoice: val })}>
                <SelectTrigger>
                  <SelectValue placeholder={ui.selectInvoice} />
                </SelectTrigger>
                <SelectContent>
                  {invoices.map(inv => (
                    <SelectItem key={inv.id} value={inv.id}>
                      {inv.invoice_number} - {formatCurrency(inv.total)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="cn_number">{ui.noteNumber}</Label>
              <Input
                id="cn_number"
                value={form.credit_note_number}
                onChange={e => setForm({ ...form, credit_note_number: e.target.value })}
                required
                disabled={saving}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cn_date">{ui.dateLabel}</Label>
              <Input
                id="cn_date"
                type="date"
                value={form.date}
                onChange={e => setForm({ ...form, date: e.target.value })}
                required
                disabled={saving}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cn_reason">{ui.reasonLabel}</Label>
              <textarea
                id="cn_reason"
                className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                value={form.reason}
                onChange={e => setForm({ ...form, reason: e.target.value })}
                required
                disabled={saving}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cn_amount">{ui.amountLabel}</Label>
              <Input
                id="cn_amount"
                type="number"
                step="0.01"
                value={form.amount}
                onChange={e => setForm({ ...form, amount: e.target.value })}
                required
                disabled={saving}
              />
            </div>
            <div className="space-y-2">
              <Label>{ui.statusLabel}</Label>
              <Select value={form.status} onValueChange={val => setForm({ ...form, status: val })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="DRAFT">{ui.draft}</SelectItem>
                  <SelectItem value="ISSUED">{ui.issued}</SelectItem>
                  <SelectItem value="APPLIED">{ui.appliedStatus}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)} disabled={saving}>
                {ui.cancel}
              </Button>
              <Button type="submit" disabled={saving || !form.invoice || !form.credit_note_number}>
                {saving ? ui.creating : ui.create}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialogo Confirmar Eliminacion */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" /> {ui.deleteTitle}
            </DialogTitle>
            <DialogDescription>
              {ui.deleteDesc}
              {deletingNote && <strong> {deletingNote.credit_note_number}</strong>} por importe de{" "}
              {deletingNote && <strong>{formatCurrency(deletingNote.amount)}</strong>}.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setDeleteOpen(false)} disabled={deleting}>{ui.cancel}</Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
              {deleting ? (isEs ? "Eliminando..." : "Deleting...") : ui.delete}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
