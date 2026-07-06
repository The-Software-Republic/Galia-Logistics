import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "@/lib/api";
import type { ShippingInstruction } from "@/lib/types";
import { useI18n } from "@/i18n";
import { useCatalog } from "@/i18n/hooks";

export default function ShippingInstructionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { locale } = useI18n();
  const [instruction, setInstruction] = useState<ShippingInstruction | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ui = {
    loading: isEs ? "Cargando instrucción de embarque..." : "Cargando shipping instruction...",
    back: isEs ? "Volver a instrucciones de embarque" : "Back to shipping instructions",
    notFound: isEs ? "Instrucción de embarque no encontrada." : "Shipping instruction not found.",
    shipment: isEs ? "Expedición" : "Shipment",
    shipmentPending: isEs ? "Envío pendiente" : "Shipment pending",
    linkedShipment: isEs ? "Envío vinculado" : "Linked shipment",
    billOfLading: "Bill of Lading",
    linkedBl: isEs ? "BL vinculado" : "Linked BL",
    noBl: isEs ? "Sin BL vinculado" : "No BL linked",
    instruction: isEs ? "Instrucción" : "Instruction",
    status: isEs ? "Estado" : "Status",
    parties: "Parties",
    shipper: "Shipper",
    consignee: "Consignee",
    notifyParty: "Notify party",
    notLinked: isEs ? "Sin vincular" : "Not linked",
    cargoAndInstructions: isEs ? "Carga e instrucciones" : "Cargo and instructions",
    cargoDescription: isEs ? "Descripción de la carga" : "Cargo description",
    marksAndNumbers: isEs ? "Marcas y números" : "Marks and numbers",
    specialInstructions: isEs ? "Instrucciones especiales" : "Special instructions",
    notProvided: isEs ? "No proporcionado" : "Not provided",
    record: isEs ? "Registro" : "Record",
    created: isEs ? "Creado" : "Created",
    updated: isEs ? "Actualizado" : "Updated",
    notes: isEs ? "Notas" : "Notes",
    select: isEs ? "Seleccionar..." : "Select...",
  };
  const statusLabels: Record<ShippingInstruction["status"], string> = {
    draft: isEs ? "Borrador" : "Draft",
    received: isEs ? "Recibida" : "Received",
    under_review: isEs ? "En revisión" : "Under review",
    submitted: isEs ? "Enviada" : "Submitted",
    accepted: isEs ? "Aceptada" : "Accepted",
    cancelled: isEs ? "Cancelada" : "Cancelled",
  };

  async function load() {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const instructionRes = await api.get<ShippingInstruction>(`/shipping-instructions/${id}/`);
      setInstruction(instructionRes.data);
    } catch (e: any) {
      setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? (isEs ? "Error al cargar la instrucción" : "Error loading shipping instruction"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, [id]);

  if (loading && !instruction) {
    return <div className="p-6 text-sm text-muted-foreground">{ui.loading}</div>;
  }

  if (error) {
    return (
      <div className="p-6 space-y-3">
        <Link className="text-sm underline" to="/shipping-instructions">{ui.back}</Link>
        <div className="text-sm text-red-600">{error}</div>
      </div>
    );
  }

  if (!instruction) {
    return (
      <div className="p-6 space-y-3">
        <Link className="text-sm underline" to="/shipping-instructions">{ui.back}</Link>
        <div className="text-sm text-muted-foreground">{ui.notFound}</div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <Link className="text-sm underline" to="/shipping-instructions">{ui.back}</Link>
          <h1 className="mt-2 text-2xl font-semibold">{instruction.instruction_number}</h1>
          <p className="text-sm text-muted-foreground">
            {instruction.shipment_number || ui.shipmentPending} · {instruction.bl_number || ui.noBl}
          </p>
        </div>
        <div className="rounded-lg border bg-background p-4 min-w-56">
          <div className="text-sm text-muted-foreground">{ui.status}</div>
          <div className="text-2xl font-semibold">{statusLabels[instruction.status]}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="rounded-lg border bg-background p-4">
          <div className="text-sm text-muted-foreground">{ui.shipment}</div>
          <div className="text-lg font-medium">
            <Link className="underline" to={`/shipments/${instruction.shipment}`}>
              {instruction.shipment_number || ui.linkedShipment}
            </Link>
          </div>
        </div>
        <div className="rounded-lg border bg-background p-4">
          <div className="text-sm text-muted-foreground">{ui.billOfLading}</div>
          <div className="text-lg font-medium">
            {instruction.bill_of_lading ? (
              <Link className="underline" to={`/bills-of-lading/${instruction.bill_of_lading}`}>
                {instruction.bl_number || ui.linkedBl}
              </Link>
            ) : (
              ui.noBl
            )}
          </div>
        </div>
        <div className="rounded-lg border bg-background p-4">
          <div className="text-sm text-muted-foreground">{ui.instruction}</div>
          <div className="text-lg font-medium">{instruction.instruction_number}</div>
        </div>
      </div>

      <div className="rounded-lg border bg-background p-4 space-y-3">
        <h2 className="font-medium">{ui.parties}</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
          <div>
            <div className="text-muted-foreground">{ui.shipper}</div>
            <div>{instruction.shipper_party_name || ui.notLinked}</div>
          </div>
          <div>
            <div className="text-muted-foreground">{ui.consignee}</div>
            <div>{instruction.consignee_party_name || ui.notLinked}</div>
          </div>
          <div>
            <div className="text-muted-foreground">{ui.notifyParty}</div>
            <div>{instruction.notify_party_name || ui.notLinked}</div>
          </div>
        </div>
      </div>

      <div className="rounded-lg border bg-background p-4 space-y-3">
        <h2 className="font-medium">{ui.cargoAndInstructions}</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
          <div>
            <div className="text-muted-foreground">{ui.cargoDescription}</div>
            <div className="whitespace-pre-wrap">{instruction.cargo_description || ui.notProvided}</div>
          </div>
          <div>
            <div className="text-muted-foreground">{ui.marksAndNumbers}</div>
            <div className="whitespace-pre-wrap">{instruction.marks_and_numbers || ui.notProvided}</div>
          </div>
          <div>
            <div className="text-muted-foreground">{ui.specialInstructions}</div>
            <div className="whitespace-pre-wrap">{instruction.special_instructions || ui.notProvided}</div>
          </div>
        </div>
      </div>

      <div className="rounded-lg border bg-background p-4 space-y-3">
        <h2 className="font-medium">{ui.record}</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
          <div>
            <div className="text-muted-foreground">{ui.created}</div>
            <div>{instruction.created_at}</div>
          </div>
          <div>
            <div className="text-muted-foreground">{ui.updated}</div>
            <div>{instruction.updated_at}</div>
          </div>
          <div>
            <div className="text-muted-foreground">{ui.status}</div>
            <div>{statusLabels[instruction.status]}</div>
          </div>
        </div>
      </div>

      {instruction.notes ? (
        <div className="rounded-lg border bg-background p-4">
          <h2 className="font-medium">{ui.notes}</h2>
          <p className="mt-3 text-sm whitespace-pre-wrap">{instruction.notes}</p>
        </div>
      ) : null}
    </div>
  );
}
