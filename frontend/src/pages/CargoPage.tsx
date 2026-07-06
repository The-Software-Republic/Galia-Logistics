import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api from "@/lib/api";
import { PlantillaListaGen } from "@/components/PlantillaListaGen";
import { GenericModal } from "@/components/modals/GenericModal";
import type { Cargo, PaginatedResponse, Shipment } from "@/lib/types";
import { useI18n } from "@/i18n";
import { useCatalog } from "@/i18n/hooks";

type CargoForm = {
  shipment: string;
  description: string;
  hs_code: string;
  weight: string;
  volume: string;
  packages: string;
  commodity: string;
  is_dangerous_goods: boolean;
  is_temperature_controlled: boolean;
  notes: string;
};

const emptyForm: CargoForm = {
  shipment: "",
  description: "",
  hs_code: "",
  weight: "0.000",
  volume: "0.000",
  packages: "0",
  commodity: "",
  is_dangerous_goods: false,
  is_temperature_controlled: false,
  notes: "",
};

function unwrap<T>(data: PaginatedResponse<T> | T[]): T[] {
  return Array.isArray(data) ? data : data.results;
}

function cargoPayload(form: CargoForm) {
  return {
    shipment: form.shipment,
    description: form.description.trim(),
    hs_code: form.hs_code.trim(),
    weight: form.weight || "0.000",
    volume: form.volume || "0.000",
    packages: Number.parseInt(form.packages || "0", 10),
    commodity: form.commodity.trim(),
    is_dangerous_goods: form.is_dangerous_goods,
    is_temperature_controlled: form.is_temperature_controlled,
    notes: form.notes.trim(),
  };
}

const actionLinkClass = "rounded-md border px-3 py-2 text-sm hover:bg-muted";

