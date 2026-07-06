import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import * as XLSX from "xlsx";
import api from "@/lib/api";
import { GenericModal } from "@/components/modals/GenericModal";
import { PlantillaListaGen } from "@/components/PlantillaListaGen";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCatalog } from "@/i18n/hooks";
import { useStatusConfig, ShippingInstructionStatus } from "@/lib/translatable-enums";
import type { BillOfLading, PaginatedResponse, Party, Shipment, ShippingInstruction } from "@/lib/types";
import { Plus, ClipboardList } from "lucide-react";

type ShippingInstructionForm = {
  instruction_number: string;
  shipment: string;
  bill_of_lading: string;
  shipper_party: string;
  consignee_party: string;
  notify_party: string;
  cargo_description: string;
  marks_and_numbers: string;
  special_instructions: string;
  status: ShippingInstruction["status"];
  notes: string;
};

const emptyForm: ShippingInstructionForm = {
  instruction_number: "",
  shipment: "",
  bill_of_lading: "",
  shipper_party: "",
  consignee_party: "",
  notify_party: "",
  cargo_description: "",
  marks_and_numbers: "",
  special_instructions: "",
  status: "draft",
  notes: "",
};

function unwrap<T>(data: PaginatedResponse<T> | T[]): T[] {
  return Array.isArray(data) ? data : data.results;
}

