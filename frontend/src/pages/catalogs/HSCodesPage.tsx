import { useState, useCallback, useEffect } from "react";
import api from "@/lib/api";
import type { PaginatedResponse } from "@/lib/types";
import { useToast } from "@/components/ui/toast";
import { PlantillaListaGen, type Column } from "@/components/PlantillaListaGen";
import { GenericModal } from "@/components/modals/GenericModal";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import * as XLSX from "xlsx";
import { Code } from "lucide-react";
import { useCatalog } from "@/i18n/hooks";
import { useI18n } from "@/i18n";

interface HSCode {
  id: string;
  code: string;
  chapter: string;
  heading: string;
  description: string;
  dg_related: boolean;
  restriction_notes: string;
}

export default function HSCodesPage({ embedded = false }: { embedded?: boolean }) {
  const catalog = useCatalog();
  const { locale } = useI18n();
  const isEs = locale === "es";
  const { success, error } = useToast();
  const [items, setItems] = useState<HSCode[]>([]);
  const [loading, setLoading] = useState(true);
  const [dgFilter, setDgFilter] = useState("__all__");

  // Modal states
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<HSCode | null>(null);
  const [form, setForm] = useState<Partial<HSCode>>({});
  const [saving, setSaving] = useState(false);

  // View modal
  const [viewOpen, setViewOpen] = useState(false);
  const [viewItem, setViewItem] = useState<HSCode | null>(null);

  const columns: Column<HSCode>[] = [
    {
      key: "code",
      label: "HS Code",
      width: 120,
      sortable: true,
      render: (v) => <span className="font-mono font-bold text-primary">{v}</span>,
    },
    {
      key: "chapter",
      label: "Ch.",
      width: 80,
      sortable: true,
      render: (v) => <span className="font-mono text-xs text-muted-foreground">{v}</span>,
    },
    {
      key: "heading",
      label: "Heading",
      width: 100,
      sortable: true,
      render: (v) => <span className="font-mono text-xs text-muted-foreground">{v}</span>,
    },
    { key: "description", label: isEs ? "Descripción" : "Description", sortable: true },
    {
      key: "dg_related",
      label: "DG",
      width: 60,
      render: (v) => (v ? <Badge variant="destructive" className="text-xs">DG</Badge> : <span className="text-muted-foreground text-xs">—</span>),
    },
    {
      key: "restriction_notes",
      label: "Restrictions",
      sortable: true,
      render: (v) => <span className="text-xs text-muted-foreground truncate">{v || "—"}</span>,
    },
  ];

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string | number> = { page_size: 10000 };
      if (dgFilter !== "__all__") params.dg_related = dgFilter === "dg" ? "true" : "false";
      const res = await api.get<PaginatedResponse<HSCode>>("/hs-codes/", { params });
      setItems(res.data.results);
    } catch {
      error("Failed to load HS codes");
    } finally {
      setLoading(false);
    }
  }, [dgFilter, error]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.code?.trim()) {
      error("HS Code is required");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        code: form.code,
        chapter: form.code.slice(0, 2),
        heading: form.code.slice(0, 4),
        description: form.description || "",
        dg_related: form.dg_related || false,
        restriction_notes: form.restriction_notes || "",
      };
      if (editItem) {
        await api.patch(`/hs-codes/${editItem.id}/`, payload);
        success("HS Code updated");
      } else {
        await api.post("/hs-codes/", payload);
        success("HS Code created");
      }
      setModalOpen(false);
      setEditItem(null);
      setForm({});
      fetchData();
    } catch (err: any) {
      error(err.message || "Error saving HS Code");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: HSCode, _items?: HSCode[]) => {
    if (!window.confirm(`Delete HS Code ${item.code}?`)) return;
    setSaving(true);
    try {
      await api.delete(`/hs-codes/${item.id}/`);
      success("HS Code deleted");
      fetchData();
    } catch (err: any) {
      error(err.message || "Error deleting HS Code");
    } finally {
      setSaving(false);
    }
  };

  const openCreate = () => {
    setEditItem(null);
    setForm({ code: "", description: "", dg_related: false, restriction_notes: "" });
    setModalOpen(true);
  };

  const openEdit = (item: HSCode) => {
    setEditItem(item);
    setForm(item);
    setModalOpen(true);
  };

  const openView = (item: HSCode) => {
    setViewItem(item);
    setViewOpen(true);
  };

  const handleExport = (fmt: "json" | "csv" | "xlsx", rows: HSCode[]) => {
    const stamp = new Date().toISOString().slice(0, 10);
    if (fmt === "json") {
      const blob = new Blob([JSON.stringify(rows, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `hs-codes-${stamp}.json`;
      a.click();
    } else if (fmt === "csv") {
      const headers = ["code", "chapter", "heading", "description", "dg_related", "restriction_notes"];
      const csv = [headers.join(","), ...rows.map((r: any) => headers.map((h) => JSON.stringify(r[h] ?? "")).join(","))].join("\n");
      const blob = new Blob([csv], { type: "text/csv" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `hs-codes-${stamp}.csv`;
      a.click();
    } else {
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), isEs ? "Códigos HS" : "HS Codes");
      XLSX.writeFile(wb, `hs-codes-${stamp}.xlsx`);
    }
  };

  const content = (
    <PlantillaListaGen
      items={items}
      loading={loading}
      columns={columns}
      title={catalog.ui.pages.hsCodes.title}
      description={catalog.ui.pages.hsCodes.description}
      icon={<Code className="h-6 w-6" />}
      getItemId={(i) => i.id}
      onSearch={(q) => {
        if (!q) {
          fetchData();
          return;
        }
        const filtered = items.filter(
          (i) => `${i.code} ${i.chapter} ${i.heading} ${i.description} ${i.restriction_notes}`.toLowerCase().includes(q.toLowerCase())
        );
        setItems(filtered);
      }}
      onCreate={openCreate}
      onEdit={openEdit}
      onView={openView}
      onDelete={handleDelete}
      onExport={handleExport}
      labels={{ noResults: "No HS codes found" }}
    />
  );

  if (embedded) return content;

  return (
    <div className="space-y-4">
      {/* External filters */}
      <div className="rounded-lg border bg-muted/30 p-4 flex flex-wrap items-center gap-3">
        <Label className="text-sm font-medium">DG Filter:</Label>
        <select value={dgFilter} onChange={(e) => setDgFilter(e.target.value)} className="border rounded px-2 py-1 text-sm">
          <option value="__all__">All</option>
          <option value="dg">DG Related</option>
          <option value="no_dg">No DG</option>
        </select>
      </div>

      {/* Main list */}
      {content}

      {/* Create/Edit Modal */}
      <GenericModal open={modalOpen} onOpenChange={setModalOpen} title={editItem ? isEs ? "Editar Código HS" : "Edit HS Code" : isEs ? "Nuevo Código HS" : "New HS Code"} size="lg" loading={saving} onConfirm={(e?: React.FormEvent) => handleSave(e || ({} as any))}>
        <form onSubmit={handleSave} className="space-y-4 p-6">
          <div>
            <Label htmlFor="code">HS Code *</Label>
            <Input
              id="code"
              placeholder="e.g. 720810"
              value={(form as any).code ?? ""}
              onChange={(e) => setForm((p) => ({ ...p, code: e.target.value, chapter: e.target.value.slice(0, 2), heading: e.target.value.slice(0, 4) }))}
              className="font-mono mt-1"
            />
          </div>
          <div>
            <Label htmlFor="desc">Description</Label>
            <textarea
              id="desc"
              placeholder="Description"
              value={(form as any).description ?? ""}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              className="w-full border rounded px-3 py-2 text-sm mt-1"
              rows={2}
            />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={(form as any).dg_related ?? false}
              onChange={(e) => setForm((p) => ({ ...p, dg_related: e.target.checked }))}
              className="rounded"
            />
            DG / IMDG related
          </label>
          <div>
            <Label htmlFor="notes">Restriction Notes</Label>
            <textarea
              id="notes"
              placeholder="Restriction notes"
              value={(form as any).restriction_notes ?? ""}
              onChange={(e) => setForm((p) => ({ ...p, restriction_notes: e.target.value }))}
              className="w-full border rounded px-3 py-2 text-sm mt-1"
              rows={2}
            />
          </div>
        </form>
      </GenericModal>

      {/* View Modal */}
      <GenericModal
        open={viewOpen}
        onOpenChange={setViewOpen}
        title={`HS Code: ${viewItem?.code || ""}`}
        size="md"
        confirmLabel="TARIC Lookup"
        cancelLabel="Close"
        onConfirm={() => {
          if (viewItem?.code) {
            window.open(`https://ec.europa.eu/taxation_customs/dds2/taric/taric_consultation.jsp?Lang=en&Taric=${viewItem.code}`, "_blank");
          }
        }}
      >
        {viewItem && (
          <div className="space-y-3 p-6">
            <div>
              <p className="text-xs text-muted-foreground">Code</p>
              <p className="font-mono font-bold text-primary">{viewItem.code}</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-xs text-muted-foreground">Chapter</p>
                <p className="font-mono text-sm">{viewItem.chapter}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Heading</p>
                <p className="font-mono text-sm">{viewItem.heading}</p>
              </div>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Description</p>
              <p className="text-sm">{viewItem.description || "—"}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">DG Related</p>
              <p>{viewItem.dg_related ? <Badge variant="destructive">Yes</Badge> : <span className="text-muted-foreground">No</span>}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Restrictions</p>
              <p className="text-sm text-muted-foreground">{viewItem.restriction_notes || "—"}</p>
            </div>
          </div>
        )}
      </GenericModal>
    </div>
  );
}
