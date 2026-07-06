import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "@/lib/api";
import type { ShipmentContainer } from "@/lib/types";
import { useI18n } from "@/i18n";
import { useCatalog } from "@/i18n/hooks";

export default function ShipmentContainerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { locale } = useI18n();
  const ui = {
    back: isEs ? "Volver a contenedores" : "Back to shipment containers",
    shipment: isEs ? "Expedición" : "Shipment",
    container: isEs ? "Contenedor" : "Container",
    role: isEs ? "Rol" : "Role",
    packages: isEs ? "Bultos" : "Packages",
    status: isEs ? "Estado" : "Status",
    loadBasics: isEs ? "Datos básicos de carga" : "Load basics",
    grossWeight: isEs ? "Peso bruto" : "Gross weight",
    sealNumber: isEs ? "Número de precinto" : "Seal number",
    containerType: isEs ? "Tipo de contenedor" : "Container type",
    created: isEs ? "Creado" : "Created",
    updated: isEs ? "Actualizado" : "Updated",
    notes: isEs ? "Notas" : "Notes",
    pending: isEs ? "Pendiente" : "Pending",
    linkedShipment: isEs ? "Expedición enlazada" : "Linked shipment",
    linkedContainer: isEs ? "Contenedor enlazado" : "Linked container",
    loading: isEs ? "Cargando asignación de contenedor..." : "Loading shipment container assignment...",
    notFound: isEs ? "Asignación de contenedor no encontrada." : "Shipment container not found.",
    errorLoading: isEs ? "Error al cargar la asignación de contenedor" : "Error loading shipment container assignment",
    noIsoType: isEs ? "Sin tipo ISO" : "No ISO type",
    pendingSeal: isEs ? "pendiente" : "pending",
  };
  const roleLabels: Record<ShipmentContainer["role"], string> = {
    main: isEs ? "Principal" : "Main",
    transshipment: isEs ? "Transbordo" : "Transshipment",
    empty_positioning: isEs ? "Reposicionamiento vacío" : "Empty positioning",
  };
  const statusLabels: Record<ShipmentContainer["status"], string> = {
    planned: isEs ? "Planificado" : "Planned",
    assigned: isEs ? "Asignado" : "Assigned",
    loaded: isEs ? "Cargado" : "Loaded",
    gated_in: isEs ? "Entrada en terminal" : "Gated in",
    on_board: isEs ? "A bordo" : "On board",
    discharged: isEs ? "Descargado" : "Discharged",
    delivered: isEs ? "Entregado" : "Delivered",
    cancelled: isEs ? "Cancelado" : "Cancelled",
  };
  const [assignment, setAssignment] = useState<ShipmentContainer | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const assignmentRes = await api.get<ShipmentContainer>(`/shipment-containers/${id}/`);
      setAssignment(assignmentRes.data);
    } catch (e: any) {
      setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? ui.errorLoading);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, [id]);

  if (loading && !assignment) {
    return <div className="p-6 text-sm text-muted-foreground">{ui.loading}</div>;
  }

  if (error) {
    return (
      <div className="p-6 space-y-3">
        <Link className="text-sm underline" to="/shipment-containers">{ui.back}</Link>
        <div className="text-sm text-red-600">{error}</div>
      </div>
    );
  }

  if (!assignment) {
    return (
      <div className="p-6 space-y-3">
        <Link className="text-sm underline" to="/shipment-containers">{ui.back}</Link>
        <div className="text-sm text-muted-foreground">{ui.notFound}</div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <Link className="text-sm underline" to="/shipment-containers">{ui.back}</Link>
          <h1 className="mt-2 text-2xl font-semibold">{assignment.shipment_number || "Shipment"} · {assignment.container_number || "Container"}</h1>
          <p className="text-sm text-muted-foreground">{assignment.container_type || ui.noIsoType} · Seal {assignment.seal_number || ui.pendingSeal}</p>
        </div>
        <div className="rounded-lg border bg-background p-4 min-w-56">
          <div className="text-sm text-muted-foreground">{ui.status}</div>
          <div className="text-2xl font-semibold">{statusLabels[assignment.status]}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="rounded-lg border bg-background p-4">
          <div className="text-sm text-muted-foreground">{ui.shipment}</div>
          <div className="text-lg font-medium">
            <Link className="underline" to={`/shipments/${assignment.shipment}`}>{assignment.shipment_number || ui.linkedShipment}</Link>
          </div>
        </div>
        <div className="rounded-lg border bg-background p-4">
          <div className="text-sm text-muted-foreground">{ui.container}</div>
          <div className="text-lg font-medium">
            <Link className="underline" to={`/containers/${assignment.container}`}>{assignment.container_number || ui.linkedContainer}</Link>
          </div>
        </div>
        <div className="rounded-lg border bg-background p-4">
          <div className="text-sm text-muted-foreground">{ui.role}</div>
          <div className="text-lg font-medium">{roleLabels[assignment.role]}</div>
        </div>
        <div className="rounded-lg border bg-background p-4">
          <div className="text-sm text-muted-foreground">{ui.packages}</div>
          <div className="text-lg font-medium">{assignment.package_count ?? ui.pending}</div>
        </div>
      </div>

      <div className="rounded-lg border bg-background p-4 space-y-3">
        <h2 className="font-medium">{ui.loadBasics}</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
          <div>
            <div className="text-muted-foreground">{ui.grossWeight}</div>
            <div>{assignment.gross_weight || ui.pending}</div>
          </div>
          <div>
            <div className="text-muted-foreground">{ui.sealNumber}</div>
            <div>{assignment.seal_number || ui.pending}</div>
          </div>
          <div>
            <div className="text-muted-foreground">{ui.containerType}</div>
            <div>{assignment.container_type || ui.pending}</div>
          </div>
          <div>
            <div className="text-muted-foreground">{ui.created}</div>
            <div>{assignment.created_at}</div>
          </div>
          <div>
            <div className="text-muted-foreground">{ui.updated}</div>
            <div>{assignment.updated_at}</div>
          </div>
        </div>
      </div>

      {assignment.notes ? (
        <div className="rounded-lg border bg-background p-4">
          <h2 className="font-medium">{ui.notes}</h2>
          <p className="mt-3 text-sm whitespace-pre-wrap">{assignment.notes}</p>
        </div>
      ) : null}
    </div>
  );
}
