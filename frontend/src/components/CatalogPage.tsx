/**
 * CatalogPage — wrapper genérico para páginas de catálogos/maestros de referencia.
 * Carga datos de un endpoint, permite búsqueda y renderiza filas via render prop.
 * Para catálogos estáticos (Incoterms, Containers…) canCreate=false.
 */
import { useEffect, useMemo, useState } from "react";
import { Plus } from "lucide-react";
import api from "@/lib/api";
import { PaginaListaGen } from "@/components/PaginaListaGen";
import { GenericModal } from "@/components/modals/GenericModal";

export interface CatalogColumn {
  key: string;
  label: string;
}

interface Props<T extends { id: string }> {
  eyebrow?: string;
  title: string;
  description?: string;
  endpoint: string;
  columns: CatalogColumn[];
  renderRow: (item: T, onEdit?: (item: T) => void) => React.ReactNode;
  searchFields?: (item: T) => string;
  stats?: { label: string; value: number | string }[];
  canCreate?: boolean;
  canEdit?: boolean;
  renderForm?: (
    form: Partial<T>,
    setForm: React.Dispatch<React.SetStateAction<Partial<T>>>,
    editing: T | null
  ) => React.ReactNode;
  emptyForm?: Partial<T>;
  formTitle?: string;
  embedded?: boolean;
}

export function CatalogPage<T extends { id: string }>({
  eyebrow = "Catálogos",
  title,
  description = "",
  endpoint,
  columns,
  renderRow,
  searchFields,
  stats,
  canCreate = false,
  canEdit = false,
  renderForm,
  emptyForm = {},
  formTitle,
  embedded = false,
}: Props<T>) {
  const [items, setItems] = useState<T[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<T | null>(null);
  const [form, setForm] = useState<Partial<T>>(emptyForm);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);

  async function load() {
    setLoading(true);
    try {
      const res = await api.get(`${endpoint}?page_size=10000`);
      setItems(res.data.results ?? res.data);
    } catch { /* ignore */ }
    finally { setLoading(false); }
  }

  useEffect(() => { void load(); }, [endpoint]);

  const filtered = useMemo(() => {
    if (!search) return items;
    const q = search.toLowerCase();
    return items.filter((item) =>
      searchFields
        ? searchFields(item).toLowerCase().includes(q)
        : JSON.stringify(item).toLowerCase().includes(q)
    );
  }, [items, search, searchFields]);

  useEffect(() => { setPage(1); }, [filtered]);

  const totalPages = Math.ceil(filtered.length / pageSize);
  const start = (page - 1) * pageSize;
  const visible = useMemo(() => filtered.slice(start, start + pageSize), [filtered, page, pageSize, start]);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setError(null);
    setFormOpen(true);
  }

  function openEdit(item: T) {
    setEditing(item);
    setForm(item as Partial<T>);
    setError(null);
    setFormOpen(true);
  }

  async function save() {
    try {
      if (editing) await api.patch(`${endpoint}${editing.id}/`, form);
      else await api.post(endpoint, form);
      setFormOpen(false);
      await load();
    } catch (e: any) {
      setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error");
    }
  }

  const computedStats = stats ?? [{ label: "Total", value: items.length }];
  const actions = canCreate
    ? [{ label: "New", onClick: openCreate, icon: <Plus className="h-4 w-4" /> }]
    : [];

  return (
    <>
      <PaginaListaGen
        hideHeader={embedded}
        eyebrow={eyebrow}
        title={title}
        description={description}
        stats={computedStats}
        actions={actions}
        searchValue={search}
        onSearchChange={setSearch}
        pageSize={pageSize}
        onPageSizeChange={setPageSize}
        onReset={() => { setSearch(""); setPage(1); }}
        tableTitle={title}
        tableDescription={`${visible.length} of ${filtered.length}`}
        totalCount={filtered.length}
        page={page}
        totalPages={totalPages}
        onPrevPage={() => setPage(p => Math.max(1, p - 1))}
        onNextPage={() => setPage(p => Math.min(totalPages, p + 1))}
        columns={columns}
        onRowDoubleClick={canEdit ? (i) => { const it = visible[i]; if (it) openEdit(it); } : undefined}
        onRowLongPress={canEdit ? (i) => { const it = visible[i]; if (it) openEdit(it); } : undefined}
      >
        {visible.map((item) => renderRow(item, canEdit ? openEdit : undefined))}
      </PaginaListaGen>

      {(canCreate || canEdit) && renderForm && (
        <GenericModal
          open={formOpen}
          onOpenChange={(o) => !o && setFormOpen(false)}
          title={formTitle ?? title}
          maxWidth="sm:max-w-lg"
        >
          <div className="space-y-3">
            {renderForm(form, setForm, editing)}
            {error && <p className="text-sm text-red-500">{error}</p>}
            <button
              className="w-full rounded bg-primary px-4 py-2 text-primary-foreground"
              onClick={() => void save()}
              disabled={loading}
            >
              {editing ? "Save" : "Create"}
            </button>
          </div>
        </GenericModal>
      )}
    </>
  );
}
