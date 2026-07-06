import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api from "@/lib/api";
import { PlantillaListaGen } from "@/components/PlantillaListaGen";
import { GenericModal } from "@/components/modals/GenericModal";
import { useI18n } from "@/i18n";
const emptyForm = {
    shipment: "",
    description: "",
    hs_code: "",
    weight: "0.000",
    volume: "0.000",
    packages: "0",
    commodity: "",
    is_dangerous_goods: false,
    is_temperature_controlled: false,
    notes: "",
};
function unwrap(data) {
    return Array.isArray(data) ? data : data.results;
}
function cargoPayload(form) {
    return {
        shipment: form.shipment,
        description: form.description.trim(),
        hs_code: form.hs_code.trim(),
        weight: form.weight || "0.000",
        volume: form.volume || "0.000",
        packages: Number.parseInt(form.packages || "0", 10),
        commodity: form.commodity.trim(),
        is_dangerous_goods: form.is_dangerous_goods,
        is_temperature_controlled: form.is_temperature_controlled,
        notes: form.notes.trim(),
    };
}
const actionLinkClass = "rounded-md border px-3 py-2 text-sm hover:bg-muted";
export default function CargoPage() {
    const { locale } = useI18n();
    const ui = {
        title: "Cargo",
        subtitle: isEs ? "Mercancías ligadas a expedientes operativos." : "Cargo items linked to operational files.",
        search: isEs ? "Buscar carga..." : "Search cargo...",
        new: isEs ? "Nueva carga" : "New cargo",
        searchBtn: catalog.actions.search,
        items: isEs ? "Mercancías" : "Cargo items",
        linkedShipments: isEs ? "Expedientes vinculados" : "Linked shipments",
        dangerousGoods: isEs ? "Mercancías peligrosas" : "Dangerous goods",
        edit: isEs ? "Editar carga" : "Edit cargo",
        create: isEs ? "Crear carga" : "Create cargo",
        cancelEdit: isEs ? "Cancelar edición" : "Cancel edit",
        shipment: isEs ? "Expediente" : "Shipment",
        commodity: isEs ? "Mercancía" : "Commodity",
        hsCode: isEs ? "Código HS" : "HS code",
        weight: isEs ? "Peso" : "Weight",
        volume: isEs ? "Volumen" : "Volume",
        packages: isEs ? "Bultos" : "Packages",
        description: isEs ? "Descripción *" : "Description *",
        dg: isEs ? "Mercancía peligrosa" : "Dangerous goods",
        temperature: isEs ? "Temperatura controlada" : "Temperature controlled",
        notes: isEs ? "Notas de carga" : "Cargo notes",
        save: catalog.actions.save,
        createCargo: isEs ? "Crear carga" : "Create cargo",
        noShipment: isEs ? "Sin expediente" : "No shipment",
        pending: isEs ? "pendiente" : "pending",
        noCargo: isEs ? "No se encontraron mercancías" : "No cargo found",
        viewCargo: isEs ? "Ver carga" : "View cargo",
        viewFile: isEs ? "Ver expediente" : "View file",
        viewShipment: isEs ? "Ver shipment" : "View shipment",
        detail: isEs ? "Detalle" : "Detail",
        list: isEs ? "Listado" : "List",
        packagesLink: isEs ? "Bultos" : "Packages",
        containersLink: isEs ? "Contenedores" : "Containers",
        loadError: isEs ? "Error al cargar la carga" : "Error loading cargo",
        saveError: isEs ? "Error al guardar la carga" : "Error saving cargo",
        requiredError: isEs ? "El expediente y la descripción son obligatorios" : "Shipment and description are required",
    };
    const [cargo, setCargo] = useState([]);
    const [shipments, setShipments] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [editing, setEditing] = useState(null);
    const [viewing, setViewing] = useState(null);
    const [formOpen, setFormOpen] = useState(false);
    const [form, setForm] = useState(emptyForm);
    const linkedCount = useMemo(() => cargo.filter((item) => item.shipment).length, [cargo]);
    const dgCount = useMemo(() => cargo.filter((item) => item.is_dangerous_goods).length, [cargo]);
    async function load() {
        setLoading(true);
        setError(null);
        try {
            const params = search.trim() ? { search: search.trim(), page_size: 10000 } : { page_size: 10000 };
            const [cargoRes, shipmentsRes] = await Promise.all([
                api.get("/cargo/", { params }).catch(() => ({ data: [] })), api.get("/shipments/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] })),
            ]);
            setCargo(unwrap(cargoRes.data));
            setShipments(unwrap(shipmentsRes.data));
        }
        catch (e) {
            setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? ui.loadError);
        }
        finally {
            setLoading(false);
        }
    }
    useEffect(() => {
        void load();
    }, []);
    function editCargo(item) {
        setViewing(null);
        setFormOpen(true);
        setEditing(item);
        setForm({
            shipment: item.shipment ?? "",
            description: item.description ?? "",
            hs_code: item.hs_code ?? "",
            weight: item.weight ?? "0.000",
            volume: item.volume ?? "0.000",
            packages: String(item.packages ?? 0),
            commodity: item.commodity ?? "",
            is_dangerous_goods: item.is_dangerous_goods ?? false,
            is_temperature_controlled: item.is_temperature_controlled ?? false,
            notes: item.notes ?? "",
        });
    }
    function resetForm() {
        setEditing(null);
        setForm(emptyForm);
        setFormOpen(false);
    }
    async function saveCargo() {
        setError(null);
        if (!form.shipment || !form.description.trim()) {
            setError(ui.requiredError);
            return;
        }
        try {
            if (editing) {
                await api.patch(`/cargo/${editing.id}/`, cargoPayload(form));
            }
            else {
                await api.post("/cargo/", cargoPayload(form));
            }
            resetForm();
            await load();
        }
        catch (e) {
            setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? ui.saveError);
        }
    }
    return (_jsxs(_Fragment, { children: [_jsx("div", { className: "space-y-4 p-6", children: _jsx(PlantillaListaGen, { items: cargo, loading: loading, columns: [
                        {
                            key: "commodity",
                            label: ui.commodity,
                            sortable: true,
                            render: (v, c) => (_jsxs("div", { children: [_jsx("div", { className: "font-medium", children: v || c.description }), _jsxs("div", { className: "text-xs text-muted-foreground", children: [c.shipment_number || ui.noShipment, " \u00B7 HS ", c.hs_code || ui.pending] })] })),
                        },
                        {
                            key: "weight",
                            label: ui.weight,
                            sortable: true,
                            render: (v) => `${v || "0"} kg`,
                        },
                        {
                            key: "volume",
                            label: ui.volume,
                            sortable: true,
                            render: (v) => `${v || "0"} CBM`,
                        },
                        {
                            key: "packages",
                            label: ui.packages,
                            sortable: true,
                            render: (v) => String(v || "0"),
                        },
                        {
                            key: "is_dangerous_goods",
                            label: ui.dg,
                            sortable: true,
                            render: (v) => (v ? ui.dg : "—"),
                        },
                    ], title: ui.title, description: ui.subtitle, onSearch: setSearch, onCreate: () => {
                        resetForm();
                        setFormOpen(true);
                    }, onEdit: editCargo, onView: setViewing, getItemId: (c) => c.id, labels: { search: ui.search, create: ui.new } }) }), _jsx(GenericModal, { open: formOpen, onOpenChange: (open) => {
                    if (!open)
                        resetForm();
                    else
                        setFormOpen(true);
                }, title: editing ? ui.edit : ui.create, maxWidth: "sm:max-w-3xl", children: _jsxs("div", { className: "max-h-[75vh] overflow-y-auto space-y-4", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsx("h2", { className: "font-medium", children: editing ? ui.edit : ui.create }), editing ? (_jsx("button", { className: "text-sm underline", onClick: resetForm, children: ui.cancelEdit })) : null] }), error ? _jsx("p", { className: "text-sm text-destructive", children: error }) : null, _jsxs("div", { className: "grid grid-cols-1 md:grid-cols-3 gap-3", children: [_jsxs("select", { className: "border rounded px-3 py-2", value: form.shipment, onChange: (event) => setForm((prev) => ({ ...prev, shipment: event.target.value })), children: [_jsxs("option", { value: "", children: [ui.shipment, " *"] }), shipments.map((shipment) => (_jsx("option", { value: shipment.id, children: shipment.shipment_number }, shipment.id)))] }), _jsx("input", { className: "border rounded px-3 py-2", placeholder: ui.commodity, value: form.commodity, onChange: (event) => setForm((prev) => ({ ...prev, commodity: event.target.value })) }), _jsx("input", { className: "border rounded px-3 py-2", placeholder: ui.hsCode, value: form.hs_code, onChange: (event) => setForm((prev) => ({ ...prev, hs_code: event.target.value })) }), _jsx("input", { className: "border rounded px-3 py-2", type: "number", step: "0.001", min: "0", placeholder: ui.weight, value: form.weight, onChange: (event) => setForm((prev) => ({ ...prev, weight: event.target.value })) }), _jsx("input", { className: "border rounded px-3 py-2", type: "number", step: "0.001", min: "0", placeholder: ui.volume, value: form.volume, onChange: (event) => setForm((prev) => ({ ...prev, volume: event.target.value })) }), _jsx("input", { className: "border rounded px-3 py-2", type: "number", min: "0", placeholder: ui.packages, value: form.packages, onChange: (event) => setForm((prev) => ({ ...prev, packages: event.target.value })) })] }), _jsx("textarea", { className: "border rounded px-3 py-2 w-full", placeholder: ui.description, value: form.description, onChange: (event) => setForm((prev) => ({ ...prev, description: event.target.value })) }), _jsxs("div", { className: "flex flex-col gap-2 md:flex-row md:items-center", children: [_jsxs("label", { className: "flex items-center gap-2 text-sm", children: [_jsx("input", { type: "checkbox", checked: form.is_dangerous_goods, onChange: (event) => setForm((prev) => ({
                                                ...prev,
                                                is_dangerous_goods: event.target.checked,
                                            })) }), ui.dg] }), _jsxs("label", { className: "flex items-center gap-2 text-sm", children: [_jsx("input", { type: "checkbox", checked: form.is_temperature_controlled, onChange: (event) => setForm((prev) => ({
                                                ...prev,
                                                is_temperature_controlled: event.target.checked,
                                            })) }), ui.temperature] })] }), _jsx("textarea", { className: "border rounded px-3 py-2 w-full", placeholder: ui.notes, value: form.notes, onChange: (event) => setForm((prev) => ({ ...prev, notes: event.target.value })) }), _jsx("button", { className: "px-4 py-2 rounded bg-primary text-primary-foreground disabled:opacity-50", onClick: () => void saveCargo(), disabled: loading, children: editing ? ui.save : ui.createCargo })] }) }), _jsx(GenericModal, { open: !!viewing, onOpenChange: (open) => !open && setViewing(null), title: ui.viewCargo, maxWidth: "sm:max-w-2xl", children: viewing ? (_jsxs("div", { className: "max-h-[70vh] space-y-4 overflow-y-auto", children: [_jsxs("div", { className: "rounded-lg border bg-card p-4", children: [_jsx("h2", { className: "text-lg font-semibold", children: viewing.commodity || viewing.description }), _jsxs("p", { className: "text-sm text-muted-foreground", children: [viewing.packages, " ", ui.packages.toLowerCase(), " \u00B7 ", viewing.weight, " kg \u00B7", " ", viewing.volume, " CBM"] })] }), _jsxs("div", { className: "flex flex-wrap gap-2", children: [_jsx(Link, { className: actionLinkClass, to: `/cargo/${viewing.id}`, children: ui.viewFile }), _jsx(Link, { className: actionLinkClass, to: `/shipments/${viewing.shipment}`, children: ui.viewShipment }), _jsx(Link, { className: actionLinkClass, to: `/packages?search=${encodeURIComponent(viewing.commodity || viewing.description)}`, children: ui.packagesLink }), _jsx(Link, { className: actionLinkClass, to: `/containers?search=${encodeURIComponent(viewing.shipment_number || viewing.shipment)}`, children: ui.containersLink })] })] })) : null })] }));
}
