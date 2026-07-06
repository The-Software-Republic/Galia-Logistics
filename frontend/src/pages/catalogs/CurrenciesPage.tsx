import { useEffect, useState } from "react";
import api from "@/lib/api";
import { PlantillaListaGen } from "@/components/PlantillaListaGen";
import { GenericModal } from "@/components/modals/GenericModal";
import type { Currency } from "@/lib/types";
import { DollarSign } from "lucide-react";

type CurrencyForm = {
  code: string;
  name: string;
  symbol: string;
  is_active: boolean;
};

const emptyForm: CurrencyForm = { code: "", name: "", symbol: "", is_active: true };
const isSpanishBrowser = () => (navigator.language || "").toLowerCase().startsWith("es");

function StatusBadge({ active, isEs }: { active: boolean; isEs: boolean }) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${active ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200" : "bg-muted/60 text-muted-foreground dark:bg-muted/70 dark:text-muted-foreground"}`}>
      {active ? (isEs ? "Activo" : "Active") : (isEs ? "Inactivo" : "Inactive")}
    </span>
  );
}

export default function CurrenciesPage({ embedded = false }: { embedded?: boolean } = {}) {
  const isEs = isSpanishBrowser();
  const [currencies, setCurrencies] = useState<Currency[]>([]);
  const [form, setForm] = useState<CurrencyForm>(emptyForm);
  const [editing, setEditing] = useState<Currency | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const ui = {
    title: isEs ? "Monedas" : "Currencies",
    description: isEs ? "Catálogo de monedas para operaciones y cotizaciones." : "Currency master data for operations and quotations.",
    new: isEs ? "Nueva moneda" : "New currency",
    code: isEs ? "Código" : isEs ? "Código" : "Code",
    name: isEs ? "Nombre" : isEs ? "Nombre" : "Name",
    symbol: isEs ? "Símbolo" : "Symbol",
    status: isEs ? "Estado" : "Status",
    createTitle: isEs ? "Crear moneda" : "Create currency",
    editTitle: isEs ? "Editar moneda" : "Edit currency",
    cancelEdit: isEs ? "Cancelar" : "Cancel",
    saveChanges: isEs ? "Guardar" : "Save",
    create: isEs ? "Crear moneda" : "Create currency",
    noCurrencies: isEs ? "No hay monedas." : "No currencies.",
  };

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const params = search.trim() ? { search: search.trim(), page_size: 10000 } : { page_size: 10000 };
      const res = await api.get("/currencies/", { params });
      setCurrencies(res.data?.results ?? res.data ?? []);
    } catch (e: any) {
      setError(e?.message ?? (isEs ? "Error cargando monedas" : "Error loading currencies"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  function startEdit(currency: Currency) {
    setFormOpen(true);
    setEditing(currency);
    setForm({
      code: currency.code,
      name: currency.name,
      symbol: currency.symbol,
      is_active: currency.is_active,
    });
  }

  function reset() {
    setForm(emptyForm);
    setEditing(null);
    setError(null);
    setFormOpen(false);
  }

  async function save() {
    try {
      setError(null);
      if (!form.code.trim()) {
        setError(isEs ? "El código es requerido" : "Code is required");
        return;
      }
      if (!form.name.trim()) {
        setError(isEs ? "El nombre es requerido" : "Name is required");
        return;
      }
      setLoading(true);
      if (editing) {
        await api.put(`/currencies/${editing.id}/`, form);
      } else {
        await api.post("/currencies/", form);
      }
      await load();
      reset();
    } catch (e: any) {
      setError(e?.response?.data?.detail ?? e?.message ?? (isEs ? "Error al guardar" : "Error saving"));
    } finally {
      setLoading(false);
    }
  }

  async function del(currency: Currency) {
    if (!confirm((isEs ? "¿Está seguro?" : "Are you sure?") + ` (${currency.code})`)) return;
    try {
      setError(null);
      setLoading(true);
      await api.delete(`/currencies/${currency.id}/`);
      await load();
    } catch (e: any) {
      setError(e?.message ?? (isEs ? "Error al eliminar" : "Error deleting"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6 p-4">
      {!embedded && (
        <div>
          <h1 className="text-3xl font-bold">{ui.title}</h1>
          <p className="text-sm text-muted-foreground">{ui.description}</p>
        </div>
      )}

      <PlantillaListaGen
        items={currencies}
        columns={[
          { key: "code", label: ui.code, sortable: true },
          { key: "name", label: ui.name, sortable: true },
          { key: "symbol", label: ui.symbol },
          { key: "is_active", label: ui.status, render: (v) => <StatusBadge active={v} isEs={isEs} /> },
        ]}
        title={ui.title}
        description={ui.description}
        icon={<DollarSign className="h-6 w-6" />}
        onSearch={setSearch}
        onCreate={() => { setForm(emptyForm); setFormOpen(true); }}
        onEdit={startEdit}
        onDelete={del}
        loading={loading}
        getItemId={(c) => c.id?.toString() ?? ""}
      />

      <GenericModal
        open={formOpen}
        onOpenChange={(open) => { if (!open) reset(); else setFormOpen(true); }}
        title={editing ? ui.editTitle : ui.createTitle}
        maxWidth="sm:max-w-2xl"
      >
        <div className="max-h-[75vh] overflow-y-auto space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-medium">{editing ? ui.editTitle : ui.createTitle}</h2>
            {editing ? <button className="text-sm underline" onClick={reset}>{ui.cancelEdit}</button> : null}
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <input
              className="border rounded px-3 py-2"
              placeholder={ui.code}
              value={form.code}
              onChange={(e) => setForm((prev) => ({ ...prev, code: e.target.value }))}
              disabled={editing !== null}
            />
            <input
              className="border rounded px-3 py-2"
              placeholder={ui.name}
              value={form.name}
              onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
            />
            <input
              className="border rounded px-3 py-2"
              placeholder={ui.symbol}
              value={form.symbol}
              onChange={(e) => setForm((prev) => ({ ...prev, symbol: e.target.value }))}
            />
          </div>
          <label className="inline-flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.is_active} onChange={(e) => setForm((p) => ({ ...p, is_active: e.target.checked }))} />
            {ui.status}
          </label>
          <button className="px-4 py-2 rounded bg-primary text-primary-foreground disabled:opacity-50" onClick={() => void save()} disabled={loading}>
            {editing ? ui.saveChanges : ui.create}
          </button>
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
        </div>
      </GenericModal>
    </div>
  );
}
