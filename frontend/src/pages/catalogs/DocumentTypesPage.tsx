import { useState, useEffect, useCallback } from "react";
import api from "@/lib/api";
import type { PaginatedResponse } from "@/lib/types";
import { PlantillaListaGen, type Column } from "@/components/PlantillaListaGen";
import { GenericModal } from "@/components/modals/GenericModal";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FileText } from "lucide-react";

interface DocumentType {
  id: string;
  code: string;
  name: string;
  description: string;
  is_required_export: boolean;
  is_required_import: boolean;
}

export default function DocumentTypesPage({ embedded = false }: { embedded?: boolean } = {}) {
  const [items, setItems] = useState<DocumentType[]>([]);
  const [loading, setLoading] = useState(!embedded);
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState<{ open: boolean; editing: DocumentType | null }>({ open: false, editing: null });
  const [form, setForm] = useState<Partial<DocumentType>>({});

  // Load items
  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get<PaginatedResponse<DocumentType>>("/document-types/", { params: { page_size: 10000 } });
        setItems(res.data.results);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  // Filter
  const filtered = items.filter(
    (d) =>
      (search ? [d.code, d.name, d.description].some((f) => f?.toLowerCase().includes(search.toLowerCase())) : true)
  );

  // Save/Update
  const handleSave = useCallback(async () => {
    try {
      if (modal.editing) {
        await api.put(`/document-types/${modal.editing.id}/`, form);
        setItems((p) => p.map((i) => (i.id === modal.editing!.id ? { ...i, ...form } : i)));
      } else {
        const res = await api.post("/document-types/", form);
        setItems((p) => [...p, res.data]);
      }
      setModal({ open: false, editing: null });
      setForm({});
    } catch (e) {
      console.error(e);
    }
  }, [modal, form]);

  // Delete
  const handleDelete = useCallback(
    (item: DocumentType) => {
      api.delete(`/document-types/${item.id}/`).then(() => setItems((p) => p.filter((i) => i.id !== item.id))).catch(console.error);
    },
    []
  );

  const columns: Column<DocumentType>[] = [
    { key: "code", label: "Código", sortable: true, width: 100 },
    { key: "name", label: "Nombre", sortable: true },
    { key: "description", label: "Descripción", sortable: true },
    {
      key: "is_required_export",
      label: "Exportación",
      width: 100,
      render: (v) => <Badge variant={v ? "default" : "outline"}>{v ? "Req." : "Opt."}</Badge>,
    },
    {
      key: "is_required_import",
      label: "Importación",
      width: 100,
      render: (v) => <Badge variant={v ? "default" : "outline"}>{v ? "Req." : "Opt."}</Badge>,
    },
  ];

  const content = (
    <PlantillaListaGen
      items={filtered}
      loading={loading}
      columns={columns}
      title="Tipos de Documentos"
      description="Gestionar tipos de documentos para importación y exportación"
      icon={<FileText className="w-6 h-6" />}
      onSearch={setSearch}
      onCreate={() => {
        setForm({ is_required_export: false, is_required_import: false });
        setModal({ open: true, editing: null });
      }}
      onEdit={(item) => {
        setForm(item);
        setModal({ open: true, editing: item });
      }}
      onDelete={handleDelete}
      getItemId={(item) => item.id}
      labels={{ search: "Buscar código, nombre..." }}
    />
  );

  return (
    <>
      {content}

      {/* Modal */}
      <GenericModal
        open={modal.open}
        onOpenChange={(open) => setModal({ ...modal, open })}
        title={modal.editing ? "Editar Tipo de Documento" : "Nuevo Tipo de Documento"}
        confirmLabel={modal.editing ? "Actualizar" : "Crear"}
        onConfirm={handleSave}
        size="md"
      >
        <div className="space-y-4 p-6">
          <div>
            <Label>Código</Label>
            <Input value={form.code || ""} onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))} />
          </div>
          <div>
            <Label>Nombre</Label>
            <Input value={form.name || ""} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} />
          </div>
          <div>
            <Label>Descripción</Label>
            <Input value={form.description || ""} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} />
          </div>
          <div className="flex gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.is_required_export || false} onChange={(e) => setForm((p) => ({ ...p, is_required_export: e.target.checked }))} />
              <span className="text-sm">Requerido en Exportación</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.is_required_import || false} onChange={(e) => setForm((p) => ({ ...p, is_required_import: e.target.checked }))} />
              <span className="text-sm">Requerido en Importación</span>
            </label>
          </div>
        </div>
      </GenericModal>
    </>
  );
}
