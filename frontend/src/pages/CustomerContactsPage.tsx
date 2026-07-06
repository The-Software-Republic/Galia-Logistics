import { useState, useEffect, useMemo } from "react";
import { Phone, Mail, Users, MapPin, Video, MessageCircle, HelpCircle, AlertTriangle, Plus, Pencil, Trash2, ChevronDown, ChevronUp } from "lucide-react";
import api from "@/lib/api";
import { useToast } from "@/components/ui/toast";
import { useI18n } from "@/i18n";
import type { CommercialInteraction, ContactType, CounterpartType } from "@/lib/types";
import type { Party } from "@/lib/types";

// ─── labels ───────────────────────────────────────────────────────────────────

const CONTACT_TYPE_META: Record<ContactType, { label: string; labelEs: string; icon: React.ReactNode; color: string }> = {
  CALL:     { label: "Call",         labelEs: "Llamada",        icon: <Phone className="w-4 h-4" />,          color: "bg-blue-100 text-blue-800 border-blue-200" },
  EMAIL:    { label: "Email",        labelEs: "Email",          icon: <Mail className="w-4 h-4" />,           color: "bg-purple-100 text-purple-800 border-purple-200" },
  MEETING:  { label: "Meeting",      labelEs: "Reunión",        icon: <Users className="w-4 h-4" />,          color: "bg-green-100 text-green-800 border-green-200" },
  ON_SITE:  { label: "On-site",      labelEs: "Visita in-situ", icon: <MapPin className="w-4 h-4" />,         color: "bg-orange-100 text-orange-800 border-orange-200" },
  VIDEO:    { label: "Video call",   labelEs: "Videollamada",   icon: <Video className="w-4 h-4" />,          color: "bg-cyan-100 text-cyan-800 border-cyan-200" },
  WHATSAPP: { label: "WhatsApp",     labelEs: "WhatsApp",       icon: <MessageCircle className="w-4 h-4" />,  color: "bg-emerald-100 text-emerald-800 border-emerald-200" },
  OTHER:    { label: "Other",        labelEs: "Otro",           icon: <HelpCircle className="w-4 h-4" />,     color: "bg-gray-100 text-gray-700 border-gray-200" },
};

const COUNTERPART_LABELS: Record<CounterpartType, { label: string; labelEs: string }> = {
  CLIENT:           { label: "Client",            labelEs: "Cliente" },
  SUPPLIER:         { label: "Supplier",          labelEs: "Proveedor" },
  CARRIER:          { label: "Carrier",           labelEs: "Carrier" },
  CONSIGNEE:        { label: "Consignee",         labelEs: "Consignatario" },
  PORT_AUTHORITY:   { label: "Port authority",    labelEs: "Autoridad portuaria" },
  AIRPORT_AUTHORITY:{ label: "Airport authority", labelEs: "Autoridad aeroportuaria" },
  AGENT:            { label: "Agent",             labelEs: "Agente" },
  OTHER:            { label: "Other",             labelEs: "Otro" },
};

// ─── helpers ──────────────────────────────────────────────────────────────────

function formatDate(iso: string, locale: string) {
  return new Date(iso).toLocaleString(locale === "es" ? "es-ES" : "en-GB", {
    day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  });
}

function groupByDate(items: CommercialInteraction[]): [string, CommercialInteraction[]][] {
  if (!Array.isArray(items)) return [];
  const map = new Map<string, CommercialInteraction[]>();
  for (const item of items) {
    if (!item?.date) continue;
    const key = item.date.slice(0, 10);
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(item);
  }
  return Array.from(map.entries());
}

function dateLabel(iso: string, locale: string) {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date(today); yesterday.setDate(today.getDate() - 1);
  const isEs = locale === "es";
  if (d.toDateString() === today.toDateString()) return isEs ? "Hoy" : "Today";
  if (d.toDateString() === yesterday.toDateString()) return isEs ? "Ayer" : "Yesterday";
  return d.toLocaleDateString(isEs ? "es-ES" : "en-GB", { day: "2-digit", month: "long", year: "numeric" });
}

