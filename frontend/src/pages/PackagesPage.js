import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useMemo, useState } from "react";
import api from "@/lib/api";
import { PaginaListaGen } from "@/components/PaginaListaGen";
import { GenericModal } from "@/components/modals/GenericModal";
import { useI18n } from "@/i18n";
import { useCatalog } from "@/i18n/hooks";
import { Plus, Boxes } from "lucide-react";
const emptyForm = {
    cargo: "",
    marks_and_numbers: "",
    quantity: "1",
    package_type: "",
    weight: "0.000",
    volume: "0.000",
    length: "",
    width: "",
    height: "",
    notes: "",
};
function unwrap(data) {
    return Array.isArray(data) ? data : data.results;
}
function cleanDecimal(value) {
    return value.trim() || null;
}
function packagePayload(form) {
    return {
        cargo: form.cargo,
        marks_and_numbers: form.marks_and_numbers.trim(),
        quantity: Number.parseInt(form.quantity || "0", 10),
        package_type: form.package_type.trim(),
        weight: form.weight || "0.000",
        volume: form.volume || "0.000",
        length: cleanDecimal(form.length),
        width: cleanDecimal(form.width),
        height: cleanDecimal(form.height),
        notes: form.notes.trim(),
    };
}
function cargoLabel(cargo) {
    return cargo.commodity || cargo.description || cargo.shipment_number || cargo.id;
}
export default function PackagesPage() {
    const { locale } = useI18n();
    const catalog = useCatalog();
    const ui = {
        title: "Packages",
        description: isEs ? "Líneas de packages vinculadas a cargo para almacén y planificación de carga." : "Package lines linked to cargo items for warehouse and load planning.",
        records: isEs ? "Registros" : "Package records",
        totalQuantity: isEs ? "Cantidad total" : "Total quantity",
        linkedCargo: isEs ? "Cargo vinculado" : "Linked cargo",
        visible: isEs ? "Visibles" : "Visible",
        newPackage: isEs ? "Nuevo package" : "New package",
        directory: isEs ? "Directorio de packages" : "Package directory",
        directoryDesc: isEs ? "Listado de packages con acciones rápidas." : "Package list with quick actions.",
        packageType: "Package",
        cargo: "Cargo",
        qty: isEs ? "Cant." : "Qty",
        weight: isEs ? "Peso" : "Weight",
        edit: catalog.actions.edit,
        detail: isEs ? "Detalle" : "Detail",
        createTitle: "Crear package",
        editTitle: "Editar package",
        cancelEdit: isEs ? "Cancelar edición" : "Cancel edit",
        cargoRequired: "Cargo *",
        packageTypeRequired: isEs ? "Tipo de package *" : "Package type *",
        quantity: isEs ? "Cantidad" : "Quantity",
        volume: isEs ? "Volumen" : "Volume",
        length: isEs ? "Largo" : "Length",
        width: isEs ? "Ancho" : "Width",
        height: isEs ? "Alto" : "Height",
        marks: isEs ? "Marcas y números" : "Marks and numbers",
        notes: isEs ? "Notas del package" : "Package notes",
        saveChanges: catalog.actions.save,
        createPackage: "Crear package",
        viewPackage: "Ver package",
        noMarks: isEs ? "Sin marcas" : "No marks",
        linkedCargoLabel: isEs ? "Cargo vinculado" : "Linked cargo",
    };
    const [packages, setPackages] = useState([]);
    const [cargo, setCargo] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [editing, setEditing] = useState(null);
    const [viewing, setViewing] = useState(null);
    const [formOpen, setFormOpen] = useState(false);
    const [form, setForm] = useState(emptyForm);
    const linkedCargoCount = useMemo(() => new Set(packages.map((item) => item.cargo).filter(Boolean)).size, [packages]);
    const totalQuantity = useMemo(() => packages.reduce((sum, item) => sum + (item.quantity || 0), 0), [packages]);
    async function load() {
        setLoading(true);
        setError(null);
        try {
            const params = search.trim() ? { search: search.trim(), page_size: 10000 } : { page_size: 10000 };
            const [packagesRes, cargoRes] = await Promise.all([
                api.get("/packages/", { params }).catch(() => ({ data: [] })), api.get("/cargo/", { params: { page_size: 1000000 } }).catch(() => ({ data: [] })),
            ]);
            setPackages(unwrap(packagesRes.data));
            setCargo(unwrap(cargoRes.data));
        }
        catch (e) {
            setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error loading packages");
        }
        finally {
            setLoading(false);
        }
    }
    useEffect(() => {
        void load();
    }, []);
    function editPackage(item) {
        setViewing(null);
        setFormOpen(true);
        setEditing(item);
        setForm({
            cargo: item.cargo ?? "",
            marks_and_numbers: item.marks_and_numbers ?? "",
            quantity: String(item.quantity ?? 1),
            package_type: item.package_type ?? "",
            weight: item.weight ?? "0.000",
            volume: item.volume ?? "0.000",
            length: item.length ?? "",
            width: item.width ?? "",
            height: item.height ?? "",
            notes: item.notes ?? "",
        });
    }
    function resetForm() {
        setEditing(null);
        setForm(emptyForm);
        setFormOpen(false);
    }
    async function savePackage() {
        setError(null);
        if (!form.cargo || !form.package_type.trim()) {
            setError("Cargo and package type are required");
            return;
        }
        try {
            if (editing) {
                await api.patch(`/packages/${editing.id}/`, packagePayload(form));
            }
            else {
                await api.post("/packages/", packagePayload(form));
            }
            resetForm();
            await load();
        }
        catch (e) {
            setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error saving package");
        }
    }
    return (_jsxs(_Fragment, { children: [_jsx(PaginaListaGen, { eyebrow: "Operations", title: ui.title, icon: _jsx(Boxes, {}), description: ui.description, stats: [
                    { label: ui.records, value: packages.length },
                    { label: ui.totalQuantity, value: totalQuantity },
                    { label: ui.linkedCargo, value: linkedCargoCount },
                    { label: ui.visible, value: packages.length },
                ], actions: [{ label: ui.newPackage, onClick: () => { resetForm(); setFormOpen(true); }, icon: _jsx(Plus, { className: "h-4 w-4" }) }], searchValue: search, onSearchChange: setSearch, pageSize: 15, onPageSizeChange: () => { }, onReset: () => setSearch(""), tableTitle: ui.directory, tableDescription: ui.directoryDesc, totalCount: packages.length, page: 1, totalPages: 1, onPrevPage: () => { }, onNextPage: () => { }, columns: [
                    { key: "package_type", label: ui.packageType, sortable: true },
                    { key: "cargo", label: ui.cargo, sortable: true },
                    { key: "quantity", label: ui.qty, sortable: true },
                    { key: "weight", label: ui.weight, sortable: true },
                ], onRowDoubleClick: (index) => {
                    const item = packages[index];
                    if (item)
                        setViewing(item);
                }, onRowLongPress: (index) => {
                    const item = packages[index];
                    if (item)
                        editPackage(item);
                }, children: packages.map((item) => (_jsxs("tr", { className: "border-b last:border-0", children: [_jsxs("td", { className: "px-4 py-4", children: [_jsx("div", { className: "font-medium", children: item.package_type || ui.packageType }), _jsx("div", { className: "text-xs text-muted-foreground", children: item.marks_and_numbers || ui.noMarks })] }), _jsx("td", { className: "px-4 py-4 text-sm text-muted-foreground", children: item.cargo_commodity || item.cargo_description || ui.linkedCargoLabel }), _jsx("td", { className: "px-4 py-4 text-sm text-muted-foreground", children: item.quantity }), _jsxs("td", { className: "px-4 py-4 text-sm text-muted-foreground", children: [item.weight, " kg"] }), _jsx("td", { className: "px-4 py-4", children: _jsxs("div", { className: "flex gap-2 flex-wrap justify-end", children: [_jsx("button", { className: "px-3 py-2 rounded border text-sm", onClick: () => editPackage(item), children: ui.edit }), _jsx("button", { className: "px-3 py-2 rounded border text-sm", onClick: () => setViewing(item), children: ui.detail })] }) })] }, item.id))) }), _jsx(GenericModal, { open: formOpen, onOpenChange: (open) => { if (!open)
                    resetForm();
                else
                    setFormOpen(true); }, title: editing ? ui.editTitle : ui.createTitle, maxWidth: "sm:max-w-3xl", children: _jsxs("div", { className: "max-h-[75vh] overflow-y-auto space-y-4", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsx("h2", { className: "font-medium", children: editing ? ui.editTitle : ui.createTitle }), editing ? (_jsx("button", { className: "text-sm underline", onClick: resetForm, children: ui.cancelEdit })) : null] }), _jsxs("div", { className: "grid grid-cols-1 md:grid-cols-3 gap-3", children: [_jsxs("select", { className: "border rounded px-3 py-2", value: form.cargo, onChange: (event) => setForm((prev) => ({ ...prev, cargo: event.target.value })), children: [_jsx("option", { value: "", children: ui.cargoRequired }), cargo.map((item) => (_jsx("option", { value: item.id, children: cargoLabel(item) }, item.id)))] }), _jsx("input", { className: "border rounded px-3 py-2", placeholder: ui.packageTypeRequired, value: form.package_type, onChange: (event) => setForm((prev) => ({ ...prev, package_type: event.target.value })) }), _jsx("input", { className: "border rounded px-3 py-2", type: "number", min: "0", placeholder: ui.quantity, value: form.quantity, onChange: (event) => setForm((prev) => ({ ...prev, quantity: event.target.value })) }), _jsx("input", { className: "border rounded px-3 py-2", type: "number", step: "0.001", min: "0", placeholder: ui.weight, value: form.weight, onChange: (event) => setForm((prev) => ({ ...prev, weight: event.target.value })) }), _jsx("input", { className: "border rounded px-3 py-2", type: "number", step: "0.001", min: "0", placeholder: ui.volume, value: form.volume, onChange: (event) => setForm((prev) => ({ ...prev, volume: event.target.value })) }), _jsx("input", { className: "border rounded px-3 py-2", type: "number", step: "0.001", min: "0", placeholder: ui.length, value: form.length, onChange: (event) => setForm((prev) => ({ ...prev, length: event.target.value })) }), _jsx("input", { className: "border rounded px-3 py-2", type: "number", step: "0.001", min: "0", placeholder: ui.width, value: form.width, onChange: (event) => setForm((prev) => ({ ...prev, width: event.target.value })) }), _jsx("input", { className: "border rounded px-3 py-2", type: "number", step: "0.001", min: "0", placeholder: ui.height, value: form.height, onChange: (event) => setForm((prev) => ({ ...prev, height: event.target.value })) })] }), _jsx("textarea", { className: "border rounded px-3 py-2 w-full", placeholder: ui.marks, value: form.marks_and_numbers, onChange: (event) => setForm((prev) => ({ ...prev, marks_and_numbers: event.target.value })) }), _jsx("textarea", { className: "border rounded px-3 py-2 w-full", placeholder: ui.notes, value: form.notes, onChange: (event) => setForm((prev) => ({ ...prev, notes: event.target.value })) }), _jsx("button", { className: "px-4 py-2 rounded bg-primary text-primary-foreground disabled:opacity-50", onClick: () => void savePackage(), disabled: loading, children: editing ? (catalog.actions.save) : ui.createPackage })] }) }), _jsx(GenericModal, { open: !!viewing, onOpenChange: (open) => !open && setViewing(null), title: ui.viewPackage, maxWidth: "sm:max-w-2xl", children: _jsx("pre", { className: "max-h-[70vh] overflow-auto rounded-md border bg-muted p-4 text-xs text-muted-foreground whitespace-pre-wrap", children: viewing ? JSON.stringify(viewing, null, 2) : "" }) })] }));
}
