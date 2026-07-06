import { useEffect, useMemo, useState } from "react";
import api from "@/lib/api";
import * as XLSX from "xlsx";
import { PlantillaListaGen } from "@/components/PlantillaListaGen";
import { GenericModal } from "@/components/modals/GenericModal";
import { useI18n } from "@/i18n";
import { useCatalog } from "@/i18n/hooks";
import type { PaginatedResponse, Party } from "@/lib/types";
import { Plus, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";

interface FileRecord {
  id: string;
  file_number: string;
  customer_party: string | null;
  customer_party_name?: string;
  status: string;
  created_at: string;
  updated_at: string;
}

function unwrap<T>(data: PaginatedResponse<T> | T[]): T[] {
  return Array.isArray(data) ? data : data.results;
}

function statusBadge(status: string) {
  const colors: Record<string, string> = {
    open: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
    in_transit: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
    arrived: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
    closed: "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400",
  };
  return colors[status] ?? "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400";
}

export default function FilesPage() {
  const { locale } = useI18n();

  const [files, setFiles] = useState<FileRecord[]>([]);
  const [parties, setParties] = useState<Party[]>([]);
  const [loading, setLoading] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<FileRecord | null>(null);
  const [viewing, setViewing] = useState<FileRecord | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ file_number: "", customer_party: "", status: "open" });
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [customerFilter, setCustomerFilter] = useState<string>("");

  async function load() {
    setLoading(true);
    try {
      const [fr, pr] = await Promise.all([
        api.get("/files/"),
        api.get("/parties/?page_size=200"),
      ]);
      setFiles(unwrap<FileRecord>(fr.data));
      setParties(unwrap<Party>(pr.data));
    } catch {
      /* ignore */
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  const filtered = useMemo(() =>
    files.filter((f) => {
      if (statusFilter && f.status !== statusFilter) return false;
      if (customerFilter && f.customer_party !== customerFilter) return false;
      return true;
    }),
    [files, statusFilter, customerFilter]);

  function resetForm() {
    setForm({ file_number: "", customer_party: "", status: "open" });
    setEditing(null);
    setFormOpen(false);
    setError(null);
  }

  function editFile(f: FileRecord) {
    setEditing(f);
    setForm({ file_number: f.file_number, customer_party: f.customer_party ?? "", status: f.status });
    setFormOpen(true);
  }

  async function save() {
    if (!form.file_number.trim()) { setError(isEs ? "Número de expediente obligatorio" : "File number required"); return; }
    try {
      const payload = { file_number: form.file_number.trim(), customer_party: form.customer_party || null, status: form.status };
      if (editing) await api.patch(`/files/${editing.id}/`, payload);
      else await api.post("/files/", payload);
      resetForm();
      await load();
    } catch (e: any) {
      setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error");
    }
  }

  async function deleteFile(f: FileRecord) {
    try {
      await api.delete(`/files/${f.id}/`);
      await load();
    } catch (e: any) {
      console.error("Delete failed:", e);
    }
  }

  const ui = {
    title: isEs ? "Expedientes" : "Files",
    description: isEs ? "Expedientes operativos que agrupan partidas, contenedores, documentos y BLs." : "Operational files grouping shipments, containers, documents and BLs.",
    newFile: isEs ? "Nuevo" : "New",
    createTitle: isEs ? "Nuevo expediente" : "New file",
    editTitle: isEs ? "Editar expediente" : "Edit file",
  };

  const uniqueStatuses = Array.from(new Set(files.map((f) => f.status))).sort();
  const uniqueCustomers = Array.from(new Set(files.map((f) => f.customer_party).filter(Boolean))) as string[];

  return (
    <>
      <div className="space-y-4 p-6">
        {/* External Filters */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Filter className="w-4 h-4 text-muted-foreground" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded border bg-background px-3 py-2 text-sm"
          >
            <option value="">{isEs ? "Todos los estados" : "All statuses"}</option>
            {uniqueStatuses.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <select
            value={customerFilter}
            onChange={(e) => setCustomerFilter(e.target.value)}
            className="rounded border bg-background px-3 py-2 text-sm"
          >
            <option value="">{isEs ? "Todos los clientes" : "All customers"}</option>
            {uniqueCustomers.map((cid) => {
              const party = parties.find((p) => p.id === cid);
              return (
                <option key={cid} value={cid}>
                  {party?.name ?? cid}
                </option>
              );
            })}
          </select>
          {(statusFilter || customerFilter) && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => { setStatusFilter(""); setCustomerFilter(""); }}
              className="text-xs"
            >
              {isEs ? "Limpiar" : "Clear"}
            </Button>
          )}
        </div>

        {/* PlantillaListaGen */}
        <PlantillaListaGen<FileRecord>
          items={filtered}
          loading={loading}
          columns={[
            {
              key: "file_number",
              label: isEs ? "Expediente" : "File #",
              width: 180,
              sortable: true,
              render: (v, f) => (
                <div>
                  <div className="font-medium">{v}</div>
                  <div className="text-xs text-muted-foreground">{new Date(f.created_at).toLocaleDateString()}</div>
                </div>
              ),
            },
            {
              key: "customer_party_name",
              label: isEs ? "Cliente" : "Customer",
              width: 200,
              sortable: false,
              render: (v) => <span className="text-sm text-muted-foreground">{v ?? "—"}</span>,
            },
            {
              key: "status",
              label: isEs ? "Estado" : "Status",
              width: 120,
              sortable: false,
              render: (v) => (
                <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${statusBadge(v)}`}>
                  {v}
                </span>
              ),
            },
            {
              key: "updated_at",
              label: isEs ? "Actualizado" : "Updated",
              width: 120,
              sortable: true,
              render: (v) => <span className="text-xs text-muted-foreground">{new Date(v).toLocaleDateString()}</span>,
            },
          ]}
          title={ui.title}
          description={ui.description}
          icon={<Plus className="w-5 h-5" />}
          onCreate={() => {
            resetForm();
            setFormOpen(true);
          }}
          onEdit={editFile}
          onView={setViewing}
          onDelete={deleteFile}
          onExport={(format, items) => {
            const stamp = new Date().toISOString().slice(0, 10);
            const rows = items.map((f) => ({
              file_number: f.file_number,
              customer_party_name: f.customer_party_name ?? "",
              status: f.status,
              created_at: f.created_at,
              updated_at: f.updated_at,
            }));

            if (format === "json") {
              const blob = new Blob([JSON.stringify(rows, null, 2)], { type: "application/json" });
              const a = document.createElement("a");
              a.href = URL.createObjectURL(blob);
              a.download = `files-${stamp}.json`;
              a.click();
            } else if (format === "csv") {
              const headers = ["file_number", "customer_party_name", "status", "created_at", "updated_at"];
              const csv = [
                headers.join(","),
                ...rows.map((r) =>
                  headers.map((h) => JSON.stringify(r[h as keyof typeof r] ?? "")).join(",")
                ),
              ].join("\n");
              const blob = new Blob([csv], { type: "text/csv" });
              const a = document.createElement("a");
              a.href = URL.createObjectURL(blob);
              a.download = `files-${stamp}.csv`;
              a.click();
            } else {
              const ws = XLSX.utils.json_to_sheet(rows);
              const wb = XLSX.utils.book_new();
              XLSX.utils.book_append_sheet(wb, ws, "Files");
              XLSX.writeFile(wb, `files-${stamp}.xlsx`);
            }
          }}
          getItemId={(f) => f.id}
          labels={{
            search: isEs ? "Buscar expediente..." : "Search file...",
            create: ui.newFile,
            export: catalog.actions.export,
            selected: isEs ? "seleccionados" : "selected",
            deleteSelected: isEs ? "Eliminar selección" : "Delete selection",
            noResults: isEs ? "No se encontraron expedientes" : "No files found",
          }}
        />
      </div>

      {/* Form Modal */}
      <GenericModal
        open={formOpen}
        onOpenChange={(open) => {
          if (!open) resetForm();
        }}
        title={editing ? ui.editTitle : ui.createTitle}
        size="lg"
      >
        <div className="space-y-4 px-6 py-4">
          <div>
            <label className="block text-sm font-medium mb-1.5">{isEs ? "Número de expediente" : "File number"}</label>
            <input
              type="text"
              className="w-full rounded border bg-background px-3 py-2"
              placeholder={isEs ? "EXP-2026-001" : "FILE-2026-001"}
              value={form.file_number}
              onChange={(e) => setForm((p) => ({ ...p, file_number: e.target.value }))}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5">{isEs ? "Cliente" : "Customer"}</label>
            <select
              className="w-full rounded border bg-background px-3 py-2"
              value={form.customer_party}
              onChange={(e) => setForm((p) => ({ ...p, customer_party: e.target.value }))}
            >
              <option value="">{isEs ? "Sin cliente" : "No customer"}</option>
              {parties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5">{isEs ? "Estado" : "Status"}</label>
            <select
              className="w-full rounded border bg-background px-3 py-2"
              value={form.status}
              onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
            >
              <option value="open">{isEs ? "Abierto" : "Open"}</option>
              <option value="in_transit">{isEs ? "En tránsito" : "In transit"}</option>
              <option value="arrived">{isEs ? "Llegado" : "Arrived"}</option>
              <option value="closed">{isEs ? "Cerrado" : "Closed"}</option>
            </select>
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}

          <div className="flex gap-2">
            <Button variant="outline" onClick={() => resetForm()} disabled={loading} className="flex-1">
              {catalog.actions.cancel}
            </Button>
            <Button onClick={() => void save()} disabled={loading} className="flex-1">
              {editing ? (catalog.actions.save) : (catalog.actions.create)}
            </Button>
          </div>
        </div>
      </GenericModal>

      {/* View Modal */}
      <GenericModal
        open={!!viewing}
        onOpenChange={(open) => !open && setViewing(null)}
        title={isEs ? "Expediente" : "File details"}
        size="lg"
      >
        {viewing && (
          <div className="space-y-4 px-6 py-4">
            <div className="rounded-lg border bg-muted/50 p-4 dark:bg-muted/20">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold uppercase text-muted-foreground">
                    {isEs ? "Expediente" : "File"}
                  </p>
                  <p className="text-lg font-semibold">{viewing.file_number}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase text-muted-foreground">
                    {isEs ? "Cliente" : "Customer"}
                  </p>
                  <p className="text-lg font-semibold">{viewing.customer_party_name ?? "—"}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase text-muted-foreground">
                    {isEs ? "Estado" : "Status"}
                  </p>
                  <span className={`mt-1 inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${statusBadge(viewing.status)}`}>
                    {viewing.status}
                  </span>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase text-muted-foreground">
                    {isEs ? "Creado" : "Created"}
                  </p>
                  <p className="text-sm">{new Date(viewing.created_at).toLocaleDateString()}</p>
                </div>
              </div>
            </div>

            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => setViewing(null)}
                className="flex-1"
              >
                {catalog.actions.close}
              </Button>
              <Button
                onClick={() => {
                  editFile(viewing);
                  setViewing(null);
                }}
                className="flex-1"
              >
                {catalog.actions.edit}
              </Button>
            </div>
          </div>
        )}
      </GenericModal>
    </>
  );
}
