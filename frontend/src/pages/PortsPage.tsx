import { useEffect, useState } from "react";
import api from "@/lib/api";
import { PlantillaListaGen } from "@/components/PlantillaListaGen";
import { GenericModal } from "@/components/modals/GenericModal";
import type { Port } from "@/lib/types";

type PortForm = {
  code: string;
  name: string;
  country: string;
  city: string;
  unlocode: string;
  is_active: boolean;
};

const emptyForm: PortForm = { code: "", name: "", country: "", city: "", unlocode: "", is_active: true };
const isSpanishBrowser = () => (navigator.language || "").toLowerCase().startsWith("es");

function formatDate(value?: string | null, isEs = isSpanishBrowser()) {
  if (!value) return isEs ? "No informado" : "Not provided";
  return new Intl.DateTimeFormat(isEs ? "es-ES" : "en-GB", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

function DetailRow({ label, value }: { label: string; value?: string | null }) {
  const displayValue = value || "Not provided";
  return (
    <div className="flex flex-col gap-1 rounded-md border bg-background p-3 sm:flex-row sm:items-start sm:justify-between">
      <dt className="text-xs font-medium uppercase text-muted-foreground">{label}</dt>
      <dd className="text-sm font-medium text-foreground sm:text-right">{displayValue}</dd>
    </div>
  );
}

function StatusBadge({ active, isEs }: { active: boolean; isEs: boolean }) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${active ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200" : "bg-muted/60 text-muted-foreground dark:bg-muted/70 dark:text-muted-foreground"}`}>
      {active ? (isEs ? "Activo" : "Active") : (isEs ? "Inactivo" : "Inactive")}
    </span>
  );
}

export default function PortsPage({ embedded = false }: { embedded?: boolean } = {}) {
  const isEs = isSpanishBrowser();
  const [ports, setPorts] = useState<Port[]>([]);
  const [form, setForm] = useState<PortForm>(emptyForm);
  const [editing, setEditing] = useState<Port | null>(null);
  const [viewing, setViewing] = useState<Port | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const ui = {
    title: isEs ? "Puertos" : "Ports",
    description: isEs ? "Maestro de puertos marítimos para rutas y documentos." : "Maritime port master data for routes and documents.",
    newPort: isEs ? "Nuevo puerto" : "New port",
    code: isEs ? "Código" : "Code",
    name: isEs ? "Nombre" : "Name",
    country: isEs ? "País" : "Country",
    city: isEs ? "Ciudad" : "City",
    status: isEs ? "Estado" : "Status",
    createTitle: isEs ? "Crear puerto" : "Create port",
    editTitle: isEs ? "Editar puerto" : "Edit port",
    cancelEdit: catalog.actions.cancel,
    saveChanges: catalog.actions.save,
    create: isEs ? "Crear puerto" : "Create port",
    viewPort: isEs ? "Ver puerto" : "View port",
    maritimePort: isEs ? "Puerto marítimo" : "Maritime port",
    technicalDetails: isEs ? "Detalles técnicos" : "Technical details",
    created: isEs ? "Creado" : "Created",
    updated: isEs ? "Actualizado" : "Updated",
    unlocode: "UN/LOCODE",
    noPorts: isEs ? "No hay puertos." : "No ports.",
  };

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const params = search.trim() ? { search: search.trim(), page_size: 10000 } : { page_size: 10000 };
      const res = await api.get("/ports/", { params });
      setPorts(res.data?.results ?? res.data ?? []);
    } catch (e: any) {
      setError(e?.message ?? (isEs ? "Error cargando puertos" : "Error loading ports"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  function startEdit(port: Port) {
    setViewing(null);
    setFormOpen(true);
    setEditing(port);
    setForm({
      code: port.code,
      name: port.name,
      country: port.country,
      city: port.city,
      unlocode: port.unlocode || "",
      is_active: port.is_active,
    });
  }

  function reset() {
    setEditing(null);
    setForm(emptyForm);
    setFormOpen(false);
  }

  async function save() {
    setError(null);
    const payload = {
      ...form,
      code: form.code.trim().toUpperCase(),
      country: form.country.trim().toUpperCase(),
      unlocode: form.unlocode.trim().toUpperCase(),
      name: form.name.trim(),
      city: form.city.trim(),
    };
    if (!payload.code || !payload.name || !payload.country || !payload.city) {
      setError(isEs ? "Código, nombre, país y ciudad son obligatorios" : "Code, name, country and city are required");
      return;
    }
    try {
      if (editing) await api.patch(`/ports/${editing.id}/`, payload);
      else await api.post("/ports/", payload);
      reset();
      await load();
    } catch (e: any) {
      setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? (isEs ? "Error guardando puerto" : "Error saving port"));
    }
  }

  return (
    <>
      <div className="space-y-4 p-6">
        <PlantillaListaGen<Port>
          items={ports}
          loading={loading}
          hideHeader={embedded}
          columns={[
            {
              key: "code",
              label: ui.code,
              sortable: true,
              render: (v, p) => (
                <div>
                  <div className="font-medium">{v}</div>
                  <div className="text-xs text-muted-foreground">{p.name}</div>
                </div>
              ),
            },
            { key: "city", label: ui.city, sortable: true },
            { key: "country", label: ui.country, sortable: true },
            {
              key: "is_active",
              label: ui.status,
              sortable: true,
              render: (v) => <StatusBadge active={v} isEs={isEs} />,
            },
          ]}
          title={ui.title}
          description={ui.description}
          onSearch={setSearch}
          onCreate={() => { reset(); setFormOpen(true); }}
          onEdit={startEdit}
          onView={setViewing}
          getItemId={(p) => p.id}
          labels={{ search: "Search ports...", create: ui.newPort }}
        />
      </div>

      <GenericModal open={formOpen} onOpenChange={(open) => { if (!open) reset(); else setFormOpen(true); }} title={editing ? ui.editTitle : ui.createTitle} maxWidth="sm:max-w-3xl">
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
              placeholder={ui.country}
              value={form.country}
              onChange={(e) => setForm((prev) => ({ ...prev, country: e.target.value }))}
            />
            <input
              className="border rounded px-3 py-2"
              placeholder={ui.city}
              value={form.city}
              onChange={(e) => setForm((prev) => ({ ...prev, city: e.target.value }))}
            />
            <input
              className="border rounded px-3 py-2"
              placeholder={ui.unlocode}
              value={form.unlocode}
              onChange={(e) => setForm((prev) => ({ ...prev, unlocode: e.target.value }))}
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

      <GenericModal open={!!viewing} onOpenChange={(open) => !open && setViewing(null)} title={ui.viewPort} maxWidth="sm:max-w-2xl">
        {viewing ? (
          <div className="max-h-[70vh] space-y-4 overflow-y-auto">
            <div className="rounded-lg border bg-card p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{ui.maritimePort}</p>
                  <h2 className="text-xl font-semibold">{viewing.name}</h2>
                </div>
                <StatusBadge active={viewing.is_active} isEs={isEs} />
              </div>
            </div>
            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <DetailRow label={ui.code} value={viewing.code} />
              <DetailRow label={ui.unlocode} value={viewing.unlocode || viewing.code} />
              <DetailRow label={ui.country} value={viewing.country} />
              <DetailRow label={ui.city} value={viewing.city} />
            </dl>
            <details className="rounded-lg border bg-card p-4">
              <summary className="cursor-pointer text-sm font-medium">{ui.technicalDetails}</summary>
              <dl className="mt-3 grid grid-cols-1 gap-3">
                <DetailRow label={ui.created} value={formatDate(viewing.created_at)} />
                <DetailRow label={ui.updated} value={formatDate(viewing.updated_at)} />
              </dl>
            </details>
          </div>
        ) : null}
      </GenericModal>
    </>
  );
}
