import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "@/lib/api";
import { useI18n } from "@/i18n";
export default function ContainerDetailPage() {
    const { id } = useParams();
    const { locale } = useI18n();
    const [container, setContainer] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const statusLabels = isEs
        ? {
            planned: "Planificado",
            empty_released: "Vacío liberado",
            loaded: "Cargado",
            gated_in: "Entrada registrada",
            on_board: "A bordo",
            discharged: "Descargado",
            delivered: "Entregado",
            returned: "Devuelto",
            cancelled: "Cancelado",
        }
        : {
            planned: "Planned",
            empty_released: "Empty released",
            loaded: "Loaded",
            gated_in: "Gated in",
            on_board: "On board",
            discharged: "Discharged",
            delivered: "Delivered",
            returned: "Returned",
            cancelled: "Cancelled",
        };
    async function load() {
        if (!id)
            return;
        setLoading(true);
        setError(null);
        try {
            const containerRes = await api.get(`/containers/${id}/`);
            setContainer(containerRes.data);
        }
        catch (e) {
            setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error loading container");
        }
        finally {
            setLoading(false);
        }
    }
    useEffect(() => {
        void load();
    }, [id]);
    if (loading && !container) {
        return _jsx("div", { className: "p-6 text-sm text-muted-foreground", children: "Cargando contenedor..." });
    }
    if (error) {
        return (_jsxs("div", { className: "p-6 space-y-3", children: [_jsx(Link, { className: "text-sm underline", to: "/containers", children: isEs ? "Volver a contenedores" : "Back to containers" }), _jsx("div", { className: "text-sm text-red-600", children: error })] }));
    }
    if (!container) {
        return (_jsxs("div", { className: "p-6 space-y-3", children: [_jsx(Link, { className: "text-sm underline", to: "/containers", children: isEs ? "Volver a contenedores" : "Back to containers" }), _jsx("div", { className: "text-sm text-muted-foreground", children: isEs ? "Contenedor no encontrado." : "Container not found." })] }));
    }
    return (_jsxs("div", { className: "p-6 space-y-6", children: [_jsxs("div", { className: "flex flex-col gap-3 md:flex-row md:items-start md:justify-between", children: [_jsxs("div", { children: [_jsx(Link, { className: "text-sm underline", to: "/containers", children: isEs ? "Volver a contenedores" : "Back to containers" }), _jsx("h1", { className: "mt-2 text-2xl font-semibold", children: container.container_number }), _jsxs("p", { className: "text-sm text-muted-foreground", children: [container.container_type, " \u00B7 ", isEs ? "Sello" : "Seal", " ", container.seal_number || (isEs ? "pendiente" : "pending")] })] }), _jsxs("div", { className: "rounded-lg border bg-background p-4 min-w-56", children: [_jsx("div", { className: "text-sm text-muted-foreground", children: isEs ? "Estado" : "Status" }), _jsx("div", { className: "text-2xl font-semibold", children: statusLabels[container.status] })] })] }), _jsxs("div", { className: "grid grid-cols-1 md:grid-cols-3 gap-3", children: [_jsxs("div", { className: "rounded-lg border bg-background p-4", children: [_jsx("div", { className: "text-sm text-muted-foreground", children: isEs ? "Tipo ISO" : "ISO type" }), _jsx("div", { className: "text-lg font-medium", children: container.container_type })] }), _jsxs("div", { className: "rounded-lg border bg-background p-4", children: [_jsx("div", { className: "text-sm text-muted-foreground", children: isEs ? "Sello" : "Seal" }), _jsx("div", { className: "text-lg font-medium", children: container.seal_number || (isEs ? "Pendiente" : "Pending") })] }), _jsxs("div", { className: "rounded-lg border bg-background p-4", children: [_jsx("div", { className: "text-sm text-muted-foreground", children: isEs ? "Expedición" : "Shipment" }), _jsx("div", { className: "text-lg font-medium", children: container.shipment ? (_jsx(Link, { className: "underline", to: `/shipments/${container.shipment}`, children: container.shipment_number || (isEs ? "Expedición vinculada" : "Linked shipment") })) : ("Sin shipment vinculado") })] })] }), _jsxs("div", { className: "rounded-lg border bg-background p-4 space-y-3", children: [_jsx("h2", { className: "font-medium", children: isEs ? "Datos operativos" : "Operational data" }), _jsxs("div", { className: "grid grid-cols-1 md:grid-cols-3 gap-3 text-sm", children: [_jsxs("div", { children: [_jsx("div", { className: "text-muted-foreground", children: isEs ? "Número de contenedor" : "Container number" }), _jsx("div", { children: container.container_number })] }), _jsxs("div", { children: [_jsx("div", { className: "text-muted-foreground", children: isEs ? "Creado" : "Created" }), _jsx("div", { children: container.created_at })] }), _jsxs("div", { children: [_jsx("div", { className: "text-muted-foreground", children: isEs ? "Actualizado" : "Updated" }), _jsx("div", { children: container.updated_at })] })] })] }), container.notes ? (_jsxs("div", { className: "rounded-lg border bg-background p-4", children: [_jsx("h2", { className: "font-medium", children: isEs ? "Notas" : "Notes" }), _jsx("p", { className: "mt-3 text-sm whitespace-pre-wrap", children: container.notes })] })) : null] }));
}
