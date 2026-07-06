import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "@/lib/api";
import { useI18n } from "@/i18n/I18nProvider";
export default function PackageDetailPage() {
    const { id } = useParams();
    const { locale } = useI18n();
    const [packageItem, setPackageItem] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const ui = {
        loading: isEs ? "Cargando paquete..." : "Cargando package...",
        back: isEs ? "Volver a paquetes" : "Volver a packages",
        notFound: isEs ? "Paquete no encontrado." : "Package not found.",
        cargo: "Cargo",
        linkedCargo: isEs ? "Cargo vinculado" : "Linked cargo",
        quantity: isEs ? "Cantidad" : "Quantity",
        weight: isEs ? "Peso" : "Weight",
        volume: isEs ? "Volumen" : "Volume",
        updated: isEs ? "Actualizado" : "Updated",
        dimensions: isEs ? "Dimensiones" : "Dimensions",
        length: isEs ? "Largo" : "Length",
        width: isEs ? "Ancho" : "Width",
        height: isEs ? "Alto" : "Height",
        notRecorded: isEs ? "No registrado" : "Not recorded",
        notes: isEs ? "Notas" : "Notes",
        packageItem: isEs ? "Paquete" : "Package",
        noMarks: isEs ? "No se han registrado marcas y números" : "No marks and numbers recorded",
    };
    async function load() {
        if (!id)
            return;
        setLoading(true);
        setError(null);
        try {
            const packageRes = await api.get(`/packages/${id}/`);
            setPackageItem(packageRes.data);
        }
        catch (e) {
            setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error loading package");
        }
        finally {
            setLoading(false);
        }
    }
    useEffect(() => {
        void load();
    }, [id]);
    if (loading && !packageItem) {
        return _jsx("div", { className: "p-6 text-sm text-muted-foreground", children: ui.loading });
    }
    if (error) {
        return (_jsxs("div", { className: "p-6 space-y-3", children: [_jsx(Link, { className: "text-sm underline", to: "/packages", children: ui.back }), _jsx("div", { className: "text-sm text-red-600", children: error })] }));
    }
    if (!packageItem) {
        return (_jsxs("div", { className: "p-6 space-y-3", children: [_jsx(Link, { className: "text-sm underline", to: "/packages", children: ui.back }), _jsx("div", { className: "text-sm text-muted-foreground", children: ui.notFound })] }));
    }
    return (_jsxs("div", { className: "p-6 space-y-6", children: [_jsxs("div", { className: "flex flex-col gap-3 md:flex-row md:items-start md:justify-between", children: [_jsxs("div", { children: [_jsx(Link, { className: "text-sm underline", to: "/packages", children: ui.back }), _jsx("h1", { className: "mt-2 text-2xl font-semibold", children: packageItem.package_type || ui.packageItem }), _jsx("p", { className: "text-sm text-muted-foreground", children: packageItem.marks_and_numbers || ui.noMarks })] }), _jsxs("div", { className: "rounded-lg border bg-background p-4 min-w-56", children: [_jsx("div", { className: "text-sm text-muted-foreground", children: ui.cargo }), _jsx("div", { className: "text-2xl font-semibold", children: _jsx(Link, { className: "underline", to: `/cargo/${packageItem.cargo}`, children: packageItem.cargo_commodity || packageItem.cargo_description || ui.linkedCargo }) })] })] }), _jsxs("div", { className: "grid grid-cols-1 md:grid-cols-4 gap-3", children: [_jsxs("div", { className: "rounded-lg border bg-background p-4", children: [_jsx("div", { className: "text-sm text-muted-foreground", children: ui.quantity }), _jsx("div", { className: "text-lg font-medium", children: packageItem.quantity })] }), _jsxs("div", { className: "rounded-lg border bg-background p-4", children: [_jsx("div", { className: "text-sm text-muted-foreground", children: ui.weight }), _jsxs("div", { className: "text-lg font-medium", children: [packageItem.weight, " kg"] })] }), _jsxs("div", { className: "rounded-lg border bg-background p-4", children: [_jsx("div", { className: "text-sm text-muted-foreground", children: ui.volume }), _jsxs("div", { className: "text-lg font-medium", children: [packageItem.volume, " CBM"] })] }), _jsxs("div", { className: "rounded-lg border bg-background p-4", children: [_jsx("div", { className: "text-sm text-muted-foreground", children: ui.updated }), _jsx("div", { className: "text-lg font-medium", children: packageItem.updated_at })] })] }), _jsxs("div", { className: "rounded-lg border bg-background p-4 space-y-3", children: [_jsx("h2", { className: "font-medium", children: ui.dimensions }), _jsxs("div", { className: "grid grid-cols-1 md:grid-cols-3 gap-3 text-sm", children: [_jsxs("div", { children: [_jsx("div", { className: "text-muted-foreground", children: ui.length }), _jsx("div", { children: packageItem.length || ui.notRecorded })] }), _jsxs("div", { children: [_jsx("div", { className: "text-muted-foreground", children: ui.width }), _jsx("div", { children: packageItem.width || ui.notRecorded })] }), _jsxs("div", { children: [_jsx("div", { className: "text-muted-foreground", children: ui.height }), _jsx("div", { children: packageItem.height || ui.notRecorded })] })] })] }), packageItem.notes ? (_jsxs("div", { className: "rounded-lg border bg-background p-4", children: [_jsx("h2", { className: "font-medium", children: ui.notes }), _jsx("p", { className: "mt-3 text-sm whitespace-pre-wrap", children: packageItem.notes })] })) : null] }));
}