function errorMessage(e: any, fallback: string) {
  const data = e?.response?.data;
  if (!data) return e?.message ?? fallback;
  if (typeof data === "string") return data;
  if (Array.isArray(data)) return data.join(", ");
  if (typeof data.detail === "string") return data.detail;
  return Object.entries(data)
    .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(", ") : String(value)}`)
    .join(" · ");
}

function shippingInstructionPayload(form: ShippingInstructionForm) {
  return {
    instruction_number: form.instruction_number.trim(),
    shipment: form.shipment || null,
    bill_of_lading: form.bill_of_lading || null,
    shipper_party: form.shipper_party || null,
    consignee_party: form.consignee_party || null,
    notify_party: form.notify_party || null,
    cargo_description: form.cargo_description.trim(),
    marks_and_numbers: form.marks_and_numbers.trim(),
    special_instructions: form.special_instructions.trim(),
    status: form.status,
    notes: form.notes.trim(),
  };
}

export default function ShippingInstructionsPage() {
  const catalog = useCatalog();
  const statusConfig = useStatusConfig();
  const ui = catalog.pages.shippinginstructions;

  const [data, setData] = useState<ShippingInstruction[]>([]);
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [bills, setBills] = useState<BillOfLading[]>([]);
  const [parties, setParties] = useState<Party[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<ShippingInstruction | null>(null);
  const [viewing, setViewing] = useState<ShippingInstruction | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<ShippingInstructionForm>(emptyForm);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const [instructionsRes, shipmentsRes, billsRes, partiesRes] = await Promise.all([
        api.get<PaginatedResponse<ShippingInstruction> | ShippingInstruction[]>("/shipping-instructions/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] as any })),
        api.get<PaginatedResponse<Shipment> | Shipment[]>("/shipments/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] as any })),
        api.get<PaginatedResponse<BillOfLading> | BillOfLading[]>("/bills-of-lading/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] as any })),
        api.get<PaginatedResponse<Party> | Party[]>("/parties/", { params: { page_size: 1000000, summary: 1 } }).catch(() => ({ data: [] as any })),
      ]);
      setData(unwrap(instructionsRes.data));
      setShipments(unwrap(shipmentsRes.data));
      setBills(unwrap(billsRes.data));
      setParties(unwrap(partiesRes.data));
    } catch (e: any) {
      setError(errorMessage(e, ui.errorLoading));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  const filteredData = useMemo(() => {
    const term = search.trim().toLowerCase();
    return data.filter((instr) => {
      if (!term) return true;
      const haystack = [
        instr.instruction_number,
        instr.shipment_number ?? "",
        instr.bl_number ?? "",
        statusConfig.shippingInstructionStatus[instr.status as ShippingInstructionStatus]?.label,
        instr.cargo_description ?? "",
      ].join(" ").toLowerCase();
      return haystack.includes(term);
    });
  }, [data, search]);

  function openCreate(prefill?: Partial<ShippingInstructionForm>) {
    setViewing(null);
    setEditing(null);
    setForm({
      ...emptyForm,
      ...prefill,
    } as ShippingInstructionForm);
    setFormOpen(true);
  }

  function startEdit(instr: ShippingInstruction) {
    openCreate({
      instruction_number: instr.instruction_number ?? "",
      shipment: instr.shipment ?? "",
      bill_of_lading: instr.bill_of_lading ?? "",
      shipper_party: instr.shipper_party ?? "",
      consignee_party: instr.consignee_party ?? "",
      notify_party: instr.notify_party ?? "",
      cargo_description: instr.cargo_description ?? "",
      marks_and_numbers: instr.marks_and_numbers ?? "",
      special_instructions: instr.special_instructions ?? "",
      status: instr.status,
      notes: instr.notes ?? "",
    });
    setEditing(instr);
  }

  function resetForm() {
    setEditing(null);
    setForm(emptyForm);
    setFormOpen(false);
  }

  async function saveInstruction() {
    setError(null);
    if (!form.instruction_number.trim()) {
      setError(ui.instructionNumber.replace(" *", ""));
      return;
    }
    if (!form.shipment) {
      setError(ui.shipmentRequired.replace(" *", ""));
      return;
    }
    try {
      const payload = shippingInstructionPayload(form);
      if (editing) {
        await api.patch(`/shipping-instructions/${editing.id}/`, payload);
      } else {
        await api.post("/shipping-instructions/", payload);
      }
      resetForm();
      await load();
    } catch (e: any) {
      setError(errorMessage(e, ui.errorSaving));
    }
  }

  async function deleteInstruction(instr: ShippingInstruction) {
    setError(null);
    try {
      await api.delete(`/shipping-instructions/${instr.id}/`);
      await load();
    } catch (e: any) {
      setError(errorMessage(e, ui.errorDeleting));
    }
  }

  function downloadBlob(filename: string, mime: string, content: string) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  }

  function exportInstructions(format: "json" | "csv" | "xlsx", exportItems: ShippingInstruction[] = filteredData) {
    const stamp = new Date().toISOString().slice(0, 10);
    const rows = exportItems.map((instr) => ({
      instruction_number: instr.instruction_number,
      shipment_number: instr.shipment_number,
      bl_number: instr.bl_number,
      status: statusConfig.shippingInstructionStatus[instr.status as ShippingInstructionStatus]?.label ?? "",
      cargo_description: instr.cargo_description,
    }));
    if (format === "json") {
      downloadBlob(`shipping-instructions-${stamp}.json`, "application/json;charset=utf-8", JSON.stringify(rows, null, 2));
      return;
    }
    if (format === "csv") {
      const headers = Object.keys(rows[0] ?? {});
      const csv = [headers.join(","), ...rows.map((row) => headers.map((key) => JSON.stringify(row[key as keyof typeof row] ?? "")).join(","))].join("\n");
      downloadBlob(`shipping-instructions-${stamp}.csv`, "text/csv;charset=utf-8", csv);
      return;
    }
    const workbook = XLSX.utils.book_new();
    const sheet = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(workbook, sheet, "Instructions");
    XLSX.writeFile(workbook, `shipping-instructions-${stamp}.xlsx`);
  }

  return (
    <div className="space-y-4 p-6">
      {error && <div className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">{error}</div>}

      <PlantillaListaGen<ShippingInstruction>
        items={filteredData}
        loading={loading}
        columns={[
          {
            key: "instruction_number",
            label: ui.tableNumber,
            sortable: true,
            render: (v, instr) => (
              <div>
                <div className="font-medium leading-tight">{v || "—"}</div>
                <div className="text-xs text-muted-foreground mt-0.5">{statusConfig.shippingInstructionStatus[instr.status as ShippingInstructionStatus]?.label}</div>
              </div>
            ),
          },
          {
            key: "shipment_number",
            label: ui.tableShipment,
            sortable: true,
          },
          {
            key: "bl_number",
            label: ui.tableBL,
            sortable: true,
          },
          {
            key: "cargo_description",
            label: ui.tableDescription,
            sortable: true,
          },
        ]}
        title={ui.title}
        icon={<ClipboardList />}
        description={ui.description}
        onSearch={(q) => setSearch(q)}
        onCreate={() => openCreate()}
        onEdit={startEdit}
        onView={setViewing}
        onDelete={(instr) => {
          if (window.confirm(ui.deleteConfirm)) {
            void deleteInstruction(instr);
          }
        }}
        onExport={exportInstructions}
        getItemId={(instr) => instr.id}
        labels={{ search: ui.searchPlaceholder }}
      />

      {/* Edit/Create Modal */}
      <GenericModal
        open={formOpen}
        onOpenChange={(open) => {
          if (!open) resetForm();
          else setFormOpen(true);
        }}
        title={editing ? ui.editTitle : ui.createTitle}
        maxWidth="sm:max-w-4xl"
      >
        <div className="max-h-[80vh] overflow-y-auto space-y-4 pr-1">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <label className="block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
              {ui.instructionNumber}
              <Input
                className="mt-1"
                value={form.instruction_number}
                onChange={(e) => setForm((prev) => ({ ...prev, instruction_number: e.target.value }))}
              />
            </label>
            <label className="block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
              {ui.shipmentRequired}
              <select
                className="mt-1 w-full rounded-lg border bg-background px-3 py-2"
                value={form.shipment}
                onChange={(e) => setForm((prev) => ({ ...prev, shipment: e.target.value }))}
              >
                <option value="">{ui.shipmentRequired}</option>
                {shipments.map((shipment) => (
                  <option key={shipment.id} value={shipment.id}>
                    {shipment.shipment_number}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
              {ui.billOptional}
              <select
                className="mt-1 w-full rounded-lg border bg-background px-3 py-2"
                value={form.bill_of_lading}
                onChange={(e) => setForm((prev) => ({ ...prev, bill_of_lading: e.target.value }))}
              >
                <option value="">{ui.billOptional}</option>
                {bills.map((bill) => (
                  <option key={bill.id} value={bill.id}>
                    {bill.bl_number}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
Status
              <select
                className="mt-1 w-full rounded-lg border bg-background px-3 py-2"
                value={form.status}
                onChange={(e) => setForm((prev) => ({ ...prev, status: e.target.value as ShippingInstruction["status"] }))}
              >
                {Object.entries(statusConfig.shippingInstructionStatus).map(([value, config]) => (
                  <option key={value} value={value}>
                    {config.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
              {ui.shipperOptional}
              <select
                className="mt-1 w-full rounded-lg border bg-background px-3 py-2"
                value={form.shipper_party}
                onChange={(e) => setForm((prev) => ({ ...prev, shipper_party: e.target.value }))}
              >
                <option value="">{ui.shipperOptional}</option>
                {parties.map((party) => (
                  <option key={party.id} value={party.id}>
                    {party.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
              {ui.consigneeOptional}
              <select
                className="mt-1 w-full rounded-lg border bg-background px-3 py-2"
                value={form.consignee_party}
                onChange={(e) => setForm((prev) => ({ ...prev, consignee_party: e.target.value }))}
              >
                <option value="">{ui.consigneeOptional}</option>
                {parties.map((party) => (
                  <option key={party.id} value={party.id}>
                    {party.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground md:col-span-2">
              {ui.notifyOptional}
              <select
                className="mt-1 w-full rounded-lg border bg-background px-3 py-2"
                value={form.notify_party}
                onChange={(e) => setForm((prev) => ({ ...prev, notify_party: e.target.value }))}
              >
                <option value="">{ui.notifyOptional}</option>
                {parties.map((party) => (
                  <option key={party.id} value={party.id}>
                    {party.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 gap-4">
            <label className="block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
              {ui.cargoDescription}
              <textarea
                className="mt-1 w-full rounded-lg border bg-background px-3 py-2 min-h-24"
                value={form.cargo_description}
                onChange={(e) => setForm((prev) => ({ ...prev, cargo_description: e.target.value }))}
              />
            </label>
            <label className="block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
              {ui.marks}
              <textarea
                className="mt-1 w-full rounded-lg border bg-background px-3 py-2 min-h-20"
                value={form.marks_and_numbers}
                onChange={(e) => setForm((prev) => ({ ...prev, marks_and_numbers: e.target.value }))}
              />
            </label>
            <label className="block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
              {ui.specialInstructions}
              <textarea
                className="mt-1 w-full rounded-lg border bg-background px-3 py-2 min-h-20"
                value={form.special_instructions}
                onChange={(e) => setForm((prev) => ({ ...prev, special_instructions: e.target.value }))}
              />
            </label>
            <label className="block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
              {ui.notes}
              <textarea
                className="mt-1 w-full rounded-lg border bg-background px-3 py-2 min-h-16"
                value={form.notes}
                onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))}
              />
            </label>
          </div>

          <div className="flex items-center justify-end gap-2">
            <Button variant="outline" onClick={resetForm} type="button">
              {ui.cancel}
            </Button>
            <Button onClick={() => void saveInstruction()} type="button">
              {editing ? ui.saveChanges : ui.create}
            </Button>
          </div>
        </div>
      </GenericModal>

      {/* View Modal */}
      <GenericModal
        open={!!viewing}
        onOpenChange={(open) => !open && setViewing(null)}
        title={ui.viewTitle}
        maxWidth="sm:max-w-2xl"
      >
        {viewing ? (
          <div className="space-y-4">
            <div className="rounded-2xl border bg-muted/40 p-4">
              <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                <div>
                  <div className="text-xs uppercase tracking-wide text-muted-foreground">{ui.instruction}</div>
                  <h2 className="mt-1 text-2xl font-semibold">{viewing.instruction_number}</h2>
                  <div className="mt-1 text-sm text-muted-foreground">{statusConfig.shippingInstructionStatus[viewing.status as ShippingInstructionStatus]?.label}</div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <div className="rounded-xl border bg-background p-3">
                <div className="text-xs text-muted-foreground">{ui.shipment}</div>
                <div className="text-lg font-semibold">{viewing.shipment_number || "—"}</div>
              </div>
              <div className="rounded-xl border bg-background p-3">
                <div className="text-xs text-muted-foreground">B/L</div>
                <div className="text-lg font-semibold">{viewing.bl_number || "—"}</div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className="rounded-2xl border bg-background p-4">
                <div className="text-sm font-medium mb-3">{ui.parties}</div>
                <div className="space-y-2 text-sm text-muted-foreground">
                  <div>
                    <span className="font-medium text-foreground">{ui.shipper}:</span> {viewing.shipper_party_name || "—"}
                  </div>
                  <div>
                    <span className="font-medium text-foreground">{ui.consignee}:</span> {viewing.consignee_party_name || "—"}
                  </div>
                  <div>
                    <span className="font-medium text-foreground">{ui.notify}:</span> {viewing.notify_party_name || "—"}
                  </div>
                </div>
              </div>
              <div className="rounded-2xl border bg-background p-4">
                <div className="text-sm font-medium mb-3">{ui.tableDescription}</div>
                <div className="text-sm text-muted-foreground whitespace-pre-wrap">{viewing.cargo_description || "—"}</div>
              </div>
            </div>

            {viewing.marks_and_numbers && (
              <div className="rounded-2xl border bg-background p-4">
                <div className="text-sm font-medium mb-2">{ui.marks}</div>
                <div className="text-sm text-muted-foreground whitespace-pre-wrap">{viewing.marks_and_numbers}</div>
              </div>
            )}

            {viewing.special_instructions && (
              <div className="rounded-2xl border bg-background p-4">
                <div className="text-sm font-medium mb-2">{ui.specialInstructions}</div>
                <div className="text-sm text-muted-foreground whitespace-pre-wrap">{viewing.special_instructions}</div>
              </div>
            )}

            {viewing.notes && (
              <div className="rounded-2xl border bg-background p-4">
                <div className="text-sm font-medium mb-2">{ui.notes}</div>
                <div className="text-sm text-muted-foreground whitespace-pre-wrap">{viewing.notes}</div>
              </div>
            )}

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setViewing(null)}>
                {ui.cancel}
              </Button>
              <Button
                onClick={() => {
                  setViewing(null);
                  startEdit(viewing);
                }}
              >
                {ui.edit}
              </Button>
            </div>
          </div>
        ) : null}
      </GenericModal>
    </div>
  );
}
