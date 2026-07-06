import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "@/lib/api";
import type { PaginatedResponse, Tariff, TariffLine } from "@/lib/types";

function unwrap<T>(data: PaginatedResponse<T> | T[]): T[] {
  return Array.isArray(data) ? data : data.results;
}

function money(value?: string | null, currency?: string | null) {
  if (!value) return "No informado";
  const amount = Number(value);
  const suffix = currency ? ` ${currency}` : "";
  return Number.isFinite(amount) ? `${amount.toFixed(2)}${suffix}` : `${value}${suffix}`;
}

function unitLabel(value?: string | null) {
  if (!value) return "Fijo";
  const labels: Record<string, string> = {
    fixed: "Fijo",
    wm: "W/M",
    kg: "kg",
    ton: "Tonelada",
    cbm: "CBM",
    container: "Contenedor",
    document: "Documento",
    shipment: "Expediente",
    bl: "B/L",
    package: "Bulto",
  };
  return labels[value] ?? value;
}

export default function TariffDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [tariff, setTariff] = useState<Tariff | null>(null);
  const [lines, setLines] = useState<TariffLine[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const [tariffRes, linesRes] = await Promise.all([
        api.get<Tariff>(`/tariffs/${id}/`).catch(() => ({ data: [] as any })),
        api.get<PaginatedResponse<TariffLine> | TariffLine[]>("/tariff-lines/", { params: { tariff: id } }).catch(() => ({ data: [] as any })),
      ]);
      setTariff(tariffRes.data);
      setLines(tariffRes.data.lines ?? unwrap(linesRes.data));
    } catch (e: any) {
      const detail = e?.response?.data?.detail;
      setError(typeof detail === "string" ? detail : e?.message ?? "Error cargando tarifa");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, [id]);

  if (!id) {
    return <div className="p-6 text-sm text-red-600">Tarifa no especificada.</div>;
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <Link to="/tariffs" className="text-sm underline">Volver a tarifas</Link>
        <h1 className="mt-2 text-2xl font-semibold">{tariff?.name ?? "Tarifa"}</h1>
        <p className="text-sm text-muted-foreground">
          {tariff ? `${tariff.trade_lane_name || "Sin ruta"} · ${tariff.shipment_mode} · ${tariff.operation_direction}` : "Cargando..."}
        </p>
      </div>

      {error ? <div className="text-sm text-red-600">{error}</div> : null}

      {tariff ? (
        <div className="rounded-lg border bg-card p-4 grid grid-cols-1 md:grid-cols-4 gap-3 text-sm text-card-foreground">
          <div>
            <div className="text-muted-foreground">Vigencia</div>
            <div>{tariff.valid_from} - {tariff.valid_to}</div>
          </div>
          <div>
            <div className="text-muted-foreground">Proveedor</div>
            <div>{tariff.provider_party_name || "Sin proveedor"}</div>
          </div>
          <div>
            <div className="text-muted-foreground">Cliente</div>
            <div>{tariff.customer_party_name || "General"}</div>
          </div>
          <div>
            <div className="text-muted-foreground">Estado</div>
            <div>{tariff.is_active ? "Activa" : "Inactiva"}</div>
          </div>
        </div>
      ) : null}

      <div className="rounded-lg border bg-card text-card-foreground">
        <div className="p-4 flex items-center justify-between">
          <h2 className="font-medium">Líneas</h2>
          <button className="text-sm underline" onClick={() => void load()} disabled={loading}>
            Recargar
          </button>
        </div>
        <div className="divide-y">
          {lines.map((line) => (
            <div key={line.id} className="p-4 space-y-3">
              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div className="space-y-1 flex-1">
                  <div className="font-medium">{line.rate_concept_name || line.rate_concept_code || line.description || "Línea de tarifa"}</div>
                  {line.description ? <div className="text-sm text-muted-foreground">{line.description}</div> : null}
                  <div className="text-sm text-muted-foreground">
                    {unitLabel(line.charge_unit)} · cantidad {line.quantity ?? "1"} · venta {money(line.sell_amount || line.unit_price, line.currency_code || line.currency)} · total {money(line.total_amount, line.currency_code || line.currency)}
                  </div>
                  {line.notes ? <div className="text-xs text-muted-foreground">{line.notes}</div> : null}
                </div>
                <div className="text-sm text-muted-foreground md:text-right">
                  <div>{line.rate_concept_code || "Sin código"}</div>
                  <div>Mínimo {money(line.minimum_amount, line.currency_code || line.currency)}</div>
                </div>
              </div>
              {(line.wm_ratio_kg_per_cbm || line.freight_terms) && (
                <div className="pt-2 border-t text-xs space-y-1 text-muted-foreground">
                  {line.wm_ratio_kg_per_cbm && <div>W/M ratio: 1 m³ = {line.wm_ratio_kg_per_cbm} kg</div>}
                  {line.freight_terms && <div>Términos: {line.freight_terms.toUpperCase()}</div>}
                </div>
              )}
              {line.conditions && line.conditions.length > 0 && (
                <div className="pt-2 border-t">
                  <div className="text-xs font-medium mb-2">Condiciones ({line.conditions.length}):</div>
                  <div className="flex flex-wrap gap-2">
                    {line.conditions.map((cond) => (
                      <div key={cond.id} className={`px-2 py-1 rounded text-xs ${
                        cond.severity === "blocking" ? "bg-red-100 text-red-800" :
                        cond.severity === "mandatory" ? "bg-yellow-100 text-yellow-800" :
                        "bg-blue-100 text-blue-800"
                      }`}>
                        {cond.code}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
          {lines.length === 0 && !loading ? (
            <div className="p-4 text-sm text-muted-foreground">Esta tarifa todavía no tiene líneas</div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
