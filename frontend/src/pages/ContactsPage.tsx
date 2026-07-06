import { useEffect, useState, useMemo } from "react";
import { useI18n } from "@/i18n";
import { PlantillaListaGen, Column } from "@/components/PlantillaListaGen";
import { GenericModal } from "@/components/modals/GenericModal";
import { Button } from "@/components/ui/button";
import api from "@/lib/api";
import { Copy, Users2, AlertCircle } from "lucide-react";

interface Party {
  id: string;
  name: string;
}

interface PartyContact {
  id: string;
  name: string;
  email: string;
  phone?: string;
  mobile?: string;
  position?: string;
  party?: string;
  party_name?: string;
  address?: string;
  notes?: string;
}

interface ContactForm {
  name: string;
  email: string;
  phone: string;
  mobile: string;
  position: string;
  party_id: string;
  address: string;
  notes: string;
}

interface PaginatedResponse<T> {
  count: number;
  results: T[];
}

const positionChoices = [
  "IMPORT", "EXPORT", "DOCUMENTATION", "PRICING", "COMMERCIAL", "MANAGEMENT",
  "DIRECTOR", "MARKETING", "IT", "OPERATIONS", "CUSTOMER_SERVICE", "FINANCE",
  "CUSTOMS", "LEGAL", "PURCHASING", "SALES", "QUALITY", "LOGISTICS", "WAREHOUSE", "TRACKING"
];

const pageSizeOptions = [25, 50, 100, 250] as const;
type PageSize = typeof pageSizeOptions[number];

function unwrap<T>(data: PaginatedResponse<T> | T[]): T[] {
  return Array.isArray(data) ? data : data.results || [];
}

function errorMessage(err: any, fallback: string): string {
  if (!err?.response?.data) return fallback;
  const data = err.response.data;
  if (typeof data === "string") return data;
  return Object.entries(data)
    .map(([k, v]) => `${k}: ${v}`)
    .join("; ");
}

function copyToClipboard(text: string) {
  navigator.clipboard.writeText(text);
}

