import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "@/lib/api";
import { PaginaListaGen } from "@/components/PaginaListaGen";
import { GenericModal } from "@/components/modals/GenericModal";
import { useI18n } from "@/i18n";
import { getBadgeClass } from "@/lib/badge-utils";
import { Plus, Mailbox } from "lucide-react";
function unwrap(data) {
    return Array.isArray(data) ? data : data.results;
}
const emptyForm = { subject: "", origin_agent: "", destination_agent: "", notes: "" };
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
    const [rows, setRows] = useState([]);
    const [parties, setParties] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [viewing, setViewing] = useState(null);
    const [editing, setEditing] = useState(null);
    const [formOpen, setFormOpen] = useState(false);
    const [form, setForm] = useState(emptyForm);
    async function load() {
        setLoading(true);
        setError(null);
        try {
            const params = search.trim() ? { search: search.trim(), page_size: 100 } : { page_size: 100 };
            const [rowsRes, partiesRes] = await Promise.all([
                api.get("/agent-communications/", { params }),
                api.get("/parties/", { params: { page_size: 200, summary: 1 } }).catch(() => ({ data: [] })),
            ]);
            setRows(unwrap(rowsRes.data));
            setParties(unwrap(partiesRes.data));
        }
        catch (e) {
            setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error loading agent communications");
        }
        finally {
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
    function editRow(row) {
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
            }
            else {
                await api.post("/agent-communications/", payload);
            }
            resetForm();
            await load();
        }
        catch (e) {
            setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error saving packet");
        }
    }
    const draftCount = rows.filter((r) => r.status === "draft").length;
    const sentCount = rows.filter((r) => r.status !== "draft").length;
    return (_jsxs(_Fragment, { children: [_jsxs(PaginaListaGen, { eyebrow: ui.eyebrow, title: ui.title, icon: _jsx(Mailbox, {}), description: ui.description, stats: [
                    { label: ui.total, value: rows.length },
                    { label: ui.draft, value: draftCount },
                    { label: ui.sent, value: sentCount },
                ], actions: [{ label: ui.newPacket, onClick: () => { resetForm(); setFormOpen(true); }, icon: _jsx(Plus, { className: "h-4 w-4" }) }], searchValue: search, onSearchChange: setSearch, pageSize: 15, onPageSizeChange: () => { }, onReset: () => setSearch(""), tableTitle: ui.tableTitle, tableDescription: ui.tableDescription, totalCount: rows.length, page: 1, totalPages: 1, onPrevPage: () => { }, onNextPage: () => { }, columns: [
                    { key: "packet_number", label: ui.packet, sortable: true },
                    { key: "file", label: ui.file, sortable: false },
                    { key: "origin_agent", label: ui.origin, sortable: false },
                    { key: "destination_agent", label: ui.destination, sortable: false },
                    { key: "status", label: ui.status, sortable: true },
                ], onRowDoubleClick: (index) => { const row = rows[index]; if (row)
                    setViewing(row); }, onRowLongPress: (index) => { const row = rows[index]; if (row)
                    editRow(row); }, children: [error ? (_jsx("tr", { children: _jsx("td", { colSpan: 6, className: "px-4 py-3 text-sm text-destructive", children: error }) })) : null, rows.map((row) => (_jsxs("tr", { className: "border-b last:border-0", children: [_jsxs("td", { className: "px-4 py-4", children: [_jsx("div", { className: "font-medium", children: row.packet_number }), _jsx("div", { className: "text-xs text-muted-foreground", children: row.subject })] }), _jsx("td", { className: "px-4 py-4 text-sm text-muted-foreground", children: row.file_number || ui.noFile }), _jsx("td", { className: "px-4 py-4 text-sm text-muted-foreground", children: row.origin_agent_name || "—" }), _jsx("td", { className: "px-4 py-4 text-sm text-muted-foreground", children: row.destination_agent_name || "—" }), _jsx("td", { className: "px-4 py-4 text-sm", children: _jsx("span", { className: `rounded-full px-2.5 py-0.5 text-xs font-medium ${getBadgeClass(row.status, "status")}`, children: row.status }) }), _jsx("td", { className: "px-4 py-4", children: _jsxs("div", { className: "flex flex-wrap justify-end gap-2", children: [row.file ? _jsx(Link, { className: actionLinkClass, to: `/files`, children: ui.viewFile }) : null, _jsx("button", { className: "px-3 py-2 rounded border text-sm", onClick: () => editRow(row), children: ui.edit }), _jsx("button", { className: "px-3 py-2 rounded border text-sm", onClick: () => setViewing(row), children: ui.detail })] }) })] }, row.id)))] }), _jsx(GenericModal, { open: formOpen, onOpenChange: (open) => !open && resetForm(), title: editing ? ui.editTitle : ui.createTitle, maxWidth: "sm:max-w-lg", children: _jsxs("div", { className: "space-y-3", children: [_jsx("input", { className: "w-full rounded border px-3 py-2 text-sm", placeholder: ui.subject, value: form.subject, onChange: (e) => setForm({ ...form, subject: e.target.value }) }), _jsxs("select", { className: "w-full rounded border px-3 py-2 text-sm", value: form.origin_agent, onChange: (e) => setForm({ ...form, origin_agent: e.target.value }), children: [_jsx("option", { value: "", children: ui.originOptional }), parties.map((p) => _jsx("option", { value: p.id, children: p.name }, p.id))] }), _jsxs("select", { className: "w-full rounded border px-3 py-2 text-sm", value: form.destination_agent, onChange: (e) => setForm({ ...form, destination_agent: e.target.value }), children: [_jsx("option", { value: "", children: ui.destinationOptional }), parties.map((p) => _jsx("option", { value: p.id, children: p.name }, p.id))] }), _jsx("textarea", { className: "w-full rounded border px-3 py-2 text-sm", placeholder: ui.notes, value: form.notes, onChange: (e) => setForm({ ...form, notes: e.target.value }), rows: 3 }), _jsxs("div", { className: "flex justify-end gap-2 pt-2", children: [_jsx("button", { className: "px-3 py-2 rounded border text-sm", onClick: resetForm, children: isEs ? "Cancelar" : "Cancel" }), _jsx("button", { className: "px-3 py-2 rounded bg-primary text-primary-foreground text-sm", onClick: () => void savePacket(), children: ui.save })] })] }) }), _jsx(GenericModal, { open: !!viewing, onOpenChange: (open) => !open && setViewing(null), title: ui.detail, maxWidth: "sm:max-w-2xl", children: viewing ? (_jsx("div", { className: "max-h-[70vh] space-y-4 overflow-y-auto", children: _jsxs("div", { className: "rounded-lg border bg-card p-4", children: [_jsxs("h2", { className: "text-lg font-semibold", children: [viewing.packet_number, " \u2014 ", viewing.subject] }), _jsxs("p", { className: "text-sm text-muted-foreground", children: [ui.file, ": ", viewing.file_number || ui.noFile] }), _jsxs("p", { className: "text-sm text-muted-foreground", children: [ui.origin, ": ", viewing.origin_agent_name || "—", " \u00B7 ", ui.destination, ": ", viewing.destination_agent_name || "—"] }), viewing.notes ? _jsx("p", { className: "text-sm mt-2", children: viewing.notes }) : null] }) })) : null })] }));
}
