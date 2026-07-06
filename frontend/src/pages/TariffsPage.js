import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "@/lib/api";
import { PaginaListaGen } from "@/components/PaginaListaGen";
import { GenericModal } from "@/components/modals/GenericModal";
import { useI18n } from "@/i18n";
import { Eye, Pencil, Trash2, Copy, Plus, Minus, Edit2, Banknote } from "lucide-react";
import * as XLSX from "xlsx";
const rowsToXml = (root, rowName, rows) => {
    const escape = (value) => String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&apos;");
    const items = rows.map((row) => `  <${rowName}>\n${Object.entries(row)
        .map(([key, value]) => `    <${key}>${escape(value)}</${key}>`)
        .join("\n")}\n  </${rowName}>`).join("\n");
    return `<?xml version="1.0" encoding="UTF-8"?>\n<${root}>\n${items}\n</${root}>`;
};
const emptyForm = {
    name: "",
    trade_lane: "",
    operation_direction: "EXPORT",
    shipment_mode: "LCL",
    provider_party: "",
    agent_party: "",
    customer_party: "",
    scope_mode: "general",
    applicable_parties: [],
    currency: "EUR",
    valid_from: "",
    valid_to: "",
    notes: "",
    is_active: true,
};
const emptyLine = {
    rate_concept: "",
    unit: "fixed",
    calc_method: "fixed",
    cost: "0.00",
    sell: "0.00",
    minimum_amount: "0.00",
    included: false,
    applies_to: "ALL",
    notes: "",
    is_active: true,
};
function unwrap(data) {
    return Array.isArray(data) ? data : data.results;
}
function tariffPayload(form) {
    return {
        ...form,
        trade_lane: form.trade_lane || null,
        provider_party: form.provider_party || null,
        agent_party: form.agent_party || null,
        customer_party: form.customer_party || null,
        scope_mode: form.scope_mode,
        applicable_parties: form.applicable_parties,
        notes: form.notes.trim(),
    };
}
function tariffLinePayload(lines) {
    return lines
        .filter((line) => line.rate_concept)
        .map((line) => ({
        rate_concept: line.rate_concept,
        unit: line.unit,
        calc_method: line.calc_method,
        cost: line.cost,
        sell: line.sell,
        minimum_amount: line.minimum_amount,
        included: line.included,
        applies_to: line.applies_to,
        notes: line.notes,
        is_active: line.is_active,
    }));
}
function formatDate(value, isEs = false) {
    if (!value)
        return "—";
    return new Intl.DateTimeFormat(isEs ? "es-ES" : "en-US", { dateStyle: "medium" }).format(new Date(value));
}
function DetailRow({ label, value, fallback = "—" }) {
    return (_jsxs("div", { className: "flex flex-col gap-1 rounded-md border bg-background p-3 sm:flex-row sm:items-start sm:justify-between", children: [_jsx("dt", { className: "text-xs font-medium uppercase text-muted-foreground", children: label }), _jsx("dd", { className: "text-sm font-medium text-foreground sm:text-right", children: value || fallback })] }));
}
function StatusBadge({ active, isEs }) {
    return (_jsx("span", { className: `inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${active ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200" : "bg-muted/60 text-foreground dark:bg-muted/70 dark:text-muted-foreground"}`, children: active ? (isEs ? "Activa" : "Active") : (isEs ? "Inactiva" : "Inactive") }));
}
function routeLabel(route, isEs = false) {
    if (!route)
        return "—";
    const origin = `${route.origin_location_code || route.origin_location_name || route.origin_country}`;
    const destination = `${route.destination_location_code || route.destination_location_name || route.destination_country}`;
    return `${origin} → ${destination}`;
}
function routeSubtitle(route, isEs = false) {
    if (!route)
        return "—";
    const origin = `${route.origin_location_name || route.origin_country}${route.origin_location_name ? ` (${route.origin_country})` : ""}`;
    const destination = `${route.destination_location_name || route.destination_country}${route.destination_location_name ? ` (${route.destination_country})` : ""}`;
    return `${origin} → ${destination}`;
}
function tariffRouteLabel(tariff, routes, isEs = false) {
    const route = routes.find((r) => r.id === tariff.trade_lane);
    return route ? routeLabel(route, isEs) : tariff.trade_lane_name || tariff.name;
}
function tariffRouteSubtitle(tariff, routes, isEs = false) {
    const route = routes.find((r) => r.id === tariff.trade_lane);
    return route ? routeSubtitle(route, isEs) : tariff.trade_lane_name || "—";
}
function allowedCarriers(parties) {
    const allowed = new Set([
        "ocean_carrier",
        "airline",
        "air_cargo_carrier",
        "rail_operator",
        "road_carrier",
        "trucker",
        "feeder",
        "cabotage",
    ]);
    return parties.filter((party) => (party.roles_detail ?? []).some((role) => allowed.has(role.code)));
}
function lineUnitOptions() {
    return ["fixed", "wm", "kg", "ton", "cbm", "container", "document", "shipment", "bl", "package"];
}
function tariffLineDrafts(lines) {
    const mapped = (lines ?? []).map((line) => ({
        rate_concept: line.rate_concept,
        unit: line.unit || line.charge_unit || "fixed",
        calc_method: line.calc_method || "fixed",
        cost: String(line.cost ?? line.cost_amount ?? "0.00"),
        sell: String(line.sell ?? line.sell_amount ?? "0.00"),
        minimum_amount: String(line.minimum_amount ?? "0.00"),
        included: Boolean(line.included),
        applies_to: line.applies_to || "ALL",
        notes: line.notes || "",
        is_active: line.is_active ?? true,
    }));
    return mapped.length ? mapped : [{ ...emptyLine }];
}
function summarizeLine(line, rateConceptOptions, isEs = false) {
    const rateConcept = rateConceptOptions.find((rc) => rc.id === line.rate_concept);
    return {
        title: rateConcept ? `${rateConcept.code} · ${rateConcept.name}` : (isEs ? "Concepto sin asignar" : "Unassigned concept"),
        meta: [line.unit, line.calc_method, line.applies_to, line.included ? (isEs ? "Incluida" : "Included") : (isEs ? "Extra" : "Extra"), line.is_active ? (isEs ? "Activa" : "Active") : (isEs ? "Inactiva" : "Inactive")].filter(Boolean).join(" · "),
        amounts: [`${isEs ? "Coste" : "Cost"} ${line.cost || "0.00"}`, `${isEs ? "Venta" : "Sell"} ${line.sell || "0.00"}`, `${isEs ? "Mín" : "Min"} ${line.minimum_amount || "0.00"}`].join(" · "),
    };
}
export default function TariffsPage({ embedded = false }) {
    const { locale } = useI18n();
    const isEs = locale === "es";
    const navigate = useNavigate();
    const ui = {
        section: isEs ? "Commercial & Pricing" : "Commercial & Pricing",
        title: isEs ? "Tarifas" : "Tariffs",
        description: isEs ? "Maestro de pricing por ruta con parties, vigencia y alcance operativo." : "Route-driven pricing master with parties, validity and operational lane scope.",
        active: isEs ? "Activas" : "Active",
        routeLinked: isEs ? "Con ruta" : "Route linked",
        visible: isEs ? "Visibles" : "Visible",
        newTariff: isEs ? "Nueva tarifa" : "New tariff",
        exportJson: "JSON",
        exportCsv: "CSV",
        exportXml: "Export XML",
        exportXlsx: "XLSX",
        allLanes: isEs ? "Todos los tramos" : "All lanes",
        allCurrencies: isEs ? "Todas las monedas" : "All currencies",
        tariffDirectory: isEs ? "Directorio de tarifas" : "Tariff directory",
        tableDescription: isEs ? "Entradas de pricing por ruta con acciones rápidas." : "Route-driven pricing entries with quick actions.",
        route: isEs ? "Ruta" : "Route",
        lane: isEs ? "Tramo" : "Lane",
        valid: isEs ? "Vigencia" : "Valid from-to",
        currency: isEs ? "Moneda" : "Currency",
        carrier: isEs ? "Carrier" : "Carrier",
        view: isEs ? "Ver" : "View",
        edit: isEs ? "Editar" : "Edit",
        clone: isEs ? "Clonar" : "Clone",
        delete: isEs ? "Borrar" : "Delete",
        editTariff: isEs ? "Editar tarifa" : "Edit tariff",
        createTariff: isEs ? "Crear tarifa" : "Create tariff",
        cancelEdit: isEs ? "Cancelar edición" : "Cancel edit",
        identity: isEs ? "Identidad" : "Identity",
        commercialScope: isEs ? "Ámbito comercial" : "Commercial scope",
        routeRequired: isEs ? "Ruta requerida" : "Route required",
        currencyPlaceholder: isEs ? "Moneda" : "Currency",
        carrierRequired: isEs ? "Carrier requerido" : "Carrier required",
        commercialParty: isEs ? "Party comercial" : "Commercial party",
        agent: isEs ? "Agente" : "Agent",
        searchParties: isEs ? "Buscar parties..." : "Search parties...",
        all: isEs ? "Todas" : "All",
        none: isEs ? "Ninguna" : "None",
        noParties: isEs ? "No hay parties que coincidan." : "No parties matched.",
        costConcepts: isEs ? "Cost concepts" : "Cost concepts",
        addLine: isEs ? "Añadir línea" : "Add line",
        editLine: isEs ? "Editar línea de cost concept" : "Edit cost concept line",
        removeLine: isEs ? "Eliminar línea" : "Remove line",
        notes: isEs ? "Notas" : "Notes",
        activeLabel: isEs ? "Activa" : "Active",
        saveChanges: isEs ? "Guardar cambios" : "Save changes",
        create: isEs ? "Crear" : "Create",
        saveLine: isEs ? "Guardar línea" : "Save line",
        cancel: isEs ? "Cancelar" : "Cancel",
        rateConcept: isEs ? "Cost concept" : "Rate concept",
        cost: isEs ? "Coste" : "Cost",
        sell: isEs ? "Venta" : "Sell",
        minimumAmount: isEs ? "Importe mínimo" : "Minimum amount",
        included: isEs ? "Incluida" : "Included",
        lineActive: isEs ? "Activa" : "Active",
        viewTariff: isEs ? "Ver tarifa" : "View tariff",
        tariffHeader: isEs ? "Tarifa NVOCC" : "NVOCC tariff",
        provider: isEs ? "Proveedor" : "Carrier",
        customer: isEs ? "Cliente" : "Customer",
        routeAssigned: isEs ? "Ruta asignada" : "Assigned route",
        validity: isEs ? "Vigencia" : "Validity",
        mode: isEs ? "Modo" : "Mode",
        direction: isEs ? "Dirección" : "Direction",
        scope: isEs ? "Alcance" : "Scope",
        status: isEs ? "Estado" : "Status",
        noRoute: isEs ? "Sin ruta" : "Route missing",
        noRouteAssigned: isEs ? "Sin ruta asignada" : "Route not assigned",
        noCarrier: isEs ? "Sin carrier" : "No carrier",
        noLines: isEs ? "Aún no hay líneas de tarifa." : "No tariff lines yet.",
        noNotes: isEs ? "Sin condiciones u observaciones registradas." : "No conditions or notes recorded.",
        technicalDetails: isEs ? "Detalles técnicos" : "Technical details",
        created: isEs ? "Creada" : "Created",
        updated: isEs ? "Actualizada" : "Updated",
        id: isEs ? "ID" : "ID",
        noInformation: isEs ? "Sin información" : "No information",
        unassignedConcept: isEs ? "Concepto sin asignar" : "Unassigned concept",
        extra: isEs ? "Extra" : "Extra",
        noCarrierLabel: isEs ? "Sin carrier" : "No carrier",
        errorLoad: isEs ? "Error cargando tarifas" : "Error loading tariffs",
        errorRequired: isEs ? "Se requieren ruta, carrier, nombre y vigencia" : "Route, carrier, name and validity are required",
        errorValidity: isEs ? "La fecha inicial no puede ser posterior a la final" : "Valid from cannot be after valid to",
        errorSave: isEs ? "Error guardando tarifa" : "Error saving tariff",
    };
    const [tariffs, setTariffs] = useState([]);
    const [routes, setRoutes] = useState([]);
    const [parties, setParties] = useState([]);
    const [rateConcepts, setRateConcepts] = useState([]);
    const [search, setSearch] = useState("");
    const [laneFilter, setLaneFilter] = useState("__all__");
    const [currencyFilter, setCurrencyFilter] = useState("__all__");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [editing, setEditing] = useState(null);
    const [viewing, setViewing] = useState(null);
    const [formOpen, setFormOpen] = useState(false);
    const [form, setForm] = useState(emptyForm);
    const [lineDrafts, setLineDrafts] = useState([emptyLine]);
    const [partySearch, setPartySearch] = useState("");
    const [editingLineIndex, setEditingLineIndex] = useState(null);
    const [lineEditorOpen, setLineEditorOpen] = useState(false);
    const [lineEditorDraft, setLineEditorDraft] = useState({ ...emptyLine });
    const activeCount = useMemo(() => tariffs.filter((t) => t.is_active).length, [tariffs]);
    const linkedRoutesCount = useMemo(() => tariffs.filter((t) => t.trade_lane).length, [tariffs]);
    const carriers = useMemo(() => allowedCarriers(parties), [parties]);
    const customerFamilyParties = useMemo(() => {
        const root = parties.find((p) => p.id === form.customer_party) || parties.find((p) => p.id === form.provider_party);
        if (!root)
            return parties;
        const familyIds = new Set([root.id, root.parent_party].filter(Boolean));
        for (const party of parties) {
            if (party.parent_party === root.id || party.id === root.parent_party) {
                familyIds.add(party.id);
            }
        }
        return parties.filter((p) => familyIds.has(p.id));
    }, [parties, form.customer_party, form.provider_party]);
    const scopedParties = useMemo(() => {
        const haystack = partySearch.trim().toLowerCase();
        return customerFamilyParties.filter((party) => {
            if (!haystack)
                return true;
            return [party.name, party.legal_name, party.trade_name, party.tax_id, party.country, party.city]
                .filter(Boolean)
                .join(" ")
                .toLowerCase()
                .includes(haystack);
        });
    }, [customerFamilyParties, partySearch]);
    const visibleTariffs = useMemo(() => tariffs.filter((t) => {
        const laneValue = `${t.shipment_mode} / ${t.operation_direction}`;
        const laneOk = laneFilter === "__all__" ? true : laneValue === laneFilter;
        const currencyOk = currencyFilter === "__all__" ? true : (t.currency_code || t.currency) === currencyFilter;
        return laneOk && currencyOk;
    }), [tariffs, laneFilter, currencyFilter]);
    const laneOptions = useMemo(() => Array.from(new Set(tariffs.map((t) => `${t.shipment_mode} / ${t.operation_direction}`))).sort(), [tariffs]);
    const currencyOptions = useMemo(() => Array.from(new Set(tariffs.map((t) => t.currency_code || t.currency))).filter(Boolean).sort(), [tariffs]);
    const rateConceptOptions = useMemo(() => rateConcepts.filter((rc) => rc.is_active).sort((a, b) => a.code.localeCompare(b.code)), [rateConcepts]);
    function downloadBlob(filename, mime, data) {
        const blob = new Blob([data], { type: mime });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = filename;
        link.click();
        URL.revokeObjectURL(url);
    }
    function exportTariffs(format) {
        const rows = visibleTariffs.map((t) => ({
            route: routeLabel(routes.find((r) => r.id === t.trade_lane) || null),
            route_detail: routeSubtitle(routes.find((r) => r.id === t.trade_lane) || null),
            lane: `${t.shipment_mode} / ${t.operation_direction}`,
            valid_from: t.valid_from,
            valid_to: t.valid_to,
            currency: t.currency_code || t.currency,
            carrier: t.provider_party_name || "",
            tariff: t.name,
            active: t.is_active ? "Yes" : "No",
        }));
        const stamp = new Date().toISOString().slice(0, 10);
        const scope = search.trim() ? "filtered" : "all";
        if (format === "json") {
            downloadBlob(`tariffs-${scope}-${stamp}.json`, "application/json;charset=utf-8", JSON.stringify(rows, null, 2));
            return;
        }
        if (format === "csv") {
            const headers = Object.keys(rows[0] ?? { route: "" });
            const csv = [
                headers.join(","),
                ...rows.map((row) => headers.map((key) => JSON.stringify(String(row[key] ?? ""))).join(",")),
            ].join("\n");
            downloadBlob(`tariffs-${scope}-${stamp}.csv`, "text/csv;charset=utf-8", csv);
            return;
        }
        if (format === "xml") {
            downloadBlob(`tariffs-${scope}-${stamp}.xml`, "application/xml;charset=utf-8", rowsToXml("tariffs", "tariff", rows));
            return;
        }
        const worksheet = XLSX.utils.json_to_sheet(rows);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Tariffs");
        const buffer = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
        downloadBlob(`tariffs-${scope}-${stamp}.xlsx`, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", buffer);
    }
    async function load() {
        setLoading(true);
        setError(null);
        try {
            const params = search.trim() ? { search: search.trim() } : undefined;
            const [tariffsRes, routesRes, partiesRes, rateConceptsRes] = await Promise.all([
                api.get("/tariffs/", { params }).catch(() => ({ data: [] })),
                api.get("/routes/").catch(() => ({ data: [] })),
                api.get("/parties/", { params: { summary: 1 } }).catch(() => ({ data: [] })),
                api.get("/rate-concepts/").catch(() => ({ data: [] })),
            ]);
            setTariffs(unwrap(tariffsRes.data));
            setRoutes(unwrap(routesRes.data));
            setParties(unwrap(partiesRes.data));
            setRateConcepts(unwrap(rateConceptsRes.data));
        }
        catch (e) {
            setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? ui.errorLoad);
        }
        finally {
            setLoading(false);
        }
    }
    useEffect(() => {
        void load();
    }, []);
    useEffect(() => {
        const timer = window.setInterval(() => {
            void load();
        }, 30000);
        return () => window.clearInterval(timer);
    }, [search]);
    function editTariff(tariff) {
        setViewing(null);
        setFormOpen(true);
        setEditing(tariff);
        setForm({
            name: tariff.name,
            trade_lane: tariff.trade_lane ?? "",
            operation_direction: tariff.operation_direction,
            shipment_mode: tariff.shipment_mode,
            provider_party: tariff.provider_party ?? "",
            agent_party: tariff.agent_party ?? "",
            customer_party: tariff.customer_party ?? "",
            scope_mode: tariff.scope_mode ?? "general",
            applicable_parties: tariff.applicable_parties ?? [],
            currency: tariff.currency_code || tariff.currency || "EUR",
            valid_from: tariff.valid_from ?? "",
            valid_to: tariff.valid_to ?? "",
            notes: tariff.notes ?? "",
            is_active: tariff.is_active,
        });
        setLineDrafts(tariffLineDrafts(tariff.lines));
    }
    function resetForm() {
        setEditing(null);
        setForm(emptyForm);
        setLineDrafts([emptyLine]);
        setPartySearch("");
        setEditingLineIndex(null);
        setLineEditorOpen(false);
        setLineEditorDraft({ ...emptyLine });
        setFormOpen(false);
    }
    function openLineEditor(index) {
        setEditingLineIndex(index);
        setLineEditorDraft({ ...lineDrafts[index] });
        setLineEditorOpen(true);
    }
    function saveLineEditor() {
        if (editingLineIndex === null)
            return;
        setLineDrafts((prev) => prev.map((item, i) => (i === editingLineIndex ? { ...lineEditorDraft } : item)));
        setLineEditorOpen(false);
    }
    function cloneTariff(tariff) {
        setViewing(null);
        setEditing(null);
        setFormOpen(true);
        setForm({
            name: `${tariff.name} Copy`,
            trade_lane: tariff.trade_lane ?? "",
            operation_direction: tariff.operation_direction,
            shipment_mode: tariff.shipment_mode,
            provider_party: tariff.provider_party ?? "",
            agent_party: tariff.agent_party ?? "",
            customer_party: tariff.customer_party ?? "",
            scope_mode: tariff.scope_mode ?? "general",
            applicable_parties: tariff.applicable_parties ?? [],
            currency: tariff.currency_code || tariff.currency || "EUR",
            valid_from: tariff.valid_from ?? "",
            valid_to: tariff.valid_to ?? "",
            notes: tariff.notes ?? "",
            is_active: tariff.is_active,
        });
        setLineDrafts(tariffLineDrafts(tariff.lines));
    }
    async function saveTariff() {
        setError(null);
        if (!form.trade_lane || !form.provider_party || !form.name.trim() || !form.valid_from || !form.valid_to) {
            setError(ui.errorRequired);
            return;
        }
        if (new Date(form.valid_from).getTime() > new Date(form.valid_to).getTime()) {
            setError(ui.errorValidity);
            return;
        }
        try {
            const payload = { ...tariffPayload(form), lines: tariffLinePayload(lineDrafts) };
            if (editing) {
                await api.patch(`/tariffs/${editing.id}/`, payload);
            }
            else {
                await api.post("/tariffs/", payload);
            }
            resetForm();
            await load();
        }
        catch (e) {
            setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? ui.errorSave);
        }
    }
    return (_jsxs(_Fragment, { children: [_jsx(PaginaListaGen, { hideHeader: embedded, eyebrow: ui.section, title: ui.title, icon: _jsx(Banknote, {}), description: ui.description, stats: [
                    { label: ui.title, value: tariffs.length },
                    { label: ui.active, value: activeCount },
                    { label: ui.routeLinked, value: linkedRoutesCount },
                    { label: ui.visible, value: visibleTariffs.length },
                ], actions: [
                    { label: ui.exportJson, onClick: () => exportTariffs("json"), disabled: !visibleTariffs.length },
                    { label: ui.exportCsv, onClick: () => exportTariffs("csv"), disabled: !visibleTariffs.length },
                    { label: ui.exportXml, onClick: () => exportTariffs("xml"), disabled: !visibleTariffs.length },
                    { label: ui.exportXlsx, onClick: () => exportTariffs("xlsx"), disabled: !visibleTariffs.length },
                    { label: ui.newTariff, onClick: () => { resetForm(); setFormOpen(true); }, icon: _jsx(Plus, { className: "h-4 w-4" }) },
                ], searchValue: search, onSearchChange: setSearch, filters: [
                    {
                        key: "lane",
                        node: _jsxs("select", { className: "w-[9ch] rounded-xl border bg-background px-3 py-2 text-sm", value: laneFilter, onChange: (e) => setLaneFilter(e.target.value), children: [_jsx("option", { value: "__all__", children: ui.allLanes }), laneOptions.map((opt) => _jsx("option", { value: opt, children: opt }, opt))] }),
                    },
                    {
                        key: "currency",
                        node: _jsxs("select", { className: "w-[10ch] rounded-xl border bg-background px-3 py-2 text-sm", value: currencyFilter, onChange: (e) => setCurrencyFilter(e.target.value), children: [_jsx("option", { value: "__all__", children: ui.allCurrencies }), currencyOptions.map((opt) => _jsx("option", { value: opt, children: opt }, opt))] }),
                    },
                ], pageSize: 15, onPageSizeChange: () => { }, onReset: () => { setSearch(""); setLaneFilter("__all__"); setCurrencyFilter("__all__"); }, tableTitle: ui.tariffDirectory, tableDescription: ui.tableDescription, totalCount: visibleTariffs.length, page: 1, totalPages: 1, onPrevPage: () => { }, onNextPage: () => { }, columns: [
                    { key: "route", label: ui.route, sortable: true },
                    { key: "lane", label: ui.lane, sortable: true },
                    { key: "valid", label: ui.valid, sortable: true },
                    { key: "currency", label: ui.currency, sortable: true },
                    { key: "carrier", label: ui.carrier, sortable: true },
                ], onRowDoubleClick: (index) => {
                    const tariff = visibleTariffs[index];
                    if (tariff)
                        setViewing(tariff);
                }, onRowLongPress: (index) => {
                    const tariff = visibleTariffs[index];
                    if (tariff)
                        editTariff(tariff);
                }, children: visibleTariffs.map((t) => (_jsxs("tr", { className: "border-b last:border-0", children: [_jsxs("td", { className: "px-4 py-4 align-top", children: [_jsx("div", { className: "font-medium", children: tariffRouteLabel(t, routes, isEs) }), _jsx("div", { className: "text-xs text-muted-foreground", children: tariffRouteSubtitle(t, routes, isEs) })] }), _jsxs("td", { className: "px-4 py-4 align-top text-sm text-muted-foreground", children: [_jsx("div", { children: t.shipment_mode }), _jsx("div", { children: t.operation_direction })] }), _jsxs("td", { className: "px-4 py-4 align-top text-sm text-muted-foreground", children: [formatDate(t.valid_from, isEs), _jsx("br", {}), "\u2192 ", formatDate(t.valid_to, isEs)] }), _jsx("td", { className: "px-4 py-4 align-top text-sm text-muted-foreground", children: t.currency_code || t.currency || "—" }), _jsx("td", { className: "px-4 py-4 align-top text-sm text-muted-foreground", children: _jsx("div", { className: "truncate", children: t.provider_party_name || ui.noCarrier }) }), _jsx("td", { className: "px-4 py-4 align-top", children: _jsxs("div", { className: "flex flex-wrap justify-end gap-2", children: [_jsxs("button", { className: "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-2 text-sm", onClick: () => setViewing(t), title: ui.view, type: "button", children: [_jsx(Eye, { className: "h-4 w-4" }), _jsx("span", { className: "sr-only", children: ui.view })] }), _jsxs("button", { className: "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-2 text-sm", onClick: () => editTariff(t), title: ui.edit, type: "button", children: [_jsx(Pencil, { className: "h-4 w-4" }), _jsx("span", { className: "sr-only", children: ui.edit })] }), _jsxs("button", { className: "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-2 text-sm", onClick: () => cloneTariff(t), title: ui.clone, type: "button", children: [_jsx(Copy, { className: "h-4 w-4" }), _jsx("span", { className: "sr-only", children: ui.clone })] }), _jsxs("button", { className: "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40", disabled: !t.is_active, onClick: async () => { if (!t.is_active)
                                            return; await api.delete(`/tariffs/${t.id}/`); await load(); }, title: ui.delete, type: "button", children: [_jsx(Trash2, { className: "h-4 w-4" }), _jsx("span", { className: "sr-only", children: ui.delete })] })] }) })] }, t.id))) }), _jsx(GenericModal, { open: formOpen, onOpenChange: (open) => { if (!open)
                    resetForm();
                else
                    setFormOpen(true); }, title: editing ? ui.editTariff : ui.createTariff, maxWidth: "sm:max-w-5xl", children: _jsxs("div", { className: "max-h-[75vh] overflow-y-auto space-y-4", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsx("h2", { className: "font-medium", children: editing ? ui.editTariff : ui.createTariff }), editing ? _jsx("button", { className: "text-sm underline", onClick: resetForm, type: "button", children: ui.cancelEdit }) : null] }), _jsxs("div", { className: "grid gap-4 md:grid-cols-2", children: [_jsxs("section", { className: "rounded-2xl border bg-card p-4 shadow-sm", children: [_jsx("h3", { className: "text-sm font-semibold uppercase tracking-wide text-muted-foreground", children: ui.identity }), _jsxs("div", { className: "mt-3 grid gap-3", children: [_jsx("input", { className: "rounded-md border bg-background px-3 py-2", placeholder: isEs ? "Nombre" : "Name", value: form.name, onChange: (e) => setForm((prev) => ({ ...prev, name: e.target.value })) }), _jsxs("select", { className: "rounded-md border bg-background px-3 py-2", value: form.trade_lane, onChange: (e) => setForm((prev) => ({ ...prev, trade_lane: e.target.value })), children: [_jsx("option", { value: "", children: ui.routeRequired }), routes.map((r) => _jsxs("option", { value: r.id, children: [r.origin_location_code || r.origin_location_name || r.origin_country, " (", r.origin_country, ") \u2192 ", r.destination_location_code || r.destination_location_name || r.destination_country, " (", r.destination_country, ")"] }, r.id))] }), _jsx("input", { className: "rounded-md border bg-background px-3 py-2", placeholder: ui.currencyPlaceholder, value: form.currency, onChange: (e) => setForm((prev) => ({ ...prev, currency: e.target.value.toUpperCase() })) }), _jsxs("div", { className: "grid grid-cols-2 gap-3", children: [_jsxs("select", { className: "rounded-md border bg-background px-3 py-2", value: form.operation_direction, onChange: (e) => setForm((prev) => ({ ...prev, operation_direction: e.target.value })), children: [_jsx("option", { value: "EXPORT", children: isEs ? "Exportación" : "Export" }), _jsx("option", { value: "IMPORT", children: isEs ? "Importación" : "Import" }), _jsx("option", { value: "CROSS_TRADE", children: isEs ? "Cross trade" : "Cross trade" })] }), _jsxs("select", { className: "rounded-md border bg-background px-3 py-2", value: form.shipment_mode, onChange: (e) => setForm((prev) => ({ ...prev, shipment_mode: e.target.value })), children: [_jsx("option", { value: "LCL", children: "LCL" }), _jsx("option", { value: "FCL", children: "FCL" }), _jsx("option", { value: "AIR", children: "AIR" }), _jsx("option", { value: "ROAD", children: "ROAD" }), _jsx("option", { value: "RAIL", children: "RAIL" })] })] }), _jsxs("div", { className: "grid grid-cols-2 gap-3", children: [_jsx("input", { className: "rounded-md border bg-background px-3 py-2", type: "date", value: form.valid_from, max: form.valid_to || undefined, onChange: (e) => setForm((prev) => ({ ...prev, valid_from: e.target.value })) }), _jsx("input", { className: "rounded-md border bg-background px-3 py-2", type: "date", value: form.valid_to, min: form.valid_from || undefined, onChange: (e) => setForm((prev) => ({ ...prev, valid_to: e.target.value })) })] })] })] }), _jsxs("section", { className: "rounded-2xl border bg-card p-4 shadow-sm", children: [_jsx("h3", { className: "text-sm font-semibold uppercase tracking-wide text-muted-foreground", children: ui.commercialScope }), _jsxs("div", { className: "mt-3 grid gap-3", children: [_jsxs("select", { className: "rounded-md border bg-background px-3 py-2", value: form.scope_mode, onChange: (e) => setForm((prev) => ({ ...prev, scope_mode: e.target.value })), children: [_jsx("option", { value: "general", children: isEs ? "General" : "General" }), _jsx("option", { value: "parent_only", children: isEs ? "Solo madre" : "Parent only" }), _jsx("option", { value: "selected_branches", children: isEs ? "Sucursales seleccionadas" : "Selected branches" })] }), _jsxs("select", { className: "rounded-md border bg-background px-3 py-2", value: form.provider_party, onChange: (e) => setForm((prev) => ({ ...prev, provider_party: e.target.value })), children: [_jsx("option", { value: "", children: ui.carrierRequired }), carriers.map((p) => _jsx("option", { value: p.id, children: p.name }, p.id))] }), _jsxs("select", { className: "rounded-md border bg-background px-3 py-2", value: form.customer_party, onChange: (e) => setForm((prev) => ({ ...prev, customer_party: e.target.value, applicable_parties: [] })), children: [_jsx("option", { value: "", children: ui.commercialParty }), parties.map((p) => _jsx("option", { value: p.id, children: p.name }, p.id))] }), _jsxs("select", { className: "rounded-md border bg-background px-3 py-2", value: form.agent_party, onChange: (e) => setForm((prev) => ({ ...prev, agent_party: e.target.value })), children: [_jsx("option", { value: "", children: ui.agent }), parties.map((p) => _jsx("option", { value: p.id, children: p.name }, p.id))] }), _jsx("input", { className: "rounded-md border bg-background px-3 py-2", placeholder: ui.searchParties, value: partySearch, onChange: (e) => setPartySearch(e.target.value) }), _jsxs("div", { className: "flex flex-wrap gap-2", children: [_jsx("button", { className: "rounded-md border px-3 py-2 text-sm", type: "button", onClick: () => setForm((prev) => ({ ...prev, applicable_parties: scopedParties.map((party) => party.id) })), children: ui.all }), _jsx("button", { className: "rounded-md border px-3 py-2 text-sm", type: "button", onClick: () => setForm((prev) => ({ ...prev, applicable_parties: [] })), children: ui.none })] }), _jsx("div", { className: "max-h-56 overflow-y-auto rounded-md border bg-background p-2", children: scopedParties.length ? scopedParties.map((party) => {
                                                        const checked = form.applicable_parties.includes(party.id);
                                                        return (_jsxs("label", { className: "flex items-start gap-3 rounded-md px-2 py-2 hover:bg-muted/40", children: [_jsx("input", { className: "mt-1", type: "checkbox", checked: checked, onChange: (e) => setForm((prev) => ({
                                                                        ...prev,
                                                                        applicable_parties: e.target.checked
                                                                            ? [...prev.applicable_parties, party.id]
                                                                            : prev.applicable_parties.filter((id) => id !== party.id),
                                                                    })) }), _jsxs("div", { children: [_jsx("div", { className: "font-medium", children: party.name }), _jsxs("div", { className: "text-xs text-muted-foreground", children: [party.country, " \u00B7 ", party.city] })] })] }, party.id));
                                                    }) : _jsx("div", { className: "px-2 py-3 text-sm text-muted-foreground", children: ui.noParties }) })] })] })] }), _jsxs("section", { className: "rounded-2xl border bg-card p-4 shadow-sm", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsx("h3", { className: "text-sm font-semibold uppercase tracking-wide text-muted-foreground", children: ui.costConcepts }), _jsxs("button", { className: "inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm", type: "button", onClick: () => {
                                                const nextIndex = lineDrafts.length;
                                                setLineDrafts((prev) => [...prev, { ...emptyLine }]);
                                                setEditingLineIndex(nextIndex);
                                                setLineEditorDraft({ ...emptyLine });
                                                setLineEditorOpen(true);
                                            }, children: [_jsx(Plus, { className: "h-4 w-4" }), " ", ui.addLine] })] }), _jsx("div", { className: "mt-3 space-y-3", children: lineDrafts.map((line, idx) => {
                                        const summary = summarizeLine(line, rateConceptOptions, isEs);
                                        return (_jsx("div", { className: "w-full rounded-xl border bg-background p-4 text-left shadow-sm transition hover:border-border hover:bg-muted/40", onDoubleClick: () => openLineEditor(idx), role: "button", tabIndex: 0, onKeyDown: (e) => { if (e.key === 'Enter' || e.key === ' ')
                                                openLineEditor(idx); }, children: _jsxs("div", { className: "flex items-start justify-between gap-4", children: [_jsxs("div", { className: "min-w-0", children: [_jsx("div", { className: "font-medium", children: summary.title }), _jsx("div", { className: "mt-1 text-xs text-muted-foreground", children: summary.meta }), _jsx("div", { className: "mt-1 text-xs text-muted-foreground", children: summary.amounts }), line.notes ? _jsx("div", { className: "mt-1 text-xs text-muted-foreground", children: line.notes }) : null] }), _jsxs("div", { className: "flex items-center gap-2", children: [_jsx("span", { className: `rounded-full px-2 py-1 text-[11px] font-medium ${line.is_active ? "bg-emerald-100 text-emerald-800" : "bg-muted/60 text-muted-foreground"}`, children: line.is_active ? ui.lineActive : (isEs ? "Inactiva" : "Inactive") }), _jsx("button", { className: "rounded-md border px-2 py-2 text-sm", type: "button", onClick: (e) => { e.stopPropagation(); openLineEditor(idx); }, title: ui.editLine, children: _jsx(Edit2, { className: "h-4 w-4" }) }), _jsx("button", { className: "rounded-md border px-2 py-2 text-sm", type: "button", onClick: (e) => { e.stopPropagation(); setLineDrafts((prev) => prev.length === 1 ? [{ ...emptyLine }] : prev.filter((_, i) => i !== idx)); }, title: ui.removeLine, children: _jsx(Minus, { className: "h-4 w-4" }) })] })] }) }, idx));
                                    }) })] }), _jsxs("section", { className: "rounded-2xl border bg-card p-4 shadow-sm", children: [_jsx("h3", { className: "text-sm font-semibold uppercase tracking-wide text-muted-foreground", children: ui.notes }), _jsx("textarea", { className: "mt-3 w-full rounded-md border bg-background px-3 py-2", placeholder: ui.notes, value: form.notes, onChange: (e) => setForm((prev) => ({ ...prev, notes: e.target.value })) }), _jsxs("label", { className: "mt-3 inline-flex items-center gap-2 text-sm", children: [_jsx("input", { type: "checkbox", checked: form.is_active, onChange: (e) => setForm((prev) => ({ ...prev, is_active: e.target.checked })) }), ui.activeLabel] })] }), _jsx("div", { children: _jsx("button", { className: "rounded-md bg-primary px-4 py-2 text-primary-foreground disabled:opacity-50", onClick: () => void saveTariff(), disabled: loading, children: editing ? ui.saveChanges : ui.create }) })] }) }), _jsx(GenericModal, { open: lineEditorOpen, onOpenChange: (open) => { if (!open)
                    setLineEditorOpen(false); }, title: ui.editLine, maxWidth: "sm:max-w-3xl", children: _jsxs("div", { className: "space-y-4", children: [_jsxs("div", { className: "grid gap-3 md:grid-cols-3", children: [_jsxs("select", { className: "rounded-md border bg-background px-3 py-2", value: lineEditorDraft.rate_concept, onChange: (e) => setLineEditorDraft((prev) => ({ ...prev, rate_concept: e.target.value })), children: [_jsx("option", { value: "", children: ui.rateConcept }), rateConceptOptions.map((rc) => _jsxs("option", { value: rc.id, children: [rc.code, " \u00B7 ", rc.name] }, rc.id))] }), _jsx("select", { className: "rounded-md border bg-background px-3 py-2", value: lineEditorDraft.unit, onChange: (e) => setLineEditorDraft((prev) => ({ ...prev, unit: e.target.value })), children: lineUnitOptions().map((unit) => _jsx("option", { value: unit, children: unit }, unit)) }), _jsxs("select", { className: "rounded-md border bg-background px-3 py-2", value: lineEditorDraft.calc_method, onChange: (e) => setLineEditorDraft((prev) => ({ ...prev, calc_method: e.target.value })), children: [_jsx("option", { value: "fixed", children: "fixed" }), _jsx("option", { value: "wm", children: "wm" }), _jsx("option", { value: "per_unit", children: "per_unit" }), _jsx("option", { value: "percentage", children: "percentage" }), _jsx("option", { value: "per_container", children: "per_container" })] }), _jsx("input", { className: "rounded-md border bg-background px-3 py-2", placeholder: ui.cost, value: lineEditorDraft.cost, onChange: (e) => setLineEditorDraft((prev) => ({ ...prev, cost: e.target.value })) }), _jsx("input", { className: "rounded-md border bg-background px-3 py-2", placeholder: ui.sell, value: lineEditorDraft.sell, onChange: (e) => setLineEditorDraft((prev) => ({ ...prev, sell: e.target.value })) }), _jsx("input", { className: "rounded-md border bg-background px-3 py-2", placeholder: ui.minimumAmount, value: lineEditorDraft.minimum_amount, onChange: (e) => setLineEditorDraft((prev) => ({ ...prev, minimum_amount: e.target.value })) }), _jsxs("select", { className: "rounded-md border bg-background px-3 py-2 md:col-span-2", value: lineEditorDraft.applies_to, onChange: (e) => setLineEditorDraft((prev) => ({ ...prev, applies_to: e.target.value })), children: [_jsx("option", { value: "ALL", children: "ALL" }), _jsx("option", { value: "ORIGIN", children: "ORIGIN" }), _jsx("option", { value: "DESTINATION", children: "DESTINATION" }), _jsx("option", { value: "FREIGHT", children: "FREIGHT" }), _jsx("option", { value: "DOCUMENTATION", children: "DOCUMENTATION" }), _jsx("option", { value: "HANDLING", children: "HANDLING" }), _jsx("option", { value: "CUSTOMS", children: "CUSTOMS" }), _jsx("option", { value: "WAREHOUSE", children: "WAREHOUSE" }), _jsx("option", { value: "PORT_CHARGES", children: "PORT_CHARGES" }), _jsx("option", { value: "AIRPORT_CHARGES", children: "AIRPORT_CHARGES" }), _jsx("option", { value: "RAIL_TERMINAL", children: "RAIL_TERMINAL" }), _jsx("option", { value: "ROAD_LEG", children: "ROAD_LEG" }), _jsx("option", { value: "CABOTAGE", children: "CABOTAGE" }), _jsx("option", { value: "SURCHARGE", children: "SURCHARGE" }), _jsx("option", { value: "DISCOUNT", children: "DISCOUNT" })] }), _jsx("input", { className: "rounded-md border bg-background px-3 py-2 md:col-span-3", placeholder: ui.notes, value: lineEditorDraft.notes, onChange: (e) => setLineEditorDraft((prev) => ({ ...prev, notes: e.target.value })) }), _jsxs("label", { className: "inline-flex items-center gap-2 text-sm", children: [_jsx("input", { type: "checkbox", checked: lineEditorDraft.included, onChange: (e) => setLineEditorDraft((prev) => ({ ...prev, included: e.target.checked })) }), ui.included] }), _jsxs("label", { className: "inline-flex items-center gap-2 text-sm", children: [_jsx("input", { type: "checkbox", checked: lineEditorDraft.is_active, onChange: (e) => setLineEditorDraft((prev) => ({ ...prev, is_active: e.target.checked })) }), ui.activeLabel] })] }), _jsxs("div", { className: "flex justify-end gap-2", children: [_jsx("button", { className: "rounded-md border px-4 py-2", type: "button", onClick: () => setLineEditorOpen(false), children: ui.cancel }), _jsx("button", { className: "rounded-md bg-primary px-4 py-2 text-primary-foreground", type: "button", onClick: saveLineEditor, children: ui.saveLine })] })] }) }), _jsx(GenericModal, { open: !!viewing, onOpenChange: (open) => !open && setViewing(null), title: ui.viewTariff, maxWidth: "sm:max-w-2xl", children: viewing ? (_jsxs("div", { className: "max-h-[70vh] space-y-4 overflow-y-auto", children: [_jsx("div", { className: "rounded-lg border bg-card p-4", children: _jsxs("div", { className: "flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between", children: [_jsxs("div", { children: [_jsx("p", { className: "text-sm text-muted-foreground", children: ui.tariffHeader }), _jsx("h2", { className: "text-xl font-semibold", children: viewing.name })] }), _jsx(StatusBadge, { active: viewing.is_active, isEs: isEs })] }) }), _jsxs("dl", { className: "grid grid-cols-1 gap-3 sm:grid-cols-2", children: [_jsx(DetailRow, { label: ui.provider, value: viewing.provider_party_name, fallback: ui.noCarrierLabel }), _jsx(DetailRow, { label: ui.customer, value: viewing.customer_party_name, fallback: ui.noInformation }), _jsx(DetailRow, { label: ui.agent, value: viewing.agent_party_name, fallback: ui.noInformation }), _jsx(DetailRow, { label: ui.routeAssigned, value: viewing.trade_lane_name || viewing.route_label || ui.noRouteAssigned, fallback: ui.noRouteAssigned }), _jsx(DetailRow, { label: ui.validity, value: `${formatDate(viewing.valid_from, isEs)} - ${formatDate(viewing.valid_to, isEs)}`, fallback: ui.noInformation }), _jsx(DetailRow, { label: ui.currency, value: viewing.currency_code || viewing.currency, fallback: ui.noInformation }), _jsx(DetailRow, { label: ui.mode, value: viewing.shipment_mode }), _jsx(DetailRow, { label: ui.direction, value: viewing.operation_direction }), _jsx(DetailRow, { label: ui.scope, value: viewing.scope_mode }), _jsx(DetailRow, { label: ui.status, value: viewing.is_active ? (isEs ? "Activa" : "Active") : (isEs ? "Inactiva" : "Inactive") })] }), _jsxs("div", { className: "rounded-lg border bg-card p-4", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsx("h3", { className: "text-sm font-medium", children: ui.costConcepts }), _jsxs("span", { className: "text-xs text-muted-foreground", children: [viewing.lines?.length || 0, " ", isEs ? "líneas" : "lines"] })] }), _jsxs("div", { className: "mt-3 divide-y rounded-md border", children: [(viewing.lines || []).map((line) => (_jsxs("div", { className: "grid grid-cols-[1.4fr_0.8fr_0.8fr_0.8fr_0.8fr_1fr] gap-3 px-3 py-3 text-sm", children: [_jsxs("div", { children: [_jsx("div", { className: "font-medium", children: line.rate_concept_name || line.rate_concept_code }), _jsx("div", { className: "text-xs text-muted-foreground", children: line.applies_to || "ALL" })] }), _jsx("div", { children: line.unit }), _jsx("div", { children: line.calc_method }), _jsx("div", { children: line.cost }), _jsx("div", { children: line.sell }), _jsx("div", { children: line.included ? ui.included : line.minimum_amount || "—" })] }, line.id))), !viewing.lines?.length ? _jsx("div", { className: "px-3 py-4 text-sm text-muted-foreground", children: ui.noLines }) : null] })] }), _jsxs("div", { className: "rounded-lg border bg-card p-4", children: [_jsx("h3", { className: "text-sm font-medium", children: ui.notes }), _jsx("p", { className: "mt-2 whitespace-pre-wrap text-sm text-muted-foreground", children: viewing.notes || ui.noNotes })] }), _jsxs("details", { className: "rounded-lg border bg-card p-4", children: [_jsx("summary", { className: "cursor-pointer text-sm font-medium", children: ui.technicalDetails }), _jsxs("dl", { className: "mt-3 grid grid-cols-1 gap-3", children: [_jsx(DetailRow, { label: ui.created, value: formatDate(viewing.created_at, isEs), fallback: ui.noInformation }), _jsx(DetailRow, { label: ui.updated, value: formatDate(viewing.updated_at, isEs), fallback: ui.noInformation }), _jsx(DetailRow, { label: ui.id, value: viewing.id, fallback: ui.noInformation })] })] })] })) : null })] }));
}
