import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api from "@/lib/api";
import { PaginaListaGen } from "@/components/PaginaListaGen";
import { GenericModal } from "@/components/modals/GenericModal";
import { useI18n } from "@/i18n";
import { useCatalog } from "@/i18n/hooks";
import type { BillOfLading, Container, PaginatedResponse, Party, Shipment } from "@/lib/types";
import { getBadgeClass } from "@/lib/badge-utils";
import { Plus, ScrollText } from "lucide-react";

type BillOfLadingForm = {
  bl_number: string;
  bl_type: BillOfLading["bl_type"];
  release_status: BillOfLading["release_status"];
  shipment: string;
  customer_party: string;
  shipper_party: string;
  consignee_party: string;
  notify_party: string;
  containers: string[];
  issue_date: string;
  notes: string;
};

const emptyForm: BillOfLadingForm = {
  bl_number: "",
  bl_type: "HBL",
  release_status: "draft",
  shipment: "",
  customer_party: "",
  shipper_party: "",
  consignee_party: "",
  notify_party: "",
  containers: [],
  issue_date: "",
  notes: "",
};

function unwrap<T>(data: PaginatedResponse<T> | T[]): T[] {
  return Array.isArray(data) ? data : data.results;
}

function billOfLadingPayload(form: BillOfLadingForm) {
  return {
    bl_number: form.bl_number.trim(),
    bl_type: form.bl_type,
    release_status: form.release_status,
    shipment: form.shipment || null,
    customer_party: form.customer_party || null,
    shipper_party: form.shipper_party || null,
    consignee_party: form.consignee_party || null,
    notify_party: form.notify_party || null,
    containers: form.containers,
    issue_date: form.issue_date || null,
    notes: form.notes.trim(),
  };
}

const actionLinkClass = "rounded-md border px-3 py-2 text-sm hover:bg-muted";

function billTypeLabel(type: BillOfLading["bl_type"], isEs: boolean) {
  const labels: Record<BillOfLading["bl_type"], string> = isEs
    ? { HBL: "House B/L", MBL: "Master B/L", SWB: "Sea Waybill" }
    : { HBL: "House B/L", MBL: "Master B/L", SWB: "Sea Waybill" };
  return labels[type];
}

