import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api from "@/lib/api";
import { PaginaListaGen } from "@/components/PaginaListaGen";
import { GenericModal } from "@/components/modals/GenericModal";
import { useI18n } from "@/i18n";
import { useCatalog } from "@/i18n/hooks";
import type { Container, PaginatedResponse, Shipment } from "@/lib/types";
import { getBadgeClass } from "@/lib/badge-utils";
import { Plus, Box } from "lucide-react";

type ContainerForm = {
  container_number: string;
  container_type: string;
  seal_number: string;
  shipment: string;
  status: Container["status"];
  notes: string;
};

const emptyForm: ContainerForm = {
  container_number: "",
  container_type: "",
  seal_number: "",
  shipment: "",
  status: "planned",
  notes: "",
};

function unwrap<T>(data: PaginatedResponse<T> | T[]): T[] {
  return Array.isArray(data) ? data : data.results;
}

function containerPayload(form: ContainerForm) {
  return {
    container_number: form.container_number.trim(),
    container_type: form.container_type.trim(),
    seal_number: form.seal_number.trim(),
    shipment: form.shipment || null,
    status: form.status,
    notes: form.notes.trim(),
  };
}

const actionLinkClass = "rounded-md border px-3 py-2 text-sm hover:bg-muted";

function statusLabel(status: Container["status"], isEs: boolean) {
  const labels: Record<Container["status"], string> = isEs
    ? {
        planned: "Planificado",
        empty_released: "Vacío liberado",
        loaded: "Cargado",
        gated_in: "Gate in",
        on_board: "A bordo",
        discharged: "Descargado",
        delivered: "Entregado",
        returned: "Devuelto",
        cancelled: "Cancelado",
      }
    : {
        planned: "Planned",
        empty_released: "Empty released",
        loaded: "Loaded",
        gated_in: "Gated in",
        on_board: "On board",
        discharged: "Discharged",
        delivered: "Delivered",
        returned: "Returned",
        cancelled: "Cancelled",
      };
  return labels[status];
}

