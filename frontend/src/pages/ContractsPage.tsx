import { useState, useEffect, useCallback, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import api from "@/lib/api";
import { PaginaListaGen } from "@/components/PaginaListaGen";
import { useToast } from "@/components/ui/toast";
import type { PaginatedResponse, Contract, Client } from "@/lib/types";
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
import {
  Table, TableHeader, TableBody, TableRow, TableHead, TableCell,
} from "@/components/ui/table";
import { Plus, Search, RefreshCw, MoreHorizontal, Pencil, Trash2, X, Eye, Save, FileText, DollarSign, AlertTriangle, Clock, Building2, Calendar, CheckCircle, ScrollText, FileSignature } from "lucide-react";
import { usePagination } from "@/hooks/usePagination";
import { Pagination } from "@/common/pagination";
import { useI18n } from "@/i18n/I18nProvider";

// === Config ===
const STATUS_BADGE: Record<Contract["status"], "secondary" | "success" | "danger" | "destructive" | "default"> = {
  DRAFT: "secondary",
  ACTIVE: "success",
  EXPIRED: "danger",
  CANCELLED: "destructive",
  RENEWED: "default",
};
function statusLabel(status: Contract["status"], isEs: boolean) {
  const labels: Record<Contract["status"], [string, string]> = {
    DRAFT: ["Borrador", "Draft"],
    ACTIVE: ["Activo", "Active"],
    EXPIRED: ["Expirado", "Expired"],
    CANCELLED: ["Cancelado", "Cancelled"],
    RENEWED: ["Renovado", "Renewed"],
  };
  return isEs ? labels[status][0] : labels[status][1];
}
const ALL_STATUSES: Contract["status"][] = ["DRAFT", "ACTIVE", "EXPIRED", "CANCELLED", "RENEWED"];

interface ContractForm {
  client: string;
  contract_number: string;
  title: string;
  start_date: string;
  end_date: string;
  value: string;
  auto_renew: boolean;
  conditions: string;
  status: string;
}
const emptyForm: ContractForm = {
  client: "", contract_number: "", title: "", start_date: "", end_date: "",
  value: "", auto_renew: false, conditions: "", status: "DRAFT",
};

function computeDuration(start: string, end: string, isEs: boolean): string {
  const s = new Date(start);
  const e = new Date(end);
  const diffMs = e.getTime() - s.getTime();
  const days = Math.round(diffMs / (1000 * 60 * 60 * 24));
  if (days < 0) return isEs ? "Fechas inválidas" : "Invalid dates";
  const months = Math.floor(days / 30);
  const remainDays = days % 30;
  if (months === 0) return `${days} ${isEs ? "días" : "days"}`;
  if (remainDays === 0) return `${months} ${isEs ? `mes${months > 1 ? "es" : ""}` : `month${months > 1 ? "s" : ""}`}`;
  return `${months} ${isEs ? `mes${months > 1 ? "es" : ""}` : `month${months > 1 ? "s" : ""}`} ${isEs ? "y" : "and"} ${remainDays} ${isEs ? "días" : "days"}`;
}

export default function ContractsPage() {
  const navigate = useNavigate();
  const { locale } = useI18n();
  const isEs = locale === "es";
  const { success, error } = useToast();
  const ui = {
    section: isEs ? "Commercial & Pricing" : "Commercial & Pricing",
    title: isEs ? "Contracts / agreements" : "Contracts / agreements",
    description: isEs ? "Contratos de cliente con control de vigencia, valor y renovación." : "Customer contracts with validity, value and renewal control.",
    active: isEs ? "Activos" : "Active",
    activeValue: isEs ? "Valor activo" : "Active value",
    expiringSoon: isEs ? "Próximos a vencer" : "Expiring soon",
    expired: isEs ? "Expirados" : "Expired",
    newContract: isEs ? "Nuevo contrato" : "New Contract",
    allStatuses: isEs ? "Todos los estados" : "All statuses",
    contractDirectory: isEs ? "Directorio de contratos" : "Contract directory",
    tableDescription: isEs ? "Listado de contratos de cliente con acciones rápidas." : "List of customer contracts with quick actions.",
    contract: isEs ? "Contrato" : "Contract",
    titleCol: isEs ? "Título" : "Title",
    client: isEs ? "Cliente" : "Client",
    value: isEs ? "Valor" : "Value",
    start: isEs ? "Inicio" : "Start",
    end: isEs ? "Fin" : "End",
    renew: isEs ? "Renovar" : "Renew",
    status: isEs ? "Estado" : "Status",
    noContracts: isEs ? "No se encontraron contratos" : "No contracts found",
    view: isEs ? "Ver" : "View",
    edit: isEs ? "Editar" : "Edit",
    delete: isEs ? "Eliminar" : "Delete",
    createTitle: isEs ? "Nuevo contrato" : "New contract",
    editTitle: isEs ? "Editar contrato" : "Editar contrato",
    createDesc: isEs ? "Crea un nuevo contrato para un cliente." : "Crea un nuevo contrato para un cliente.",
    editDesc: isEs ? "Modifica los datos del contrato." : "Editar contrato details.",
    selectClient: isEs ? "Seleccionar cliente" : "Select client",
    contractNumber: isEs ? "Número de contrato" : "Contract number",
    titleField: isEs ? "Título" : "Title",
    startDate: isEs ? "Fecha de inicio" : "Start date",
    endDate: isEs ? "Fecha de fin" : "End date",
    valueField: isEs ? "Valor" : "Value",
    statusField: isEs ? "Estado" : "Status",
    autoRenew: isEs ? "Auto-renovación" : "Auto-renewal",
    conditions: isEs ? "Condiciones" : "Conditions",
    cancel: isEs ? "Cancelar" : "Cancel",
    saving: isEs ? "Guardando..." : "Saving...",
    saveChanges: isEs ? "Guardar cambios" : "Save changes",
    create: isEs ? "Crear" : "Create",
    deleteTitle: isEs ? "Eliminar contrato" : "Eliminar contrato",
    deleteConfirm: isEs ? "Eliminar" : "Delete",
    deleteDesc: isEs ? "Esta acción no se puede deshacer." : "This action cannot be undone.",
    successUpdated: isEs ? "Contrato actualizado correctamente" : "Contract updated successfully",
    successCreated: isEs ? "Contrato creado correctamente" : "Contract created successfully",
    successDeleted: isEs ? "Contrato eliminado correctamente" : "Contract deleted successfully",
    errorSave: isEs ? "Error al guardar el contrato" : "Error saving the contract",
    errorDelete: isEs ? "Error al eliminar el contrato" : "Error deleting the contract",
    searchPlaceholder: isEs ? "Buscar por título o cliente....." : "Search by title or client...",
    endDateValidation: isEs ? "La fecha de fin debe ser posterior a la de inicio" : "End date must be later than start date",
  };
  // Data
  const [data, setData] = useState<Contract[]>([]);
  const pagination = usePagination();
  const { count, page, pageSize, setCount, setPage, setPageSize } = pagination;
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Filters
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("__all__");

  // Lookups
  const [clients, setClients] = useState<Client[]>([]);

  // Create/Edit dialog
  const [formOpen, setFormOpen] = useState(false);
  const [editingContract, setEditingContract] = useState<Contract | null>(null);
  const [form, setForm] = useState<ContractForm>(emptyForm);
  const [saving, setSaving] = useState(false);



  // Delete dialog
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletingContract, setDeletingContract] = useState<Contract | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Actions menu
  const [menuId, setMenuId] = useState<string | null>(null);

  // KPIs
  const [kpis, setKpis] = useState({ active: 0, activeValue: 0, expiringSoon: 0, expired: 0 });



  // === Fetch ===
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string | number> = { page, page_size: pageSize };
      if (statusFilter !== "__all__") params.status = statusFilter;
      if (search.trim()) params.search = search.trim();
      const res = await api.get<PaginatedResponse<Contract>>("/contracts/", { params });
      setData(res.data.results);
      setCount(res.data.count);
    } catch { /* */ }
    finally { setLoading(false); setRefreshing(false); }
  }, [page, pageSize, statusFilter, search]);

  const fetchLookups = useCallback(async () => {
    try {
      const c = await api.get<PaginatedResponse<Client>>("/clients/", { params: { page_size: 200 } });
      setClients(c.data.results);
    } catch { /* */ }
  }, []);

  const fetchKpis = useCallback(async () => {
    try {
      const res = await api.get<PaginatedResponse<Contract>>("/contracts/", { params: { page_size: 1000 } });
      const all = res.data.results;
      const activeContracts = all.filter(c => c.status === "ACTIVE");
      const active = activeContracts.length;
      const activeValue = activeContracts.reduce((s, c) => s + parseFloat(c.value), 0);
      const now = new Date();
      const sixtyDaysLater = new Date();
      sixtyDaysLater.setDate(now.getDate() + 60);
      const expiringSoon = activeContracts.filter(c => {
        const end = new Date(c.end_date);
        return end >= now && end <= sixtyDaysLater;
      }).length;
      const expired = all.filter(c => c.status === "EXPIRED").length;
      setKpis({ active, activeValue, expiringSoon, expired });
    } catch { /* */ }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => { fetchLookups(); fetchKpis(); }, [fetchLookups, fetchKpis]);
  useEffect(() => { setPage(1); }, [search, statusFilter, pageSize]);

  // === Actions ===
  const contractToForm = (c: Contract): ContractForm => ({
    client: c.client,
    contract_number: c.contract_number,
    title: c.title,
    start_date: c.start_date,
    end_date: c.end_date,
    value: c.value,
    auto_renew: c.auto_renew,
    conditions: c.conditions,
    status: c.status,
  });

  const openCreate = () => { setEditingContract(null); setForm(emptyForm); setFormOpen(true); };

  const openEdit = (c: Contract) => {
    setEditingContract(c);
    setForm(contractToForm(c));
    setFormOpen(true);
    setMenuId(null);
  };

  const openDetail = (c: Contract) => {
    navigate(`/contracts/${c.id}`);
    setMenuId(null);
  };

  const openDelete = (c: Contract) => {
    setDeletingContract(c);
    setDeleteOpen(true);
    setMenuId(null);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        client: form.client, contract_number: form.contract_number, title: form.title,
        start_date: form.start_date, end_date: form.end_date, value: form.value,
        auto_renew: form.auto_renew, conditions: form.conditions, status: form.status,
      };
      if (editingContract) {
        await api.patch(`/contracts/${editingContract.id}/`, payload);
        success(ui.successUpdated);
      } else {
        await api.post("/contracts/", payload);
        success(ui.successCreated);
      }
      setFormOpen(false);
      fetchData();
      fetchKpis();
    } catch (err: any) {
      error(err.message || ui.errorSave);
    }
    finally { setSaving(false); }
  };



  const handleDelete = async () => {
    if (!deletingContract) return;
    setDeleting(true);
    try {
      await api.delete(`/contracts/${deletingContract.id}/`);
      setDeleteOpen(false);
      setDeletingContract(null);
      success(ui.successDeleted);
      fetchData();
      fetchKpis();
    } catch (err: any) {
      error(err.message || ui.errorDelete);
    } finally { setDeleting(false); }
  };

  // === Render ===
  const totalPages = Math.max(1, Math.ceil((count || 0) / pageSize));

  return (
    <>
      <PaginaListaGen
        eyebrow={ui.section}
        title={ui.title}
        icon={<FileSignature />}
        description={ui.description}
        stats={[
          { label: ui.active, value: kpis.active },
          { label: ui.activeValue, value: formatCurrency(kpis.activeValue) },
          { label: ui.expiringSoon, value: kpis.expiringSoon },
          { label: ui.expired, value: kpis.expired },
        ]}
        actions={[
          { label: ui.newContract, onClick: openCreate, icon: <Plus className="h-4 w-4" /> },
        ]}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder={ui.searchPlaceholder}
        filters={[
          {
            key: "status",
            node: (
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all__">{ui.allStatuses}</SelectItem>
                  <SelectItem value="DRAFT">{statusLabel("DRAFT", isEs)}</SelectItem>
                  <SelectItem value="ACTIVE">{statusLabel("ACTIVE", isEs)}</SelectItem>
                  <SelectItem value="EXPIRED">{statusLabel("EXPIRED", isEs)}</SelectItem>
                  <SelectItem value="CANCELLED">{statusLabel("CANCELLED", isEs)}</SelectItem>
                  <SelectItem value="RENEWED">{statusLabel("RENEWED", isEs)}</SelectItem>
                </SelectContent>
              </Select>
            ),
          },
        ]}
        pageSize={pageSize}
        onPageSizeChange={setPageSize}
        onReset={() => { setSearch(""); setStatusFilter("__all__"); }}
        tableTitle={ui.contractDirectory}
        tableDescription={ui.tableDescription}
        totalCount={count}
        page={page}
        totalPages={totalPages}
        onPrevPage={() => setPage(Math.max(1, page - 1))}
        onNextPage={() => setPage(Math.min(totalPages, page + 1))}
        columns={[
          { key: "contract_number", label: ui.contract, sortable: true },
          { key: "title", label: ui.titleCol, sortable: true },
          { key: "client", label: ui.client, sortable: true },
          { key: "value", label: ui.value, sortable: true },
          { key: "start_date", label: ui.start, sortable: true },
          { key: "end_date", label: ui.end, sortable: true },
          { key: "auto_renew", label: ui.renew, sortable: true },
          { key: "status", label: ui.status, sortable: true },
        ]}
        onRowLongPress={(index) => {
          const contract = data[index];
          if (contract) openEdit(contract);
        }}
      >
        {loading ? (
          Array.from({ length: 5 }).map((_, i) => (
            <tr key={i} className="border-b last:border-0">
              {Array.from({ length: 9 }).map((_, j) => (
                <td key={j} className="px-4 py-4"><div className="h-4 w-full animate-pulse rounded bg-muted" /></td>
              ))}
            </tr>
          ))
        ) : data.length === 0 ? (
          <tr>
            <td colSpan={9} className="px-4 py-10 text-center text-muted-foreground">
              {ui.noContracts}
            </td>
          </tr>
        ) : (
          data.map((c) => (
            <tr key={c.id} className="border-b last:border-0 hover:bg-muted/40/70 cursor-pointer" onDoubleClick={() => openDetail(c)}>
              <td className="px-4 py-4 font-medium">{c.contract_number}</td>
              <td className="px-4 py-4">{c.title}</td>
              <td className="px-4 py-4">{c.client_name}</td>
              <td className="px-4 py-4 text-right font-medium">{formatCurrency(c.value)}</td>
              <td className="px-4 py-4 text-sm text-muted-foreground">{formatDate(c.start_date)}</td>
              <td className="px-4 py-4 text-sm text-muted-foreground">{formatDate(c.end_date)}</td>
              <td className="px-4 py-4">
                <Badge variant={c.auto_renew ? "success" : "secondary"}>{c.auto_renew ? "Yes" : "No"}</Badge>
              </td>
              <td className="px-4 py-4">
                <Badge variant={STATUS_BADGE[c.status]}>{statusLabel(c.status, isEs)}</Badge>
              </td>
              <td className="px-4 py-4 text-right" onClick={(e) => e.stopPropagation()}>
                <div className="flex justify-end gap-2">
                  <button className="px-3 py-2 rounded border text-sm" onClick={() => openDetail(c)}>{ui.view}</button>
                  <button className="px-3 py-2 rounded border text-sm" onClick={() => openEdit(c)}>{ui.edit}</button>
                  <button className="px-3 py-2 rounded border text-sm" onClick={() => openDelete(c)}>{ui.delete}</button>
                </div>
              </td>
            </tr>
          ))
        )}
      </PaginaListaGen>

      {/* === Create/Edit=== */}
      <GenericModal
        open={formOpen}
        onOpenChange={setFormOpen}
        title={editingContract ? ui.editTitle : ui.createTitle}
        description={editingContract ? ui.editDesc : ui.createDesc}
        maxWidth="sm:max-w-lg"
      >
        <form onSubmit={handleSave} className="space-y-4 max-h-[60vh] overflow-y-auto pr-1">
          <div className="space-y-2">
            <Label>{ui.client}</Label>
            <Select value={form.client} onValueChange={v => setForm({ ...form, client: v })}>
              <SelectTrigger><SelectValue placeholder={ui.selectClient} /></SelectTrigger>
              <SelectContent>
                {clients.map(cl => <SelectItem key={cl.id} value={cl.id}>{cl.business_name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>{ui.contractNumber}</Label>
              <Input value={form.contract_number} onChange={e => setForm({ ...form, contract_number: e.target.value })} required disabled={saving} />
            </div>
            <div className="space-y-2">
              <Label>{ui.titleField}</Label>
              <Input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required disabled={saving} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>{ui.startDate}</Label>
              <Input type="date" value={form.start_date} onChange={e => setForm({ ...form, start_date: e.target.value })} required disabled={saving} />
            </div>
            <div className="space-y-2">
              <Label>{ui.endDate}</Label>
              <Input
                type="date"
                value={form.end_date}
                onChange={e => setForm({ ...form, end_date: e.target.value })}
                required
                disabled={saving}
                min={form.start_date || undefined}
                className={form.start_date && form.end_date && new Date(form.end_date) <= new Date(form.start_date) ? "border-red-500" : ""}
              />
              {form.start_date && form.end_date && new Date(form.end_date) <= new Date(form.start_date) && (
                <p className="text-xs text-red-600">{ui.endDateValidation}</p>
              )}
            </div>
          </div>
          <div className="space-y-2">
            <Label>{ui.valueField} (EUR)</Label>
            <Input type="number" step="0.01" min="0.01" value={form.value} onChange={e => setForm({ ...form, value: e.target.value })} required disabled={saving} />
            {form.value && parseFloat(form.value) <= 0 && (
              <p className="text-xs text-red-600">{isEs ? "El valor debe ser mayor que 0" : "Value must be greater than 0"}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label>{ui.statusField}</Label>
            <Select value={form.status} onValueChange={v => setForm({ ...form, status: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {ALL_STATUSES.map(s => <SelectItem key={s} value={s}>{statusLabel(s, isEs)}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="auto_renew"
              checked={form.auto_renew}
              onChange={e => setForm({ ...form, auto_renew: e.target.checked })}
              className="h-4 w-4 rounded border-border"
              disabled={saving}
            />
            <Label htmlFor="auto_renew" className="cursor-pointer">{ui.autoRenew}</Label>
          </div>
          <div className="space-y-2">
            <Label>{ui.conditions}</Label>
            <textarea
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm min-h-[80px] resize-y focus:outline-none focus:ring-2 focus:ring-ring"
              value={form.conditions}
              onChange={e => setForm({ ...form, conditions: e.target.value })}
              disabled={saving}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setFormOpen(false)} disabled={saving}>{ui.cancel}</Button>
            <Button type="submit" disabled={saving || (!!form.start_date && !!form.end_date && new Date(form.end_date) <= new Date(form.start_date)) || (!!form.value && parseFloat(form.value) <= 0)}>{saving ? ui.saving : editingContract ? ui.saveChanges : ui.create}</Button>
          </div>
        </form>
      </GenericModal>

      {/* === Delete=== */}
      <GenericModal
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={ui.deleteTitle}
        icon={<AlertTriangle className="h-5 w-5" />}
        confirmVariant="destructive"
        confirmLabel={deleting ? (isEs ? "Eliminando..." : "Deleting...") : ui.deleteConfirm}
        description={<> {ui.deleteDesc} {isEs ? "Se eliminará permanentemente el contrato" : "The contract will be permanently deleted"}{deletingContract && <strong> {deletingContract.contract_number} - {deletingContract.title}</strong>} {isEs ? "por valor de" : "with a value of"} {" "}{deletingContract && <strong>{formatCurrency(deletingContract.value)}</strong>}.</>}
        onConfirm={handleDelete}
      />
    </>
  );
}
