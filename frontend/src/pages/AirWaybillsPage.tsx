import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api from "@/lib/api";
import { downloadPdf } from "@/lib/download-pdf";
import { PaginaListaGen } from "@/components/PaginaListaGen";
import { GenericModal } from "@/components/modals/GenericModal";
import { useI18n } from "@/i18n";
import type { AirWaybill, Location, PaginatedResponse, Party, Shipment } from "@/lib/types";
import { Plane, Plus } from "lucide-react";

type AWBForm = {
  awb_number: string;
  awb_type: AirWaybill["awb_type"];
  charges_code: AirWaybill["charges_code"];
  shipment: string;
  issuing_carrier_party: string;
  issuing_agent_party: string;
  shipper_party: string;
  consignee_party: string;
  notify_party: string;
  airport_of_departure: string;
  airport_of_destination: string;
  flight_number: string;
  flight_date: string;
  pieces: string;
  gross_weight: string;
  chargeable_weight: string;
  volume: string;
  rate_class: string;
  commodity_description: string;
  declared_value_carriage: string;
  declared_value_customs: string;
  freight_charges: string;
  other_charges: string;
  issue_date: string;
  notes: string;
};

const emptyForm: AWBForm = {
  awb_number: "",
  awb_type: "HAWB",
  charges_code: "PP",
  shipment: "",
  issuing_carrier_party: "",
  issuing_agent_party: "",
  shipper_party: "",
  consignee_party: "",
  notify_party: "",
  airport_of_departure: "",
  airport_of_destination: "",
  flight_number: "",
  flight_date: "",
  pieces: "",
  gross_weight: "",
  chargeable_weight: "",
  volume: "",
  rate_class: "",
  commodity_description: "",
  declared_value_carriage: "",
  declared_value_customs: "",
  freight_charges: "",
  other_charges: "",
  issue_date: "",
  notes: "",
};

function unwrap<T>(data: PaginatedResponse<T> | T[]): T[] {
  return Array.isArray(data) ? data : data.results;
}

function num(value: string): number | null {
  return value.trim() === "" ? null : Number(value);
}

function payload(form: AWBForm) {
  return {
    awb_number: form.awb_number.trim(),
    awb_type: form.awb_type,
    charges_code: form.charges_code,
    shipment: form.shipment || null,
    issuing_carrier_party: form.issuing_carrier_party || null,
    issuing_agent_party: form.issuing_agent_party || null,
    shipper_party: form.shipper_party || null,
    consignee_party: form.consignee_party || null,
    notify_party: form.notify_party || null,
    airport_of_departure: form.airport_of_departure || null,
    airport_of_destination: form.airport_of_destination || null,
    flight_number: form.flight_number.trim(),
    flight_date: form.flight_date || null,
    pieces: num(form.pieces),
    gross_weight: num(form.gross_weight),
    chargeable_weight: num(form.chargeable_weight),
    volume: num(form.volume),
    rate_class: form.rate_class.trim(),
    commodity_description: form.commodity_description.trim(),
    declared_value_carriage: num(form.declared_value_carriage),
    declared_value_customs: num(form.declared_value_customs),
    freight_charges: num(form.freight_charges),
    other_charges: num(form.other_charges),
    issue_date: form.issue_date || null,
    notes: form.notes.trim(),
  };
}

const actionLinkClass = "rounded-md border px-3 py-2 text-sm hover:bg-muted";

