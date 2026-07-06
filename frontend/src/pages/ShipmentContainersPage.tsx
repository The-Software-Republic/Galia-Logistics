import { useEffect, useMemo, useState } from "react";
import api from "@/lib/api";
import { PaginaListaGen } from "@/components/PaginaListaGen";
import { GenericModal } from "@/components/modals/GenericModal";
import { useI18n } from "@/i18n";
import { useCatalog } from "@/i18n/hooks";
import type { Container, PaginatedResponse, Shipment, ShipmentContainer } from "@/lib/types";
import { Plus, Boxes } from "lucide-react";

type ShipmentContainerForm = {
  shipment: string;
  container: string;
  role: ShipmentContainer["role"];
  status: ShipmentContainer["status"];
  gross_weight: string;
  seal_number: string;
  package_count: string;
  notes: string;
};

const emptyForm: ShipmentContainerForm = {
  shipment: "",
  container: "",
  role: "main",
  status: "planned",
  gross_weight: "",
  seal_number: "",
  package_count: "",
  notes: "",
};

const roleLabels: Record<ShipmentContainer["role"], string> = {
  main: "Main",
  transshipment: "Transshipment",
  empty_positioning: "Empty positioning",
};

const statusLabels: Record<ShipmentContainer["status"], string> = {
  planned: "Planned",
  assigned: "Assigned",
  loaded: "Loaded",
  gated_in: "Gated in",
  on_board: "On board",
  discharged: "Discharged",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

function unwrap<T>(data: PaginatedResponse<T> | T[]): T[] {
  return Array.isArray(data) ? data : data.results;
}

function shipmentContainerPayload(form: ShipmentContainerForm) {
  return {
    shipment: form.shipment,
    container: form.container,
    role: form.role,
    status: form.status,
    gross_weight: form.gross_weight || null,
    seal_number: form.seal_number.trim(),
    package_count: form.package_count ? Number(form.package_count) : null,
    notes: form.notes.trim(),
  };
}

export default function ShipmentContainersPage() {
  const { locale } = useI18n();
  const ui = {
    title: isEs ? "Contenedores de shipment" : "Shipment containers",
    description: isEs ? "Asignaciones de contenedores y bases de carga para operaciones de shipment." : "Container assignments and load basics for shipment operations.",
    assignments: isEs ? "Asignaciones" : "Assignments",
    loaded: isEs ? "Cargados o a bordo" : "Loaded or onboard",
    packageCount: isEs ? "Cantidad de packages" : "Package count",
    visible: isEs ? "Visibles" : "Visible",
    newAssignment: isEs ? "Nueva asignación" : "New assignment",
    shipment: "Shipment",
    container: isEs ? "Contenedor" : "Container",
    role: isEs ? "Rol" : "Role",
    status: isEs ? "Estado" : "Status",
    createTitle: isEs ? "Crear asignación" : "Create assignment",
    editTitle: isEs ? "Editar asignación" : "Edit assignment",
    cancelEdit: isEs ? "Cancelar edición" : "Cancel edit",
    edit: catalog.actions.edit,
    viewAssignment: isEs ? "Ver asignación" : "View assignment",
    saveChanges: catalog.actions.save,
    shipmentField: "Shipment *",
    containerField: isEs ? "Contenedor *" : "Container *",
    roleField: isEs ? "Rol" : "Role",
    statusField: isEs ? "Estado" : "Status",
    grossWeight: isEs ? "Peso bruto" : "Gross weight",
    sealNumber: isEs ? "Número de sello" : "Seal number",
    packageCountField: isEs ? "Cantidad de packages" : "Package count",
    notes: isEs ? "Notas de la asignación" : "Assignment notes",
  };

  const [assignments, setAssignments] = useState<ShipmentContainer[]>([]);
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [containers, setContainers] = useState<Container[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<ShipmentContainer | null>(null);
  const [viewing, setViewing] = useState<ShipmentContainer | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<ShipmentContainerForm>(emptyForm);

  const loadedCount = useMemo(
    () => assignments.filter((assignment) => ["loaded", "on_board"].includes(assignment.status)).length,
    [assignments]
  );

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const params = search.trim() ? { search: search.trim(), page_size: 10000 } : { page_size: 10000 };
      const [assignmentsRes, shipmentsRes, containersRes] = await Promise.all([
        api.get<PaginatedResponse<ShipmentContainer> | ShipmentContainer[]>("/shipment-containers/", { params }).catch(() => ({ data: [] as any })),        api.get<PaginatedResponse<Shipment> | Shipment[]>("/shipments/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] as any })),        api.get<PaginatedResponse<Container> | Container[]>("/containers/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] as any })),      ]);
      setAssignments(unwrap(assignmentsRes.data));
      setShipments(unwrap(shipmentsRes.data));
      setContainers(unwrap(containersRes.data));
    } catch (e: any) {
      setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error loading shipment containers");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  function editAssignment(assignment: ShipmentContainer) {
    setViewing(null);
    setFormOpen(true);
    setEditing(assignment);
    setForm({
      shipment: assignment.shipment ?? "",
      container: assignment.container ?? "",
      role: assignment.role ?? "main",
      status: assignment.status ?? "planned",
      gross_weight: assignment.gross_weight ?? "",
      seal_number: assignment.seal_number ?? "",
      package_count: assignment.package_count == null ? "" : String(assignment.package_count),
      notes: assignment.notes ?? "",
    });
  }

  function resetForm() {
    setEditing(null);
    setForm(emptyForm);
    setFormOpen(false);
  }

  async function saveAssignment() {
    setError(null);
    if (!form.shipment || !form.container) {
      setError(isEs ? "Shipment y contenedor son requeridos" : "Shipment and container are required");
      return;
    }
    try {
      if (editing) {
        await api.patch(`/shipment-containers/${editing.id}/`, shipmentContainerPayload(form));
      } else {
        await api.post("/shipment-containers/", shipmentContainerPayload(form));
      }
      resetForm();
      await load();
    } catch (e: any) {
      setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error saving shipment container");
    }
  }

  return (
    <>
      <PaginaListaGen
        eyebrow="Operations"
        title={isEs ? "Shipment containers" : "Shipment containers"}
        icon={<Boxes />}
        description={isEs ? "Asignaciones de contenedores y bases de carga para operaciones de shipment." : "Container assignments and load basics for shipment operations."}
        stats={[
          { label: isEs ? "Asignaciones" : "Assignments", value: assignments.length },
          { label: isEs ? "Cargados o a bordo" : "Loaded or onboard", value: loadedCount },
          { label: isEs ? "Cantidad de packages" : "Package count", value: assignments.reduce((total, assignment) => total + (assignment.package_count ?? 0), 0) },
          { label: isEs ? "Visibles" : "Visible", value: assignments.length },
        ]}
        actions={[
          { label: isEs ? "Nueva asignación" : "New Assignment", onClick: () => { resetForm(); setFormOpen(true); }, icon: <Plus className="h-4 w-4" /> },
        ]}
        searchValue={search}
        onSearchChange={setSearch}
        pageSize={15}
        onPageSizeChange={() => {}}
        onReset={() => setSearch("")}
        tableTitle={isEs ? "Directorio de asignaciones" : "Assignment directory"}
        tableDescription={isEs ? "Asignaciones de contenedores para shipments con acciones rápidas." : "Container assignments for shipments and quick actions."}
        totalCount={assignments.length}
        page={1}
        totalPages={1}
        onPrevPage={() => {}}
        onNextPage={() => {}}
        columns={[
          { key: "shipment", label: "Shipment", sortable: true },
          { key: "container", label: "Container", sortable: true },
          { key: "role", label: isEs ? "Rol" : "Role", sortable: true },
          { key: "status", label: isEs ? "Estado" : "Status", sortable: true },
        ]}
        onRowDoubleClick={(index) => {
          const assignment = assignments[index];
          if (assignment) setViewing(assignment);
        }}
        onRowLongPress={(index) => {
          const assignment = assignments[index];
          if (assignment) editAssignment(assignment);
        }}
      >
        {assignments.map((assignment) => (
          <tr key={assignment.id} className="border-b last:border-0">
            <td className="px-4 py-4">
              <div className="font-medium">{assignment.shipment_number || "Shipment"}</div>
              <div className="text-xs text-muted-foreground">{assignment.package_count ?? 0} packages</div>
            </td>
            <td className="px-4 py-4 text-sm text-muted-foreground">{assignment.container_number || "Container"}</td>
            <td className="px-4 py-4 text-sm text-muted-foreground">{roleLabels[assignment.role]}</td>
            <td className="px-4 py-4 text-sm text-muted-foreground">{statusLabels[assignment.status]}</td>
            <td className="px-4 py-4">
              <div className="flex gap-2 flex-wrap justify-end">
                <button className="px-3 py-2 rounded border text-sm" onClick={() => editAssignment(assignment)}>{isEs ? "Editar" : "Edit"}</button>
                <button className="px-3 py-2 rounded border text-sm" onClick={() => setViewing(assignment)}>{isEs ? "Detalle" : "Detail"}</button>
              </div>
            </td>
          </tr>
        ))}
      </PaginaListaGen>

      <GenericModal open={formOpen} onOpenChange={(open) => { if (!open) resetForm(); else setFormOpen(true); }} title={editing ? ui.editTitle : ui.createTitle} maxWidth="sm:max-w-3xl">
        <div className="max-h-[75vh] overflow-y-auto space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-medium">{editing ? ui.editTitle : ui.createTitle}</h2>
            {editing ? <button className="text-sm underline" onClick={resetForm}>{ui.cancelEdit}</button> : null}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <select className="border rounded px-3 py-2" value={form.shipment} onChange={(event) => setForm((prev) => ({ ...prev, shipment: event.target.value }))}>
              <option value="">{ui.shipmentField}</option>
              {shipments.map((shipment) => (
                <option key={shipment.id} value={shipment.id}>{shipment.shipment_number}</option>
              ))}
            </select>
            <select className="border rounded px-3 py-2" value={form.container} onChange={(event) => setForm((prev) => ({ ...prev, container: event.target.value }))}>
              <option value="">{ui.containerField}</option>
              {containers.map((container) => (
                <option key={container.id} value={container.id}>{container.container_number} · {container.container_type}</option>
              ))}
            </select>
            <select className="border rounded px-3 py-2" value={form.role} onChange={(event) => setForm((prev) => ({ ...prev, role: event.target.value as ShipmentContainer["role"] }))}>
              {Object.entries(roleLabels).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
            <select className="border rounded px-3 py-2" value={form.status} onChange={(event) => setForm((prev) => ({ ...prev, status: event.target.value as ShipmentContainer["status"] }))}>
              {Object.entries(statusLabels).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
            <input className="border rounded px-3 py-2" type="number" step="0.001" min="0" placeholder={ui.grossWeight} value={form.gross_weight} onChange={(event) => setForm((prev) => ({ ...prev, gross_weight: event.target.value }))} />
            <input className="border rounded px-3 py-2" placeholder={ui.sealNumber} value={form.seal_number} onChange={(event) => setForm((prev) => ({ ...prev, seal_number: event.target.value }))} />
            <input className="border rounded px-3 py-2" type="number" min="0" placeholder={ui.packageCountField} value={form.package_count} onChange={(event) => setForm((prev) => ({ ...prev, package_count: event.target.value }))} />
          </div>
          <textarea className="border rounded px-3 py-2 w-full" placeholder={ui.notes} value={form.notes} onChange={(event) => setForm((prev) => ({ ...prev, notes: event.target.value }))} />
          <button className="px-4 py-2 rounded bg-primary text-primary-foreground disabled:opacity-50" onClick={() => void saveAssignment()} disabled={loading}>
            {editing ? ui.saveChanges : ui.createTitle}
          </button>
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
        </div>
      </GenericModal>

      <GenericModal open={!!viewing} onOpenChange={(open) => !open && setViewing(null)} title={ui.viewAssignment} maxWidth="sm:max-w-2xl">
        {viewing ? (
          <div className="max-h-[70vh] space-y-4 overflow-y-auto">
            <div className="rounded-lg border bg-card p-4">
              <h2 className="text-lg font-semibold">{viewing.shipment_number || ui.shipment}</h2>
              <p className="text-sm text-muted-foreground">{viewing.container_number || ui.container} · {statusLabels[viewing.status]}</p>
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <div className="font-medium text-muted-foreground">{ui.role}</div>
                <div>{roleLabels[viewing.role]}</div>
              </div>
              <div>
                <div className="font-medium text-muted-foreground">{ui.status}</div>
                <div>{statusLabels[viewing.status]}</div>
              </div>
              <div>
                <div className="font-medium text-muted-foreground">{ui.packageCount}</div>
                <div>{viewing.package_count ?? 0}</div>
              </div>
              <div>
                <div className="font-medium text-muted-foreground">{ui.sealNumber}</div>
                <div>{viewing.seal_number || "—"}</div>
              </div>
              <div>
                <div className="font-medium text-muted-foreground">{ui.grossWeight}</div>
                <div>{viewing.gross_weight || "—"}</div>
              </div>
            </div>
            {viewing.notes && (
              <div>
                <div className="font-medium text-muted-foreground">{ui.notes}</div>
                <div className="text-sm whitespace-pre-wrap">{viewing.notes}</div>
              </div>
            )}
          </div>
        ) : null}
      </GenericModal>
    </>
  );
}
