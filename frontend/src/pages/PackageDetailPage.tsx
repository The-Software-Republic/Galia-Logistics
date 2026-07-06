import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "@/lib/api";
import type { Package } from "@/lib/types";
import { useI18n } from "@/i18n/I18nProvider";
import { useCatalog } from "@/i18n/hooks";

export default function PackageDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { locale } = useI18n();
  const [packageItem, setPackageItem] = useState<Package | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ui = {
    loading: isEs ? "Cargando paquete..." : "Cargando package...",
    back: isEs ? "Volver a paquetes" : "Volver a packages",
    notFound: isEs ? "Paquete no encontrado." : "Package not found.",
    cargo: "Cargo",
    linkedCargo: isEs ? "Cargo vinculado" : "Linked cargo",
    quantity: isEs ? "Cantidad" : "Quantity",
    weight: isEs ? "Peso" : "Weight",
    volume: isEs ? "Volumen" : "Volume",
    updated: isEs ? "Actualizado" : "Updated",
    dimensions: isEs ? "Dimensiones" : "Dimensions",
    length: isEs ? "Largo" : "Length",
    width: isEs ? "Ancho" : "Width",
    height: isEs ? "Alto" : "Height",
    notRecorded: isEs ? "No registrado" : "Not recorded",
    notes: isEs ? "Notas" : "Notes",
    packageItem: isEs ? "Paquete" : "Package",
    noMarks: isEs ? "No se han registrado marcas y números" : "No marks and numbers recorded",
  };

  async function load() {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const packageRes = await api.get<Package>(`/packages/${id}/`);
      setPackageItem(packageRes.data);
    } catch (e: any) {
      setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error loading package");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, [id]);

  if (loading && !packageItem) {
    return <div className="p-6 text-sm text-muted-foreground">{ui.loading}</div>;
  }

  if (error) {
    return (
      <div className="p-6 space-y-3">
        <Link className="text-sm underline" to="/packages">{ui.back}</Link>
        <div className="text-sm text-red-600">{error}</div>
      </div>
    );
  }

  if (!packageItem) {
    return (
      <div className="p-6 space-y-3">
        <Link className="text-sm underline" to="/packages">{ui.back}</Link>
        <div className="text-sm text-muted-foreground">{ui.notFound}</div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <Link className="text-sm underline" to="/packages">{ui.back}</Link>
          <h1 className="mt-2 text-2xl font-semibold">{packageItem.package_type || ui.packageItem}</h1>
          <p className="text-sm text-muted-foreground">{packageItem.marks_and_numbers || ui.noMarks}</p>
        </div>
        <div className="rounded-lg border bg-background p-4 min-w-56">
          <div className="text-sm text-muted-foreground">{ui.cargo}</div>
          <div className="text-2xl font-semibold">
            <Link className="underline" to={`/cargo/${packageItem.cargo}`}>
              {packageItem.cargo_commodity || packageItem.cargo_description || ui.linkedCargo}
            </Link>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="rounded-lg border bg-background p-4">
          <div className="text-sm text-muted-foreground">{ui.quantity}</div>
          <div className="text-lg font-medium">{packageItem.quantity}</div>
        </div>
        <div className="rounded-lg border bg-background p-4">
          <div className="text-sm text-muted-foreground">{ui.weight}</div>
          <div className="text-lg font-medium">{packageItem.weight} kg</div>
        </div>
        <div className="rounded-lg border bg-background p-4">
          <div className="text-sm text-muted-foreground">{ui.volume}</div>
          <div className="text-lg font-medium">{packageItem.volume} CBM</div>
        </div>
        <div className="rounded-lg border bg-background p-4">
          <div className="text-sm text-muted-foreground">{ui.updated}</div>
          <div className="text-lg font-medium">{packageItem.updated_at}</div>
        </div>
      </div>

      <div className="rounded-lg border bg-background p-4 space-y-3">
        <h2 className="font-medium">{ui.dimensions}</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
          <div>
            <div className="text-muted-foreground">{ui.length}</div>
            <div>{packageItem.length || ui.notRecorded}</div>
          </div>
          <div>
            <div className="text-muted-foreground">{ui.width}</div>
            <div>{packageItem.width || ui.notRecorded}</div>
          </div>
          <div>
            <div className="text-muted-foreground">{ui.height}</div>
            <div>{packageItem.height || ui.notRecorded}</div>
          </div>
        </div>
      </div>

      {packageItem.notes ? (
        <div className="rounded-lg border bg-background p-4">
          <h2 className="font-medium">{ui.notes}</h2>
          <p className="mt-3 text-sm whitespace-pre-wrap">{packageItem.notes}</p>
        </div>
      ) : null}
    </div>
  );
}
