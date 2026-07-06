import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "@/lib/api";
import { downloadPdf } from "@/lib/download-pdf";
import { PaginaListaGen } from "@/components/PaginaListaGen";
import { GenericModal } from "@/components/modals/GenericModal";
import { useI18n } from "@/i18n";
import type { Booking, CustomsAuthorization, PaginatedResponse, Party, Shipment } from "@/lib/types";
import { getBadgeClass } from "@/lib/badge-utils";
import { Plus, Stamp } from "lucide-react";

interface CustomsRegime {
  id: string;
  code: string;
  name: string;
}

type CAForm = {
  authorization_number: string;
  booking: string;
  shipment: string;
  customs_regime: string;
  broker_party: string;
  status: CustomsAuthorization["status"];
  valid_from: string;
  valid_to: string;
  notes: string;
};

const emptyForm: CAForm = {
  authorization_number: "",
  booking: "",
  shipment: "",
  customs_regime: "",
  broker_party: "",
  status: "draft",
  valid_from: "",
  valid_to: "",
  notes: "",
};

function unwrap<T>(data: PaginatedResponse<T> | T[]): T[] {
  return Array.isArray(data) ? data : data.results;
}

function payload(form: CAForm) {
  return {
    authorization_number: form.authorization_number.trim(),
    booking: form.booking || null,
    shipment: form.shipment || null,
    customs_regime: form.customs_regime || null,
    broker_party: form.broker_party || null,
    status: form.status,
    valid_from: form.valid_from || null,
    valid_to: form.valid_to || null,
    notes: form.notes.trim(),
  };
}

const actionLinkClass = "rounded-md border px-3 py-2 text-sm hover:bg-muted";