export default function AirWaybillsPage() {
  const { locale } = useI18n();
  const isEs = locale === "es";
  const ui = {
    eyebrow: isEs ? "Documentación" : "Documentation",
    title: "Air Waybills (AWB)",
    description: isEs ? "Cartas de porte aéreo (MAWB/HAWB) vinculadas a shipments." : "Air waybills (MAWB/HAWB) linked to shipments.",
    total: isEs ? "AWB" : "AWB",
    mawb: "MAWB",
    hawb: "HAWB",
    newAwb: isEs ? "Nuevo AWB" : "New AWB",
    tableTitle: isEs ? "Directorio de AWB" : "AWB directory",
    tableDescription: isEs ? "Listado de air waybills con acciones rápidas." : "Air waybill list with quick actions.",
    number: isEs ? "Número" : "Number",
    type: isEs ? "Tipo" : "Type",
    shipment: "Shipment",
    flight: isEs ? "Vuelo" : "Flight",
    edit: isEs ? "Editar" : "Edit",
    detail: isEs ? "Detalle" : "Detail",
    pdf: isEs ? "Descargar PDF" : "Download PDF",
    createTitle: isEs ? "Crear AWB" : "Create AWB",
    editTitle: isEs ? "Editar AWB" : "Edit AWB",
    cancelEdit: isEs ? "Cancelar edición" : "Cancel edit",
    save: isEs ? "Guardar cambios" : "Save changes",
    noShipment: isEs ? "Sin shipment" : "No shipment",
    optional: isEs ? "(opcional)" : "(optional)",
  };

  const [awbs, setAwbs] = useState<AirWaybill[]>([]);
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [parties, setParties] = useState<Party[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<AirWaybill | null>(null);
  const [viewing, setViewing] = useState<AirWaybill | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<AWBForm>(emptyForm);

  const mawbCount = useMemo(() => awbs.filter((a) => a.awb_type === "MAWB").length, [awbs]);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const params = search.trim() ? { search: search.trim(), page_size: 100 } : { page_size: 100 };
      const [awbRes, shipmentsRes, locationsRes, partiesRes] = await Promise.all([
        api.get<PaginatedResponse<AirWaybill> | AirWaybill[]>("/air-waybills/", { params }).catch(() => ({ data: [] as any })),
        api.get<PaginatedResponse<Shipment> | Shipment[]>("/shipments/", { params: { page_size: 200 } }).catch(() => ({ data: [] as any })),
        api.get<PaginatedResponse<Location> | Location[]>("/locations/", { params: { page_size: 300 } }).catch(() => ({ data: [] as any })),
        api.get<PaginatedResponse<Party> | Party[]>("/parties/", { params: { page_size: 200, summary: 1 } }).catch(() => ({ data: [] as any })),
      ]);
      setAwbs(unwrap(awbRes.data));
      setShipments(unwrap(shipmentsRes.data));
      setLocations(unwrap(locationsRes.data));
      setParties(unwrap(partiesRes.data));
    } catch (e: any) {
      setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error loading AWBs");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  function editAwb(awb: AirWaybill) {
    setViewing(null);
    setFormOpen(true);
    setEditing(awb);
    setForm({
      awb_number: awb.awb_number ?? "",
      awb_type: awb.awb_type ?? "HAWB",
      charges_code: awb.charges_code ?? "PP",
      shipment: awb.shipment ?? "",
      issuing_carrier_party: awb.issuing_carrier_party ?? "",
      issuing_agent_party: awb.issuing_agent_party ?? "",
      shipper_party: awb.shipper_party ?? "",
      consignee_party: awb.consignee_party ?? "",
      notify_party: awb.notify_party ?? "",
      airport_of_departure: awb.airport_of_departure ?? "",
      airport_of_destination: awb.airport_of_destination ?? "",
      flight_number: awb.flight_number ?? "",
      flight_date: awb.flight_date ?? "",
      pieces: awb.pieces?.toString() ?? "",
      gross_weight: awb.gross_weight ?? "",
      chargeable_weight: awb.chargeable_weight ?? "",
      volume: awb.volume ?? "",
      rate_class: awb.rate_class ?? "",
      commodity_description: awb.commodity_description ?? "",
      declared_value_carriage: awb.declared_value_carriage ?? "",
      declared_value_customs: awb.declared_value_customs ?? "",
      freight_charges: awb.freight_charges ?? "",
      other_charges: awb.other_charges ?? "",
      issue_date: awb.issue_date ?? "",
      notes: awb.notes ?? "",
    });
  }

  function resetForm() {
    setEditing(null);
    setForm(emptyForm);
    setFormOpen(false);
  }

  async function saveAwb() {
    setError(null);
    if (!form.awb_number.trim()) {
      setError("AWB number is required");
      return;
    }
    try {
      if (editing) {
        await api.patch(`/air-waybills/${editing.id}/`, payload(form));
      } else {
        await api.post("/air-waybills/", payload(form));
      }
      resetForm();
      await load();
    } catch (e: any) {
      setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error saving AWB");
    }
  }

  return (
    <>
      <PaginaListaGen
        eyebrow={ui.eyebrow}
        title={ui.title}
        icon={<Plane />}
        description={ui.description}
        stats={[
          { label: ui.total, value: awbs.length },
          { label: ui.mawb, value: mawbCount },
          { label: ui.hawb, value: awbs.length - mawbCount },
        ]}
        actions={[{ label: ui.newAwb, onClick: () => { resetForm(); setFormOpen(true); }, icon: <Plus className="h-4 w-4" /> }]}
        searchValue={search}
        onSearchChange={setSearch}
        pageSize={15}
        onPageSizeChange={() => {}}
        onReset={() => setSearch("")}
        tableTitle={ui.tableTitle}
        tableDescription={ui.tableDescription}
        totalCount={awbs.length}
        page={1}
        totalPages={1}
        onPrevPage={() => {}}
        onNextPage={() => {}}
        columns={[
          { key: "awb_number", label: ui.number, sortable: true },
          { key: "type", label: ui.type, sortable: true },
          { key: "shipment", label: ui.shipment, sortable: true },
          { key: "flight", label: ui.flight, sortable: true },
        ]}
        onRowDoubleClick={(index) => { const awb = awbs[index]; if (awb) setViewing(awb); }}
        onRowLongPress={(index) => { const awb = awbs[index]; if (awb) editAwb(awb); }}
      >
        {awbs.map((awb) => (
          <tr key={awb.id} className="border-b last:border-0">
            <td className="px-4 py-4">
              <div className="font-medium">{awb.awb_number}</div>
            </td>
            <td className="px-4 py-4 text-sm text-muted-foreground">{awb.awb_type}</td>
            <td className="px-4 py-4 text-sm text-muted-foreground">{awb.shipment_number || ui.noShipment}</td>
            <td className="px-4 py-4 text-sm text-muted-foreground">{awb.flight_number || "—"}</td>
            <td className="px-4 py-4">
              <div className="flex flex-wrap justify-end gap-2">
                {awb.shipment ? <Link className={actionLinkClass} to={`/shipments/${awb.shipment}`}>Shipment</Link> : null}
                <button className="px-3 py-2 rounded border text-sm" onClick={() => editAwb(awb)}>{ui.edit}</button>
                <button className="px-3 py-2 rounded border text-sm" onClick={() => setViewing(awb)}>{ui.detail}</button>
                <button className="px-3 py-2 rounded border text-sm" onClick={() => downloadPdf(`/air-waybills/${awb.id}/pdf/`, `AWB-${awb.awb_number}.pdf`)}>{ui.pdf}</button>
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
            <input className="border rounded px-3 py-2" placeholder="AWB number *" value={form.awb_number} onChange={(e) => setForm((p) => ({ ...p, awb_number: e.target.value }))} />
            <select className="border rounded px-3 py-2" value={form.awb_type} onChange={(e) => setForm((p) => ({ ...p, awb_type: e.target.value as AirWaybill["awb_type"] }))}>
              <option value="HAWB">House Air Waybill</option>
              <option value="MAWB">Master Air Waybill</option>
            </select>
            <select className="border rounded px-3 py-2" value={form.charges_code} onChange={(e) => setForm((p) => ({ ...p, charges_code: e.target.value as AirWaybill["charges_code"] }))}>
              <option value="PP">Prepaid</option>
              <option value="CC">Collect</option>
            </select>
            <select className="border rounded px-3 py-2" value={form.shipment} onChange={(e) => setForm((p) => ({ ...p, shipment: e.target.value }))}>
              <option value="">{`Shipment ${ui.optional}`}</option>
              {shipments.map((s) => <option key={s.id} value={s.id}>{s.shipment_number}</option>)}
            </select>
            <select className="border rounded px-3 py-2" value={form.issuing_carrier_party} onChange={(e) => setForm((p) => ({ ...p, issuing_carrier_party: e.target.value }))}>
              <option value="">{`Issuing carrier ${ui.optional}`}</option>
              {parties.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <select className="border rounded px-3 py-2" value={form.issuing_agent_party} onChange={(e) => setForm((p) => ({ ...p, issuing_agent_party: e.target.value }))}>
              <option value="">{`Issuing agent ${ui.optional}`}</option>
              {parties.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <select className="border rounded px-3 py-2" value={form.shipper_party} onChange={(e) => setForm((p) => ({ ...p, shipper_party: e.target.value }))}>
              <option value="">{`Shipper ${ui.optional}`}</option>
              {parties.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <select className="border rounded px-3 py-2" value={form.consignee_party} onChange={(e) => setForm((p) => ({ ...p, consignee_party: e.target.value }))}>
              <option value="">{`Consignee ${ui.optional}`}</option>
              {parties.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <select className="border rounded px-3 py-2" value={form.notify_party} onChange={(e) => setForm((p) => ({ ...p, notify_party: e.target.value }))}>
              <option value="">{`Notify party ${ui.optional}`}</option>
              {parties.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <select className="border rounded px-3 py-2" value={form.airport_of_departure} onChange={(e) => setForm((p) => ({ ...p, airport_of_departure: e.target.value }))}>
              <option value="">{`Airport of departure ${ui.optional}`}</option>
              {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
            <select className="border rounded px-3 py-2" value={form.airport_of_destination} onChange={(e) => setForm((p) => ({ ...p, airport_of_destination: e.target.value }))}>
              <option value="">{`Airport of destination ${ui.optional}`}</option>
              {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
            <input className="border rounded px-3 py-2" placeholder="Flight number" value={form.flight_number} onChange={(e) => setForm((p) => ({ ...p, flight_number: e.target.value }))} />
            <input className="border rounded px-3 py-2" type="date" value={form.flight_date} onChange={(e) => setForm((p) => ({ ...p, flight_date: e.target.value }))} />
            <input className="border rounded px-3 py-2" type="number" placeholder="Pieces" value={form.pieces} onChange={(e) => setForm((p) => ({ ...p, pieces: e.target.value }))} />
            <input className="border rounded px-3 py-2" type="number" placeholder="Gross weight (kg)" value={form.gross_weight} onChange={(e) => setForm((p) => ({ ...p, gross_weight: e.target.value }))} />
            <input className="border rounded px-3 py-2" type="number" placeholder="Chargeable weight (kg)" value={form.chargeable_weight} onChange={(e) => setForm((p) => ({ ...p, chargeable_weight: e.target.value }))} />
            <input className="border rounded px-3 py-2" type="number" placeholder="Volume (m3)" value={form.volume} onChange={(e) => setForm((p) => ({ ...p, volume: e.target.value }))} />
            <input className="border rounded px-3 py-2" placeholder="Rate class" value={form.rate_class} onChange={(e) => setForm((p) => ({ ...p, rate_class: e.target.value }))} />
            <input className="border rounded px-3 py-2" type="number" placeholder="Declared value (carriage)" value={form.declared_value_carriage} onChange={(e) => setForm((p) => ({ ...p, declared_value_carriage: e.target.value }))} />
            <input className="border rounded px-3 py-2" type="number" placeholder="Declared value (customs)" value={form.declared_value_customs} onChange={(e) => setForm((p) => ({ ...p, declared_value_customs: e.target.value }))} />
            <input className="border rounded px-3 py-2" type="number" placeholder="Freight charges" value={form.freight_charges} onChange={(e) => setForm((p) => ({ ...p, freight_charges: e.target.value }))} />
            <input className="border rounded px-3 py-2" type="number" placeholder="Other charges" value={form.other_charges} onChange={(e) => setForm((p) => ({ ...p, other_charges: e.target.value }))} />
            <input className="border rounded px-3 py-2" type="date" value={form.issue_date} onChange={(e) => setForm((p) => ({ ...p, issue_date: e.target.value }))} />
          </div>
          <textarea className="border rounded px-3 py-2 w-full" placeholder="Commodity description" value={form.commodity_description} onChange={(e) => setForm((p) => ({ ...p, commodity_description: e.target.value }))} />
          <textarea className="border rounded px-3 py-2 w-full" placeholder="Notes" value={form.notes} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))} />
          <button className="px-4 py-2 rounded bg-primary text-primary-foreground disabled:opacity-50" onClick={() => void saveAwb()} disabled={loading}>
            {editing ? ui.save : ui.newAwb}
          </button>
        </div>
      </GenericModal>

      <GenericModal open={!!viewing} onOpenChange={(open) => !open && setViewing(null)} title={ui.detail} maxWidth="sm:max-w-2xl">
        {viewing ? (
          <div className="max-h-[70vh] space-y-4 overflow-y-auto">
            <div className="rounded-lg border bg-card p-4">
              <h2 className="text-lg font-semibold">{viewing.awb_number}</h2>
              <p className="text-sm text-muted-foreground">{viewing.awb_type} · {viewing.charges_code}</p>
              <p className="text-sm text-muted-foreground">{viewing.flight_number} {viewing.flight_date ? `(${viewing.flight_date})` : ""}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {viewing.shipment ? <Link className={actionLinkClass} to={`/shipments/${viewing.shipment}`}>Shipment</Link> : null}
              <button className={actionLinkClass} onClick={() => downloadPdf(`/air-waybills/${viewing.id}/pdf/`, `AWB-${viewing.awb_number}.pdf`)}>{ui.pdf}</button>
            </div>
          </div>
        ) : null}
      </GenericModal>
    </>
  );
}