export default function CargoPage() {
  const { locale } = useI18n();
  const ui = {
    title: "Cargo",
    subtitle: isEs ? "Mercancías ligadas a expedientes operativos." : "Cargo items linked to operational files.",
    search: isEs ? "Buscar carga..." : "Search cargo...",
    new: isEs ? "Nueva carga" : "New cargo",
    searchBtn: catalog.actions.search,
    items: isEs ? "Mercancías" : "Cargo items",
    linkedShipments: isEs ? "Expedientes vinculados" : "Linked shipments",
    dangerousGoods: isEs ? "Mercancías peligrosas" : "Dangerous goods",
    edit: isEs ? "Editar carga" : "Edit cargo",
    create: isEs ? "Crear carga" : "Create cargo",
    cancelEdit: isEs ? "Cancelar edición" : "Cancel edit",
    shipment: isEs ? "Expediente" : "Shipment",
    commodity: isEs ? "Mercancía" : "Commodity",
    hsCode: isEs ? "Código HS" : "HS code",
    weight: isEs ? "Peso" : "Weight",
    volume: isEs ? "Volumen" : "Volume",
    packages: isEs ? "Bultos" : "Packages",
    description: isEs ? "Descripción *" : "Description *",
    dg: isEs ? "Mercancía peligrosa" : "Dangerous goods",
    temperature: isEs ? "Temperatura controlada" : "Temperature controlled",
    notes: isEs ? "Notas de carga" : "Cargo notes",
    save: catalog.actions.save,
    createCargo: isEs ? "Crear carga" : "Create cargo",
    noShipment: isEs ? "Sin expediente" : "No shipment",
    pending: isEs ? "pendiente" : "pending",
    noCargo: isEs ? "No se encontraron mercancías" : "No cargo found",
    viewCargo: isEs ? "Ver carga" : "View cargo",
    viewFile: isEs ? "Ver expediente" : "View file",
    viewShipment: isEs ? "Ver shipment" : "View shipment",
    detail: isEs ? "Detalle" : "Detail",
    list: isEs ? "Listado" : "List",
    packagesLink: isEs ? "Bultos" : "Packages",
    containersLink: isEs ? "Contenedores" : "Containers",
    loadError: isEs ? "Error al cargar la carga" : "Error loading cargo",
    saveError: isEs ? "Error al guardar la carga" : "Error saving cargo",
    requiredError: isEs ? "El expediente y la descripción son obligatorios" : "Shipment and description are required",
  };
  const [cargo, setCargo] = useState<Cargo[]>([]);
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Cargo | null>(null);
  const [viewing, setViewing] = useState<Cargo | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<CargoForm>(emptyForm);

  const linkedCount = useMemo(() => cargo.filter((item) => item.shipment).length, [cargo]);
  const dgCount = useMemo(() => cargo.filter((item) => item.is_dangerous_goods).length, [cargo]);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const params = search.trim() ? { search: search.trim(), page_size: 10000 } : { page_size: 10000 };
      const [cargoRes, shipmentsRes] = await Promise.all([
        api.get<PaginatedResponse<Cargo> | Cargo[]>("/cargo/", { params }).catch(() => ({ data: [] as any })),        api.get<PaginatedResponse<Shipment> | Shipment[]>("/shipments/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] as any })),      ]);
      setCargo(unwrap(cargoRes.data));
      setShipments(unwrap(shipmentsRes.data));
    } catch (e: any) {
      setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? ui.loadError);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  function editCargo(item: Cargo) {
    setViewing(null);
    setFormOpen(true);
    setEditing(item);
    setForm({
      shipment: item.shipment ?? "",
      description: item.description ?? "",
      hs_code: item.hs_code ?? "",
      weight: item.weight ?? "0.000",
      volume: item.volume ?? "0.000",
      packages: String(item.packages ?? 0),
      commodity: item.commodity ?? "",
      is_dangerous_goods: item.is_dangerous_goods ?? false,
      is_temperature_controlled: item.is_temperature_controlled ?? false,
      notes: item.notes ?? "",
    });
  }

  function resetForm() {
    setEditing(null);
    setForm(emptyForm);
    setFormOpen(false);
  }

  async function saveCargo() {
    setError(null);
    if (!form.shipment || !form.description.trim()) {
      setError(ui.requiredError);
      return;
    }
    try {
      if (editing) {
        await api.patch(`/cargo/${editing.id}/`, cargoPayload(form));
      } else {
        await api.post("/cargo/", cargoPayload(form));
      }
      resetForm();
      await load();
    } catch (e: any) {
      setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? ui.saveError);
    }
  }

  return (
    <>
      <div className="space-y-4 p-6">
        <PlantillaListaGen<Cargo>
          items={cargo}
          loading={loading}
          columns={[
            {
              key: "commodity",
              label: ui.commodity,
              sortable: true,
              render: (v, c) => (
                <div>
                  <div className="font-medium">{v || c.description}</div>
                  <div className="text-xs text-muted-foreground">
                    {c.shipment_number || ui.noShipment} · HS {c.hs_code || ui.pending}
                  </div>
                </div>
              ),
            },
            {
              key: "weight",
              label: ui.weight,
              sortable: true,
              render: (v) => `${v || "0"} kg`,
            },
            {
              key: "volume",
              label: ui.volume,
              sortable: true,
              render: (v) => `${v || "0"} CBM`,
            },
            {
              key: "packages",
              label: ui.packages,
              sortable: true,
              render: (v) => String(v || "0"),
            },
            {
              key: "is_dangerous_goods",
              label: ui.dg,
              sortable: true,
              render: (v) => (v ? ui.dg : "—"),
            },
          ]}
          title={ui.title}
          description={ui.subtitle}
          onSearch={setSearch}
          onCreate={() => {
            resetForm();
            setFormOpen(true);
          }}
          onEdit={editCargo}
          onView={setViewing}
          getItemId={(c) => c.id}
          labels={{ search: ui.search, create: ui.new }}
        />
      </div>

      <GenericModal
        open={formOpen}
        onOpenChange={(open) => {
          if (!open) resetForm();
          else setFormOpen(true);
        }}
        title={editing ? ui.edit : ui.create}
        maxWidth="sm:max-w-3xl"
      >
        <div className="max-h-[75vh] overflow-y-auto space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-medium">{editing ? ui.edit : ui.create}</h2>
            {editing ? (
              <button className="text-sm underline" onClick={resetForm}>
                {ui.cancelEdit}
              </button>
            ) : null}
          </div>
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <select
              className="border rounded px-3 py-2"
              value={form.shipment}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, shipment: event.target.value }))
              }
            >
              <option value="">{ui.shipment} *</option>
              {shipments.map((shipment) => (
                <option key={shipment.id} value={shipment.id}>
                  {shipment.shipment_number}
                </option>
              ))}
            </select>
            <input
              className="border rounded px-3 py-2"
              placeholder={ui.commodity}
              value={form.commodity}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, commodity: event.target.value }))
              }
            />
            <input
              className="border rounded px-3 py-2"
              placeholder={ui.hsCode}
              value={form.hs_code}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, hs_code: event.target.value }))
              }
            />
            <input
              className="border rounded px-3 py-2"
              type="number"
              step="0.001"
              min="0"
              placeholder={ui.weight}
              value={form.weight}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, weight: event.target.value }))
              }
            />
            <input
              className="border rounded px-3 py-2"
              type="number"
              step="0.001"
              min="0"
              placeholder={ui.volume}
              value={form.volume}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, volume: event.target.value }))
              }
            />
            <input
              className="border rounded px-3 py-2"
              type="number"
              min="0"
              placeholder={ui.packages}
              value={form.packages}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, packages: event.target.value }))
              }
            />
          </div>
          <textarea
            className="border rounded px-3 py-2 w-full"
            placeholder={ui.description}
            value={form.description}
            onChange={(event) =>
              setForm((prev) => ({ ...prev, description: event.target.value }))
            }
          />
          <div className="flex flex-col gap-2 md:flex-row md:items-center">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.is_dangerous_goods}
                onChange={(event) =>
                  setForm((prev) => ({
                    ...prev,
                    is_dangerous_goods: event.target.checked,
                  }))
                }
              />
              {ui.dg}
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.is_temperature_controlled}
                onChange={(event) =>
                  setForm((prev) => ({
                    ...prev,
                    is_temperature_controlled: event.target.checked,
                  }))
                }
              />
              {ui.temperature}
            </label>
          </div>
          <textarea
            className="border rounded px-3 py-2 w-full"
            placeholder={ui.notes}
            value={form.notes}
            onChange={(event) =>
              setForm((prev) => ({ ...prev, notes: event.target.value }))
            }
          />
          <button
            className="px-4 py-2 rounded bg-primary text-primary-foreground disabled:opacity-50"
            onClick={() => void saveCargo()}
            disabled={loading}
          >
            {editing ? ui.save : ui.createCargo}
          </button>
        </div>
      </GenericModal>

      <GenericModal
        open={!!viewing}
        onOpenChange={(open) => !open && setViewing(null)}
        title={ui.viewCargo}
        maxWidth="sm:max-w-2xl"
      >
        {viewing ? (
          <div className="max-h-[70vh] space-y-4 overflow-y-auto">
            <div className="rounded-lg border bg-card p-4">
              <h2 className="text-lg font-semibold">
                {viewing.commodity || viewing.description}
              </h2>
              <p className="text-sm text-muted-foreground">
                {viewing.packages} {ui.packages.toLowerCase()} · {viewing.weight} kg ·{" "}
                {viewing.volume} CBM
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                className={actionLinkClass}
                to={`/cargo/${viewing.id}`}
              >
                {ui.viewFile}
              </Link>
              <Link
                className={actionLinkClass}
                to={`/shipments/${viewing.shipment}`}
              >
                {ui.viewShipment}
              </Link>
              <Link
                className={actionLinkClass}
                to={`/packages?search=${encodeURIComponent(
                  viewing.commodity || viewing.description
                )}`}
              >
                {ui.packagesLink}
              </Link>
              <Link
                className={actionLinkClass}
                to={`/containers?search=${encodeURIComponent(
                  viewing.shipment_number || viewing.shipment
                )}`}
              >
                {ui.containersLink}
              </Link>
            </div>
          </div>
        ) : null}
      </GenericModal>
    </>
  );
}