export default function ContactsPage({ embedded = false }: { embedded?: boolean }) {
  const { locale } = useI18n();
  const isEs = locale === "es";

  const [contacts, setContacts] = useState<PartyContact[]>([]);
  const [parties, setParties] = useState<Party[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<PageSize>(50);
  const [positionFilter, setPositionFilter] = useState("__all__");
  const [partyFilter, setPartyFilter] = useState(false);

  const [editing, setEditing] = useState<PartyContact | null>(null);
  const [viewing, setViewing] = useState<PartyContact | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<Partial<ContactForm>>({
    name: "",
    email: "",
    phone: "",
    mobile: "",
    position: "",
    party_id: "",
    address: "",
    notes: "",
  });
  const [deleteTarget, setDeleteTarget] = useState<PartyContact | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const [contactsRes, partiesRes] = await Promise.all([
          api.get<PaginatedResponse<PartyContact>>("/party-contacts/", { params: { page_size: 25 } }).catch(() => ({ data: [] as any })),
          api.get<PaginatedResponse<Party>>("/parties/", { params: { page_size: 25 } }).catch(() => ({ data: [] as any })),
        ]);
        setContacts(unwrap(contactsRes.data));
        setParties(unwrap(partiesRes.data));
        setError(null);
      } catch (err) {
        setError(errorMessage(err, isEs ? "Error cargando contactos" : "Error loading contacts"));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [isEs]);

  const filteredContacts = useMemo(() => {
    let result = contacts;

    if (searchInput) {
      const q = searchInput.toLowerCase();
      result = result.filter((c) =>
        c.name?.toLowerCase().includes(q) ||
        c.email?.toLowerCase().includes(q) ||
        c.party_name?.toLowerCase().includes(q)
      );
    }

    if (positionFilter !== "__all__") {
      result = result.filter((c) => c.position === positionFilter);
    }

    if (partyFilter) {
      result = result.filter((c) => c.party_name && c.party_name !== "[Unassigned Contacts]");
    }

    return result;
  }, [contacts, searchInput, positionFilter, partyFilter]);

  const totalPages = Math.ceil(filteredContacts.length / pageSize);
  const paginatedContacts = filteredContacts.slice((page - 1) * pageSize, page * pageSize);

  const columns: Column<PartyContact>[] = [
    {
      key: "name",
      label: isEs ? "Nombre" : "Name",
      sortable: true,
      render: (v, contact) => (
        <div>
          <div className="font-medium leading-tight">{v || "—"}</div>
          <div className="text-xs text-muted-foreground mt-0.5">
            {contact.party_name === "[Unassigned Contacts]" || !contact.party_name ? (isEs ? "Sin party" : "No party") : contact.party_name}
          </div>
        </div>
      ),
    },
    { key: "position", label: isEs ? "Posición" : "Position", sortable: true, width: 120 },
    { key: "email", label: "Email", sortable: true, width: 180 },
    { key: "phone", label: isEs ? "Teléfono" : "Phone", width: 130 },
  ];

  const handleCreate = () => {
    setEditing(null);
    setForm({
      name: "",
      email: "",
      phone: "",
      mobile: "",
      position: "",
      party_id: "",
      address: "",
      notes: "",
    });
    setFormOpen(true);
  };

  const handleEdit = (contact: PartyContact) => {
    setEditing(contact);
    setForm({
      name: contact.name,
      email: contact.email,
      phone: contact.phone || "",
      mobile: contact.mobile || "",
      position: contact.position || "",
      party_id: contact.party || "",
      address: contact.address || "",
      notes: contact.notes || "",
    });
    setFormOpen(true);
  };

  const handleSave = async () => {
    try {
      if (!form.name || !form.email) {
        setError(isEs ? "Nombre y email son requeridos" : "Name and email are required");
        return;
      }

      const payload = {
        name: form.name,
        email: form.email,
        phone: form.phone || "",
        mobile: form.mobile || "",
        position: form.position || "",
        party: form.party_id || null,
        address: form.address || "",
        notes: form.notes || "",
      };

      if (editing) {
        await api.patch(`/party-contacts/${editing.id}/`, payload);
      } else {
        await api.post("/party-contacts/", payload);
      }

      const res = await api.get<PaginatedResponse<PartyContact>>("/party-contacts/", { params: { page_size: 10000 } });
      setContacts(unwrap(res.data));
      setFormOpen(false);
      setPage(1);
      setError(null);
    } catch (err) {
      setError(errorMessage(err, isEs ? "Error guardando contacto" : "Error saving contact"));
    }
  };

  const handleDelete = async (contact: PartyContact) => {
    try {
      await api.delete(`/party-contacts/${contact.id}/`);
      setContacts(contacts.filter((c) => c.id !== contact.id));
      setDeleteTarget(null);
      setError(null);
    } catch (err) {
      setError(errorMessage(err, isEs ? "Error eliminando contacto" : "Error deleting contact"));
    }
  };

  const handleView = (contact: PartyContact) => {
    setViewing(contact);
  };

  const exportContacts = (format: "json" | "csv") => {
    const rows = filteredContacts.length > 0 ? filteredContacts : contacts;
    let content = "";
    let filename = `contacts_${new Date().toISOString().slice(0, 10)}`;
    let type = "text/plain";

    if (format === "json") {
      content = JSON.stringify(rows, null, 2);
      filename += ".json";
      type = "application/json";
    } else if (format === "csv") {
      const cols = ["name", "email", "phone", "mobile", "position", "party"];
      content = [cols, ...rows.map((c) => cols.map((col) => `"${c[col as keyof typeof c] || ""}"`).join(","))].join("\n");
      filename += ".csv";
      type = "text/csv";
    }

    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  };

  const resetForm = () => {
    setFormOpen(false);
    setEditing(null);
    setForm({
      name: "",
      email: "",
      phone: "",
      mobile: "",
      position: "",
      party_id: "",
      address: "",
      notes: "",
    });
  };

  return (
    <div className="space-y-4 p-6">
      {error && (
        <div className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive flex gap-2">
          <AlertCircle className="h-4 w-4 mt-0.5" />
          {error}
        </div>
      )}

      {!embedded && (
        <div className="rounded-2xl border bg-gradient-to-r from-primary/5 to-primary/10 p-6 shadow-sm">
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div className="flex items-start gap-3">
              <Users2 className="mt-1 h-7 w-7 shrink-0 text-cyan-600" />
              <div>
                <h1 className="text-2xl font-bold tracking-tight">
                  {isEs ? "Contactos comerciales" : "Commercial Contacts"}
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  {isEs
                    ? "Maestro independiente de personas vinculadas a una empresa o party"
                    : "Master of individuals linked to companies or parties"}
                </p>
              </div>
            </div>
            <div className="rounded-full border bg-background px-4 py-2 text-sm font-semibold text-foreground shadow-sm">
              {contacts.length} {isEs ? "total" : "total"}
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <select
          className="rounded-lg border bg-background px-3 py-2 text-sm"
          value={positionFilter}
          onChange={(e) => setPositionFilter(e.target.value)}
        >
          <option value="__all__">{isEs ? "Todas las posiciones" : "All positions"}</option>
          {positionChoices.map((pos) => (
            <option key={pos} value={pos}>
              {pos}
            </option>
          ))}
        </select>

        <label className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm cursor-pointer bg-background">
          <input type="checkbox" checked={partyFilter} onChange={(e) => setPartyFilter(e.target.checked)} />
          {isEs ? "Solo con party" : "With party only"}
        </label>

        <select
          className="ml-auto w-28 rounded-lg border bg-background px-3 py-2 text-sm"
          value={pageSize}
          onChange={(e) => setPageSize(Number(e.target.value) as PageSize)}
          aria-label={isEs ? "Registros por página" : "Rows per page"}
        >
          {pageSizeOptions.map((size) => (
            <option key={size} value={size}>
              {size}
            </option>
          ))}
        </select>

        {(positionFilter !== "__all__" || partyFilter) && (
          <button
            className="text-sm text-muted-foreground hover:text-foreground underline"
            onClick={() => {
              setPositionFilter("__all__");
              setPartyFilter(false);
            }}
            type="button"
          >
            {isEs ? "Limpiar filtros" : "Clear filters"}
          </button>
        )}
      </div>

      <div className="px-6">

        <PlantillaListaGen<PartyContact>
          items={paginatedContacts}
          loading={loading}
          columns={columns}
          title=""
          description=""
          hideHeader
          onSearch={setSearchInput}
          onCreate={handleCreate}
          onEdit={handleEdit}
          onView={handleView}
          onDelete={setDeleteTarget}
          onDoubleClick={handleEdit}
          onExport={(format) => exportContacts(format as "json" | "csv")}
          getItemId={(c) => c.id}
          page={page}
          pageSize={pageSize}
          onPageChange={setPage}
          labels={{
            search: isEs ? "Buscar contactos..." : "Search contacts...",
            create: isEs ? "Nuevo contacto" : "New contact",
            export: isEs ? "Exportar" : "Export",
          }}
        />
      </div>

      {formOpen && (
        <GenericModal
          open={formOpen}
          onOpenChange={(open) => !open && resetForm()}
          title={editing ? (isEs ? "Editar contacto" : "Edit contact") : isEs ? "Nuevo contacto" : "New contact"}
          maxWidth="sm:max-w-2xl"
        >
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground mb-2">
                {isEs ? "Nombre" : "Name"} *
              </label>
              <input
                type="text"
                placeholder=""
                value={form.name || ""}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="mt-1 rounded-2xl border bg-background px-4 py-3 w-full font-sans text-[15px]"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground mb-2">
                  Email *
                </label>
                <input
                  type="email"
                  placeholder=""
                  value={form.email || ""}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="mt-1 rounded-2xl border bg-background px-4 py-3 w-full font-sans text-[15px]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground mb-2">
                  {isEs ? "Teléfono" : "Phone"}
                </label>
                <input
                  type="tel"
                  placeholder=""
                  value={form.phone || ""}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="mt-1 rounded-2xl border bg-background px-4 py-3 w-full font-sans text-[15px]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground mb-2">
                  Mobile
                </label>
                <input
                  type="tel"
                  placeholder=""
                  value={form.mobile || ""}
                  onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                  className="mt-1 rounded-2xl border bg-background px-4 py-3 w-full font-sans text-[15px]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground mb-2">
                  {isEs ? "Posición" : "Position"}
                </label>
                <select
                  value={form.position || ""}
                  onChange={(e) => setForm({ ...form, position: e.target.value })}
                  className="mt-1 rounded-2xl border bg-background px-4 py-3 w-full font-sans text-[15px]"
                >
                  <option value="">—</option>
                  {positionChoices.map((pos) => (
                    <option key={pos} value={pos}>
                      {pos}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground mb-2">
                Party
              </label>
              <select
                value={form.party_id || ""}
                onChange={(e) => setForm({ ...form, party_id: e.target.value })}
                className="mt-1 rounded-2xl border bg-background px-4 py-3 w-full font-sans text-[15px]"
              >
                <option value="">—</option>
                {parties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground mb-2">
                {isEs ? "Dirección" : "Address"}
              </label>
              <textarea
                placeholder=""
                value={form.address || ""}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="mt-1 rounded-2xl border bg-background px-4 py-3 w-full font-sans text-[15px]"
                rows={2}
              />
            </div>

            <div>
              <label className="block text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground mb-2">
                {isEs ? "Notas" : "Notes"}
              </label>
              <textarea
                placeholder=""
                value={form.notes || ""}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className="mt-1 rounded-2xl border bg-background px-4 py-3 w-full font-sans text-[15px]"
                rows={2}
              />
            </div>

            <div className="flex gap-3 justify-end mt-6 pt-4 border-t">
              <Button variant="outline" onClick={resetForm}>
                {isEs ? "Cancelar" : "Cancel"}
              </Button>
              <Button onClick={handleSave}>
                {isEs ? "Guardar" : "Save"}
              </Button>
            </div>
          </div>
        </GenericModal>
      )}

      {deleteTarget && (
        <GenericModal
          open={true}
          onOpenChange={() => setDeleteTarget(null)}
          title={isEs ? "Confirmar eliminación" : "Confirm deletion"}
        >
          <div className="space-y-4">
            <p>
              {isEs
                ? `¿Está seguro de eliminar el contacto "${deleteTarget.name}"?`
                : `Are you sure you want to delete the contact "${deleteTarget.name}"?`}
            </p>
            <div className="flex gap-3 justify-end">
              <Button variant="outline" onClick={() => setDeleteTarget(null)}>
                {isEs ? "Cancelar" : "Cancel"}
              </Button>
              <Button variant="destructive" onClick={() => handleDelete(deleteTarget)}>
                {isEs ? "Eliminar" : "Delete"}
              </Button>
            </div>
          </div>
        </GenericModal>
      )}

      {viewing && (
        <GenericModal
          open={true}
          onOpenChange={() => setViewing(null)}
          title={viewing.name}
        >
          <div className="space-y-3 text-sm">
            <div className="flex justify-between items-start">
              <div className="space-y-3 flex-1">
                <p><strong>{isEs ? "Email:" : "Email:"}</strong> {viewing.email}</p>
                <p><strong>{isEs ? "Teléfono:" : "Phone:"}</strong> {viewing.phone || "—"}</p>
                <p><strong>Mobile:</strong> {viewing.mobile || "—"}</p>
                <p><strong>{isEs ? "Posición:" : "Position:"}</strong> {viewing.position || "—"}</p>
                <p><strong>Party:</strong> {viewing.party_name || "—"}</p>
                <p><strong>{isEs ? "Dirección:" : "Address:"}</strong> {viewing.address || "—"}</p>
                <p><strong>{isEs ? "Notas:" : "Notes:"}</strong> {viewing.notes || "—"}</p>
              </div>
            </div>
          </div>
        </GenericModal>
      )}
    </div>
  );
}

// *** PHASE 4 LAYOUT ENHANCEMENT ***
// NOTE: Modal grid layout can be wrapped with:
// <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
// to implement 3-column layout on desktop, 1 column on mobile
