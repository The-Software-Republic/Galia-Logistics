import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "@/lib/api";
import { PaginaListaGen } from "@/components/PaginaListaGen";
import { GenericModal } from "@/components/modals/GenericModal";
import { useI18n } from "@/i18n";
import { getBadgeClass } from "@/lib/badge-utils";
import type { AgentCommunicationPacket, PaginatedResponse, Party } from "@/lib/types";
import { Plus, Mailbox } from "lucide-react";

function unwrap<T>(data: PaginatedResponse<T> | T[]): T[] {
  return Array.isArray(data) ? data : data.results;
}

type PacketForm = {
  subject: string;
  origin_agent: string;
  destination_agent: string;
  notes: string;
};

const emptyForm: PacketForm = { subject: "", origin_agent: "", destination_agent: "", notes: "" };

const actionLinkClass = "rounded-md border px-3 py-2 text-sm hover:bg-muted";

export default function AgentCommunicationsPage() {
  const { locale } = useI18n();
  const isEs = locale === "es";
  const ui = {
    eyebrow: isEs ? "Documentación" : "Documentation",
    title: isEs ? "Comunicaciones con agentes" : "Agent communications",
    description: isEs
      ? "Bandeja de comunicaciones con agentes por expediente."
      : "Inbox of agent communications per file / expediente.",
    total: isEs ? "Total" : "Total",
    draft: isEs ? "Borrador" : "Draft",
    sent: isEs ? "Enviados" : "Sent",
    newPacket: isEs ? "Nuevo paquete" : "New packet",
    tableTitle: isEs ? "Bandeja" : "Inbox",
    tableDescription: isEs ? "Comunicaciones ordenadas por expediente." : "Communications grouped by file / expediente.",
    packet: isEs ? "Paquete" : "Packet",
    file: isEs ? "Expediente" : "File",
    origin: isEs ? "Origen" : "Origin",
    destination: isEs ? "Destino" : "Destination",
    status: isEs ? "Estado" : "Status",
    detail: isEs ? "Detalle" : "Detail",
    edit: isEs ? "Editar" : "Edit",
    createTitle: isEs ? "Crear paquete" : "Create packet",
    editTitle: isEs ? "Editar paquete" : "Edit packet",
    subject: isEs ? "Asunto" : "Subject",
    originOptional: isEs ? "Agente origen opcional" : "Origin agent optional",
    destinationOptional: isEs ? "Agente destino opcional" : "Destination agent optional",
    notes: isEs ? "Notas" : "Notes",
    save: isEs ? "Guardar" : "Save",
    viewFile: isEs ? "Ver expediente" : "View file",
    noFile: isEs ? "Sin expediente" : "No file",
  };

  const [rows, setRows] = useState<AgentCommunicationPacket[]>([]);
  const [parties, setParties] = useState<Party[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [viewing, setViewing] = useState<AgentCommunicationPacket | null>(null);
  const [editing, setEditing] = useState<AgentCommunicationPacket | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<PacketForm>(emptyForm);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const params = search.trim() ? { search: search.trim(), page_size: 100 } : { page_size: 100 };
      const [rowsRes, partiesRes] = await Promise.all([
        api.get<PaginatedResponse<AgentCommunicationPacket> | AgentCommunicationPacket[]>("/agent-communications/", { params }),
        api.get<PaginatedResponse<Party> | Party[]>("/parties/", { params: { page_size: 200, summary: 1 } }).catch(() => ({ data: [] as any })),
      ]);
      setRows(unwrap(rowsRes.data));
      setParties(unwrap(partiesRes.data));
    } catch (e: any) {
      setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error loading agent communications");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  function resetForm() {
    setEditing(null);
    setForm(emptyForm);
    setFormOpen(false);
  }

  function editRow(row: AgentCommunicationPacket) {
    setViewing(null);
    setFormOpen(true);
    setEditing(row);
    setForm({
      subject: row.subject ?? "",
      origin_agent: row.origin_agent ?? "",
      destination_agent: row.destination_agent ?? "",
      notes: row.notes ?? "",
    });
  }

  async function savePacket() {
    setError(null);
    try {
      const payload = {
        subject: form.subject.trim(),
        origin_agent: form.origin_agent || null,
        destination_agent: form.destination_agent || null,
        notes: form.notes.trim(),
      };
      if (editing) {
        await api.patch(`/agent-communications/${editing.id}/`, payload);
      } else {
        await api.post("/agent-communications/", payload);
      }
      resetForm();
      await load();
    } catch (e: any) {
      setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error saving packet");
    }
  }

  const draftCount = rows.filter((r) => r.status === "draft").length;
  const sentCount = rows.filter((r) => r.status !== "draft").length;

  return (
    <>
      <PaginaListaGen
        eyebrow={ui.eyebrow}
        title={ui.title}
        icon={<Mailbox />}
        description={ui.description}
        stats={[
          { label: ui.total, value: rows.length },
          { label: ui.draft, value: draftCount },
          { label: ui.sent, value: sentCount },
        ]}
        actions={[{ label: ui.newPacket, onClick: () => { resetForm(); setFormOpen(true); }, icon: <Plus className="h-4 w-4" /> }]}
        searchValue={search}
        onSearchChange={setSearch}
        pageSize={15}
        onPageSizeChange={() => {}}
        onReset={() => setSearch("")}
        tableTitle={ui.tableTitle}
        tableDescription={ui.tableDescription}
        totalCount={rows.length}
        page={1}
        totalPages={1}
        onPrevPage={() => {}}
        onNextPage={() => {}}
        columns={[
          { key: "packet_number", label: ui.packet, sortable: true },
          { key: "file", label: ui.file, sortable: false },
          { key: "origin_agent", label: ui.origin, sortable: false },
          { key: "destination_agent", label: ui.destination, sortable: false },
          { key: "status", label: ui.status, sortable: true },
        ]}
        onRowDoubleClick={(index) => { const row = rows[index]; if (row) setViewing(row); }}
        onRowLongPress={(index) => { const row = rows[index]; if (row) editRow(row); }}
      >
        {error ? (
          <tr>
            <td colSpan={6} className="px-4 py-3 text-sm text-destructive">{error}</td>
          </tr>
        ) : null}
        {rows.map((row) => (
          <tr key={row.id} className="border-b last:border-0">
            <td className="px-4 py-4">
              <div className="font-medium">{row.packet_number}</div>
              <div className="text-xs text-muted-foreground">{row.subject}</div>
            </td>
            <td className="px-4 py-4 text-sm text-muted-foreground">{row.file_number || ui.noFile}</td>
            <td className="px-4 py-4 text-sm text-muted-foreground">{row.origin_agent_name || "—"}</td>
            <td className="px-4 py-4 text-sm text-muted-foreground">{row.destination_agent_name || "—"}</td>
            <td className="px-4 py-4 text-sm">
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${getBadgeClass(row.status, "status")}`}>{row.status}</span>
            </td>
            <td className="px-4 py-4">
              <div className="flex flex-wrap justify-end gap-2">
                {row.file ? <Link className={actionLinkClass} to={`/files`}>{ui.viewFile}</Link> : null}
                <button className="px-3 py-2 rounded border text-sm" onClick={() => editRow(row)}>{ui.edit}</button>
                <button className="px-3 py-2 rounded border text-sm" onClick={() => setViewing(row)}>{ui.detail}</button>
              </div>
            </td>
          </tr>
        ))}
      </PaginaListaGen>

      <GenericModal open={formOpen} onOpenChange={(open) => !open && resetForm()} title={editing ? ui.editTitle : ui.createTitle} maxWidth="sm:max-w-lg">
        <div className="space-y-3">
          <input className="w-full rounded border px-3 py-2 text-sm" placeholder={ui.subject} value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
          <select className="w-full rounded border px-3 py-2 text-sm" value={form.origin_agent} onChange={(e) => setForm({ ...form, origin_agent: e.target.value })}>
            <option value="">{ui.originOptional}</option>
            {parties.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <select className="w-full rounded border px-3 py-2 text-sm" value={form.destination_agent} onChange={(e) => setForm({ ...form, destination_agent: e.target.value })}>
            <option value="">{ui.destinationOptional}</option>
            {parties.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <textarea className="w-full rounded border px-3 py-2 text-sm" placeholder={ui.notes} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={3} />
          <div className="flex justify-end gap-2 pt-2">
            <button className="px-3 py-2 rounded border text-sm" onClick={resetForm}>{isEs ? "Cancelar" : "Cancel"}</button>
            <button className="px-3 py-2 rounded bg-primary text-primary-foreground text-sm" onClick={() => void savePacket()}>{ui.save}</button>
          </div>
        </div>
      </GenericModal>

      <GenericModal open={!!viewing} onOpenChange={(open) => !open && setViewing(null)} title={ui.detail} maxWidth="sm:max-w-2xl">
        {viewing ? (
          <div className="max-h-[70vh] space-y-4 overflow-y-auto">
            <div className="rounded-lg border bg-card p-4">
              <h2 className="text-lg font-semibold">{viewing.packet_number} — {viewing.subject}</h2>
              <p className="text-sm text-muted-foreground">{ui.file}: {viewing.file_number || ui.noFile}</p>
              <p className="text-sm text-muted-foreground">{ui.origin}: {viewing.origin_agent_name || "—"} · {ui.destination}: {viewing.destination_agent_name || "—"}</p>
              {viewing.notes ? <p className="text-sm mt-2">{viewing.notes}</p> : null}
            </div>
          </div>
        ) : null}
      </GenericModal>
    </>
  );
}