function renderStatusBadge(status: Container["status"], isEs: boolean) {
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${getBadgeClass(status, "status")}`}>
      {statusLabel(status, isEs)}
    </span>
  );
}

export default function ContainersPage() {
  const { locale } = useI18n();
  const ui = {
    title: "Containers",
    description: isEs ? "Asignación de contenedores y seguimiento de precintos para shipments." : "Container assignment and seal tracking for shipments.",
    containers: isEs ? "Contenedores" : "Containers",
    linkedShipments: isEs ? "Shipments vinculados" : "Linked shipments",
    loadedOrOnboard: isEs ? "Cargados o a bordo" : "Loaded or onboard",
    visible: isEs ? "Visibles" : "Visible",
    newContainer: isEs ? "Nuevo contenedor" : "New container",
    directory: isEs ? "Directorio de containers" : "Container directory",
    directoryDesc: isEs ? "Listado de containers con enlaces a shipments y acciones rápidas." : "Container list with shipment links and quick actions.",
    container: "Container",
    type: isEs ? "Tipo" : "Type",
    seal: isEs ? "Sello" : "Seal",
    status: isEs ? "Estado" : "Status",
    viewFile: isEs ? "Ver expediente" : "View file",
    viewShipment: isEs ? "Ver shipment" : "View shipment",
    viewTimeline: isEs ? "Ver timeline" : "View timeline",
    assignment: isEs ? "Asignación" : "Assignment",
    viewBl: isEs ? "Ver BL" : "View",
    edit: catalog.actions.edit,
    detail: isEs ? "Detalle" : "Detail",
    createTitle: isEs ? "Crear container" : "Create container",
    editTitle: isEs ? "Editar container" : "Edit container",
    cancelEdit: isEs ? "Cancelar edición" : "Cancel edit",
    containerNumber: isEs ? "Número de container *" : "Container number *",
    isoType: isEs ? "Tipo ISO *" : "ISO type *",
    sealNumber: isEs ? "Número de sello" : "Seal number",
    shipmentOptional: isEs ? "Shipment opcional" : "Shipment optional",
    notes: isEs ? "Notas del contenedor" : "Container notes",
    saveChanges: catalog.actions.save,
    createContainer: isEs ? "Crear container" : "Create container",
    viewContainer: isEs ? "Ver container" : "View container",
    noShipmentLinked: "Sin shipment vinculado",
    pending: isEs ? "pendiente" : "pending",
  };
  const [containers, setContainers] = useState<Container[]>([]);
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Container | null>(null);
  const [viewing, setViewing] = useState<Container | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<ContainerForm>(emptyForm);

  const linkedCount = useMemo(
    () => containers.filter((container) => container.shipment).length,
    [containers]
  );

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const params = search.trim() ? { search: search.trim(), page_size: 10000 } : { page_size: 10000 };
      const [containersRes, shipmentsRes] = await Promise.all([
        api.get<PaginatedResponse<Container> | Container[]>("/containers/", { params }).catch(() => ({ data: [] as any })),        api.get<PaginatedResponse<Shipment> | Shipment[]>("/shipments/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] as any })),      ]);
      setContainers(unwrap(containersRes.data));
      setShipments(unwrap(shipmentsRes.data));
    } catch (e: any) {
      setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error loading containers");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  function editContainer(container: Container) {
    setViewing(null);
    setFormOpen(true);
    setEditing(container);
    setForm({
      container_number: container.container_number ?? "",
      container_type: container.container_type ?? "",
      seal_number: container.seal_number ?? "",
      shipment: container.shipment ?? "",
      status: container.status ?? "planned",
      notes: container.notes ?? "",
    });
  }

  function resetForm() {
    setEditing(null);
    setForm(emptyForm);
    setFormOpen(false);
  }

  async function saveContainer() {
    setError(null);
    if (!form.container_number.trim() || !form.container_type.trim()) {
      setError("Container number and type are required");
      return;
    }
    try {
      if (editing) {
        await api.patch(`/containers/${editing.id}/`, containerPayload(form));
      } else {
        await api.post("/containers/", containerPayload(form));
      }
      resetForm();
      await load();
    } catch (e: any) {
      setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error saving container");
    }
  }

  return (
    <>
      <PaginaListaGen
        eyebrow="Operations"
        title={ui.title}
        icon={<Box />}
        description={ui.description}
        stats={[
          { label: ui.containers, value: containers.length },
          { label: ui.linkedShipments, value: linkedCount },
          { label: ui.loadedOrOnboard, value: containers.filter((container) => ["loaded", "on_board"].includes(container.status)).length },
          { label: ui.visible, value: containers.length },
        ]}
        actions={[{ label: ui.newContainer, onClick: () => { resetForm(); setFormOpen(true); }, icon: <Plus className="h-4 w-4" /> }]}
        searchValue={search}
        onSearchChange={setSearch}
        pageSize={15}
        onPageSizeChange={() => {}}
        onReset={() => setSearch("")}
        tableTitle={ui.directory}
        tableDescription={ui.directoryDesc}
        totalCount={containers.length}
        page={1}
        totalPages={1}
        onPrevPage={() => {}}
        onNextPage={() => {}}
        columns={[
          { key: "container_number", label: ui.container, sortable: true },
          { key: "container_type", label: ui.type, sortable: true },
          { key: "seal_number", label: ui.seal, sortable: true },
          { key: "status", label: ui.status, sortable: true },
        ]}
        onRowDoubleClick={(index) => {
          const container = containers[index];
          if (container) setViewing(container);
        }}
        onRowLongPress={(index) => {
          const container = containers[index];
          if (container) editContainer(container);
        }}
      >
        {containers.map((container) => (
          <tr key={container.id} className="border-b last:border-0">
            <td className="px-4 py-4">
              <div className="font-medium">{container.container_number}</div>
              <div className="text-xs text-muted-foreground">{container.shipment_number || ui.noShipmentLinked}</div>
            </td>
            <td className="px-4 py-4 text-sm text-muted-foreground">{container.container_type}</td>
            <td className="px-4 py-4 text-sm text-muted-foreground">{container.seal_number || ui.pending}</td>
            <td className="px-4 py-4 text-sm">{renderStatusBadge(container.status, isEs)}</td>
            <td className="px-4 py-4">
              <div className="flex gap-2 flex-wrap justify-end">
                <Link className={actionLinkClass} to={`/containers/${container.id}`}>{ui.viewFile}</Link>
                {container.shipment ? <Link className={actionLinkClass} to={`/shipments/${container.shipment}`}>{ui.viewShipment}</Link> : null}
                {container.shipment ? <Link className={actionLinkClass} to={`/shipments/${container.shipment}/timeline`}>{ui.viewTimeline}</Link> : null}
                <Link className={actionLinkClass} to={`/shipment-containers?search=${encodeURIComponent(container.container_number)}`}>{ui.assignment}</Link>
                <Link className={actionLinkClass} to={`/bills-of-lading?search=${encodeURIComponent(container.container_number)}`}>{ui.viewBl}</Link>
                <button className="px-3 py-2 rounded border text-sm" onClick={() => editContainer(container)}>{ui.edit}</button>
                <button className="px-3 py-2 rounded border text-sm" onClick={() => setViewing(container)}>{ui.detail}</button>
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
          <input className="border rounded px-3 py-2" placeholder={ui.containerNumber} value={form.container_number} onChange={(event) => setForm((prev) => ({ ...prev, container_number: event.target.value }))} />
          <input className="border rounded px-3 py-2" placeholder={ui.isoType} value={form.container_type} onChange={(event) => setForm((prev) => ({ ...prev, container_type: event.target.value }))} />
          <input className="border rounded px-3 py-2" placeholder={ui.sealNumber} value={form.seal_number} onChange={(event) => setForm((prev) => ({ ...prev, seal_number: event.target.value }))} />
          <select className="border rounded px-3 py-2" value={form.shipment} onChange={(event) => setForm((prev) => ({ ...prev, shipment: event.target.value }))}>
            <option value="">{ui.shipmentOptional}</option>
            {shipments.map((shipment) => (
              <option key={shipment.id} value={shipment.id}>{shipment.shipment_number}</option>
            ))}
          </select>
          <select className="border rounded px-3 py-2" value={form.status} onChange={(event) => setForm((prev) => ({ ...prev, status: event.target.value as Container["status"] }))}>
            {Object.entries(statusLabelMap(isEs)).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </div>
        <textarea className="border rounded px-3 py-2 w-full" placeholder={ui.notes} value={form.notes} onChange={(event) => setForm((prev) => ({ ...prev, notes: event.target.value }))} />
        <button className="px-4 py-2 rounded bg-primary text-primary-foreground disabled:opacity-50" onClick={() => void saveContainer()} disabled={loading}>
          {editing ? (catalog.actions.save) : ui.createContainer}
        </button>
        </div>
      </GenericModal>

      <GenericModal open={!!viewing} onOpenChange={(open) => !open && setViewing(null)} title={ui.viewContainer} maxWidth="sm:max-w-2xl">
        {viewing ? (
          <div className="max-h-[70vh] space-y-4 overflow-y-auto">
            <div className="rounded-lg border bg-card p-4">
              <h2 className="text-lg font-semibold">{viewing.container_number}</h2>
              <p className="text-sm text-muted-foreground">{viewing.container_type} · Seal {viewing.seal_number || ui.pending} · {statusLabel(viewing.status, isEs)}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link className={actionLinkClass} to={`/containers/${viewing.id}`}>{ui.viewFile}</Link>
              {viewing.shipment ? <Link className={actionLinkClass} to={`/shipments/${viewing.shipment}`}>{ui.viewShipment}</Link> : null}
              {viewing.shipment ? <Link className={actionLinkClass} to={`/shipments/${viewing.shipment}/timeline`}>{ui.viewTimeline}</Link> : null}
              <Link className={actionLinkClass} to={`/shipment-containers?search=${encodeURIComponent(viewing.container_number)}`}>{ui.assignment}</Link>
              <Link className={actionLinkClass} to={`/bills-of-lading?search=${encodeURIComponent(viewing.container_number)}`}>{ui.viewBl}</Link>
            </div>
          </div>
        ) : null}
      </GenericModal>
    </>
  );
}

function statusLabelMap(isEs: boolean): Record<Container["status"], string> {
  return isEs
    ? {
        planned: "Planificado",
        empty_released: "Vacío liberado",
        loaded: "Cargado",
        gated_in: "Gate in",
        on_board: "A bordo",
        discharged: "Descargado",
        delivered: "Entregado",
        returned: "Devuelto",
        cancelled: "Cancelado",
      }
    : {
        planned: "Planned",
        empty_released: "Empty released",
        loaded: "Loaded",
        gated_in: "Gated in",
        on_board: "On board",
        discharged: "Discharged",
        delivered: "Delivered",
        returned: "Returned",
        cancelled: "Cancelled",
      };
}
