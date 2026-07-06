import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "@/lib/api";
import { downloadPdf } from "@/lib/download-pdf";
import { PaginaListaGen } from "@/components/PaginaListaGen";
import { GenericModal } from "@/components/modals/GenericModal";
import { useI18n } from "@/i18n";
import type { PaginatedResponse, Party, RoadConsignmentNote, Shipment } from "@/lib/types";
import { Plus, Truck } from "lucide-react";

type CMRForm = {
  cmr_number: string;
  shipment: string;
  carrier_party: string;
  sender_party: string;
  consignee_party: string;
  place_of_taking_over: string;
  taking_over_date: string;
  place_of_delivery: string;
  vehicle_registration: string;
  successive_carriers: string;
  package_count: string;
  gross_weight: string;
  volume: string;
  goods_description: string;
  carrier_instructions: string;
  special_agreements: string;
  issue_date: string;
  notes: string;
};

const emptyForm: CMRForm = {
  cmr_number: "",
  shipment: "",
  carrier_party: "",
  sender_party: "",
  consignee_party: "",
  place_of_taking_over: "",
  taking_over_date: "",
  place_of_delivery: "",
  vehicle_registration: "",
  successive_carriers: "",
  package_count: "",
  gross_weight: "",
  volume: "",
  goods_description: "",
  carrier_instructions: "",
  special_agreements: "",
  issue_date: "",
  notes: "",
};

function unwrap<T>(data: PaginatedResponse<T> | T[]): T[] {
  return Array.isArray(data) ? data : data.results;
}

function num(value: string): number | null {
  return value.trim() === "" ? null : Number(value);
}

function payload(form: CMRForm) {
  return {
    cmr_number: form.cmr_number.trim(),
    shipment: form.shipment || null,
    carrier_party: form.carrier_party || null,
    sender_party: form.sender_party || null,
    consignee_party: form.consignee_party || null,
    place_of_taking_over: form.place_of_taking_over.trim(),
    taking_over_date: form.taking_over_date || null,
    place_of_delivery: form.place_of_delivery.trim(),
    vehicle_registration: form.vehicle_registration.trim(),
    successive_carriers: form.successive_carriers.trim(),
    package_count: num(form.package_count),
    gross_weight: num(form.gross_weight),
    volume: num(form.volume),
    goods_description: form.goods_description.trim(),
    carrier_instructions: form.carrier_instructions.trim(),
    special_agreements: form.special_agreements.trim(),
    issue_date: form.issue_date || null,
    notes: form.notes.trim(),
  };
}

const actionLinkClass = "rounded-md border px-3 py-2 text-sm hover:bg-muted";

