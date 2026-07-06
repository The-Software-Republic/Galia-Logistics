import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState, useEffect, useMemo } from "react";
import { Phone, Mail, Users, MapPin, Video, MessageCircle, HelpCircle, AlertTriangle, Plus, Pencil, Trash2, ChevronDown, ChevronUp } from "lucide-react";
import api from "@/lib/api";
import { useToast } from "@/components/ui/toast";
import { useI18n } from "@/i18n";
// ─── labels ───────────────────────────────────────────────────────────────────
const CONTACT_TYPE_META = {
    CALL: { label: "Call", labelEs: "Llamada", icon: _jsx(Phone, { className: "w-4 h-4" }), color: "bg-blue-100 text-blue-800 border-blue-200" },
    EMAIL: { label: "Email", labelEs: "Email", icon: _jsx(Mail, { className: "w-4 h-4" }), color: "bg-purple-100 text-purple-800 border-purple-200" },
    MEETING: { label: "Meeting", labelEs: "Reunión", icon: _jsx(Users, { className: "w-4 h-4" }), color: "bg-green-100 text-green-800 border-green-200" },
    ON_SITE: { label: "On-site", labelEs: "Visita in-situ", icon: _jsx(MapPin, { className: "w-4 h-4" }), color: "bg-orange-100 text-orange-800 border-orange-200" },
    VIDEO: { label: "Video call", labelEs: "Videollamada", icon: _jsx(Video, { className: "w-4 h-4" }), color: "bg-cyan-100 text-cyan-800 border-cyan-200" },
    WHATSAPP: { label: "WhatsApp", labelEs: "WhatsApp", icon: _jsx(MessageCircle, { className: "w-4 h-4" }), color: "bg-emerald-100 text-emerald-800 border-emerald-200" },
    OTHER: { label: "Other", labelEs: "Otro", icon: _jsx(HelpCircle, { className: "w-4 h-4" }), color: "bg-gray-100 text-gray-700 border-gray-200" },
};
const COUNTERPART_LABELS = {
    CLIENT: { label: "Client", labelEs: "Cliente" },
    SUPPLIER: { label: "Supplier", labelEs: "Proveedor" },
    CARRIER: { label: "Carrier", labelEs: "Carrier" },
    CONSIGNEE: { label: "Consignee", labelEs: "Consignatario" },
    PORT_AUTHORITY: { label: "Port authority", labelEs: "Autoridad portuaria" },
    AIRPORT_AUTHORITY: { label: "Airport authority", labelEs: "Autoridad aeroportuaria" },
    AGENT: { label: "Agent", labelEs: "Agente" },
    OTHER: { label: "Other", labelEs: "Otro" },
};
// ─── helpers ──────────────────────────────────────────────────────────────────
function formatDate(iso, locale) {
    return new Date(iso).toLocaleString(locale === "es" ? "es-ES" : "en-GB", {
        day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
    });
}
function groupByDate(items) {
    if (!Array.isArray(items))
        return [];
    const map = new Map();
    for (const item of items) {
        if (!item?.date)
            continue;
        const key = item.date.slice(0, 10);
        if (!map.has(key))
            map.set(key, []);
        map.get(key).push(item);
    }
    return Array.from(map.entries());
}
function dateLabel(iso, locale) {
    const d = new Date(iso);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    const isEs = locale === "es";
    if (d.toDateString() === today.toDateString())
        return isEs ? "Hoy" : "Today";
    if (d.toDateString() === yesterday.toDateString())
        return isEs ? "Ayer" : "Yesterday";
    return d.toLocaleDateString(isEs ? "es-ES" : "en-GB", { day: "2-digit", month: "long", year: "numeric" });
}
// ─── empty form ───────────────────────────────────────────────────────────────
const emptyForm = () => ({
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
    const [items, setItems] = useState([]);
    const [parties, setParties] = useState([]);
    const [loading, setLoading] = useState(true);
    const [typeFilter, setTypeFilter] = useState("");
    const [counterpartFilter, setCounterpartFilter] = useState("");
    const [agreementsFilter, setAgreementsFilter] = useState("");
    const [search, setSearch] = useState("");
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [form, setForm] = useState(emptyForm());
    const [partySearch, setPartySearch] = useState("");
    const [saving, setSaving] = useState(false);
    const [expandedNotes, setExpandedNotes] = useState(new Set());
    // ── data ──
    const load = async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams({ page_size: "1000", ordering: "-date" });
            if (typeFilter)
                params.set("contact_type", typeFilter);
            if (counterpartFilter)
                params.set("counterpart_type", counterpartFilter);
            if (agreementsFilter)
                params.set("affects_agreements", agreementsFilter);
            if (search)
                params.set("search", search);
            const response = await api.get(`/commercial-interactions/?${params}`);
            setItems(response.data.results ?? []);
        }
        catch (err) {
            console.error(err);
            showError(isEs ? "Error cargando interacciones" : "Error loading interactions");
        }
        finally {
            setLoading(false);
        }
    };
    useEffect(() => { void load(); }, [typeFilter, counterpartFilter, agreementsFilter, search]);
    useEffect(() => {
        console.log("🔄 Loading parties...");
        api.get("/parties/?page_size=1000")
            .then((r) => setParties(r.data.results ?? []))
            .catch(() => { });
    }, []);
    // ── filtered parties ──
    const filteredParties = useMemo(() => {
        if (!parties || !Array.isArray(parties))
            return [];
        const q = partySearch.toLowerCase();
        if (!q)
            return parties.slice(0, 50);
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
    const openEdit = (item) => {
        setEditing(item);
        setForm({ ...item, date: item.date.slice(0, 16) });
        setPartySearch(item.counterpart_ref_name ?? "");
        setModalOpen(true);
    };
    const closeModal = () => { setModalOpen(false); setEditing(null); };
    const save = async () => {
        if (!form.subject?.trim()) {
            showError(isEs ? "El asunto es obligatorio" : "Subject is required");
            return;
        }
        if (!form.date) {
            showError(isEs ? "La fecha es obligatoria" : "Date is required");
            return;
        }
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
            }
            else {
                await api.post("/commercial-interactions/", payload);
                success(isEs ? "Interacción registrada" : "Interaction logged");
            }
            closeModal();
            void load();
        }
        catch {
            showError(isEs ? "Error guardando" : "Error saving");
        }
        finally {
            setSaving(false);
        }
    };
    const remove = async (item) => {
        if (!confirm(isEs ? `¿Eliminar esta interacción?` : `Delete this interaction?`))
            return;
        try {
            await api.delete(`/commercial-interactions/${item.id}/`);
            success(isEs ? "Eliminada" : "Deleted");
            void load();
        }
        catch {
            showError(isEs ? "Error eliminando" : "Error deleting");
        }
    };
    const toggleNotes = (id) => {
        setExpandedNotes((prev) => {
            const next = new Set(prev);
            next.has(id) ? next.delete(id) : next.add(id);
            return next;
        });
    };
    // ─── render ───────────────────────────────────────────────────────────────
    return (_jsxs("div", { className: "mx-auto max-w-5xl space-y-6 p-6", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsxs("div", { children: [_jsx("h1", { className: "text-2xl font-bold tracking-tight", children: isEs ? "Bitácora de Contactos Comerciales" : "Commercial Contact Log" }), _jsx("p", { className: "mt-1 text-sm text-muted-foreground", children: isEs
                                    ? "Registro de reuniones, llamadas y comunicaciones con clientes, proveedores y agentes"
                                    : "Log of meetings, calls and communications with clients, suppliers and agents" })] }), _jsxs("button", { onClick: openCreate, className: "flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90", children: [_jsx(Plus, { className: "w-4 h-4" }), isEs ? "Registrar interacción" : "Log interaction"] })] }), _jsxs("div", { className: "flex flex-wrap gap-3", children: [_jsx("input", { type: "text", placeholder: isEs ? "Buscar asunto, notas…" : "Search subject, notes…", value: search, onChange: (e) => setSearch(e.target.value), className: "rounded-xl border bg-background px-3 py-2 text-sm w-56" }), _jsxs("select", { value: typeFilter, onChange: (e) => setTypeFilter(e.target.value), className: "rounded-xl border bg-background px-3 py-2 text-sm", children: [_jsx("option", { value: "", children: isEs ? "Todos los tipos" : "All types" }), Object.entries(CONTACT_TYPE_META).map(([v, m]) => (_jsx("option", { value: v, children: isEs ? m.labelEs : m.label }, v)))] }), _jsxs("select", { value: counterpartFilter, onChange: (e) => setCounterpartFilter(e.target.value), className: "rounded-xl border bg-background px-3 py-2 text-sm", children: [_jsx("option", { value: "", children: isEs ? "Todas las contrapartes" : "All counterparts" }), Object.entries(COUNTERPART_LABELS).map(([v, m]) => (_jsx("option", { value: v, children: isEs ? m.labelEs : m.label }, v)))] }), _jsxs("select", { value: agreementsFilter, onChange: (e) => setAgreementsFilter(e.target.value), className: "rounded-xl border bg-background px-3 py-2 text-sm", children: [_jsx("option", { value: "", children: isEs ? "Todos" : "All" }), _jsx("option", { value: "true", children: isEs ? "Afecta acuerdos" : "Affects agreements" }), _jsx("option", { value: "false", children: isEs ? "Sin impacto" : "No impact" })] })] }), loading ? (_jsx("div", { className: "py-20 text-center text-muted-foreground", children: isEs ? "Cargando…" : "Loading…" })) : items.length === 0 ? (_jsx("div", { className: "rounded-2xl border border-dashed py-20 text-center text-muted-foreground", children: isEs ? "No hay interacciones registradas" : "No interactions logged yet" })) : (_jsx("div", { className: "space-y-8", children: grouped.map(([dateKey, dayItems]) => (_jsxs("div", { children: [_jsxs("div", { className: "mb-3 flex items-center gap-3", children: [_jsx("span", { className: "text-sm font-semibold text-muted-foreground", children: dateLabel(dateKey, locale) }), _jsx("div", { className: "flex-1 border-t" }), _jsx("span", { className: "text-xs text-muted-foreground", children: dayItems.length })] }), _jsx("div", { className: "space-y-3", children: dayItems.map((item) => {
                                const meta = CONTACT_TYPE_META[item.contact_type];
                                const cpLabel = COUNTERPART_LABELS[item.counterpart_type];
                                const notesExpanded = expandedNotes.has(item.id);
                                const hasLongNotes = item.notes.length > 200;
                                return (_jsx("div", { className: `rounded-2xl border bg-card p-4 transition-shadow hover:shadow-sm ${item.affects_agreements ? "border-l-4 border-l-amber-400" : ""}`, children: _jsxs("div", { className: "flex items-start gap-3", children: [_jsxs("span", { className: `mt-0.5 flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium whitespace-nowrap ${meta.color}`, children: [meta.icon, isEs ? meta.labelEs : meta.label] }), _jsxs("div", { className: "flex-1 min-w-0", children: [_jsxs("div", { className: "flex items-center gap-2 flex-wrap", children: [_jsx("span", { className: "font-semibold text-foreground truncate", children: item.subject }), item.affects_agreements && (_jsxs("span", { className: "flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800 border border-amber-200", children: [_jsx(AlertTriangle, { className: "w-3 h-3" }), isEs ? "Afecta acuerdos" : "Affects agreements"] }))] }), _jsxs("div", { className: "mt-1 flex items-center gap-2 text-xs text-muted-foreground flex-wrap", children: [_jsx("span", { className: "font-medium text-foreground/70", children: isEs ? cpLabel.labelEs : cpLabel.label }), _jsx("span", { children: "\u00B7" }), _jsx("span", { children: item.counterpart_ref_name || item.counterpart_name || "—" }), _jsx("span", { children: "\u00B7" }), _jsx("span", { children: formatDate(item.date, locale) }), item.created_by_name && _jsxs(_Fragment, { children: [_jsx("span", { children: "\u00B7" }), _jsx("span", { children: item.created_by_name })] })] }), item.notes && (_jsxs("div", { className: "mt-2", children: [_jsx("p", { className: `text-sm text-muted-foreground leading-relaxed ${!notesExpanded && hasLongNotes ? "line-clamp-3" : ""}`, children: item.notes }), hasLongNotes && (_jsx("button", { onClick: () => toggleNotes(item.id), className: "mt-1 flex items-center gap-1 text-xs text-primary hover:underline", children: notesExpanded
                                                                    ? _jsxs(_Fragment, { children: [_jsx(ChevronUp, { className: "w-3 h-3" }), isEs ? "Ver menos" : "Show less"] })
                                                                    : _jsxs(_Fragment, { children: [_jsx(ChevronDown, { className: "w-3 h-3" }), isEs ? "Ver más" : "Show more"] }) }))] }))] }), _jsxs("div", { className: "flex items-center gap-1 shrink-0", children: [_jsx("button", { onClick: () => openEdit(item), className: "rounded-lg p-1.5 hover:bg-muted text-muted-foreground hover:text-foreground", title: isEs ? "Editar" : "Edit", children: _jsx(Pencil, { className: "w-3.5 h-3.5" }) }), _jsx("button", { onClick: () => remove(item), className: "rounded-lg p-1.5 hover:bg-red-50 text-muted-foreground hover:text-red-600", title: isEs ? "Eliminar" : "Delete", children: _jsx(Trash2, { className: "w-3.5 h-3.5" }) })] })] }) }, item.id));
                            }) })] }, dateKey))) })), modalOpen && (_jsx("div", { className: "fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4", children: _jsxs("div", { className: "w-full max-w-2xl rounded-2xl bg-background shadow-2xl max-h-[90vh] overflow-y-auto", children: [_jsx("div", { className: "border-b px-6 py-4", children: _jsx("h2", { className: "text-lg font-semibold", children: editing
                                    ? (isEs ? "Editar interacción" : "Edit interaction")
                                    : (isEs ? "Registrar interacción" : "Log interaction") }) }), _jsxs("div", { className: "space-y-5 p-6", children: [_jsxs("div", { className: "grid grid-cols-2 gap-4", children: [_jsxs("div", { children: [_jsxs("label", { className: "mb-1 block text-xs font-semibold uppercase text-muted-foreground", children: [isEs ? "Fecha y hora" : "Date & time", " *"] }), _jsx("input", { type: "datetime-local", value: form.date, onChange: (e) => setForm((f) => ({ ...f, date: e.target.value })), className: "w-full rounded-xl border bg-background px-3 py-2 text-sm" })] }), _jsxs("div", { children: [_jsxs("label", { className: "mb-1 block text-xs font-semibold uppercase text-muted-foreground", children: [isEs ? "Tipo de contacto" : "Contact type", " *"] }), _jsx("select", { value: form.contact_type, onChange: (e) => setForm((f) => ({ ...f, contact_type: e.target.value })), className: "w-full rounded-xl border bg-background px-3 py-2 text-sm", children: Object.entries(CONTACT_TYPE_META).map(([v, m]) => (_jsx("option", { value: v, children: isEs ? m.labelEs : m.label }, v))) })] })] }), _jsxs("div", { className: "grid grid-cols-2 gap-4", children: [_jsxs("div", { children: [_jsxs("label", { className: "mb-1 block text-xs font-semibold uppercase text-muted-foreground", children: [isEs ? "Tipo de contraparte" : "Counterpart type", " *"] }), _jsx("select", { value: form.counterpart_type, onChange: (e) => setForm((f) => ({ ...f, counterpart_type: e.target.value })), className: "w-full rounded-xl border bg-background px-3 py-2 text-sm", children: Object.entries(COUNTERPART_LABELS).map(([v, m]) => (_jsx("option", { value: v, children: isEs ? m.labelEs : m.label }, v))) })] }), _jsxs("div", { children: [_jsx("label", { className: "mb-1 block text-xs font-semibold uppercase text-muted-foreground", children: isEs ? "Nombre libre" : "Free name" }), _jsx("input", { type: "text", placeholder: isEs ? "Nombre si no está en el sistema" : "Name if not in the system", value: form.counterpart_name, onChange: (e) => setForm((f) => ({ ...f, counterpart_name: e.target.value })), className: "w-full rounded-xl border bg-background px-3 py-2 text-sm" })] })] }), _jsxs("div", { children: [_jsxs("label", { className: "mb-1 block text-xs font-semibold uppercase text-muted-foreground", children: [isEs ? "Vincular a empresa (opcional)" : "Link to party (optional)", " (", parties.length, ")"] }), _jsx("input", { type: "text", placeholder: isEs ? "Buscar empresa…" : "Search party…", value: partySearch, onChange: (e) => setPartySearch(e.target.value), className: "mb-2 w-full rounded-xl border bg-background px-3 py-2 text-sm" }), _jsxs("div", { className: "max-h-36 space-y-1 overflow-y-auto rounded-xl border bg-background p-2", children: [filteredParties.length === 0 && partySearch && (_jsx("div", { className: "px-3 py-2 text-xs text-muted-foreground", children: isEs ? "Sin resultados" : "No results" })), _jsx("button", { type: "button", onClick: () => { setForm((f) => ({ ...f, counterpart_ref: null })); setPartySearch(""); }, className: `w-full rounded-lg px-3 py-1.5 text-left text-sm ${!form.counterpart_ref ? "bg-muted font-medium" : "hover:bg-muted/60"}`, children: isEs ? "— Sin vincular" : "— None" }), filteredParties.map((p) => (_jsx("button", { type: "button", onClick: () => { setForm((f) => ({ ...f, counterpart_ref: p.id, counterpart_name: f.counterpart_name || p.name })); setPartySearch(p.name); }, className: `w-full rounded-lg px-3 py-1.5 text-left text-sm ${form.counterpart_ref === p.id ? "bg-cyan-50 border border-cyan-200 font-medium" : "hover:bg-muted/60"}`, children: p.name }, p.id)))] })] }), _jsxs("div", { children: [_jsxs("label", { className: "mb-1 block text-xs font-semibold uppercase text-muted-foreground", children: [isEs ? "Asunto" : "Subject", " *"] }), _jsx("input", { type: "text", placeholder: isEs ? "Asunto de la reunión / llamada…" : "Meeting / call subject…", value: form.subject, onChange: (e) => setForm((f) => ({ ...f, subject: e.target.value })), className: "w-full rounded-xl border bg-background px-3 py-2 text-sm" })] }), _jsxs("div", { children: [_jsx("label", { className: "mb-1 block text-xs font-semibold uppercase text-muted-foreground", children: isEs ? "Notas / bitácora" : "Notes / log" }), _jsx("textarea", { placeholder: isEs ? "Resumen de lo tratado, acuerdos alcanzados, próximos pasos…" : "Summary, agreements, next steps…", value: form.notes, onChange: (e) => setForm((f) => ({ ...f, notes: e.target.value })), rows: 5, className: "w-full rounded-xl border bg-background px-3 py-2 text-sm resize-none" })] }), _jsxs("label", { className: "flex cursor-pointer items-start gap-3 rounded-xl border bg-amber-50 border-amber-200 px-4 py-3", children: [_jsx("input", { type: "checkbox", checked: !!form.affects_agreements, onChange: (e) => setForm((f) => ({ ...f, affects_agreements: e.target.checked })), className: "mt-0.5 h-4 w-4 rounded" }), _jsxs("div", { children: [_jsxs("div", { className: "font-semibold text-amber-900 flex items-center gap-1.5", children: [_jsx(AlertTriangle, { className: "w-4 h-4 text-amber-600" }), isEs ? "Afecta contratos / acuerdos comerciales" : "Affects contracts / commercial agreements"] }), _jsx("div", { className: "text-xs text-amber-700 mt-0.5", children: isEs
                                                        ? "Marca esto si esta interacción modifica condiciones con clientes, proveedores, carriers, etc."
                                                        : "Check if this interaction modifies conditions with clients, suppliers, carriers, etc." })] })] })] }), _jsxs("div", { className: "flex justify-end gap-3 border-t px-6 py-4", children: [_jsx("button", { onClick: closeModal, className: "rounded-xl border px-4 py-2 text-sm hover:bg-muted", children: isEs ? "Cancelar" : "Cancel" }), _jsx("button", { onClick: save, disabled: saving, className: "rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50", children: saving ? "…" : editing ? (isEs ? "Guardar cambios" : "Save changes") : (isEs ? "Registrar" : "Log") })] })] }) }))] }));
}
