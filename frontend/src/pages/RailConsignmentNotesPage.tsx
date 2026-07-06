import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "@/lib/api";
import { downloadPdf } from "@/lib/download-pdf";
import { PaginaListaGen } from "@/components/PaginaListaGen";
import { GenericModal } from "@/components/modals/GenericModal";
import { useI18n } from "@/i18n";
import type { PaginatedResponse, Party, RailConsignmentNote, Shipment } from "@/lib/types";
import { Plus, TrainFront } from "lucide-react";

type CIMForm = {
  cim_number: string;
  shipment: string;
  carrier_party: string;
  consignor_party: string;
  consignee_party: string;
  forwarding_station: string;
  destination_station: string;
  wagon_number: string;
  tare_weight: string;
  gross_weight: string;
  volume: string;
  goods_description: string;
  issue_date: string;
  notes: string;
};

const emptyForm: CIMForm = {
  cim_number: "",
  shipment: "",
  carrier_party: "",
  consignor_party: "",
  consignee_party: "",
  forwarding_station: "",
  destination_station: "",
  wagon_number: "",
  tare_weight: "",
  gross_weight: "",
  volume: "",
  goods_description: "",
  issue_date: "",
  notes: "",
};

function unwrap<T>(data: PaginatedResponse<T> | T[]): T[] {
  return Array.isArray(data) ? data : data.results;
}

function num(value: string): number | null {
  return value.trim() === "" ? null : Number(value);
}

function payload(form: CIMForm) {
  return {
    cim_number: form.cim_number.trim(),
    shipment: form.shipment || null,
    carrier_party: form.carrier_party || null,
    consignor_party: form.consignor_party || null,
    consignee_party: form.consignee_party || null,
    forwarding_station: form.forwarding_station.trim(),
    destination_station: form.destination_station.trim(),
    wagon_number: form.wagon_number.trim(),
    tare_weight: num(form.tare_weight),
    gross_weight: num(form.gross_weight),
    volume: num(form.volume),
    goods_description: form.goods_description.trim(),
    issue_date: form.issue_date || null,
    notes: form.notes.trim(),
  };
}

const actionLinkClass = "rounded-md border px-3 py-2 text-sm hover:bg-muted";

