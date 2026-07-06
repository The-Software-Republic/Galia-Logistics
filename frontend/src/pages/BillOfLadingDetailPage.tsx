import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "@/lib/api";
import type { BillOfLading } from "@/lib/types";
import { useI18n } from "@/i18n/I18nProvider";
import { useCatalog } from "@/i18n/hooks";

export default function BillOfLadingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { locale } = useI18n();
  const typeLabels: Record<BillOfLading["bl_type"], string> = isEs
    ? { HBL: "House B/L", MBL: "Master B/L", SWB: "Sea Waybill" }
    : { HBL: "House B/L", MBL: "Master B/L", SWB: "Sea Waybill" };
  const releaseLabels: Record<BillOfLading["release_status"], string> = isEs
    ? {
        draft: "Borrador",
        original_pending: "Original pendiente",
        original_released: "Original liberado",
        surrendered: "Entregado",
        telex_released: "Liberado por telex",
        sea_waybill: "Sea waybill",
        cancelled: "Cancelado",
      }
    : {
        draft: "Draft",
        original_pending: "Original pending",
        original_released: "Original released",
        surrendered: "Surrendered",
        telex_released: "Telex released",
        sea_waybill: "Sea waybill",
        cancelled: "Cancelled",
      };
  const [bill, setBill] = useState<BillOfLading | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ui = {
    loading: isEs ? "Cargando..." : "Loading...",
    back: isEs ? "Volver a conocimientos de embarque" : "Back to bills of lading",
    notFound: isEs ? "BL no encontrado." : "Bill of lading not found.",
    releaseStatus: isEs ? "Estado de liberación" : "Release status",
    shipment: isEs ? "Expedición" : "Shipment",
    noShipment: "Sin shipment vinculado",
    containers: isEs ? "Contenedores" : "Containers",
    noContainers: isEs ? "Sin contenedores vinculados" : "No containers linked",
    documentType: isEs ? "Tipo de documento" : "Document type",
    parties: "Parties",
    customer: isEs ? "Cliente" : "Customer",
    shipper: "Shipper",
    consignee: "Consignee",
    notifyParty: "Notify party",
    notLinked: isEs ? "No vinculado" : "Not linked",
    documentData: isEs ? "Datos del documento" : "Document data",
    blNumber: isEs ? "Número BL" : "BL number",
    created: isEs ? "Creado" : "Created",
    updated: isEs ? "Actualizado" : "Updated",
    notes: isEs ? "Notas" : "Notes",
    issuePending: isEs ? "Fecha de emisión pendiente" : "Issue date pending",
  };

  async function load() {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const billRes = await api.get<BillOfLading>(`/bills-of-lading/${id}/`);
      setBill(billRes.data);
    } catch (e: any) {
      setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error loading bill of lading");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, [id]);

  if (loading && !bill) {
    return <div className="p-6 text-sm text-muted-foreground">{ui.loading}</div>;
  }

  if (error) {
    return (
      <div className="p-6 space-y-3">
        <Link className="text-sm underline" to="/bills-of-lading">{ui.back}</Link>
        <div className="text-sm text-red-600">{error}</div>
      </div>
    );
  }

  if (!bill) {
    return (
      <div className="p-6 space-y-3">
        <Link className="text-sm underline" to="/bills-of-lading">{ui.back}</Link>
        <div className="text-sm text-muted-foreground">{ui.notFound}</div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <Link className="text-sm underline" to="/bills-of-lading">{ui.back}</Link>
          <h1 className="mt-2 text-2xl font-semibold">{bill.bl_number}</h1>
          <p className="text-sm text-muted-foreground">{typeLabels[bill.bl_type]} · {bill.issue_date || ui.issuePending}</p>
        </div>
        <div className="rounded-lg border bg-background p-4 min-w-56">
          <div className="text-sm text-muted-foreground">{ui.releaseStatus}</div>
          <div className="text-2xl font-semibold">{releaseLabels[bill.release_status]}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="rounded-lg border bg-background p-4">
          <div className="text-sm text-muted-foreground">{ui.shipment}</div>
          <div className="text-lg font-medium">
            {bill.shipment ? (
              <Link className="underline" to={`/shipments/${bill.shipment}`}>{bill.shipment_number || "Linked shipment"}</Link>
            ) : (
              ui.noShipment
            )}
          </div>
        </div>
        <div className="rounded-lg border bg-background p-4">
          <div className="text-sm text-muted-foreground">{ui.containers}</div>
          <div className="text-lg font-medium">{bill.container_numbers?.join(", ") || ui.noContainers}</div>
        </div>
        <div className="rounded-lg border bg-background p-4">
          <div className="text-sm text-muted-foreground">{ui.documentType}</div>
          <div className="text-lg font-medium">{typeLabels[bill.bl_type]}</div>
        </div>
      </div>

      <div className="rounded-lg border bg-background p-4 space-y-3">
        <h2 className="font-medium">{ui.parties}</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-sm">
          <div>
            <div className="text-muted-foreground">{ui.customer}</div>
            <div>{bill.customer_party_name || ui.notLinked}</div>
          </div>
          <div>
            <div className="text-muted-foreground">{ui.shipper}</div>
            <div>{bill.shipper_party_name || ui.notLinked}</div>
          </div>
          <div>
            <div className="text-muted-foreground">{ui.consignee}</div>
            <div>{bill.consignee_party_name || ui.notLinked}</div>
          </div>
          <div>
            <div className="text-muted-foreground">{ui.notifyParty}</div>
            <div>{bill.notify_party_name || ui.notLinked}</div>
          </div>
        </div>
      </div>

      <div className="rounded-lg border bg-background p-4 space-y-3">
        <h2 className="font-medium">{ui.documentData}</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
          <div>
            <div className="text-muted-foreground">{ui.blNumber}</div>
            <div>{bill.bl_number}</div>
          </div>
          <div>
            <div className="text-muted-foreground">{ui.created}</div>
            <div>{bill.created_at}</div>
          </div>
          <div>
            <div className="text-muted-foreground">{ui.updated}</div>
            <div>{bill.updated_at}</div>
          </div>
        </div>
      </div>

      {bill.notes ? (
        <div className="rounded-lg border bg-background p-4">
          <h2 className="font-medium">{ui.notes}</h2>
          <p className="mt-3 text-sm whitespace-pre-wrap">{bill.notes}</p>
        </div>
      ) : null}
    </div>
  );
}
