import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "@/lib/api";
import { useI18n } from "@/i18n";
export default function ShipmentContainerDetailPage() {
    const { id } = useParams();
    const { locale } = useI18n();
    const ui = {
        back: isEs ? "Volver a contenedores" : "Back to shipment containers",
        shipment: isEs ? "Expedición" : "Shipment",
        container: isEs ? "Contenedor" : "Container",
        role: isEs ? "Rol" : "Role",
        packages: isEs ? "Bultos" : "Packages",
        status: isEs ? "Estado" : "Status",
        loadBasics: isEs ? "Datos básicos de carga" : "Load basics",
        grossWeight: isEs ? "Peso bruto" : "Gross weight",
        sealNumber: isEs ? "Número de precinto" : "Seal number",
        containerType: isEs ? "Tipo de contenedor" : "Container type",
        created: isEs ? "Creado" : "Created",
        updated: isEs ? "Actualizado" : "Updated",
        notes: isEs ? "Notas" : "Notes",
        pending: isEs ? "Pendiente" : "Pending",
        linkedShipment: isEs ? "Expedición enlazada" : "Linked shipment",
        linkedContainer: isEs ? "Contenedor enlazado" : "Linked container",
        loading: isEs ? "Cargando asignación de contenedor..." : "Loading shipment container assignment...",
        notFound: isEs ? "Asignación de contenedor no encontrada." : "Shipment container not found.",
        errorLoading: isEs ? "Error al cargar la asignación de contenedor" : "Error loading shipment container assignment",
        noIsoType: isEs ? "Sin tipo ISO" : "No ISO type",
        pendingSeal: isEs ? "pendiente" : "pending",
    };
    const roleLabels = {
        main: isEs ? "Principal" : "Main",
        transshipment: isEs ? "Transbordo" : "Transshipment",
        empty_positioning: isEs ? "Reposicionamiento vacío" : "Empty positioning",
    };
    const statusLabels = {
        planned: isEs ? "Planificado" : "Planned",
        assigned: isEs ? "Asignado" : "Assigned",
        loaded: isEs ? "Cargado" : "Loaded",
        gated_in: isEs ? "Entrada en terminal" : "Gated in",
        on_board: isEs ? "A bordo" : "On board",
        discharged: isEs ? "Descargado" : "Discharged",
        delivered: isEs ? "Entregado" : "Delivered",
        cancelled: isEs ? "Cancelado" : "Cancelled",
    };
    const [assignment, setAssignment] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    async function load() {
        if (!id)
            return;
        setLoading(true);
        setError(null);
        try {
            const assignmentRes = await api.get(`/shipment-containers/${id}/`);
            setAssignment(assignmentRes.data);
        }
        catch (e) {
            setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? ui.errorLoading);
        }
        finally {
            setLoading(false);
        }
    }
    useEffect(() => {
        void load();
    }, [id]);
    if (loading && !assignment) {
        return _jsx("div", { className: "p-6 text-sm text-muted-foreground", children: ui.loading });
    }
    if (error) {
        return (_jsxs("div", { className: "p-6 space-y-3", children: [_jsx(Link, { className: "text-sm underline", to: "/shipment-containers", children: ui.back }), _jsx("div", { className: "text-sm text-red-600", children: error })] }));
    }
    if (!assignment) {
        return (_jsxs("div", { className: "p-6 space-y-3", children: [_jsx(Link, { className: "text-sm underline", to: "/shipment-containers", children: ui.back }), _jsx("div", { className: "text-sm text-muted-foreground", children: ui.notFound })] }));
    }
    return (_jsxs("div", { className: "p-6 space-y-6", children: [_jsxs("div", { className: "flex flex-col gap-3 md:flex-row md:items-start md:justify-between", children: [_jsxs("div", { children: [_jsx(Link, { className: "text-sm underline", to: "/shipment-containers", children: ui.back }), _jsxs("h1", { className: "mt-2 text-2xl font-semibold", children: [assignment.shipment_number || "Shipment", " \u00B7 ", assignment.container_number || "Container"] }), _jsxs("p", { className: "text-sm text-muted-foreground", children: [assignment.container_type || ui.noIsoType, " \u00B7 Seal ", assignment.seal_number || ui.pendingSeal] })] }), _jsxs("div", { className: "rounded-lg border bg-background p-4 min-w-56", children: [_jsx("div", { className: "text-sm text-muted-foreground", children: ui.status }), _jsx("div", { className: "text-2xl font-semibold", children: statusLabels[assignment.status] })] })] }), _jsxs("div", { className: "grid grid-cols-1 md:grid-cols-4 gap-3", children: [_jsxs("div", { className: "rounded-lg border bg-background p-4", children: [_jsx("div", { className: "text-sm text-muted-foreground", children: ui.shipment }), _jsx("div", { className: "text-lg font-medium", children: _jsx(Link, { className: "underline", to: `/shipments/${assignment.shipment}`, children: assignment.shipment_number || ui.linkedShipment }) })] }), _jsxs("div", { className: "rounded-lg border bg-background p-4", children: [_jsx("div", { className: "text-sm text-muted-foreground", children: ui.container }), _jsx("div", { className: "text-lg font-medium", children: _jsx(Link, { className: "underline", to: `/containers/${assignment.container}`, children: assignment.container_number || ui.linkedContainer }) })] }), _jsxs("div", { className: "rounded-lg border bg-background p-4", children: [_jsx("div", { className: "text-sm text-muted-foreground", children: ui.role }), _jsx("div", { className: "text-lg font-medium", children: roleLabels[assignment.role] })] }), _jsxs("div", { className: "rounded-lg border bg-background p-4", children: [_jsx("div", { className: "text-sm text-muted-foreground", children: ui.packages }), _jsx("div", { className: "text-lg font-medium", children: assignment.package_count ?? ui.pending })] })] }), _jsxs("div", { className: "rounded-lg border bg-background p-4 space-y-3", children: [_jsx("h2", { className: "font-medium", children: ui.loadBasics }), _jsxs("div", { className: "grid grid-cols-1 md:grid-cols-3 gap-3 text-sm", children: [_jsxs("div", { children: [_jsx("div", { className: "text-muted-foreground", children: ui.grossWeight }), _jsx("div", { children: assignment.gross_weight || ui.pending })] }), _jsxs("div", { children: [_jsx("div", { className: "text-muted-foreground", children: ui.sealNumber }), _jsx("div", { children: assignment.seal_number || ui.pending })] }), _jsxs("div", { children: [_jsx("div", { className: "text-muted-foreground", children: ui.containerType }), _jsx("div", { children: assignment.container_type || ui.pending })] }), _jsxs("div", { children: [_jsx("div", { className: "text-muted-foreground", children: ui.created }), _jsx("div", { children: assignment.created_at })] }), _jsxs("div", { children: [_jsx("div", { className: "text-muted-foreground", children: ui.updated }), _jsx("div", { children: assignment.updated_at })] })] })] }), assignment.notes ? (_jsxs("div", { className: "rounded-lg border bg-background p-4", children: [_jsx("h2", { className: "font-medium", children: ui.notes }), _jsx("p", { className: "mt-3 text-sm whitespace-pre-wrap", children: assignment.notes })] })) : null] }));
}