export default function RailConsignmentNotesPage() {
  const { locale } = useI18n();
  const isEs = locale === "es";
  const ui = {
    eyebrow: isEs ? "Documentación" : "Documentation",
    title: isEs ? "Cartas de porte ferroviarias (CIM)" : "Rail consignment notes (CIM)",
    description: isEs ? "Cartas de porte ferroviarias vinculadas a shipments." : "Rail consignment notes linked to shipments.",
    total: "CIM",
    newDoc: isEs ? "Nuevo CIM" : "New CIM",
    tableTitle: isEs ? "Directorio de CIM" : "CIM directory",
    tableDescription: isEs ? "Listado de cartas de porte ferroviarias con acciones rápidas." : "Rail consignment note list with quick actions.",
    number: isEs ? "Número" : "Number",
    shipment: "Shipment",
    wagon: isEs ? "Vagón" : "Wagon",
    route: isEs ? "Ruta" : "Route",
    edit: isEs ? "Editar" : "Edit",
    detail: isEs ? "Detalle" : "Detail",
    pdf: isEs ? "Descargar PDF" : "Download PDF",
    createTitle: isEs ? "Crear CIM" : "Create CIM",
    editTitle: isEs ? "Editar CIM" : "Edit CIM",
    cancelEdit: isEs ? "Cancelar edición" : "Cancel edit",
    save: isEs ? "Guardar cambios" : "Save changes",
    noShipment: isEs ? "Sin shipment" : "No shipment",
    optional: isEs ? "(opcional)" : "(optional)",
  };

  const [notes, setNotes] = useState<RailConsignmentNote[]>([]);
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [parties, setParties] = useState<Party[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<RailConsignmentNote | null>(null);
  const [viewing, setViewing] = useState<RailConsignmentNote | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<CIMForm>(emptyForm);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const params = search.trim() ? { search: search.trim(), page_size: 100 } : { page_size: 100 };
      const [notesRes, shipmentsRes, partiesRes] = await Promise.all([
        api.get<PaginatedResponse<RailConsignmentNote> | RailConsignmentNote[]>("/rail-consignment-notes/", { params }).catch(() => ({ data: [] as any })),
        api.get<PaginatedResponse<Shipment> | Shipment[]>("/shipments/", { params: { page_size: 200 } }).catch(() => ({ data: [] as any })),
        api.get<PaginatedResponse<Party> | Party[]>("/parties/", { params: { page_size: 200, summary: 1 } }).catch(() => ({ data: [] as any })),
      ]);
      setNotes(unwrap(notesRes.data));
      setShipments(unwrap(shipmentsRes.data));
      setParties(unwrap(partiesRes.data));
    } catch (e: any) {
      setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error loading CIMs");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  function editNote(note: RailConsignmentNote) {
    setViewing(null);
    setFormOpen(true);
    setEditing(note);
    setForm({
      cim_number: note.cim_number ?? "",
      shipment: note.shipment ?? "",
      carrier_party: note.carrier_party ?? "",
      consignor_party: note.consignor_party ?? "",
      consignee_party: note.consignee_party ?? "",
      forwarding_station: note.forwarding_station ?? "",
      destination_station: note.destination_station ?? "",
      wagon_number: note.wagon_number ?? "",
      tare_weight: note.tare_weight ?? "",
      gross_weight: note.gross_weight ?? "",
      volume: note.volume ?? "",
      goods_description: note.goods_description ?? "",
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
    if (!form.cim_number.trim()) {
      setError("CIM number is required");
      return;
    }
    try {
      if (editing) {
        await api.patch(`/rail-consignment-notes/${editing.id}/`, payload(form));
      } else {
        await api.post("/rail-consignment-notes/", payload(form));
      }
      resetForm();
      await load();
    } catch (e: any) {
      setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error saving CIM");
    }
  }

  return (
    <>
      <PaginaListaGen
        eyebrow={ui.eyebrow}
        title={ui.title}
        icon={<TrainFront />}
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
          { key: "cim_number", label: ui.number, sortable: true },
          { key: "shipment", label: ui.shipment, sortable: true },
          { key: "wagon", label: ui.wagon, sortable: true },
          { key: "route", label: ui.route, sortable: true },
        ]}
        onRowDoubleClick={(index) => { const n = notes[index]; if (n) setViewing(n); }}
        onRowLongPress={(index) => { const n = notes[index]; if (n) editNote(n); }}
      >
        {notes.map((note) => (
          <tr key={note.id} className="border-b last:border-0">
            <td className="px-4 py-4">
              <div className="font-medium">{note.cim_number}</div>
            </td>
            <td className="px-4 py-4 text-sm text-muted-foreground">{note.shipment_number || ui.noShipment}</td>
            <td className="px-4 py-4 text-sm text-muted-foreground">{note.wagon_number || "—"}</td>
            <td className="px-4 py-4 text-sm text-muted-foreground">{note.forwarding_station} → {note.destination_station}</td>
            <td className="px-4 py-4">
              <div className="flex flex-wrap justify-end gap-2">
                {note.shipment ? <Link className={actionLinkClass} to={`/shipments/${note.shipment}`}>Shipment</Link> : null}
                <button className="px-3 py-2 rounded border text-sm" onClick={() => editNote(note)}>{ui.edit}</button>
                <button className="px-3 py-2 rounded border text-sm" onClick={() => setViewing(note)}>{ui.detail}</button>
                <button className="px-3 py-2 rounded border text-sm" onClick={() => downloadPdf(`/rail-consignment-notes/${note.id}/pdf/`, `CIM-${note.cim_number}.pdf`)}>{ui.pdf}</button>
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
            <input className="border rounded px-3 py-2" placeholder="CIM number *" value={form.cim_number} onChange={(e) => setForm((p) => ({ ...p, cim_number: e.target.value }))} />
            <select className="border rounded px-3 py-2" value={form.shipment} onChange={(e) => setForm((p) => ({ ...p, shipment: e.target.value }))}>
              <option value="">{`Shipment ${ui.optional}`}</option>
              {shipments.map((s) => <option key={s.id} value={s.id}>{s.shipment_number}</option>)}
            </select>
            <select className="border rounded px-3 py-2" value={form.carrier_party} onChange={(e) => setForm((p) => ({ ...p, carrier_party: e.target.value }))}>
              <option value="">{`Carrier ${ui.optional}`}</option>
              {parties.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <select className="border rounded px-3 py-2" value={form.consignor_party} onChange={(e) => setForm((p) => ({ ...p, consignor_party: e.target.value }))}>
              <option value="">{`Consignor ${ui.optional}`}</option>
              {parties.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <select className="border rounded px-3 py-2" value={form.consignee_party} onChange={(e) => setForm((p) => ({ ...p, consignee_party: e.target.value }))}>
              <option value="">{`Consignee ${ui.optional}`}</option>
              {parties.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <input className="border rounded px-3 py-2" placeholder="Forwarding station" value={form.forwarding_station} onChange={(e) => setForm((p) => ({ ...p, forwarding_station: e.target.value }))} />
            <input className="border rounded px-3 py-2" placeholder="Destination station" value={form.destination_station} onChange={(e) => setForm((p) => ({ ...p, destination_station: e.target.value }))} />
            <input className="border rounded px-3 py-2" placeholder="Wagon number" value={form.wagon_number} onChange={(e) => setForm((p) => ({ ...p, wagon_number: e.target.value }))} />
            <input className="border rounded px-3 py-2" type="number" placeholder="Tare weight (kg)" value={form.tare_weight} onChange={(e) => setForm((p) => ({ ...p, tare_weight: e.target.value }))} />
            <input className="border rounded px-3 py-2" type="number" placeholder="Gross weight (kg)" value={form.gross_weight} onChange={(e) => setForm((p) => ({ ...p, gross_weight: e.target.value }))} />
            <input className="border rounded px-3 py-2" type="number" placeholder="Volume (m3)" value={form.volume} onChange={(e) => setForm((p) => ({ ...p, volume: e.target.value }))} />
            <input className="border rounded px-3 py-2" type="date" value={form.issue_date} onChange={(e) => setForm((p) => ({ ...p, issue_date: e.target.value }))} />
          </div>
          <textarea className="border rounded px-3 py-2 w-full" placeholder="Goods description" value={form.goods_description} onChange={(e) => setForm((p) => ({ ...p, goods_description: e.target.value }))} />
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
              <h2 className="text-lg font-semibold">{viewing.cim_number}</h2>
              <p className="text-sm text-muted-foreground">{viewing.forwarding_station} → {viewing.destination_station}</p>
              <p className="text-sm text-muted-foreground">{viewing.wagon_number}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {viewing.shipment ? <Link className={actionLinkClass} to={`/shipments/${viewing.shipment}`}>Shipment</Link> : null}
              <button className={actionLinkClass} onClick={() => downloadPdf(`/rail-consignment-notes/${viewing.id}/pdf/`, `CIM-${viewing.cim_number}.pdf`)}>{ui.pdf}</button>
            </div>
          </div>
        ) : null}
      </GenericModal>
    </>
  );
}
