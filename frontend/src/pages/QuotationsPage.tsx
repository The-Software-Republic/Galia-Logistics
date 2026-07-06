import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import api from "@/lib/api";
import { PaginaListaGen } from "@/components/PaginaListaGen";
import { GenericModal } from "@/components/modals/GenericModal";
import QuotationDetailModal from "@/components/modals/QuotationDetailModal";
import { useI18n } from "@/i18n";
import { useCatalog } from "@/i18n/hooks";
import type { Client, Currency, PaginatedResponse, Party, Quotation, Route } from "@/lib/types";
import { Plus, FileText } from "lucide-react";

type QuotationForm = {
  client: string;
  customer_party: string;
  route: string;
  currency: string;
  quotation_number: string;
  title: string;
  validity_date: string;
  status: Quotation["status"];
  notes: string;
};

const emptyForm: QuotationForm = {
  client: "",
  customer_party: "",
  route: "",
  currency: "",
  quotation_number: "",
  title: "",
  validity_date: "",
  status: "draft",
  notes: "",
};

function unwrap<T>(data: PaginatedResponse<T> | T[]): T[] {
  return Array.isArray(data) ? data : data.results;
}

function quotationPayload(form: QuotationForm) {
  return {
    client: form.client,
    customer_party: form.customer_party || null,
    route: form.route || null,
    currency: form.currency || null,
    quotation_number: form.quotation_number.trim(),
    title: form.title.trim(),
    validity_date: form.validity_date || null,
    status: form.status,
    notes: form.notes.trim(),
  };
}

const actionLinkClass = "rounded-md border px-3 py-2 text-sm hover:bg-muted";