export default function CustomsAuthorizationsPage() {
  const { locale } = useI18n();
  const isEs = locale === "es";
  const ui = {
    eyebrow: isEs ? "Documentación" : "Documentation",
    title: isEs ? "Autorizaciones aduaneras" : "Customs authorizations",
    description: isEs ? "Autorizaciones aduaneras vinculadas a shipments y bookings." : "Customs authorizations linked to shipments and bookings.",
    total: isEs ? "Autorizaciones" : "Authorizations",
    newDoc: isEs ? "Nueva autorización" : "New authorization",
    tableTitle: isEs ? "Directorio de autorizaciones" : "Authorization directory",
    tableDescription: isEs ? "Listado con acciones rápidas." : "List with quick actions.",
    number: isEs ? "Número" : "Number",
    shipment: "Shipment",
    regime: isEs ? "Régimen" : "Regime",
    status: isEs ? "Estado" : "Status",
    edit: isEs ? "Editar" : "Edit",
    detail: isEs ? "Detalle" : "Detail",
    pdf: isEs ? "Descargar PDF" : "Download PDF",
    createTitle: isEs ? "Crear autorización" : "Create authorization",
    editTitle: isEs ? "Editar autorización" : "Edit authorization",
    cancelEdit: isEs ? "Cancelar edición" : "Cancel edit",
    save: isEs ? "Guardar cambios" : "Save changes",
    noShipment: isEs ? "Sin shipment" : "No shipment",
    optional: isEs ? "(opcional)" : "(optional)",
  };

  const [items, setItems] = useState<CustomsAuthorization[]>([]);
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [regimes, setRegimes] = useState<CustomsRegime[]>([]);
  const [parties, setParties] = useState<Party[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<CustomsAuthorization | null>(null);
  const [viewing, setViewing] = useState<CustomsAuthorization | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<CAForm>(emptyForm);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const params = search.trim() ? { search: search.trim(), page_size: 100 } : { page_size: 100 };
      const [itemsRes, shipmentsRes, bookingsRes, regimesRes, partiesRes] = await Promise.all([
        api.get<PaginatedResponse<CustomsAuthorization> | CustomsAuthorization[]>("/customs-authorizations/", { params }).catch(() => ({ data: [] as any })),
        api.get<PaginatedResponse<Shipment> | Shipment[]>("/shipments/", { params: { page_size: 200 } }).catch(() => ({ data: [] as any })),
        api.get<PaginatedResponse<Booking> | Booking[]>("/bookings/", { params: { page_size: 200 } }).catch(() => ({ data: [] as any })),
        api.get<PaginatedResponse<CustomsRegime> | CustomsRegime[]>("/customs-regimes/", { params: { page_size: 200 } }).catch(() => ({ data: [] as any })),
        api.get<PaginatedResponse<Party> | Party[]>("/parties/", { params: { page_size: 200, summary: 1 } }).catch(() => ({ data: [] as any })),
      ]);
      setItems(unwrap(itemsRes.data));
      setShipments(unwrap(shipmentsRes.data));
      setBookings(unwrap(bookingsRes.data));
      setRegimes(unwrap(regimesRes.data));
      setParties(unwrap(partiesRes.data));
    } catch (e: any) {
      setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error loading customs authorizations");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  function editItem(ca: CustomsAuthorization) {
    setViewing(null);
    setFormOpen(true);
    setEditing(ca);
    setForm({
      authorization_number: ca.authorization_number ?? "",
      booking: ca.booking ?? "",
      shipment: ca.shipment ?? "",
      customs_regime: ca.customs_regime ?? "",
      broker_party: ca.broker_party ?? "",
      status: ca.status ?? "draft",
      valid_from: ca.valid_from ?? "",
      valid_to: ca.valid_to ?? "",
      notes: ca.notes ?? "",
    });
  }

  function resetForm() {
    setEditing(null);
    setForm(emptyForm);
    setFormOpen(false);
  }

  async function saveItem() {
    setError(null);
    if (!form.authorization_number.trim()) {
      setError("Authorization number is required");
      return;
    }
    try {
      if (editing) {
        await api.patch(`/customs-authorizations/${editing.id}/`, payload(form));
      } else {
        await api.post("/customs-authorizations/", payload(form));
      }
      resetForm();
      await load();
    } catch (e: any) {
      setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error saving customs authorization");
    }
  }

  return (
    <>
      <PaginaListaGen
        eyebrow={ui.eyebrow}
        title={ui.title}
        icon={<Stamp />}
        description={ui.description}
        stats={[{ label: ui.total, value: items.length }]}
        actions={[{ label: ui.newDoc, onClick: () => { resetForm(); setFormOpen(true); }, icon: <Plus className="h-4 w-4" /> }]}
        searchValue={search}
        onSearchChange={setSearch}
        pageSize={15}
        onPageSizeChange={() => {}}
        onReset={() => setSearch("")}
        tableTitle={ui.tableTitle}
        tableDescription={ui.tableDescription}
        totalCount={items.length}
        page={1}
        totalPages={1}
        onPrevPage={() => {}}
        onNextPage={() => {}}
        columns={[
          { key: "authorization_number", label: ui.number, sortable: true },
          { key: "shipment", label: ui.shipment, sortable: true },
          { key: "regime", label: ui.regime, sortable: true },
          { key: "status", label: ui.status, sortable: true },
        ]}
        onRowDoubleClick={(index) => { const ca = items[index]; if (ca) setViewing(ca); }}
        onRowLongPress={(index) => { const ca = items[index]; if (ca) editItem(ca); }}
      >
        {items.map((ca) => (
          <tr key={ca.id} className="border-b last:border-0">
            <td className="px-4 py-4">
              <div className="font-medium">{ca.authorization_number}</div>
            </td>
            <td className="px-4 py-4 text-sm text-muted-foreground">{ca.shipment_number || ui.noShipment}</td>
            <td className="px-4 py-4 text-sm text-muted-foreground">{ca.customs_regime_name || "—"}</td>
            <td className="px-4 py-4">
              <span className={`rounded-full px-2 py-1 text-xs font-medium ${getBadgeClass(ca.status, "status")}`}>{ca.status}</span>
            </td>
            <td className="px-4 py-4">
              <div className="flex flex-wrap justify-end gap-2">
                {ca.shipment ? <Link className={actionLinkClass} to={`/shipments/${ca.shipment}`}>Shipment</Link> : null}
                <button className="px-3 py-2 rounded border text-sm" onClick={() => editItem(ca)}>{ui.edit}</button>
                <button className="px-3 py-2 rounded border text-sm" onClick={() => setViewing(ca)}>{ui.detail}</button>
                <button className="px-3 py-2 rounded border text-sm" onClick={() => downloadPdf(`/customs-authorizations/${ca.id}/pdf/`, `CA-${ca.authorization_number}.pdf`)}>{ui.pdf}</button>
              </div>
            </td>
          </tr>
        ))}
      </PaginaListaGen>

      <GenericModal open={formOpen} onOpenChange={(open) => { if (!open) resetForm(); else setFormOpen(true); }} title={editing ? ui.editTitle : ui.createTitle} maxWidth="sm:max-w-4xl">
        <div className="max-h-[75vh] overflow-y-auto space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-medium">{editing ? ui.editTitle : ui.createTitle}</h2>
            {editing ? <button className="text-sm underline" onClick={resetForm}>{ui.cancelEdit}</button> : null}
          </div>
          {error ? <div className="rounded border border-destructive/40 bg-destructive/10 p-2 text-sm text-destructive">{error}</div> : null}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input className="border rounded px-3 py-2" placeholder="Authorization number *" value={form.authorization_number} onChange={(e) => setForm((p) => ({ ...p, authorization_number: e.target.value }))} />
            <select className="border rounded px-3 py-2" value={form.booking} onChange={(e) => setForm((p) => ({ ...p, booking: e.target.value }))}>
              <option value="">{`Booking ${ui.optional}`}</option>
              {bookings.map((b) => <option key={b.id} value={b.id}>{b.booking_number}</option>)}
            </select>
            <select className="border rounded px-3 py-2" value={form.shipment} onChange={(e) => setForm((p) => ({ ...p, shipment: e.target.value }))}>
              <option value="">{`Shipment ${ui.optional}`}</option>
              {shipments.map((s) => <option key={s.id} value={s.id}>{s.shipment_number}</option>)}
            </select>
            <select className="border rounded px-3 py-2" value={form.customs_regime} onChange={(e) => setForm((p) => ({ ...p, customs_regime: e.target.value }))}>
              <option value="">{`Customs regime ${ui.optional}`}</option>
              {regimes.map((r) => <option key={r.id} value={r.id}>{r.code} — {r.name}</option>)}
            </select>
            <select className="border rounded px-3 py-2" value={form.broker_party} onChange={(e) => setForm((p) => ({ ...p, broker_party: e.target.value }))}>
              <option value="">{`Broker ${ui.optional}`}</option>
              {parties.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <select className="border rounded px-3 py-2" value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value as CustomsAuthorization["status"] }))}>
              <option value="draft">Draft</option>
              <option value="requested">Requested</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="expired">Expired</option>
            </select>
            <input className="border rounded px-3 py-2" type="date" placeholder="Valid from" value={form.valid_from} onChange={(e) => setForm((p) => ({ ...p, valid_from: e.target.value }))} />
            <input className="border rounded px-3 py-2" type="date" placeholder="Valid to" value={form.valid_to} onChange={(e) => setForm((p) => ({ ...p, valid_to: e.target.value }))} />
          </div>
          <textarea className="border rounded px-3 py-2 w-full" placeholder="Notes" value={form.notes} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))} />
          <button className="px-4 py-2 rounded bg-primary text-primary-foreground disabled:opacity-50" onClick={() => void saveItem()} disabled={loading}>
            {editing ? ui.save : ui.newDoc}
          </button>
        </div>
      </GenericModal>

      <GenericModal open={!!viewing} onOpenChange={(open) => !open && setViewing(null)} title={ui.detail} maxWidth="sm:max-w-2xl">
        {viewing ? (
          <div className="max-h-[70vh] space-y-4 overflow-y-auto">
            <div className="rounded-lg border bg-card p-4">
              <h2 className="text-lg font-semibold">{viewing.authorization_number}</h2>
              <p className="text-sm text-muted-foreground">{viewing.customs_regime_name || "—"}</p>
              <span className={`rounded-full px-2 py-1 text-xs font-medium ${getBadgeClass(viewing.status, "status")}`}>{viewing.status}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {viewing.shipment ? <Link className={actionLinkClass} to={`/shipments/${viewing.shipment}`}>Shipment</Link> : null}
              <button className={actionLinkClass} onClick={() => downloadPdf(`/customs-authorizations/${viewing.id}/pdf/`, `CA-${viewing.authorization_number}.pdf`)}>{ui.pdf}</button>
            </div>
          </div>
        ) : null}
      </GenericModal>
    </>
  );
}