// ─── empty form ───────────────────────────────────────────────────────────────

const emptyForm = (): Partial<CommercialInteraction> & { date: string } => ({
  date: new Date().toISOString().slice(0, 16),
  contact_type: "CALL",
  counterpart_type: "CLIENT",
  counterpart_ref: null,
  counterpart_name: "",
  subject: "",
  notes: "",
  affects_agreements: false,
});

// ─── component ────────────────────────────────────────────────────────────────

export default function CustomerContactsPage() {
  const { locale } = useI18n();
  const isEs = locale === "es";
  const { success, error: showError } = useToast();

  const [items, setItems] = useState<CommercialInteraction[]>([]);
  const [parties, setParties] = useState<Party[]>([]);
  const [loading, setLoading] = useState(true);

  const [typeFilter, setTypeFilter] = useState<ContactType | "">("");
  const [counterpartFilter, setCounterpartFilter] = useState<CounterpartType | "">("");
  const [agreementsFilter, setAgreementsFilter] = useState<"" | "true" | "false">("");
  const [search, setSearch] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CommercialInteraction | null>(null);
  const [form, setForm] = useState(emptyForm());
  const [partySearch, setPartySearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [expandedNotes, setExpandedNotes] = useState<Set<string>>(new Set());

  // ── data ──
  const load = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page_size: "1000", ordering: "-date" });
      if (typeFilter) params.set("contact_type", typeFilter);
      if (counterpartFilter) params.set("counterpart_type", counterpartFilter);
      if (agreementsFilter) params.set("affects_agreements", agreementsFilter);
      if (search) params.set("search", search);
      const response = await api.get<{ results: CommercialInteraction[]; count: number }>(`/commercial-interactions/?${params}`);
      setItems(response.data.results ?? []);
    } catch (err) {
      console.error(err);
      showError(isEs ? "Error cargando interacciones" : "Error loading interactions");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, [typeFilter, counterpartFilter, agreementsFilter, search]);

  useEffect(() => {
    console.log("🔄 Loading parties...");
    api.get<{ results: Party[]; count: number }>("/parties/?page_size=1000")
      .then((r) => setParties(r.data.results ?? []))
      .catch(() => {});
  }, []);

  // ── filtered parties ──
  const filteredParties = useMemo(() => {
    if (!parties || !Array.isArray(parties)) return [];
    const q = partySearch.toLowerCase();
    if (!q) return parties.slice(0, 50);
    return parties.filter((p) => {
      const name = (p.name || "").toLowerCase();
      const tradeName = (p.trade_name || "").toLowerCase();
      return name.includes(q) || tradeName.includes(q);
    }).slice(0, 50);
  }, [parties, partySearch]);

  // ── grouped timeline ──
  const grouped = useMemo(() => groupByDate(items), [items]);

  // ── modal ──
  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm());
    setPartySearch("");
    setModalOpen(true);
  };

  const openEdit = (item: CommercialInteraction) => {
    setEditing(item);
    setForm({ ...item, date: item.date.slice(0, 16) });
    setPartySearch(item.counterpart_ref_name ?? "");
    setModalOpen(true);
  };

  const closeModal = () => { setModalOpen(false); setEditing(null); };

  const save = async () => {
    if (!form.subject?.trim()) { showError(isEs ? "El asunto es obligatorio" : "Subject is required"); return; }
    if (!form.date) { showError(isEs ? "La fecha es obligatoria" : "Date is required"); return; }
    setSaving(true);
    try {
      const payload = {
        ...form,
        date: new Date(form.date).toISOString(),
        counterpart_ref: form.counterpart_ref || null,
      };
      if (editing) {
        await api.patch(`/commercial-interactions/${editing.id}/`, payload);
        success(isEs ? "Interacción actualizada" : "Interaction updated");
      } else {
        await api.post("/commercial-interactions/", payload);
        success(isEs ? "Interacción registrada" : "Interaction logged");
      }
      closeModal();
      void load();
    } catch {
      showError(isEs ? "Error guardando" : "Error saving");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (item: CommercialInteraction) => {
    if (!confirm(isEs ? `¿Eliminar esta interacción?` : `Delete this interaction?`)) return;
    try {
      await api.delete(`/commercial-interactions/${item.id}/`);
      success(isEs ? "Eliminada" : "Deleted");
      void load();
    } catch {
      showError(isEs ? "Error eliminando" : "Error deleting");
    }
  };

  const toggleNotes = (id: string) => {
    setExpandedNotes((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  // ─── render ───────────────────────────────────────────────────────────────

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {isEs ? "Bitácora de Contactos Comerciales" : "Commercial Contact Log"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {isEs
              ? "Registro de reuniones, llamadas y comunicaciones con clientes, proveedores y agentes"
              : "Log of meetings, calls and communications with clients, suppliers and agents"}
          </p>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
        >
          <Plus className="w-4 h-4" />
          {isEs ? "Registrar interacción" : "Log interaction"}
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <input
          type="text"
          placeholder={isEs ? "Buscar asunto, notas…" : "Search subject, notes…"}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="rounded-xl border bg-background px-3 py-2 text-sm w-56"
        />
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as ContactType | "")}
          className="rounded-xl border bg-background px-3 py-2 text-sm"
        >
          <option value="">{isEs ? "Todos los tipos" : "All types"}</option>
          {Object.entries(CONTACT_TYPE_META).map(([v, m]) => (
            <option key={v} value={v}>{isEs ? m.labelEs : m.label}</option>
          ))}
        </select>
        <select
          value={counterpartFilter}
          onChange={(e) => setCounterpartFilter(e.target.value as CounterpartType | "")}
          className="rounded-xl border bg-background px-3 py-2 text-sm"
        >
          <option value="">{isEs ? "Todas las contrapartes" : "All counterparts"}</option>
          {Object.entries(COUNTERPART_LABELS).map(([v, m]) => (
            <option key={v} value={v}>{isEs ? m.labelEs : m.label}</option>
          ))}
        </select>
        <select
          value={agreementsFilter}
          onChange={(e) => setAgreementsFilter(e.target.value as "" | "true" | "false")}
          className="rounded-xl border bg-background px-3 py-2 text-sm"
        >
          <option value="">{isEs ? "Todos" : "All"}</option>
          <option value="true">{isEs ? "Afecta acuerdos" : "Affects agreements"}</option>
          <option value="false">{isEs ? "Sin impacto" : "No impact"}</option>
        </select>
      </div>

      {/* Timeline */}
      {loading ? (
        <div className="py-20 text-center text-muted-foreground">{isEs ? "Cargando…" : "Loading…"}</div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed py-20 text-center text-muted-foreground">
          {isEs ? "No hay interacciones registradas" : "No interactions logged yet"}
        </div>
      ) : (
        <div className="space-y-8">
          {grouped.map(([dateKey, dayItems]) => (
            <div key={dateKey}>
              <div className="mb-3 flex items-center gap-3">
                <span className="text-sm font-semibold text-muted-foreground">{dateLabel(dateKey, locale)}</span>
                <div className="flex-1 border-t" />
                <span className="text-xs text-muted-foreground">{dayItems.length}</span>
              </div>
              <div className="space-y-3">
                {dayItems.map((item) => {
                  const meta = CONTACT_TYPE_META[item.contact_type];
                  const cpLabel = COUNTERPART_LABELS[item.counterpart_type];
                  const notesExpanded = expandedNotes.has(item.id);
                  const hasLongNotes = item.notes.length > 200;
                  return (
                    <div
                      key={item.id}
                      className={`rounded-2xl border bg-card p-4 transition-shadow hover:shadow-sm ${item.affects_agreements ? "border-l-4 border-l-amber-400" : ""}`}
                    >
                      <div className="flex items-start gap-3">
                        {/* Type badge */}
                        <span className={`mt-0.5 flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium whitespace-nowrap ${meta.color}`}>
                          {meta.icon}
                          {isEs ? meta.labelEs : meta.label}
                        </span>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-foreground truncate">{item.subject}</span>
                            {item.affects_agreements && (
                              <span className="flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800 border border-amber-200">
                                <AlertTriangle className="w-3 h-3" />
                                {isEs ? "Afecta acuerdos" : "Affects agreements"}
                              </span>
                            )}
                          </div>
                          <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground flex-wrap">
                            <span className="font-medium text-foreground/70">
                              {isEs ? cpLabel.labelEs : cpLabel.label}
                            </span>
                            <span>·</span>
                            <span>{item.counterpart_ref_name || item.counterpart_name || "—"}</span>
                            <span>·</span>
                            <span>{formatDate(item.date, locale)}</span>
                            {item.created_by_name && <><span>·</span><span>{item.created_by_name}</span></>}
                          </div>

                          {item.notes && (
                            <div className="mt-2">
                              <p className={`text-sm text-muted-foreground leading-relaxed ${!notesExpanded && hasLongNotes ? "line-clamp-3" : ""}`}>
                                {item.notes}
                              </p>
                              {hasLongNotes && (
                                <button
                                  onClick={() => toggleNotes(item.id)}
                                  className="mt-1 flex items-center gap-1 text-xs text-primary hover:underline"
                                >
                                  {notesExpanded
                                    ? <><ChevronUp className="w-3 h-3" />{isEs ? "Ver menos" : "Show less"}</>
                                    : <><ChevronDown className="w-3 h-3" />{isEs ? "Ver más" : "Show more"}</>}
                                </button>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={() => openEdit(item)}
                            className="rounded-lg p-1.5 hover:bg-muted text-muted-foreground hover:text-foreground"
                            title={isEs ? "Editar" : "Edit"}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => remove(item)}
                            className="rounded-lg p-1.5 hover:bg-red-50 text-muted-foreground hover:text-red-600"
                            title={isEs ? "Eliminar" : "Delete"}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-background shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="border-b px-6 py-4">
              <h2 className="text-lg font-semibold">
                {editing
                  ? (isEs ? "Editar interacción" : "Edit interaction")
                  : (isEs ? "Registrar interacción" : "Log interaction")}
              </h2>
            </div>

            <div className="space-y-5 p-6">
              {/* Date + Type */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-muted-foreground">
                    {isEs ? "Fecha y hora" : "Date & time"} *
                  </label>
                  <input
                    type="datetime-local"
                    value={form.date}
                    onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                    className="w-full rounded-xl border bg-background px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-muted-foreground">
                    {isEs ? "Tipo de contacto" : "Contact type"} *
                  </label>
                  <select
                    value={form.contact_type}
                    onChange={(e) => setForm((f) => ({ ...f, contact_type: e.target.value as ContactType }))}
                    className="w-full rounded-xl border bg-background px-3 py-2 text-sm"
                  >
                    {Object.entries(CONTACT_TYPE_META).map(([v, m]) => (
                      <option key={v} value={v}>{isEs ? m.labelEs : m.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Counterpart */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-muted-foreground">
                    {isEs ? "Tipo de contraparte" : "Counterpart type"} *
                  </label>
                  <select
                    value={form.counterpart_type}
                    onChange={(e) => setForm((f) => ({ ...f, counterpart_type: e.target.value as CounterpartType }))}
                    className="w-full rounded-xl border bg-background px-3 py-2 text-sm"
                  >
                    {Object.entries(COUNTERPART_LABELS).map(([v, m]) => (
                      <option key={v} value={v}>{isEs ? m.labelEs : m.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-muted-foreground">
                    {isEs ? "Nombre libre" : "Free name"}
                  </label>
                  <input
                    type="text"
                    placeholder={isEs ? "Nombre si no está en el sistema" : "Name if not in the system"}
                    value={form.counterpart_name}
                    onChange={(e) => setForm((f) => ({ ...f, counterpart_name: e.target.value }))}
                    className="w-full rounded-xl border bg-background px-3 py-2 text-sm"
                  />
                </div>
              </div>

              {/* Party picker */}
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-muted-foreground">
                  {isEs ? "Vincular a empresa (opcional)" : "Link to party (optional)"} ({parties.length})
                </label>
                <input
                  type="text"
                  placeholder={isEs ? "Buscar empresa…" : "Search party…"}
                  value={partySearch}
                  onChange={(e) => setPartySearch(e.target.value)}
                  className="mb-2 w-full rounded-xl border bg-background px-3 py-2 text-sm"
                />
                <div className="max-h-36 space-y-1 overflow-y-auto rounded-xl border bg-background p-2">
                  {filteredParties.length === 0 && partySearch && (
                    <div className="px-3 py-2 text-xs text-muted-foreground">{isEs ? "Sin resultados" : "No results"}</div>
                  )}
                  <button
                    type="button"
                    onClick={() => { setForm((f) => ({ ...f, counterpart_ref: null })); setPartySearch(""); }}
                    className={`w-full rounded-lg px-3 py-1.5 text-left text-sm ${!form.counterpart_ref ? "bg-muted font-medium" : "hover:bg-muted/60"}`}
                  >
                    {isEs ? "— Sin vincular" : "— None"}
                  </button>
                  {filteredParties.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => { setForm((f) => ({ ...f, counterpart_ref: p.id, counterpart_name: f.counterpart_name || p.name })); setPartySearch(p.name); }}
                      className={`w-full rounded-lg px-3 py-1.5 text-left text-sm ${form.counterpart_ref === p.id ? "bg-cyan-50 border border-cyan-200 font-medium" : "hover:bg-muted/60"}`}
                    >
                      {p.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Subject */}
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-muted-foreground">
                  {isEs ? "Asunto" : "Subject"} *
                </label>
                <input
                  type="text"
                  placeholder={isEs ? "Asunto de la reunión / llamada…" : "Meeting / call subject…"}
                  value={form.subject}
                  onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}
                  className="w-full rounded-xl border bg-background px-3 py-2 text-sm"
                />
              </div>

              {/* Notes */}
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-muted-foreground">
                  {isEs ? "Notas / bitácora" : "Notes / log"}
                </label>
                <textarea
                  placeholder={isEs ? "Resumen de lo tratado, acuerdos alcanzados, próximos pasos…" : "Summary, agreements, next steps…"}
                  value={form.notes}
                  onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                  rows={5}
                  className="w-full rounded-xl border bg-background px-3 py-2 text-sm resize-none"
                />
              </div>

              {/* Affects agreements */}
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border bg-amber-50 border-amber-200 px-4 py-3">
                <input
                  type="checkbox"
                  checked={!!form.affects_agreements}
                  onChange={(e) => setForm((f) => ({ ...f, affects_agreements: e.target.checked }))}
                  className="mt-0.5 h-4 w-4 rounded"
                />
                <div>
                  <div className="font-semibold text-amber-900 flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-amber-600" />
                    {isEs ? "Afecta contratos / acuerdos comerciales" : "Affects contracts / commercial agreements"}
                  </div>
                  <div className="text-xs text-amber-700 mt-0.5">
                    {isEs
                      ? "Marca esto si esta interacción modifica condiciones con clientes, proveedores, carriers, etc."
                      : "Check if this interaction modifies conditions with clients, suppliers, carriers, etc."}
                  </div>
                </div>
              </label>
            </div>

            <div className="flex justify-end gap-3 border-t px-6 py-4">
              <button
                onClick={closeModal}
                className="rounded-xl border px-4 py-2 text-sm hover:bg-muted"
              >
                {isEs ? "Cancelar" : "Cancel"}
              </button>
              <button
                onClick={save}
                disabled={saving}
                className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
              >
                {saving ? "…" : editing ? (isEs ? "Guardar cambios" : "Save changes") : (isEs ? "Registrar" : "Log")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
