import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "@/lib/api";
import type { Booking, PaginatedResponse, Quotation, QuotationLine } from "@/lib/types";
import { useI18n } from "@/i18n/I18nProvider";
import { TransportOperationCard } from "@/components/TransportOperationCard";

function unwrap<T>(data: PaginatedResponse<T> | T[]): T[] {
  return Array.isArray(data) ? data : data.results;
}

function lineAmount(line: QuotationLine): number {
  return Number(line.line_total || line.total_amount || 0);
}

const actionLinkClass = "rounded-md border px-3 py-2 text-sm hover:bg-muted";

export default function QuotationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { locale } = useI18n();
  const [quotation, setQuotation] = useState<Quotation | null>(null);
  const [lines, setLines] = useState<QuotationLine[]>([]);
  const [loading, setLoading] = useState(false);
  const [creatingBooking, setCreatingBooking] = useState(false);
  const [applyingTariff, setApplyingTariff] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const ui = {
    loading: isEs ? "Cargando cotización..." : "Cargando quotation...",
    back: isEs ? "Volver a cotizaciones" : "Volver a quotations",
    notFound: isEs ? "Cotización no encontrada." : "Quotation not found.",
    noRoute: "Sin ruta",
    viewBooking: "Ver booking",
    valueHeader: isEs ? "Valor cabecera" : "Header value",
    createBooking: "Crear booking",
    applyTariff: isEs ? "Aplicar tarifa" : "Apply tariff",
    applyingTariff: isEs ? "Aplicando..." : "Applying...",
    creating: isEs ? "Creando..." : "Creating...",
    summary: isEs ? "Convertir a booking" : "Crear booking",
    summaryDesc: isEs ? "Convierte esta cotización aceptada en un booking operativo conservando cliente, ruta y referencia." : "Convert this accepted quotation into an operational booking while keeping client, route and reference.",
    acceptedOnly: isEs ? "La cotización debe estar aceptada antes de crear el booking." : "The quotation must be accepted before creating the booking.",
    commercialStatus: isEs ? "Estado comercial" : "Commercial status",
    validation: isEs ? "Validación" : "Validation",
    validity: isEs ? "Vigencia" : "Validity",
    basicData: isEs ? "Datos básicos" : "Basic data",
    customerParty: isEs ? "Party cliente" : "Customer party",
    title: isEs ? "Título" : "Title",
    created: isEs ? "Creada" : "Created",
    updated: isEs ? "Actualizada" : "Updated",
    notes: isEs ? "Notas" : "Notes",
    noParty: isEs ? "Sin party asociado" : "No linked party",
    noTitle: isEs ? "Sin título" : "No title",
    noDate: isEs ? "Sin fecha" : "No date",
    quotationLines: isEs ? "Líneas de cotización" : "Quotation lines",
    sales: isEs ? "Venta" : "Sale",
    cost: isEs ? "Coste" : "Cost",
    margin: isEs ? "Margen" : "Margin",
    type: isEs ? "Tipo" : "Type",
    concept: isEs ? "Concepto" : "Concept",
    unit: isEs ? "Unidad" : "Unit",
    quantity: isEs ? "Cantidad" : "Quantity",
    price: isEs ? "Precio" : "Price",
    total: "Total",
    currency: isEs ? "Moneda" : "Currency",
    noLines: isEs ? "Esta cotización no tiene líneas." : "This quotation has no lines.",
  };

  async function load() {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const [quotationRes, linesRes] = await Promise.all([
        api.get<Quotation>(`/quotations/${id}/`).catch(() => ({ data: [] as any })),
        api.get<PaginatedResponse<QuotationLine> | QuotationLine[]>("/quotation-lines/", {
          params: { quotation: id, page_size: 1000000 },
        }),
      ]);
      setQuotation(quotationRes.data);
      setLines(unwrap(linesRes.data));
    } catch (e: any) {
      setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error cargando cotizacion");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, [id]);

  async function createBooking() {
    if (!id) return;
    setCreatingBooking(true);
    setError(null);
    setActionMessage(null);
    try {
      const response = await api.post<{ booking: Booking; created: boolean; detail?: string }>(
        `/quotations/${id}/create-booking/`
      );
      setActionMessage(response.data.created ? "Booking creado correctamente." : response.data.detail ?? "Booking existente reutilizado.");
      navigate(`/bookings/${response.data.booking.id}`);
    } catch (e: any) {
      setError(e?.response?.data?.detail ?? (e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error creando booking"));
    } finally {
      setCreatingBooking(false);
    }
  }

  async function applyTariff() {
    if (!id) return;
    setApplyingTariff(true);
    setError(null);
    setActionMessage(null);
    try {
      const response = await api.post<{ quotation: Quotation; tariff: unknown; lines_created: number }>(`/quotations/${id}/apply-tariff/`);
      setQuotation(response.data.quotation);
      const linesRes = await api.get<PaginatedResponse<QuotationLine> | QuotationLine[]>("/quotation-lines/", {
        params: { quotation: id, page_size: 1000000 },
      });
      setLines(unwrap(linesRes.data));
      setActionMessage(isEs ? `Tarifa aplicada con ${response.data.lines_created} líneas.` : `Tariff applied with ${response.data.lines_created} lines.`);
    } catch (e: any) {
      setError(e?.response?.data?.detail ?? (e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error applying tariff"));
    } finally {
      setApplyingTariff(false);
    }
  }

  const totals = useMemo(() => {
    const sale = lines.filter((line) => line.line_type === "SALE").reduce((sum, line) => sum + lineAmount(line), 0);
    const cost = lines.filter((line) => line.line_type === "COST").reduce((sum, line) => sum + lineAmount(line), 0);
    return { sale, cost, margin: sale - cost };
  }, [lines]);

  if (loading && !quotation) {
    return <div className="p-6 text-sm text-muted-foreground">{ui.loading}</div>;
  }

  if (error) {
    return (
      <div className="p-6 space-y-3">
        <Link className="text-sm underline" to="/quotations">{ui.back}</Link>
        <div className="text-sm text-red-600">{error}</div>
      </div>
    );
  }

  if (!quotation) {
    return (
      <div className="p-6 space-y-3">
        <Link className="text-sm underline" to="/quotations">{ui.back}</Link>
        <div className="text-sm text-muted-foreground">{ui.notFound}</div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <Link className="text-sm underline" to="/quotations">{ui.back}</Link>
          <h1 className="mt-2 text-2xl font-semibold">{quotation.quotation_number || quotation.title || "Cotizacion"}</h1>
          <p className="text-sm text-muted-foreground">{quotation.client_name} · {quotation.route_label || ui.noRoute}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {quotation.customer_party ? <Link className={actionLinkClass} to={`/parties?search=${encodeURIComponent(quotation.customer_party_name || quotation.customer_party)}`}>Party</Link> : null}
            {quotation.route ? <Link className={actionLinkClass} to={`/routes?search=${encodeURIComponent(quotation.route_label || quotation.route)}`}>Ruta</Link> : null}
            <Link className={actionLinkClass} to={`/bookings?search=${encodeURIComponent(quotation.quotation_number || quotation.title)}`}>{ui.viewBooking}</Link>
          </div>
        </div>
        <div className="rounded-lg border bg-background p-4 min-w-56">
          <div className="text-sm text-muted-foreground">{ui.valueHeader}</div>
          <div className="text-2xl font-semibold">{quotation.value} {quotation.currency_code || ""}</div>
        </div>
      </div>

      <div className="rounded-lg border bg-background p-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="font-medium">{ui.createBooking}</div>
          <div className="text-sm text-muted-foreground">{ui.summaryDesc}</div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            className="px-4 py-2 rounded border bg-background disabled:opacity-50"
            onClick={() => void applyTariff()}
            disabled={applyingTariff || !quotation.route}
          >
            {applyingTariff ? ui.applyingTariff : ui.applyTariff}
          </button>
          <button
            className="px-4 py-2 rounded bg-primary text-primary-foreground disabled:opacity-50"
            onClick={() => void createBooking()}
            disabled={creatingBooking || quotation.status !== "accepted"}
          >
            {creatingBooking ? ui.creating : ui.createBooking}
          </button>
        </div>
      </div>

      {quotation.status !== "accepted" ? (
        <div className="text-sm text-amber-700">{ui.acceptedOnly}</div>
      ) : null}
      {actionMessage ? <div className="text-sm text-green-700">{actionMessage}</div> : null}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="rounded-lg border bg-background p-4">
          <div className="text-sm text-muted-foreground">{ui.commercialStatus}</div>
          <div className="text-lg font-medium">{quotation.status}</div>
        </div>
        <div className="rounded-lg border bg-background p-4">
          <div className="text-sm text-muted-foreground">{ui.validation}</div>
          <div className="text-lg font-medium">{quotation.validation_status}</div>
        </div>
        <div className="rounded-lg border bg-background p-4">
          <div className="text-sm text-muted-foreground">{ui.validity}</div>
          <div className="text-lg font-medium">{quotation.validity_date || ui.noDate}</div>
        </div>
      </div>

      <TransportOperationCard resource="quotations" id={quotation.id} value={quotation} onUpdated={(next) => setQuotation(next)} />

      <div className="rounded-lg border bg-background p-4 space-y-3">
        <h2 className="font-medium">{ui.basicData}</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
          <div>
            <div className="text-muted-foreground">{ui.customerParty}</div>
            <div>{quotation.customer_party_name || ui.noParty}</div>
          </div>
          <div>
            <div className="text-muted-foreground">{ui.title}</div>
            <div>{quotation.title || ui.noTitle}</div>
          </div>
          <div>
            <div className="text-muted-foreground">{ui.created}</div>
            <div>{quotation.created_at}</div>
          </div>
          <div>
            <div className="text-muted-foreground">{ui.updated}</div>
            <div>{quotation.updated_at}</div>
          </div>
        </div>
        {quotation.notes ? <p className="text-sm whitespace-pre-wrap border-t pt-3">{quotation.notes}</p> : null}
      </div>

      <div className="rounded-lg border bg-background">
        <div className="p-4 border-b flex flex-col gap-1 md:flex-row md:items-center md:justify-between">
          <h2 className="font-medium">{ui.quotationLines}</h2>
          <div className="text-sm text-muted-foreground">
            {ui.sales} {totals.sale.toFixed(2)} · {ui.cost} {totals.cost.toFixed(2)} · {ui.margin} {totals.margin.toFixed(2)}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 text-left">
              <tr>
                <th className="p-3">{ui.type}</th>
                <th className="p-3">{ui.concept}</th>
                <th className="p-3">{ui.unit}</th>
                <th className="p-3 text-right">{ui.quantity}</th>
                <th className="p-3 text-right">{ui.price}</th>
                <th className="p-3 text-right">{ui.total}</th>
                <th className="p-3">{ui.currency}</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {lines.map((line) => (
                <tr key={line.id}>
                  <td className="p-3">{line.line_type === "COST" ? ui.cost : ui.sales}</td>
                  <td className="p-3">
                    <div className="font-medium">{line.rate_concept_name || line.description}</div>
                    {line.rate_concept_name ? <div className="text-xs text-muted-foreground">{line.description}</div> : null}
                  </td>
                  <td className="p-3">{line.charge_unit}</td>
                  <td className="p-3 text-right">{line.quantity}</td>
                  <td className="p-3 text-right">{line.unit_price}</td>
                  <td className="p-3 text-right font-medium">{lineAmount(line).toFixed(2)}</td>
                  <td className="p-3">{line.currency_code || ""}</td>
                </tr>
              ))}
              {lines.length === 0 ? (
                <tr>
                  <td className="p-4 text-sm text-muted-foreground" colSpan={7}>{ui.noLines}</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
