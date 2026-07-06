import { useState } from "react";
import api from "@/lib/api";
import { useI18n } from "@/i18n/I18nProvider";

export interface TransportOperationFields {
  mode?: "SEA" | "AIR" | "ROAD" | "RAIL" | "CABOTAGE" | "MULTIMODAL";
  operation_direction?: "EXPORT" | "IMPORT" | "CROSS_TRADE" | "" | null;
  transport?:
    | "FCL"
    | "LCL"
    | "AIR_PALLET"
    | "AIR_CARGO"
    | "ROAD_FTL"
    | "ROAD_LTL"
    | "RAIL_CONTAINER"
    | "RAIL_BULK"
    | "CABOTAGE_FERRY"
    | "PROJECT";
  service_scope?: "door_door" | "door_port" | "port_port" | "port_door";
}

const MODE_OPTIONS = ["SEA", "AIR", "ROAD", "RAIL", "CABOTAGE", "MULTIMODAL"] as const;
const TRANSPORT_OPTIONS = [
  "FCL",
  "LCL",
  "AIR_PALLET",
  "AIR_CARGO",
  "ROAD_FTL",
  "ROAD_LTL",
  "RAIL_CONTAINER",
  "RAIL_BULK",
  "CABOTAGE_FERRY",
  "PROJECT",
] as const;

const selectClass = "w-full rounded border bg-background px-2 py-1.5 text-sm";

export function TransportOperationCard<T extends TransportOperationFields>({
  resource,
  id,
  value,
  onUpdated,
}: {
  resource: "quotations" | "bookings" | "shipments";
  id: string;
  value: T;
  onUpdated: (next: T) => void;
}) {
  const { locale } = useI18n();
  const isEs = locale === "es";
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const directionLabels: Record<string, string> = {
    "": "—",
    EXPORT: isEs ? "Exportación" : "Export",
    IMPORT: isEs ? "Importación" : "Import",
    CROSS_TRADE: "Cross-trade",
  };

  const scopeLabels: Record<string, string> = {
    door_door: isEs ? "Puerta-Puerta" : "Door-Door",
    door_port: isEs ? "Puerta-Puerto" : "Door-Port",
    port_port: isEs ? "Puerto-Puerto" : "Port-Port",
    port_door: isEs ? "Puerto-Puerta" : "Port-Door",
  };

  async function patchField(field: keyof TransportOperationFields, fieldValue: string) {
    setSaving(true);
    setError(null);
    try {
      const response = await api.patch<T>(`/${resource}/${id}/`, { [field]: fieldValue });
      onUpdated(response.data);
    } catch (e: any) {
      setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="rounded-lg border bg-background p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="font-medium">{isEs ? "Transporte y operación" : "Transport & operation"}</h2>
        {saving ? (
          <span className="text-xs text-muted-foreground">{isEs ? "Guardando..." : "Saving..."}</span>
        ) : null}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-sm">
        <div>
          <div className="text-muted-foreground mb-1">{isEs ? "Modo" : "Mode"}</div>
          <select
            className={selectClass}
            value={value.mode || "SEA"}
            disabled={saving}
            onChange={(e) => void patchField("mode", e.target.value)}
          >
            {MODE_OPTIONS.map((option) => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
        </div>
        <div>
          <div className="text-muted-foreground mb-1">{isEs ? "Dirección" : "Direction"}</div>
          <select
            className={selectClass}
            value={value.operation_direction || ""}
            disabled={saving}
            onChange={(e) => void patchField("operation_direction", e.target.value)}
          >
            {["", "EXPORT", "IMPORT", "CROSS_TRADE"].map((option) => (
              <option key={option} value={option}>{directionLabels[option]}</option>
            ))}
          </select>
        </div>
        <div>
          <div className="text-muted-foreground mb-1">{isEs ? "Transporte" : "Transport"}</div>
          <select
            className={selectClass}
            value={value.transport || "FCL"}
            disabled={saving}
            onChange={(e) => void patchField("transport", e.target.value)}
          >
            {TRANSPORT_OPTIONS.map((option) => (
              <option key={option} value={option}>{option.replace(/_/g, " ")}</option>
            ))}
          </select>
        </div>
        <div>
          <div className="text-muted-foreground mb-1">{isEs ? "Alcance del servicio" : "Service scope"}</div>
          <select
            className={selectClass}
            value={value.service_scope || "port_port"}
            disabled={saving}
            onChange={(e) => void patchField("service_scope", e.target.value)}
          >
            {Object.keys(scopeLabels).map((option) => (
              <option key={option} value={option}>{scopeLabels[option]}</option>
            ))}
          </select>
        </div>
      </div>
      {error ? <div className="text-xs text-red-600">{error}</div> : null}
    </section>
  );
}
