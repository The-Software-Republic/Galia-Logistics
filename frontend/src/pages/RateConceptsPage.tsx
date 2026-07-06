import { useState, useEffect, useCallback, useMemo } from "react";
import * as XLSX from "xlsx";
import api from "@/lib/api";
import { PlantillaListaGen } from "@/components/PlantillaListaGen";
import type { PaginatedResponse, RateConcept, ChargeUnit } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Plus, Eye, Pencil, Trash2, Lock } from "lucide-react";
import { useToast } from "@/components/ui/toast";
import { GenericModal } from "@/components/modals/GenericModal";
import { useI18n } from "@/i18n";
import { useCatalog } from "@/i18n/hooks";

interface RateConceptForm {
  code: string;
  name: string;
  category: string;
  default_unit: ChargeUnit;
  is_active: boolean;
  notes: string;
}

const emptyForm: RateConceptForm = {
  code: "",
  name: "",
  category: "",
  default_unit: "fixed",
  is_active: true,
  notes: "",
};

function DetailRow({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="flex flex-col gap-1 rounded-md border bg-background p-3 sm:flex-row sm:items-start sm:justify-between">
      <dt className="text-xs font-medium uppercase text-muted-foreground">{label}</dt>
      <dd className="text-sm font-medium text-foreground sm:text-right">{value || "No informado"}</dd>
    </div>
  );
}

function StatusBadge({ active }: { active: boolean }) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${active ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200" : "bg-muted/60 text-muted-foreground dark:bg-muted/70 dark:text-muted-foreground"}`}>
      {active ? "Activo" : "Inactivo"}
    </span>
  );
}

