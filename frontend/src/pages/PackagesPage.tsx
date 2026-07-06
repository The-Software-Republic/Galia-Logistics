import { useEffect, useMemo, useState } from "react";
import api from "@/lib/api";
import { Box } from "lucide-react";
import { PaginaListaGen } from "@/components/PaginaListaGen";
import { GenericModal } from "@/components/modals/GenericModal";
import { useI18n } from "@/i18n";
import { useCatalog } from "@/i18n/hooks";
import type { Cargo, Package, PaginatedResponse } from "@/lib/types";
import { Plus, Boxes } from "lucide-react";

type PackageForm = {
  cargo: string;
  marks_and_numbers: string;
  quantity: string;
  package_type: string;
  weight: string;
  volume: string;
  length: string;
  width: string;
  height: string;
  notes: string;
};

const emptyForm: PackageForm = {
  cargo: "",
  marks_and_numbers: "",
  quantity: "1",
  package_type: "",
  weight: "0.000",
  volume: "0.000",
  length: "",
  width: "",
  height: "",
  notes: "",
};

function unwrap<T>(data: PaginatedResponse<T> | T[]): T[] {
  return Array.isArray(data) ? data : data.results;
}

function cleanDecimal(value: string) {
  return value.trim() || null;
}

function packagePayload(form: PackageForm) {
  return {
    cargo: form.cargo,
    marks_and_numbers: form.marks_and_numbers.trim(),
    quantity: Number.parseInt(form.quantity || "0", 10),
    package_type: form.package_type.trim(),
    weight: form.weight || "0.000",
    volume: form.volume || "0.000",
    length: cleanDecimal(form.length),
    width: cleanDecimal(form.width),
    height: cleanDecimal(form.height),
    notes: form.notes.trim(),
  };
}

function cargoLabel(cargo: Cargo) {
  return cargo.commodity || cargo.description || cargo.shipment_number || cargo.id;
}

