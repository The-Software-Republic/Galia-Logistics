import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "@/lib/api";
import type { Container } from "@/lib/types";
import { useI18n } from "@/i18n";
import { useCatalog } from "@/i18n/hooks";

export default function ContainerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { locale } = useI18n();
  const [container, setContainer] = useState<Container | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const statusLabels: Record<Container["status"], string> = isEs
    ? {
        planned: "Planificado",
        empty_released: "Vacío liberado",
        loaded: "Cargado",
        gated_in: "Entrada registrada",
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

  async function load() {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const containerRes = await api.get<Container>(`/containers/${id}/`);
      setContainer(containerRes.data);
    } catch (e: any) {
      setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error loading container");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, [id]);

  if (loading && !container) {
    return <div className="p-6 text-sm text-muted-foreground">{"Cargando contenedor..."}</div>;
  }

  if (error) {
    return (
      <div className="p-6 space-y-3">
        <Link className="text-sm underline" to="/containers">{isEs ? "Volver a contenedores" : "Back to containers"}</Link>
        <div className="text-sm text-red-600">{error}</div>
      </div>
    );
  }

  if (!container) {
    return (
      <div className="p-6 space-y-3">
        <Link className="text-sm underline" to="/containers">{isEs ? "Volver a contenedores" : "Back to containers"}</Link>
        <div className="text-sm text-muted-foreground">{isEs ? "Contenedor no encontrado." : "Container not found."}</div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <Link className="text-sm underline" to="/containers">{isEs ? "Volver a contenedores" : "Back to containers"}</Link>
          <h1 className="mt-2 text-2xl font-semibold">{container.container_number}</h1>
          <p className="text-sm text-muted-foreground">{container.container_type} · {isEs ? "Sello" : "Seal"} {container.seal_number || (isEs ? "pendiente" : "pending")}</p>
        </div>
        <div className="rounded-lg border bg-background p-4 min-w-56">
          <div className="text-sm text-muted-foreground">{isEs ? "Estado" : "Status"}</div>
          <div className="text-2xl font-semibold">{statusLabels[container.status]}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="rounded-lg border bg-background p-4">
          <div className="text-sm text-muted-foreground">{isEs ? "Tipo ISO" : "ISO type"}</div>
          <div className="text-lg font-medium">{container.container_type}</div>
        </div>
        <div className="rounded-lg border bg-background p-4">
          <div className="text-sm text-muted-foreground">{isEs ? "Sello" : "Seal"}</div>
          <div className="text-lg font-medium">{container.seal_number || (isEs ? "Pendiente" : "Pending")}</div>
        </div>
        <div className="rounded-lg border bg-background p-4">
          <div className="text-sm text-muted-foreground">{isEs ? "Expedición" : "Shipment"}</div>
          <div className="text-lg font-medium">
            {container.shipment ? (
              <Link className="underline" to={`/shipments/${container.shipment}`}>{container.shipment_number || (isEs ? "Expedición vinculada" : "Linked shipment")}</Link>
            ) : (
              "Sin shipment vinculado"
            )}
          </div>
        </div>
      </div>

      <div className="rounded-lg border bg-background p-4 space-y-3">
        <h2 className="font-medium">{isEs ? "Datos operativos" : "Operational data"}</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
          <div>
            <div className="text-muted-foreground">{isEs ? "Número de contenedor" : "Container number"}</div>
            <div>{container.container_number}</div>
          </div>
          <div>
            <div className="text-muted-foreground">{isEs ? "Creado" : "Created"}</div>
            <div>{container.created_at}</div>
          </div>
          <div>
            <div className="text-muted-foreground">{isEs ? "Actualizado" : "Updated"}</div>
            <div>{container.updated_at}</div>
          </div>
        </div>
      </div>

      {container.notes ? (
        <div className="rounded-lg border bg-background p-4">
          <h2 className="font-medium">{isEs ? "Notas" : "Notes"}</h2>
          <p className="mt-3 text-sm whitespace-pre-wrap">{container.notes}</p>
        </div>
      ) : null}
    </div>
  );
}