export default function QuotationsPage() {
  const { locale } = useI18n();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const statusLabel = (status: Quotation["status"]) => {
    if (status === "draft") return isEs ? "Borrador" : "Draft";
    if (status === "sent") return isEs ? "Enviada" : "Sent";
    if (status === "accepted") return isEs ? "Aceptada" : "Accepted";
    if (status === "rejected") return isEs ? "Rechazada" : "Rejected";
    return isEs ? "Expirada" : "Expired";
  };
  const ui = {
    eyebrow: isEs ? "Operaciones" : "Operations",
    title: isEs ? "Cotizaciones" : "Quotations",
    description: isEs ? "Listado y alta básica de cotizaciones NVOCC." : "Basic NVOCC quotation list and creation.",
    quotations: isEs ? "Cotizaciones" : "Quotations",
    accepted: isEs ? "Aceptadas" : "Accepted",
    visibleValue: isEs ? "Valor visible" : "Visible value",
    visible: isEs ? "Visibles" : "Visible",
    newQuotation: isEs ? "Nueva cotización" : "New quotation",
    directory: isEs ? "Directorio de cotizaciones" : "Quotation directory",
    listDescription: isEs ? "Listado y alta básica de cotizaciones NVOCC." : "Basic NVOCC quotation directory.",
    quotation: isEs ? "Cotización" : "Quotation",
    client: isEs ? "Cliente" : "Client",
    route: isEs ? "Ruta" : "Route",
    status: isEs ? "Estado" : "Status",
    noNumber: isEs ? "Cotización sin número" : "No number quotation",
    noValidity: isEs ? "Sin vigencia" : "No validity",
    noRoute: "Sin ruta",
    noCurrency: isEs ? "Sin moneda" : "No currency",
    viewFile: isEs ? "Ver expediente" : "Ver file",
    viewBooking: "Ver booking",
    edit: catalog.actions.edit,
    detail: isEs ? "Detalle" : "Detail",
    editQuotation: isEs ? "Editar cotización" : "Editar quotation",
    createQuotation: isEs ? "Crear cotización" : "Crear quotation",
    cancelEdit: isEs ? "Cancelar edición" : "Cancel edit",
    customerRequired: isEs ? "Cliente y título son obligatorios" : "Customer and title are required",
    customer: isEs ? "Cliente *" : "Customer *",
    optionalCustomerParty: isEs ? "Party cliente opcional" : "Optional customer party",
    optionalRoute: isEs ? "Ruta opcional" : "Optional route",
    number: isEs ? "Número" : "Number",
    quotationTitle: isEs ? "Título *" : "Title *",
    optionalCurrency: isEs ? "Moneda opcional" : "Optional currency",
    notes: isEs ? "Notas y condiciones" : "Notes and conditions",
    saveChanges: catalog.actions.save,
    create: isEs ? "Crear cotización" : "Crear quotation",
    reload: "Recargar",
    list: isEs ? "Listado" : "List",
    noQuotations: isEs ? "No hay cotizaciones." : "No quotations found.",
    viewQuotation: isEs ? "Ver cotización" : "Ver quotation",
  };
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [parties, setParties] = useState<Party[]>([]);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [currencies, setCurrencies] = useState<Currency[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Quotation | null>(null);
  const [viewing, setViewing] = useState<Quotation | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  useEffect(() => {
    const detailId = searchParams.get("detail");
    if (!detailId) return;
    const match = quotations.find((quotation) => quotation.id === detailId);
    if (match) {
      setViewing(match);
    }
  }, [quotations, searchParams]);

  useEffect(() => {
    if (searchParams.get("create") !== "1") return;
    setFormOpen(true);
    const next = new URLSearchParams(searchParams);
    next.delete("create");
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams]);
  const [form, setForm] = useState<QuotationForm>(emptyForm);

  const totalValue = useMemo(() => quotations.reduce((sum, quotation) => sum + Number(quotation.value || 0), 0), [quotations]);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const params = search.trim() ? { search: search.trim(), page_size: 10000 } : { page_size: 10000 };
      const [quotationsRes, clientsRes, partiesRes, routesRes, currenciesRes] = await Promise.all([
        api.get<PaginatedResponse<Quotation> | Quotation[]>("/quotations/", { params }).catch(() => ({ data: [] as any })),        api.get<PaginatedResponse<Client> | Client[]>("/clients/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] as any })),        api.get<PaginatedResponse<Party> | Party[]>("/parties/", { params: { page_size: 1000000, summary: 1 } }).catch(() => ({ data: [] as any })),        api.get<PaginatedResponse<Route> | Route[]>("/routes/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] as any })),        api.get<PaginatedResponse<Currency> | Currency[]>("/currencies/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] as any })),      ]);
      setQuotations(unwrap(quotationsRes.data));
      setClients(unwrap(clientsRes.data));
      setParties(unwrap(partiesRes.data));
      setRoutes(unwrap(routesRes.data));
      setCurrencies(unwrap(currenciesRes.data));
    } catch (e: any) {
      setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? (isEs ? "Error al cargar cotizaciones" : "Error loading quotations"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  function editQuotation(quotation: Quotation) {
    setViewing(null);
    setFormOpen(true);
    setEditing(quotation);
    setForm({
      client: quotation.client,
      customer_party: quotation.customer_party ?? "",
      route: quotation.route ?? "",
      currency: quotation.currency ?? "",
      quotation_number: quotation.quotation_number ?? "",
      title: quotation.title ?? "",
      validity_date: quotation.validity_date ?? "",
      status: quotation.status ?? "draft",
      notes: quotation.notes ?? "",
    });
  }

  function resetForm() {
    setEditing(null);
    setForm(emptyForm);
    setFormOpen(false);
  }

  async function saveQuotation() {
    setError(null);
    if (!form.client || !form.title.trim()) {
      setError(ui.customerRequired);
      return;
    }
    try {
      if (editing) await api.patch(`/quotations/${editing.id}/`, quotationPayload(form));
      else await api.post("/quotations/", quotationPayload(form));
      resetForm();
      await load();
    } catch (e: any) {
      setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? (isEs ? "Error guardando cotización" : "Error saving quotation"));
    }
  }

  return (
    <>
      <PaginaListaGen
        eyebrow={ui.eyebrow}
        title={ui.quotation}
        icon={<FileText />}
        description={ui.description}
        stats={[
          { label: ui.quotations, value: quotations.length },
          { label: ui.accepted, value: quotations.filter((q) => q.status === "accepted").length },
          { label: ui.visibleValue, value: totalValue.toFixed(2) },
          { label: ui.visible, value: quotations.length },
        ]}
        actions={[
          { label: ui.newQuotation, onClick: () => { resetForm(); setFormOpen(true); }, icon: <Plus className="h-4 w-4" /> },
        ]}
        searchValue={search}
        onSearchChange={setSearch}
        pageSize={15}
        onPageSizeChange={() => {}}
        onReset={() => setSearch("")}
        tableTitle={ui.directory}
        tableDescription={ui.listDescription}
        totalCount={quotations.length}
        page={1}
        totalPages={1}
        onPrevPage={() => {}}
        onNextPage={() => {}}
        columns={[
          { key: "quotation", label: ui.quotation, sortable: true },
          { key: "client", label: ui.client, sortable: true },
          { key: "route", label: ui.route, sortable: true },
          { key: "status", label: ui.status, sortable: true },
        ]}
        onRowDoubleClick={(index) => { const quotation = quotations[index]; if (quotation) setViewing(quotation); }}
        onRowLongPress={(index) => { const quotation = quotations[index]; if (quotation) editQuotation(quotation); }}
      >
        {quotations.map((quotation) => (
          <tr key={quotation.id} className="border-b last:border-0">
            <td className="px-4 py-4">
              <div className="font-medium">{quotation.quotation_number || quotation.title || ui.noNumber}</div>
              <div className="text-xs text-muted-foreground">{quotation.validity_date || ui.noValidity} · {quotation.value}</div>
            </td>
            <td className="px-4 py-4 text-sm text-muted-foreground">{quotation.client_name}</td>
            <td className="px-4 py-4 text-sm text-muted-foreground">{quotation.route_label || ui.noRoute}</td>
            <td className="px-4 py-4 text-sm text-muted-foreground">{statusLabel(quotation.status)} · {quotation.validation_status}</td>
            <td className="px-4 py-4">
              <div className="flex gap-2 flex-wrap">
                <Link className={actionLinkClass} to={`/quotations/${quotation.id}`}>{ui.viewFile}</Link>
                {quotation.customer_party ? <Link className={actionLinkClass} to={`/parties?search=${encodeURIComponent(quotation.customer_party_name || quotation.customer_party)}`}>{ui.client}</Link> : null}
                {quotation.route ? <Link className={actionLinkClass} to={`/routes?search=${encodeURIComponent(quotation.route_label || quotation.route)}`}>{ui.route}</Link> : null}
          {quotation.status === "accepted" ? <Link className={actionLinkClass} to={`/bookings?search=${encodeURIComponent(quotation.quotation_number || quotation.title)}`}>{ui.viewBooking}</Link> : null}
                <button className="px-3 py-2 rounded border text-sm" onClick={() => editQuotation(quotation)}>{ui.edit}</button>
                <button className="px-3 py-2 rounded border text-sm" onClick={() => setViewing(quotation)}>{ui.detail}</button>
              </div>
            </td>
          </tr>
        ))}
      </PaginaListaGen>

      <GenericModal open={formOpen} onOpenChange={(open) => { if (!open) resetForm(); else setFormOpen(true); }} title={editing ? ui.editQuotation : ui.createQuotation} maxWidth="sm:max-w-3xl">
        <div className="max-h-[75vh] overflow-y-auto space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-medium">{editing ? ui.editQuotation : ui.createQuotation}</h2>
            {editing ? <button className="text-sm underline" onClick={resetForm}>{ui.cancelEdit}</button> : null}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <select className="border rounded px-3 py-2" value={form.client} onChange={(e) => setForm((prev) => ({ ...prev, client: e.target.value }))}>
              <option value="">{ui.customer}</option>
              {clients.map((client) => <option key={client.id} value={client.id}>{client.business_name}</option>)}
            </select>
            <select className="border rounded px-3 py-2" value={form.customer_party} onChange={(e) => setForm((prev) => ({ ...prev, customer_party: e.target.value }))}>
              <option value="">{ui.optionalCustomerParty}</option>
              {parties.map((party) => <option key={party.id} value={party.id}>{party.name}</option>)}
            </select>
            <select className="border rounded px-3 py-2" value={form.route} onChange={(e) => setForm((prev) => ({ ...prev, route: e.target.value }))}>
              <option value="">{ui.optionalRoute}</option>
              {routes.map((route) => <option key={route.id} value={route.id}>{route.origin_location_name || route.origin_country} - {route.destination_location_name || route.destination_country}</option>)}
            </select>
            <input className="border rounded px-3 py-2" placeholder={ui.number} value={form.quotation_number} onChange={(e) => setForm((prev) => ({ ...prev, quotation_number: e.target.value }))} />
            <input className="border rounded px-3 py-2" placeholder={ui.quotationTitle} value={form.title} onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))} />
            <select className="border rounded px-3 py-2" value={form.currency} onChange={(e) => setForm((prev) => ({ ...prev, currency: e.target.value }))}>
              <option value="">{ui.optionalCurrency}</option>
              {currencies.map((currency) => <option key={currency.id} value={currency.id}>{currency.code}</option>)}
            </select>
            <input className="border rounded px-3 py-2" type="date" value={form.validity_date} onChange={(e) => setForm((prev) => ({ ...prev, validity_date: e.target.value }))} />
            <select className="border rounded px-3 py-2" value={form.status} onChange={(e) => setForm((prev) => ({ ...prev, status: e.target.value as Quotation["status"] }))}>
              {(["draft", "sent", "accepted", "rejected", "expired"] as Quotation["status"][]).map((value) => <option key={value} value={value}>{statusLabel(value)}</option>)}
            </select>
          </div>
          <textarea className="border rounded px-3 py-2 w-full" placeholder={ui.notes} value={form.notes} onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))} />
          <button className="px-4 py-2 rounded bg-primary text-primary-foreground disabled:opacity-50" onClick={() => void saveQuotation()} disabled={loading}>
            {editing ? ui.saveChanges : ui.create}
          </button>
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
        </div>
      </GenericModal>

      <div className="bg-background rounded-lg border">
        <div className="p-4 flex items-center justify-between">
          <h2 className="font-medium">{ui.list}</h2>
          <button className="text-sm underline" onClick={() => void load()} disabled={loading}>{ui.reload}</button>
        </div>
        <div className="divide-y">
          {quotations.map((quotation) => (
            <div key={quotation.id} className="p-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div className="min-w-0">
                <div className="font-medium truncate">{quotation.quotation_number || quotation.title || ui.noNumber}</div>
                <div className="text-sm text-muted-foreground">{quotation.client_name} · {quotation.route_label || ui.noRoute} · {quotation.currency_code || ui.noCurrency}</div>
                <div className="text-xs text-muted-foreground">{statusLabel(quotation.status)} · {quotation.validation_status} · {quotation.validity_date || ui.noValidity} · {quotation.value}</div>
              </div>
              <div className="flex gap-2 flex-wrap">
                <Link className={actionLinkClass} to={`/quotations/${quotation.id}`}>{ui.viewFile}</Link>
                {quotation.customer_party ? <Link className={actionLinkClass} to={`/parties?search=${encodeURIComponent(quotation.customer_party_name || quotation.customer_party)}`}>{ui.client}</Link> : null}
                {quotation.route ? <Link className={actionLinkClass} to={`/routes?search=${encodeURIComponent(quotation.route_label || quotation.route)}`}>{ui.route}</Link> : null}
                {quotation.status === "accepted" ? <Link className={actionLinkClass} to={`/bookings?search=${encodeURIComponent(quotation.quotation_number || quotation.title)}`}>{ui.viewBooking}</Link> : null}
                <button className="px-3 py-2 rounded border text-sm" onClick={() => editQuotation(quotation)}>{ui.edit}</button>
                <button className="px-3 py-2 rounded border text-sm" onClick={() => setViewing(quotation)}>{ui.detail}</button>
              </div>
            </div>
          ))}
          {quotations.length === 0 && !loading ? <div className="p-4 text-sm text-muted-foreground">{ui.noQuotations}</div> : null}
        </div>
      </div>

      <QuotationDetailModal
        open={!!viewing}
        quotation={viewing}
        onOpenChange={(open) => {
          if (!open) {
            setViewing(null);
            if (searchParams.get("detail")) {
              const next = new URLSearchParams(searchParams);
              next.delete("detail");
              setSearchParams(next, { replace: true });
            }
          }
        }}
        onCreateBooking={(quotation) => {
          setViewing(null);
          navigate(`/bookings?create=1&fromQuotation=${encodeURIComponent(quotation.id)}`);
        }}
      />
      <GenericModal open={false && !!viewing} onOpenChange={(open) => !open && setViewing(null)} title={ui.viewQuotation} maxWidth="sm:max-w-2xl">
        {viewing ? (
          <div className="max-h-[70vh] space-y-4 overflow-y-auto">
            <div className="rounded-lg border bg-card p-4">
              <h2 className="text-lg font-semibold">{viewing.quotation_number || viewing.title}</h2>
              <p className="text-sm text-muted-foreground">{viewing.client_name} · {viewing.route_label || ui.noRoute}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link className={actionLinkClass} to={`/quotations/${viewing.id}`}>{ui.viewFile}</Link>
              {viewing.customer_party ? <Link className={actionLinkClass} to={`/parties?search=${encodeURIComponent(viewing.customer_party_name || viewing.customer_party)}`}>{ui.client}</Link> : null}
              {viewing.route ? <Link className={actionLinkClass} to={`/routes?search=${encodeURIComponent(viewing.route_label || viewing.route)}`}>{ui.route}</Link> : null}
              <Link className={actionLinkClass} to={`/bookings?search=${encodeURIComponent(viewing.quotation_number || viewing.title)}`}>{ui.viewBooking}</Link>
            </div>
          </div>
        ) : null}
      </GenericModal>
    </>
  );
}