export default function RateConceptsPage({ embedded = false }: { embedded?: boolean } = {}) {
  const { locale } = useI18n();
  const { success, error: showError } = useToast();

  const [rateConcepts, setRateConcepts] = useState<RateConcept[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRateConcept, setEditingRateConcept] = useState<RateConcept | null>(null);
  const [viewingRateConcept, setViewingRateConcept] = useState<RateConcept | null>(null);
  const [form, setForm] = useState<RateConceptForm>(emptyForm);
  const [saving, setSaving] = useState(false);

  const [deleteDialogOpen, setEliminarDialogOpen] = useState(false);
  const [deletingRateConcept, setDeletingRateConcept] = useState<RateConcept | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchRateConcepts = useCallback(async () => {
    try {
      setLoading(true);
      const params: Record<string, string | number> = {
        page_size: 10000,
      };
      if (search.trim()) params.search = search.trim();
      if (categoryFilter) params.category = categoryFilter;

      const res = await api.get<PaginatedResponse<RateConcept>>("/rate-concepts/", { params });
      setRateConcepts(res.data.results);
    } catch (err) {
      console.error("Error fetching rate concepts:", err);
    } finally {
      setLoading(false);
    }
  }, [search, categoryFilter]);

  useEffect(() => {
    fetchRateConcepts();
  }, [fetchRateConcepts]);

  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    const val = type === "checkbox" ? (e.target as HTMLInputElement).checked : value;
    setForm(prev => ({ ...prev, [name]: val }));
  };

  const openCreateDialog = () => {
    setEditingRateConcept(null);
    setForm(emptyForm);
    setDialogOpen(true);
  };

  const openEditDialog = (rc: RateConcept) => {
    setEditingRateConcept(rc);
    setForm({
      code: rc.code,
      name: rc.name,
      category: rc.category,
      default_unit: rc.default_unit as ChargeUnit,
      is_active: rc.is_active,
      notes: rc.notes,
    });
    setDialogOpen(true);
  };

  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editingRateConcept) {
        await api.patch(`/rate-concepts/${editingRateConcept.id}/`, form);
        success("Concepto actualizado correctamente");
      } else {
        await api.post("/rate-concepts/", form);
        success("Concepto creado correctamente");
      }
      setDialogOpen(false);
      fetchRateConcepts();
    } catch (err: any) {
      showError(err.message || "Error al guardar");
    } finally {
      setSaving(false);
    }
  };

  const handleEliminar = async () => {
    if (!deletingRateConcept) return;
    setDeleting(true);
    try {
      await api.delete(`/rate-concepts/${deletingRateConcept.id}/`);
      success("Concepto eliminado correctamente");
      setEliminarDialogOpen(false);
      fetchRateConcepts();
    } catch (err: any) {
      showError(err.message || "Error al eliminar");
    } finally {
      setDeleting(false);
    }
  };

  function downloadBlob(filename: string, mime: string, content: string) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  }

  function exportRateConcepts(format: "json" | "csv" | "xlsx", exportItems: RateConcept[] = filteredRateConcepts) {
    const stamp = new Date().toISOString().slice(0, 10);
    const rows = exportItems.map((rc) => ({
      code: rc.code,
      name: rc.name,
      category: rc.category || "",
      default_unit: rc.default_unit,
      is_system: rc.is_system,
      is_active: rc.is_active,
      notes: rc.notes || "",
    }));
    if (format === "json") {
      downloadBlob(`rate-concepts-${stamp}.json`, "application/json;charset=utf-8", JSON.stringify(rows, null, 2));
      return;
    }
    if (format === "csv") {
      const headers = Object.keys(rows[0] ?? {});
      const csv = [headers.join(","), ...rows.map((row) => headers.map((key) => JSON.stringify(row[key as keyof typeof row] ?? "")).join(","))].join("\n");
      downloadBlob(`rate-concepts-${stamp}.csv`, "text/csv;charset=utf-8", csv);
      return;
    }
    const workbook = XLSX.utils.book_new();
    const sheet = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(workbook, sheet, "Rate Concepts");
    XLSX.writeFile(workbook, `rate-concepts-${stamp}.xlsx`);
  }

  const filteredRateConcepts = useMemo(() => {
    return rateConcepts.filter((rc) => {
      const searchTerm = search.trim().toLowerCase();
      if (categoryFilter && rc.category !== categoryFilter) return false;
      if (!searchTerm) return true;
      const haystack = [rc.code, rc.name, rc.category, rc.notes]
        .filter((v) => v)
        .join(" ")
        .toLowerCase();
      return haystack.includes(searchTerm);
    });
  }, [rateConcepts, search, categoryFilter]);

  return (
    <div className="space-y-4 p-6">
      {/* External filters not covered by PlantillaListaGen */}
      <div className="flex flex-wrap gap-3 items-center">
        <Input
          placeholder={isEs ? "Categoría" : "Category"}
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="w-[14ch] rounded-lg"
        />
        {categoryFilter && (
          <button className="text-sm text-muted-foreground hover:text-foreground underline" onClick={() => setCategoryFilter("")} type="button">
            {isEs ? "Limpiar filtros" : "Clear filters"}
          </button>
        )}
      </div>

      <PlantillaListaGen<RateConcept>
        items={filteredRateConcepts}
        loading={loading}
        hideHeader={embedded}
        columns={[
          {
            key: "code",
            label: isEs ? "Código" : "Code",
            sortable: true,
            render: (v, rc) => (
              <div className="flex items-center gap-1.5 font-medium">
                {rc.is_system && <Lock className="h-3 w-3 text-muted-foreground" />}
                {v}
              </div>
            ),
          },
          { key: "name", label: isEs ? "Nombre" : "Name", sortable: true },
          {
            key: "category",
            label: isEs ? "Categoría" : "Category",
            sortable: true,
            render: (v, rc) =>
              rc.is_system ? (
                <Badge variant="outline">{isEs ? "Recargo (sistema)" : "Surcharge (system)"}</Badge>
              ) : (
                v || "—"
              ),
          },
          { key: "default_unit", label: isEs ? "Unidad" : "Unit", sortable: true, render: (v) => <span className="capitalize">{v}</span> },
          {
            key: "is_active",
            label: isEs ? "Estado" : "Status",
            width: 80,
            render: (v) => (
              <Badge variant={v ? "default" : "secondary"}>
                {v ? (isEs ? "Activo" : "Active") : (isEs ? "Inactivo" : "Inactive")}
              </Badge>
            ),
          },
        ]}
        title={isEs ? "Conceptos de tarifa" : "Rate concepts"}
        description={isEs ? "Gestiona los conceptos usados en quotations y tariffs." : "Manage the concepts used in quotations and tariffs."}
        icon={<Plus className="w-7 h-7" />}
        onSearch={(q) => setSearch(q)}
        onCreate={() => openCreateDialog()}
        onEdit={(rc) => {
          if (!rc.is_system) openEditDialog(rc);
        }}
        onView={setViewingRateConcept}
        onDelete={(rc) => {
          if (!rc.is_system) {
            setDeletingRateConcept(rc);
            setEliminarDialogOpen(true);
          }
        }}
        onExport={exportRateConcepts}
        getItemId={(rc) => rc.id}
        labels={{ search: isEs ? "Buscar conceptos..." : "Search concepts...", create: isEs ? "Nuevo" : "New" }}
      />

      {/* View Modal */}
      <GenericModal open={!!viewingRateConcept} onOpenChange={(open) => !open && setViewingRateConcept(null)} title={isEs ? "Ver concepto" : "View concept"} maxWidth="sm:max-w-2xl">
        {viewingRateConcept ? (
          <div className="max-h-[70vh] space-y-4 overflow-y-auto">
            <div className="rounded-lg border bg-card p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{isEs ? "Concepto tarifario" : "Pricing concept"}</p>
                  <h2 className="text-xl font-semibold">{viewingRateConcept.name}</h2>
                </div>
                <StatusBadge active={viewingRateConcept.is_active} />
              </div>
            </div>
            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <DetailRow label={isEs ? "Código" : "Code"} value={viewingRateConcept.code} />
              <DetailRow label={isEs ? "Categoría" : "Category"} value={viewingRateConcept.category} />
              <DetailRow label={isEs ? "Unidad por defecto" : "Default unit"} value={viewingRateConcept.default_unit} />
            </dl>
            <div className="rounded-lg border bg-card p-4">
              <h3 className="text-sm font-medium">{isEs ? "Notas" : "Notes"}</h3>
              <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{viewingRateConcept.notes || (isEs ? "Sin notas registradas." : "No notes recorded.")}</p>
            </div>
            <details className="rounded-lg border bg-card p-4">
              <summary className="cursor-pointer text-sm font-medium">{isEs ? "Detalles técnicos" : "Technical details"}</summary>
              <dl className="mt-3 grid grid-cols-1 gap-3">
                <DetailRow label="ID" value={viewingRateConcept.id} />
              </dl>
            </details>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setViewingRateConcept(null)}>{catalog.actions.close}</Button>
              {!viewingRateConcept.is_system && (
                <Button onClick={() => { setViewingRateConcept(null); openEditDialog(viewingRateConcept); }}>{catalog.actions.edit}</Button>
              )}
            </div>
          </div>
        ) : null}
      </GenericModal>

      {/* Create/Edit Dialog */}
      <GenericModal
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title={editingRateConcept ? (isEs ? "Editar concepto" : "Edit concept") : (isEs ? "Nuevo concepto" : "New concept")}
      >
        <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="code">{isEs ? "Código (slug)" : "Code (slug)"}</Label>
              <Input
                id="code"
                name="code"
                required
                value={form.code}
                onChange={handleFormChange}
                disabled={!!editingRateConcept}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="name">{isEs ? "Nombre" : "Name"}</Label>
              <Input
                id="name"
                name="name"
                required
                value={form.name}
                onChange={handleFormChange}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="category">{isEs ? "Categoría" : "Category"}</Label>
            <Input
              id="category"
              name="category"
              placeholder={isEs ? "Ej: origin, freight, destination, customs..." : "e.g. origin, freight, destination, customs..."}
              value={form.category}
              onChange={handleFormChange}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="default_unit">{isEs ? "Unidad por defecto" : "Default unit"}</Label>
            <Select
              value={form.default_unit}
              onValueChange={(v) => setForm(prev => ({ ...prev, default_unit: v as ChargeUnit }))}
            >
              <SelectTrigger>
                <SelectValue placeholder={isEs ? "Seleccionar unidad" : "Select unit"} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="fixed">Fixed</SelectItem>
                <SelectItem value="wm">W/M</SelectItem>
                <SelectItem value="kg">kg</SelectItem>
                <SelectItem value="ton">ton</SelectItem>
                <SelectItem value="cbm">cbm</SelectItem>
                <SelectItem value="container">container</SelectItem>
                <SelectItem value="document">document</SelectItem>
                <SelectItem value="shipment">shipment</SelectItem>
                <SelectItem value="bl">B/L</SelectItem>
                <SelectItem value="package">package</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="is_active"
              name="is_active"
              checked={form.is_active}
              onChange={handleFormChange}
              className="h-4 w-4 rounded border-input"
            />
            <Label htmlFor="is_active">{isEs ? "Activo" : "Active"}</Label>
          </div>
          <div className="space-y-2">
            <Label htmlFor="notes">{isEs ? "Notas" : "Notes"}</Label>
            <textarea
              id="notes"
              name="notes"
              rows={3}
              value={form.notes}
              onChange={handleFormChange}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>
              {catalog.actions.cancel}
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? (isEs ? "Guardando..." : "Saving...") : editingRateConcept ? (isEs ? "Actualizar" : "Update") : (catalog.actions.add)}
            </Button>
          </div>
        </form>
      </GenericModal>

      {/* Delete Confirmation Dialog */}
      <GenericModal
        open={deleteDialogOpen}
        onOpenChange={setEliminarDialogOpen}
        title={isEs ? "Eliminar concepto" : "Delete concept"}
        icon={<Trash2 className="h-5 w-5" />}
        confirmVariant="destructive"
        confirmLabel={deleting ? (isEs ? "Eliminando..." : "Deleting...") : (catalog.actions.delete)}
        description={isEs ? "Esta acción no se puede deshacer." : "This action cannot be undone."}
        onConfirm={handleEliminar}
      >
        <div className="space-y-3">
          <div className="rounded-lg border border-destructive/20 bg-destructive/5 p-4">
            <p className="text-sm font-medium text-destructive">
              {isEs ? "Se eliminará permanentemente el concepto " : "The concept will be permanently deleted "}
              <strong>{deletingRateConcept?.name}</strong>.
            </p>
          </div>
        </div>
      </GenericModal>
    </div>
  );
}