function releaseLabel(status: BillOfLading["release_status"], isEs: boolean) {
  const labels: Record<BillOfLading["release_status"], string> = isEs
    ? {
        draft: "Borrador",
        original_pending: "Original pendiente",
        original_released: "Original liberado",
        surrendered: "Surrendered",
        telex_released: "Telex liberado",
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
  return labels[status];
}

function renderReleaseBadge(status: BillOfLading["release_status"], isEs: boolean) {
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${getBadgeClass(status, "status")}`}>
      {releaseLabel(status, isEs)}
    </span>
  );
}

export default function BillsOfLadingPage() {
  const { locale } = useI18n();
  const ui = {
    eyebrow: isEs ? "Operaciones" : "Operations",
    title: "Bills of Lading",
    description: isEs ? "Documentos de transporte vinculados a shipments, containers y parties." : "Transport documents linked to shipments, containers and parties.",
    bills: isEs ? "BL" : "Bills",
    released: isEs ? "Liberados" : "Released",
    linkedContainers: isEs ? "Contenedores vinculados" : "Linked containers",
    visible: isEs ? "Visibles" : "Visible",
    newBill: isEs ? "Nuevo BL" : "New bill of lading",
    tableTitle: isEs ? "Directorio de BL" : "Bill directory",
    tableDescription: isEs ? "Listado de bills of lading con acciones rápidas." : "Bill of lading list with quick actions.",
    bl: "B/L",
    type: isEs ? "Tipo" : "Type",
    shipment: "Shipment",
    status: isEs ? "Estado" : "Status",
    viewFile: isEs ? "Ver archivo" : "View file",
    viewShipment: isEs ? "Ver shipment" : "View shipment",
    edit: catalog.actions.edit,
    detail: isEs ? "Detalle" : "Detail",
    createTitle: isEs ? "Crear BL" : "Create bill of lading",
    editTitle: isEs ? "Editar BL" : "Edit bill of lading",
    cancelEdit: isEs ? "Cancelar edición" : "Cancel edit",
    blNumber: isEs ? "Número BL *" : "BL number *",
    shipmentOptional: isEs ? "Shipment opcional" : "Shipment optional",
    customerOptional: isEs ? "Customer opcional" : "Customer optional",
    shipperOptional: isEs ? "Shipper opcional" : "Shipper optional",
    consigneeOptional: isEs ? "Consignee opcional" : "Consignee optional",
    notifyOptional: isEs ? "Notify party opcional" : "Notify party optional",
    documentNotes: isEs ? "Notas del documento" : "Document notes",
    saveChanges: catalog.actions.save,
    createBill: isEs ? "Crear BL" : "Create bill of lading",
    viewBill: isEs ? "Ver BL" : "View bill of lading",
    noShipment: isEs ? "Sin shipment" : "No shipment",
    noRoute: "Sin ruta",
    party: "Party",
    container: "Container",
  };
  const [bills, setBills] = useState<BillOfLading[]>([]);
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [containers, setContainers] = useState<Container[]>([]);
  const [parties, setParties] = useState<Party[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<BillOfLading | null>(null);
  const [viewing, setViewing] = useState<BillOfLading | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<BillOfLadingForm>(emptyForm);

  const releasedCount = useMemo(
    () => bills.filter((bill) => ["original_released", "surrendered", "telex_released", "sea_waybill"].includes(bill.release_status)).length,
    [bills]
  );

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const params = search.trim() ? { search: search.trim(), page_size: 10000 } : { page_size: 10000 };
      const [billsRes, shipmentsRes, containersRes, partiesRes] = await Promise.all([
        api.get<PaginatedResponse<BillOfLading> | BillOfLading[]>("/bills-of-lading/", { params }).catch(() => ({ data: [] as any })),        api.get<PaginatedResponse<Shipment> | Shipment[]>("/shipments/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] as any })),        api.get<PaginatedResponse<Container> | Container[]>("/containers/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] as any })),        api.get<PaginatedResponse<Party> | Party[]>("/parties/", { params: { page_size: 1000000, summary: 1 } }).catch(() => ({ data: [] as any })),      ]);
      setBills(unwrap(billsRes.data));
      setShipments(unwrap(shipmentsRes.data));
      setContainers(unwrap(containersRes.data));
      setParties(unwrap(partiesRes.data));
    } catch (e: any) {
      setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error loading bills of lading");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  function editBill(bill: BillOfLading) {
    setViewing(null);
    setFormOpen(true);
    setEditing(bill);
    setForm({
      bl_number: bill.bl_number ?? "",
      bl_type: bill.bl_type ?? "HBL",
      release_status: bill.release_status ?? "draft",
      shipment: bill.shipment ?? "",
      customer_party: bill.customer_party ?? "",
      shipper_party: bill.shipper_party ?? "",
      consignee_party: bill.consignee_party ?? "",
      notify_party: bill.notify_party ?? "",
      containers: bill.containers ?? [],
      issue_date: bill.issue_date ?? "",
      notes: bill.notes ?? "",
    });
  }

  function resetForm() {
    setEditing(null);
    setForm(emptyForm);
    setFormOpen(false);
  }

  async function saveBill() {
    setError(null);
    if (!form.bl_number.trim()) {
      setError("BL number is required");
      return;
    }
    try {
      if (editing) {
        await api.patch(`/bills-of-lading/${editing.id}/`, billOfLadingPayload(form));
      } else {
        await api.post("/bills-of-lading/", billOfLadingPayload(form));
      }
      resetForm();
      await load();
    } catch (e: any) {
      setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error saving bill of lading");
    }
  }

  return (
    <>
      <PaginaListaGen
        eyebrow={ui.eyebrow}
        title={ui.title}
        icon={<ScrollText />}
        description={ui.description}
        stats={[
          { label: ui.bills, value: bills.length },
          { label: ui.released, value: releasedCount },
          { label: ui.linkedContainers, value: bills.reduce((total, bill) => total + bill.containers.length, 0) },
          { label: ui.visible, value: bills.length },
        ]}
        actions={[{ label: ui.newBill, onClick: () => { resetForm(); setFormOpen(true); }, icon: <Plus className="h-4 w-4" /> }]}
        searchValue={search}
        onSearchChange={setSearch}
        pageSize={15}
        onPageSizeChange={() => {}}
        onReset={() => setSearch("")}
        tableTitle={ui.tableTitle}
        tableDescription={ui.tableDescription}
        totalCount={bills.length}
        page={1}
        totalPages={1}
        onPrevPage={() => {}}
        onNextPage={() => {}}
        columns={[
          { key: "bl_number", label: ui.bl, sortable: true },
          { key: "type", label: ui.type, sortable: true },
          { key: "shipment", label: ui.shipment, sortable: true },
          { key: "status", label: ui.status, sortable: true },
        ]}
        onRowDoubleClick={(index) => {
          const bill = bills[index];
          if (bill) setViewing(bill);
        }}
        onRowLongPress={(index) => {
          const bill = bills[index];
          if (bill) editBill(bill);
        }}
      >
        {bills.map((bill) => (
          <tr key={bill.id} className="border-b last:border-0">
            <td className="px-4 py-4">
              <div className="font-medium">{bill.bl_number}</div>
              <div className="text-xs text-muted-foreground">{releaseLabel(bill.release_status, isEs)}</div>
            </td>
            <td className="px-4 py-4 text-sm text-muted-foreground">{billTypeLabel(bill.bl_type, isEs)}</td>
            <td className="px-4 py-4 text-sm text-muted-foreground">{bill.shipment_number || ui.noShipment}</td>
            <td className="px-4 py-4 text-sm">{renderReleaseBadge(bill.release_status, isEs)}</td>
            <td className="px-4 py-4">
              <div className="flex flex-wrap justify-end gap-2">
                <Link className={actionLinkClass} to={`/bills-of-lading/${bill.id}`}>{ui.viewFile}</Link>
                {bill.shipment ? <Link className={actionLinkClass} to={`/shipments/${bill.shipment}`}>{ui.viewShipment}</Link> : null}
                <button className="px-3 py-2 rounded border text-sm" onClick={() => editBill(bill)}>{ui.edit}</button>
                <button className="px-3 py-2 rounded border text-sm" onClick={() => setViewing(bill)}>{ui.detail}</button>
              </div>
            </td>
          </tr>
        ))}
      </PaginaListaGen>

      <GenericModal open={formOpen} onOpenChange={(open) => { if (!open) resetForm(); else setFormOpen(true); }} title={editing ? ui.editTitle : ui.createTitle} maxWidth="sm:max-w-3xl">
        <div className="max-h-[75vh] overflow-y-auto space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-medium">{editing ? ui.editTitle : ui.createTitle}</h2>
          {editing ? (
            <button className="text-sm underline" onClick={resetForm}>
              {ui.cancelEdit}
            </button>
          ) : null}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input className="border rounded px-3 py-2" placeholder={ui.blNumber} value={form.bl_number} onChange={(event) => setForm((prev) => ({ ...prev, bl_number: event.target.value }))} />
          <select className="border rounded px-3 py-2" value={form.bl_type} onChange={(event) => setForm((prev) => ({ ...prev, bl_type: event.target.value as BillOfLading["bl_type"] }))}>
            {Object.entries({ HBL: billTypeLabel("HBL", isEs), MBL: billTypeLabel("MBL", isEs), SWB: billTypeLabel("SWB", isEs) }).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          <select className="border rounded px-3 py-2" value={form.release_status} onChange={(event) => setForm((prev) => ({ ...prev, release_status: event.target.value as BillOfLading["release_status"] }))}>
            {Object.entries({
              draft: releaseLabel("draft", isEs),
              original_pending: releaseLabel("original_pending", isEs),
              original_released: releaseLabel("original_released", isEs),
              surrendered: releaseLabel("surrendered", isEs),
              telex_released: releaseLabel("telex_released", isEs),
              sea_waybill: releaseLabel("sea_waybill", isEs),
              cancelled: releaseLabel("cancelled", isEs),
            }).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          <select className="border rounded px-3 py-2" value={form.shipment} onChange={(event) => setForm((prev) => ({ ...prev, shipment: event.target.value }))}>
            <option value="">{ui.shipmentOptional}</option>
            {shipments.map((shipment) => (
              <option key={shipment.id} value={shipment.id}>{shipment.shipment_number}</option>
            ))}
          </select>
          <select className="border rounded px-3 py-2" value={form.customer_party} onChange={(event) => setForm((prev) => ({ ...prev, customer_party: event.target.value }))}>
            <option value="">{ui.customerOptional}</option>
            {parties.map((party) => (
              <option key={party.id} value={party.id}>{party.name}</option>
            ))}
          </select>
          <select className="border rounded px-3 py-2" value={form.shipper_party} onChange={(event) => setForm((prev) => ({ ...prev, shipper_party: event.target.value }))}>
            <option value="">{ui.shipperOptional}</option>
            {parties.map((party) => (
              <option key={party.id} value={party.id}>{party.name}</option>
            ))}
          </select>
          <select className="border rounded px-3 py-2" value={form.consignee_party} onChange={(event) => setForm((prev) => ({ ...prev, consignee_party: event.target.value }))}>
            <option value="">{ui.consigneeOptional}</option>
            {parties.map((party) => (
              <option key={party.id} value={party.id}>{party.name}</option>
            ))}
          </select>
          <select className="border rounded px-3 py-2" value={form.notify_party} onChange={(event) => setForm((prev) => ({ ...prev, notify_party: event.target.value }))}>
            <option value="">{ui.notifyOptional}</option>
            {parties.map((party) => (
              <option key={party.id} value={party.id}>{party.name}</option>
            ))}
          </select>
          <input className="border rounded px-3 py-2" type="date" value={form.issue_date} onChange={(event) => setForm((prev) => ({ ...prev, issue_date: event.target.value }))} />
          <select
            className="border rounded px-3 py-2 md:col-span-3"
            multiple
            value={form.containers}
            onChange={(event) => setForm((prev) => ({ ...prev, containers: Array.from(event.target.selectedOptions, (option) => option.value) }))}
          >
            {containers.map((container) => (
              <option key={container.id} value={container.id}>{container.container_number}</option>
            ))}
          </select>
        </div>
        <textarea className="border rounded px-3 py-2 w-full" placeholder={ui.documentNotes} value={form.notes} onChange={(event) => setForm((prev) => ({ ...prev, notes: event.target.value }))} />
        <button className="px-4 py-2 rounded bg-primary text-primary-foreground disabled:opacity-50" onClick={() => void saveBill()} disabled={loading}>
          {editing ? (catalog.actions.save) : ui.createBill}
        </button>
        </div>
      </GenericModal>

      <GenericModal open={!!viewing} onOpenChange={(open) => !open && setViewing(null)} title={ui.viewBill} maxWidth="sm:max-w-2xl">
        {viewing ? (
          <div className="max-h-[70vh] space-y-4 overflow-y-auto">
            <div className="rounded-lg border bg-card p-4">
              <h2 className="text-lg font-semibold">{viewing.bl_number}</h2>
              <p className="text-sm text-muted-foreground">{billTypeLabel(viewing.bl_type, isEs)} · {releaseLabel(viewing.release_status, isEs)}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link className={actionLinkClass} to={`/bills-of-lading/${viewing.id}`}>{ui.viewFile}</Link>
              {viewing.shipment ? <Link className={actionLinkClass} to={`/shipments/${viewing.shipment}`}>{ui.viewShipment}</Link> : null}
              {viewing.shipment ? <Link className={actionLinkClass} to={`/shipments/${viewing.shipment}/timeline`}>Timeline</Link> : null}
              {viewing.customer_party ? <Link className={actionLinkClass} to={`/parties?search=${encodeURIComponent(viewing.customer_party_name || viewing.customer_party)}`}>{ui.party}</Link> : null}
              {viewing.container_numbers?.[0] ? <Link className={actionLinkClass} to={`/containers?search=${encodeURIComponent(viewing.container_numbers[0])}`}>{ui.container}</Link> : null}
            </div>
          </div>
        ) : null}
      </GenericModal>
    </>
  );
}
