import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "@/lib/api";
import type { Cargo } from "@/lib/types";
import { useI18n } from "@/i18n";
import { useCatalog } from "@/i18n/hooks";

export default function CargoDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { locale } = useI18n();
  const [cargo, setCargo] = useState<Cargo | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ui = {
    loading: isEs ? "Cargondo cargo..." : "Cargando carga...",
    back: "Volver a carga",
    notFound: isEs ? "Cargo no encontrada." : "Cargo not found.",
    shipment: "Shipment",
    linkedShipment: isEs ? "Shipment vinculado" : "Linked shipment",
    packages: "Packages",
    weight: isEs ? "Peso" : "Weight",
    volume: isEs ? "Volumen" : "Volume",
    hsCode: isEs ? "Código HS" : "HS code",
    pending: isEs ? "Pendiente" : "Pending",
    cargoFlags: isEs ? "Flags del cargo" : "Cargo flags",
    dg: isEs ? "Mercancía peligrosa" : "Dangerous goods",
    temperature: isEs ? "Temperatura controlada" : "Temperature controlled",
    yes: isEs ? "Sí" : "Yes",
    no: "No",
    updated: isEs ? "Actualizado" : "Updated",
    notes: isEs ? "Notas" : "Notes",
    cargoItem: isEs ? "Ítem de carga" : "Cargo item",
    emptyNotes: isEs ? "Sin notas" : "No notes",
  };

  async function load() {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const cargoRes = await api.get<Cargo>(`/cargo/${id}/`);
      setCargo(cargoRes.data);
    } catch (e: any) {
      setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error loading cargo");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, [id]);

  if (loading && !cargo) {
    return <div className="p-6 text-sm text-muted-foreground">{ui.loading}</div>;
  }

  if (error) {
    return (
      <div className="p-6 space-y-3">
        <Link className="text-sm underline" to="/cargo">{ui.back}</Link>
        <div className="text-sm text-red-600">{error}</div>
      </div>
    );
  }

  if (!cargo) {
    return (
      <div className="p-6 space-y-3">
        <Link className="text-sm underline" to="/cargo">{ui.back}</Link>
        <div className="text-sm text-muted-foreground">{ui.notFound}</div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <Link className="text-sm underline" to="/cargo">{ui.back}</Link>
          <h1 className="mt-2 text-2xl font-semibold">{cargo.commodity || ui.cargoItem}</h1>
          <p className="text-sm text-muted-foreground">{cargo.description}</p>
        </div>
        <div className="rounded-lg border bg-background p-4 min-w-56">
          <div className="text-sm text-muted-foreground">{ui.shipment}</div>
          <div className="text-2xl font-semibold">
            <Link className="underline" to={`/shipments/${cargo.shipment}`}>{cargo.shipment_number || ui.linkedShipment}</Link>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="rounded-lg border bg-background p-4">
          <div className="text-sm text-muted-foreground">{ui.packages}</div>
          <div className="text-lg font-medium">{cargo.packages}</div>
        </div>
        <div className="rounded-lg border bg-background p-4">
          <div className="text-sm text-muted-foreground">{ui.weight}</div>
          <div className="text-lg font-medium">{cargo.weight} kg</div>
        </div>
        <div className="rounded-lg border bg-background p-4">
          <div className="text-sm text-muted-foreground">{ui.volume}</div>
          <div className="text-lg font-medium">{cargo.volume} CBM</div>
        </div>
        <div className="rounded-lg border bg-background p-4">
          <div className="text-sm text-muted-foreground">{ui.hsCode}</div>
          <div className="text-lg font-medium">{cargo.hs_code || ui.pending}</div>
        </div>
      </div>

      <div className="rounded-lg border bg-background p-4 space-y-3">
        <h2 className="font-medium">{ui.cargoFlags}</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
          <div>
            <div className="text-muted-foreground">{ui.dg}</div>
            <div>{cargo.is_dangerous_goods ? ui.yes : ui.no}</div>
          </div>
          <div>
            <div className="text-muted-foreground">{ui.temperature}</div>
            <div>{cargo.is_temperature_controlled ? ui.yes : ui.no}</div>
          </div>
          <div>
            <div className="text-muted-foreground">{ui.updated}</div>
            <div>{cargo.updated_at}</div>
          </div>
        </div>
      </div>

      {cargo.notes ? (
        <div className="rounded-lg border bg-background p-4">
          <h2 className="font-medium">{ui.notes}</h2>
          <p className="mt-3 text-sm whitespace-pre-wrap">{cargo.notes}</p>
        </div>
      ) : (
        <div className="rounded-lg border bg-background p-4 text-sm text-muted-foreground">{ui.emptyNotes}</div>
      )}
    </div>
  );
}