export default function PackagesPage() {
  const { locale } = useI18n();
  const catalog = useCatalog();
  const ui = {
    title: "Packages",
    description: isEs ? "Líneas de packages vinculadas a cargo para almacén y planificación de carga." : "Package lines linked to cargo items for warehouse and load planning.",
    records: isEs ? "Registros" : "Package records",
    totalQuantity: isEs ? "Cantidad total" : "Total quantity",
    linkedCargo: isEs ? "Cargo vinculado" : "Linked cargo",
    visible: isEs ? "Visibles" : "Visible",
    newPackage: isEs ? "Nuevo package" : "New package",
    directory: isEs ? "Directorio de packages" : "Package directory",
    directoryDesc: isEs ? "Listado de packages con acciones rápidas." : "Package list with quick actions.",
    packageType: "Package",
    cargo: "Cargo",
    qty: isEs ? "Cant." : "Qty",
    weight: isEs ? "Peso" : "Weight",
    edit: catalog.actions.edit,
    detail: isEs ? "Detalle" : "Detail",
    createTitle: "Crear package",
    editTitle: "Editar package",
    cancelEdit: isEs ? "Cancelar edición" : "Cancel edit",
    cargoRequired: "Cargo *",
    packageTypeRequired: isEs ? "Tipo de package *" : "Package type *",
    quantity: isEs ? "Cantidad" : "Quantity",
    volume: isEs ? "Volumen" : "Volume",
    length: isEs ? "Largo" : "Length",
    width: isEs ? "Ancho" : "Width",
    height: isEs ? "Alto" : "Height",
    marks: isEs ? "Marcas y números" : "Marks and numbers",
    notes: isEs ? "Notas del package" : "Package notes",
    saveChanges: catalog.actions.save,
    createPackage: "Crear package",
    viewPackage: "Ver package",
    noMarks: isEs ? "Sin marcas" : "No marks",
    linkedCargoLabel: isEs ? "Cargo vinculado" : "Linked cargo",
  };
  const [packages, setPackages] = useState<Package[]>([]);
  const [cargo, setCargo] = useState<Cargo[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Package | null>(null);
  const [viewing, setViewing] = useState<Package | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<PackageForm>(emptyForm);

  const linkedCargoCount = useMemo(() => new Set(packages.map((item) => item.cargo).filter(Boolean)).size, [packages]);
  const totalQuantity = useMemo(() => packages.reduce((sum, item) => sum + (item.quantity || 0), 0), [packages]);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const params = search.trim() ? { search: search.trim(), page_size: 10000 } : { page_size: 10000 };
      const [packagesRes, cargoRes] = await Promise.all([
        api.get<PaginatedResponse<Package> | Package[]>("/packages/", { params }).catch(() => ({ data: [] as any })),        api.get<PaginatedResponse<Cargo> | Cargo[]>("/cargo/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] as any })),      ]);
      setPackages(unwrap(packagesRes.data));
      setCargo(unwrap(cargoRes.data));
    } catch (e: any) {
      setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error loading packages");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  function editPackage(item: Package) {
    setViewing(null);
    setFormOpen(true);
    setEditing(item);
    setForm({
      cargo: item.cargo ?? "",
      marks_and_numbers: item.marks_and_numbers ?? "",
      quantity: String(item.quantity ?? 1),
      package_type: item.package_type ?? "",
      weight: item.weight ?? "0.000",
      volume: item.volume ?? "0.000",
      length: item.length ?? "",
      width: item.width ?? "",
      height: item.height ?? "",
      notes: item.notes ?? "",
    });
  }

  function resetForm() {
    setEditing(null);
    setForm(emptyForm);
    setFormOpen(false);
  }

  async function savePackage() {
    setError(null);
    if (!form.cargo || !form.package_type.trim()) {
      setError("Cargo and package type are required");
      return;
    }
    try {
      if (editing) {
        await api.patch(`/packages/${editing.id}/`, packagePayload(form));
      } else {
        await api.post("/packages/", packagePayload(form));
      }
      resetForm();
      await load();
    } catch (e: any) {
      setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error saving package");
    }
  }

  return (
    <>
      <PaginaListaGen
        eyebrow="Operations"
        title={ui.title}
        icon={<Boxes />}
        description={ui.description}
        stats={[
          { label: ui.records, value: packages.length },
          { label: ui.totalQuantity, value: totalQuantity },
          { label: ui.linkedCargo, value: linkedCargoCount },
          { label: ui.visible, value: packages.length },
        ]}
        actions={[{ label: ui.newPackage, onClick: () => { resetForm(); setFormOpen(true); }, icon: <Plus className="h-4 w-4" /> }]}
        searchValue={search}
        onSearchChange={setSearch}
        pageSize={15}
        onPageSizeChange={() => {}}
        onReset={() => setSearch("")}
        tableTitle={ui.directory}
        tableDescription={ui.directoryDesc}
        totalCount={packages.length}
        page={1}
        totalPages={1}
        onPrevPage={() => {}}
        onNextPage={() => {}}
        columns={[
          { key: "package_type", label: ui.packageType, sortable: true },
          { key: "cargo", label: ui.cargo, sortable: true },
          { key: "quantity", label: ui.qty, sortable: true },
          { key: "weight", label: ui.weight, sortable: true },
        ]}
        onRowDoubleClick={(index) => {
          const item = packages[index];
          if (item) setViewing(item);
        }}
        onRowLongPress={(index) => {
          const item = packages[index];
          if (item) editPackage(item);
        }}
      >
        {packages.map((item) => (
          <tr key={item.id} className="border-b last:border-0">
            <td className="px-4 py-4">
              <div className="font-medium">{item.package_type || ui.packageType}</div>
              <div className="text-xs text-muted-foreground">{item.marks_and_numbers || ui.noMarks}</div>
            </td>
            <td className="px-4 py-4 text-sm text-muted-foreground">{item.cargo_commodity || item.cargo_description || ui.linkedCargoLabel}</td>
            <td className="px-4 py-4 text-sm text-muted-foreground">{item.quantity}</td>
            <td className="px-4 py-4 text-sm text-muted-foreground">{item.weight} kg</td>
            <td className="px-4 py-4">
              <div className="flex gap-2 flex-wrap justify-end">
                <button className="px-3 py-2 rounded border text-sm" onClick={() => editPackage(item)}>{ui.edit}</button>
                <button className="px-3 py-2 rounded border text-sm" onClick={() => setViewing(item)}>{ui.detail}</button>
              </div>
            </td>
          </tr>
        ))}
      </PaginaListaGen>

      <GenericModal open={formOpen} onOpenChange={(open) => { if (!open) resetForm(); else setFormOpen(true); }} title={editing ? ui.editTitle : ui.createTitle} maxWidth="sm:max-w-3xl">
        <div className="max-h-[75vh] overflow-y-auto space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-medium">{editing ? ui.editTitle : ui.createTitle}</h2>
          {editing ? (
            <button className="text-sm underline" onClick={resetForm}>
              {ui.cancelEdit}
            </button>
          ) : null}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <select className="border rounded px-3 py-2" value={form.cargo} onChange={(event) => setForm((prev) => ({ ...prev, cargo: event.target.value }))}>
            <option value="">{ui.cargoRequired}</option>
            {cargo.map((item) => (
              <option key={item.id} value={item.id}>{cargoLabel(item)}</option>
            ))}
          </select>
          <input className="border rounded px-3 py-2" placeholder={ui.packageTypeRequired} value={form.package_type} onChange={(event) => setForm((prev) => ({ ...prev, package_type: event.target.value }))} />
          <input className="border rounded px-3 py-2" type="number" min="0" placeholder={ui.quantity} value={form.quantity} onChange={(event) => setForm((prev) => ({ ...prev, quantity: event.target.value }))} />
          <input className="border rounded px-3 py-2" type="number" step="0.001" min="0" placeholder={ui.weight} value={form.weight} onChange={(event) => setForm((prev) => ({ ...prev, weight: event.target.value }))} />
          <input className="border rounded px-3 py-2" type="number" step="0.001" min="0" placeholder={ui.volume} value={form.volume} onChange={(event) => setForm((prev) => ({ ...prev, volume: event.target.value }))} />
          <input className="border rounded px-3 py-2" type="number" step="0.001" min="0" placeholder={ui.length} value={form.length} onChange={(event) => setForm((prev) => ({ ...prev, length: event.target.value }))} />
          <input className="border rounded px-3 py-2" type="number" step="0.001" min="0" placeholder={ui.width} value={form.width} onChange={(event) => setForm((prev) => ({ ...prev, width: event.target.value }))} />
          <input className="border rounded px-3 py-2" type="number" step="0.001" min="0" placeholder={ui.height} value={form.height} onChange={(event) => setForm((prev) => ({ ...prev, height: event.target.value }))} />
        </div>
        <textarea className="border rounded px-3 py-2 w-full" placeholder={ui.marks} value={form.marks_and_numbers} onChange={(event) => setForm((prev) => ({ ...prev, marks_and_numbers: event.target.value }))} />
        <textarea className="border rounded px-3 py-2 w-full" placeholder={ui.notes} value={form.notes} onChange={(event) => setForm((prev) => ({ ...prev, notes: event.target.value }))} />
        <button className="px-4 py-2 rounded bg-primary text-primary-foreground disabled:opacity-50" onClick={() => void savePackage()} disabled={loading}>
          {editing ? (catalog.actions.save) : ui.createPackage}
        </button>
        </div>
      </GenericModal>

      <GenericModal open={!!viewing} onOpenChange={(open) => !open && setViewing(null)} title={ui.viewPackage} maxWidth="sm:max-w-2xl">
        <pre className="max-h-[70vh] overflow-auto rounded-md border bg-muted p-4 text-xs text-muted-foreground whitespace-pre-wrap">
          {viewing ? JSON.stringify(viewing, null, 2) : ""}
        </pre>
      </GenericModal>
    </>
  );
}