export default function RoadConsignmentNotesPage() {
  const { locale } = useI18n();
  const isEs = locale === "es";
  const ui = {
    eyebrow: isEs ? "Documentación" : "Documentation",
    title: isEs ? "Cartas de porte (CMR)" : "Road consignment notes (CMR)",
    description: isEs ? "Cartas de porte por carretera vinculadas a shipments." : "Road consignment notes linked to shipments.",
    total: "CMR",
    newDoc: isEs ? "Nuevo CMR" : "New CMR",
    tableTitle: isEs ? "Directorio de CMR" : "CMR directory",
    tableDescription: isEs ? "Listado de cartas de porte con acciones rápidas." : "Consignment note list with quick actions.",
    number: isEs ? "Número" : "Number",
    shipment: "Shipment",
    vehicle: isEs ? "Vehículo" : "Vehicle",
    delivery: isEs ? "Entrega" : "Delivery",
    edit: isEs ? "Editar" : "Edit",
    detail: isEs ? "Detalle" : "Detail",
    pdf: isEs ? "Descargar PDF" : "Download PDF",
    createTitle: isEs ? "Crear CMR" : "Create CMR",
    editTitle: isEs ? "Editar CMR" : "Edit CMR",
    cancelEdit: isEs ? "Cancelar edición" : "Cancel edit",
    save: isEs ? "Guardar cambios" : "Save changes",
    noShipment: isEs ? "Sin shipment" : "No shipment",
    optional: isEs ? "(opcional)" : "(optional)",
  };

  const [notes, setNotes] = useState<RoadConsignmentNote[]>([]);
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [parties, setParties] = useState<Party[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<RoadConsignmentNote | null>(null);
  const [viewing, setViewing] = useState<RoadConsignmentNote | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<CMRForm>(emptyForm);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const params = search.trim() ? { search: search.trim(), page_size: 100 } : { page_size: 100 };
      const [notesRes, shipmentsRes, partiesRes] = await Promise.all([
        api.get<PaginatedResponse<RoadConsignmentNote> | RoadConsignmentNote[]>("/road-consignment-notes/", { params }).catch(() => ({ data: [] as any })),
        api.get<PaginatedResponse<Shipment> | Shipment[]>("/shipments/", { params: { page_size: 200 } }).catch(() => ({ data: [] as any })),
        api.get<PaginatedResponse<Party> | Party[]>("/parties/", { params: { page_size: 200, summary: 1 } }).catch(() => ({ data: [] as any })),
      ]);
      setNotes(unwrap(notesRes.data));
      setShipments(unwrap(shipmentsRes.data));
      setParties(unwrap(partiesRes.data));
    } catch (e: any) {
      setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error loading CMRs");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  function editNote(note: RoadConsignmentNote) {
    setViewing(null);
    setFormOpen(true);
    setEditing(note);
    setForm({
      cmr_number: note.cmr_number ?? "",
      shipment: note.shipment ?? "",
      carrier_party: note.carrier_party ?? "",
      sender_party: note.sender_party ?? "",
      consignee_party: note.consignee_party ?? "",
      place_of_taking_over: note.place_of_taking_over ?? "",
      taking_over_date: note.taking_over_date ?? "",
      place_of_delivery: note.place_of_delivery ?? "",
      vehicle_registration: note.vehicle_registration ?? "",
      successive_carriers: note.successive_carriers ?? "",
      package_count: note.package_count?.toString() ?? "",
      gross_weight: note.gross_weight ?? "",
      volume: note.volume ?? "",
      goods_description: note.goods_description ?? "",
      carrier_instructions: note.carrier_instructions ?? "",
      special_agreements: note.special_agreements ?? "",
      issue_date: note.issue_date ?? "",
      notes: note.notes ?? "",
    });
  }

  function resetForm() {
    setEditing(null);
    setForm(emptyForm);
    setFormOpen(false);
  }

  async function saveNote() {
    setError(null);
    if (!form.cmr_number.trim()) {
      setError("CMR number is required");
      return;
    }
    try {
      if (editing) {
        await api.patch(`/road-consignment-notes/${editing.id}/`, payload(form));
      } else {
        await api.post("/road-consignment-notes/", payload(form));
      }
      resetForm();
      await load();
    } catch (e: any) {
      setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error saving CMR");
    }
  }

  return (
    <>
      <PaginaListaGen
        eyebrow={ui.eyebrow}
        title={ui.title}
        icon={<Truck />}
        description={ui.description}
        stats={[{ label: ui.total, value: notes.length }]}
        actions={[{ label: ui.newDoc, onClick: () => { resetForm(); setFormOpen(true); }, icon: <Plus className="h-4 w-4" /> }]}
        searchValue={search}
        onSearchChange={setSearch}
        pageSize={15}
        onPageSizeChange={() => {}}
        onReset={() => setSearch("")}
        tableTitle={ui.tableTitle}
        tableDescription={ui.tableDescription}
        totalCount={notes.length}
        page={1}
        totalPages={1}
        onPrevPage={() => {}}
        onNextPage={() => {}}
        columns={[
          { key: "cmr_number", label: ui.number, sortable: true },
          { key: "shipment", label: ui.shipment, sortable: true },
          { key: "vehicle", label: ui.vehicle, sortable: true },
          { key: "delivery", label: ui.delivery, sortable: true },
        ]}
        onRowDoubleClick={(index) => { const n = notes[index]; if (n) setViewing(n); }}
        onRowLongPress={(index) => { const n = notes[index]; if (n) editNote(n); }}
      >
        {notes.map((note) => (
          <tr key={note.id} className="border-b last:border-0">
            <td className="px-4 py-4">
              <div className="font-medium">{note.cmr_number}</div>
            </td>
            <td className="px-4 py-4 text-sm text-muted-foreground">{note.shipment_number || ui.noShipment}</td>
            <td className="px-4 py-4 text-sm text-muted-foreground">{note.vehicle_registration || "—"}</td>
            <td className="px-4 py-4 text-sm text-muted-foreground">{note.place_of_delivery || "—"}</td>
            <td className="px-4 py-4">
              <div className="flex flex-wrap justify-end gap-2">
                {note.shipment ? <Link className={actionLinkClass} to={`/shipments/${note.shipment}`}>Shipment</Link> : null}
                <button className="px-3 py-2 rounded border text-sm" onClick={() => editNote(note)}>{ui.edit}</button>
                <button className="px-3 py-2 rounded border text-sm" onClick={() => setViewing(note)}>{ui.detail}</button>
                <button className="px-3 py-2 rounded border text-sm" onClick={() => downloadPdf(`/road-consignment-notes/${note.id}/pdf/`, `CMR-${note.cmr_number}.pdf`)}>{ui.pdf}</button>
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
            <input className="border rounded px-3 py-2" placeholder="CMR number *" value={form.cmr_number} onChange={(e) => setForm((p) => ({ ...p, cmr_number: e.target.value }))} />
            <select className="border rounded px-3 py-2" value={form.shipment} onChange={(e) => setForm((p) => ({ ...p, shipment: e.target.value }))}>
              <option value="">{`Shipment ${ui.optional}`}</option>
              {shipments.map((s) => <option key={s.id} value={s.id}>{s.shipment_number}</option>)}
            </select>
            <select className="border rounded px-3 py-2" value={form.carrier_party} onChange={(e) => setForm((p) => ({ ...p, carrier_party: e.target.value }))}>
              <option value="">{`Carrier ${ui.optional}`}</option>
              {parties.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <select className="border rounded px-3 py-2" value={form.sender_party} onChange={(e) => setForm((p) => ({ ...p, sender_party: e.target.value }))}>
              <option value="">{`Sender ${ui.optional}`}</option>
              {parties.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <select className="border rounded px-3 py-2" value={form.consignee_party} onChange={(e) => setForm((p) => ({ ...p, consignee_party: e.target.value }))}>
              <option value="">{`Consignee ${ui.optional}`}</option>
              {parties.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <input className="border rounded px-3 py-2" placeholder="Place of taking over" value={form.place_of_taking_over} onChange={(e) => setForm((p) => ({ ...p, place_of_taking_over: e.target.value }))} />
            <input className="border rounded px-3 py-2" type="date" value={form.taking_over_date} onChange={(e) => setForm((p) => ({ ...p, taking_over_date: e.target.value }))} />
            <input className="border rounded px-3 py-2" placeholder="Place of delivery" value={form.place_of_delivery} onChange={(e) => setForm((p) => ({ ...p, place_of_delivery: e.target.value }))} />
            <input className="border rounded px-3 py-2" placeholder="Vehicle registration" value={form.vehicle_registration} onChange={(e) => setForm((p) => ({ ...p, vehicle_registration: e.target.value }))} />
            <input className="border rounded px-3 py-2" type="number" placeholder="Package count" value={form.package_count} onChange={(e) => setForm((p) => ({ ...p, package_count: e.target.value }))} />
            <input className="border rounded px-3 py-2" type="number" placeholder="Gross weight (kg)" value={form.gross_weight} onChange={(e) => setForm((p) => ({ ...p, gross_weight: e.target.value }))} />
            <input className="border rounded px-3 py-2" type="number" placeholder="Volume (m3)" value={form.volume} onChange={(e) => setForm((p) => ({ ...p, volume: e.target.value }))} />
            <input className="border rounded px-3 py-2" type="date" value={form.issue_date} onChange={(e) => setForm((p) => ({ ...p, issue_date: e.target.value }))} />
          </div>
          <textarea className="border rounded px-3 py-2 w-full" placeholder="Successive carriers" value={form.successive_carriers} onChange={(e) => setForm((p) => ({ ...p, successive_carriers: e.target.value }))} />
          <textarea className="border rounded px-3 py-2 w-full" placeholder="Goods description" value={form.goods_description} onChange={(e) => setForm((p) => ({ ...p, goods_description: e.target.value }))} />
          <textarea className="border rounded px-3 py-2 w-full" placeholder="Carrier instructions" value={form.carrier_instructions} onChange={(e) => setForm((p) => ({ ...p, carrier_instructions: e.target.value }))} />
          <textarea className="border rounded px-3 py-2 w-full" placeholder="Special agreements" value={form.special_agreements} onChange={(e) => setForm((p) => ({ ...p, special_agreements: e.target.value }))} />
          <textarea className="border rounded px-3 py-2 w-full" placeholder="Notes" value={form.notes} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))} />
          <button className="px-4 py-2 rounded bg-primary text-primary-foreground disabled:opacity-50" onClick={() => void saveNote()} disabled={loading}>
            {editing ? ui.save : ui.newDoc}
          </button>
        </div>
      </GenericModal>

      <GenericModal open={!!viewing} onOpenChange={(open) => !open && setViewing(null)} title={ui.detail} maxWidth="sm:max-w-2xl">
        {viewing ? (
          <div className="max-h-[70vh] space-y-4 overflow-y-auto">
            <div className="rounded-lg border bg-card p-4">
              <h2 className="text-lg font-semibold">{viewing.cmr_number}</h2>
              <p className="text-sm text-muted-foreground">{viewing.place_of_taking_over} → {viewing.place_of_delivery}</p>
              <p className="text-sm text-muted-foreground">{viewing.vehicle_registration}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {viewing.shipment ? <Link className={actionLinkClass} to={`/shipments/${viewing.shipment}`}>Shipment</Link> : null}
              <button className={actionLinkClass} onClick={() => downloadPdf(`/road-consignment-notes/${viewing.id}/pdf/`, `CMR-${viewing.cmr_number}.pdf`)}>{ui.pdf}</button>
            </div>
          </div>
        ) : null}
      </GenericModal>
    </>
  );
}
