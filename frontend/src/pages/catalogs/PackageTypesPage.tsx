import { useEffect, useMemo, useState } from "react";
import api from "@/lib/api";
import { PlantillaListaGen } from "@/components/PlantillaListaGen";
import { GenericModal } from "@/components/modals/GenericModal";
import { useI18n } from "@/i18n";
import { useCatalog } from "@/i18n/hooks";
import * as XLSX from "xlsx";
import { Box } from "lucide-react";

interface PackageType {
  id: string;
  code: string;
  name: string;
  is_stackable: boolean;
  is_dangerous_compatible: boolean;
  description: string;
}

type PackageTypeForm = {
  code: string;
  name: string;
  is_stackable: boolean;
  is_dangerous_compatible: boolean;
  description: string;
};

const emptyForm: PackageTypeForm = {
  code: "",
  name: "",
  is_stackable: false,
  is_dangerous_compatible: false,
  description: "",
};

function BooleanBadge({ value }: { value: boolean }) {
  return (
    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${value ? "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-200" : "bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-200"}`}>
      {value ? "Yes" : "No"}
    </span>
  );
}

function downloadBlob(filename: string, mime: string, data: BlobPart) {
  const blob = new Blob([data], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export default function PackageTypesPage({ embedded = false }: { embedded?: boolean } = {}) {
  const { locale } = useI18n();
  const isEs = locale === "es";
  const catalog = useCatalog();
  const ui = {
    packageTypes: isEs ? "Tipos de Embalaje" : "Package Types",
    code: isEs ? "Código" : isEs ? "Código" : "Code",
    name: isEs ? "Nombre" : isEs ? "Nombre" : "Name",
    stackable: isEs ? "Apilable" : "Stackable",
    dgCompatible: isEs ? "Compatible con DG" : "DG compatible",
    description: isEs ? "Descripción" : isEs ? "Descripción" : "Description",
    newPackageType: isEs ? "Nuevo tipo de embalaje" : "New package type",
    editPackageType: isEs ? "Editar tipo de embalaje" : "Edit package type",
    createPackageType: isEs ? "Crear tipo de embalaje" : "Create package type",
    view: catalog.actions.view,
    edit: catalog.actions.edit,
    delete: isEs ? "Borrar" : "Delete",
    cancel: catalog.actions.cancel,
    save: catalog.actions.save,
    create: catalog.actions.create,
    exportJson: "Exportar JSON",
    exportCsv: "Exportar CSV",
    exportXlsx: "Exportar XLSX",
  };

  const [items, setItems] = useState<PackageType[]>([]);
  const [form, setForm] = useState<PackageTypeForm>(emptyForm);
  const [editing, setEditing] = useState<PackageType | null>(null);
  const [viewing, setViewing] = useState<PackageType | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter((p) =>
      [p.code, p.name, p.description].filter(Boolean).join(" ").toLowerCase().includes(q)
    );
  }, [items, search]);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get("/package-types/", { params: { page_size: 10000 } });
      setItems(res.data?.results ?? res.data ?? []);
    } catch (e: any) {
      setError(e?.message ?? (isEs ? "Error al cargar tipos de embalaje" : "Error loading package types"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  function exportItems(format: "json" | "csv" | "xlsx", exportList: typeof filteredItems = filteredItems) {
    const stamp = new Date().toISOString().slice(0, 10);
    const rows = exportList.map((p) => ({
      code: p.code,
      name: p.name,
      stackable: p.is_stackable ? "Yes" : "No",
      dgCompatible: p.is_dangerous_compatible ? "Yes" : "No",
      description: p.description,
    }));
    if (format === "json") {
      downloadBlob(`package-types-${stamp}.json`, "application/json;charset=utf-8", JSON.stringify(rows, null, 2));
      return;
    }
    if (format === "csv") {
      const headers = Object.keys(rows[0] ?? {});
      const csv = [headers.join(","), ...rows.map((row) => headers.map((key) => JSON.stringify(String((row as any)[key] ?? ""))).join(","))].join("\n");
      downloadBlob(`package-types-${stamp}.csv`, "text/csv;charset=utf-8", csv);
      return;
    }
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), "Package Types");
    const buffer = XLSX.write(wb, { bookType: "xlsx", type: "array" }) as ArrayBuffer;
    downloadBlob(`package-types-${stamp}.xlsx`, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", buffer);
  }

  function reset() {
    setEditing(null);
    setForm(emptyForm);
    setFormOpen(false);
  }

  async function save() {
    setError(null);
    if (!form.code.trim() || !form.name.trim()) {
      setError(isEs ? "Código y nombre son requeridos." : "Code and name are required.");
      return;
    }
    try {
      if (editing) {
        await api.patch(`/package-types/${editing.id}/`, form);
      } else {
        await api.post("/package-types/", form);
      }
      setFormOpen(false);
      reset();
      await load();
    } catch (e: any) {
      setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? (isEs ? "Error guardando tipo de embalaje" : "Error saving package type"));
    }
  }

  async function deleteItem(item: PackageType) {
    if (confirm(isEs ? "¿Está seguro?" : "Are you sure?")) {
      try {
        await api.delete(`/package-types/${item.id}/`);
        await load();
      } catch (e: any) {
        setError(e?.message ?? (isEs ? "Error eliminando tipo de embalaje" : "Error deleting package type"));
      }
    }
  }

  return (
    <>
      <div className="space-y-4 p-6">
        {error && <div className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">{error}</div>}

        <PlantillaListaGen
          items={filteredItems}
          loading={loading}
          columns={[
            { key: "code", label: ui.code, sortable: true, width: 100 },
            { key: "name", label: ui.name, sortable: true },
            {
              key: "is_stackable",
              label: ui.stackable,
              sortable: true,
              width: 100,
              render: (v) => <BooleanBadge value={v as boolean} />,
            },
            {
              key: "is_dangerous_compatible",
              label: ui.dgCompatible,
              sortable: true,
              width: 120,
              render: (v) => <BooleanBadge value={v as boolean} />,
            },
            { key: "description", label: ui.description, sortable: true },
          ]}
          title={ui.packageTypes}
          description={isEs ? "Tipos de embalaje para declaración de carga en BL, AWB y lista de embalaje." : "Packaging types for cargo declaration on BL, AWB and packing list."}
          icon={<Box className="h-6 w-6" />}
          onSearch={setSearch}
          onCreate={() => {
            reset();
            setFormOpen(true);
          }}
          onEdit={(item) => {
            const p = item as unknown as PackageType;
            setEditing(p);
            setForm({
              code: p.code,
              name: p.name,
              is_stackable: p.is_stackable,
              is_dangerous_compatible: p.is_dangerous_compatible,
              description: p.description,
            });
            setFormOpen(true);
          }}
          onView={(item) => setViewing(item as unknown as PackageType)}
          onDelete={(item) => void deleteItem(item as unknown as PackageType)}
          onExport={(fmt, items) => exportItems(fmt, items as typeof filteredItems)}
          getItemId={(p) => p.id}
          labels={{ search: isEs ? "Buscar tipos de embalaje..." : "Search package types...", create: ui.newPackageType }}
        />
      </div>

      <GenericModal open={formOpen} onOpenChange={(open) => !open && reset()} title={editing ? ui.editPackageType : ui.createPackageType} maxWidth="sm:max-w-lg">
        <div className="space-y-4">
          {error && <div className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">{error}</div>}
          <div>
            <label className="text-xs font-semibold uppercase text-muted-foreground">{ui.code}</label>
            <input
              type="text"
              className="w-full rounded-md border bg-background px-3 py-2 mt-1"
              value={form.code}
              onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))}
              placeholder="e.g., PKG001"
            />
          </div>
          <div>
            <label className="text-xs font-semibold uppercase text-muted-foreground">{ui.name}</label>
            <input
              type="text"
              className="w-full rounded-md border bg-background px-3 py-2 mt-1"
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              placeholder={isEs ? "Nombre del tipo de embalaje" : "Package type name"}
            />
          </div>
          <div>
            <label className="text-xs font-semibold uppercase text-muted-foreground">{ui.description}</label>
            <textarea
              className="w-full rounded-md border bg-background px-3 py-2 mt-1"
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              placeholder={isEs ? "Descripción..." : "Description..."}
              rows={3}
            />
          </div>
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_stackable}
                onChange={(e) => setForm((p) => ({ ...p, is_stackable: e.target.checked }))}
              />
              {ui.stackable}
            </label>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_dangerous_compatible}
                onChange={(e) => setForm((p) => ({ ...p, is_dangerous_compatible: e.target.checked }))}
              />
              {ui.dgCompatible}
            </label>
          </div>
          <div className="flex items-center justify-end gap-2">
            <button className="rounded-md border px-4 py-2" onClick={reset} type="button">
              {ui.cancel}
            </button>
            <button className="rounded-md bg-primary px-4 py-2 text-primary-foreground disabled:opacity-50" disabled={loading} onClick={() => void save()}>
              {editing ? ui.save : ui.create}
            </button>
          </div>
        </div>
      </GenericModal>

      <GenericModal open={!!viewing} onOpenChange={(open) => !open && setViewing(null)} title={ui.view} maxWidth="sm:max-w-md">
        {viewing ? (
          <div className="space-y-4">
            <div className="rounded-lg border bg-card p-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase text-muted-foreground">{ui.code}</p>
                  <p className="text-xl font-bold font-mono">{viewing.code}</p>
                </div>
                <p className="text-sm font-semibold">{viewing.name}</p>
              </div>
            </div>
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase text-muted-foreground">{ui.description}</p>
              <p className="text-sm text-foreground">{viewing.description || "—"}</p>
            </div>
            <div className="flex gap-2">
              <div className="flex-1">
                <p className="text-xs font-semibold uppercase text-muted-foreground">{ui.stackable}</p>
                <div className="mt-1">
                  <BooleanBadge value={viewing.is_stackable} />
                </div>
              </div>
              <div className="flex-1">
                <p className="text-xs font-semibold uppercase text-muted-foreground">{ui.dgCompatible}</p>
                <div className="mt-1">
                  <BooleanBadge value={viewing.is_dangerous_compatible} />
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              <button className="flex-1 rounded-md border px-3 py-2 text-sm hover:bg-accent" onClick={() => { setViewing(null); setEditing(viewing); setForm({ code: viewing.code, name: viewing.name, is_stackable: viewing.is_stackable, is_dangerous_compatible: viewing.is_dangerous_compatible, description: viewing.description }); setFormOpen(true); }}>
                {ui.edit}
              </button>
              <button className="flex-1 rounded-md border border-destructive/50 px-3 py-2 text-sm text-destructive hover:bg-destructive/10" onClick={() => { setViewing(null); deleteItem(viewing); }}>
                {ui.delete}
              </button>
            </div>
          </div>
        ) : null}
      </GenericModal>
    </>
  );
}
