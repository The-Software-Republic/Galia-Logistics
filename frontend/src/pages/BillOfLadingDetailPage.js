import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "@/lib/api";
import { useI18n } from "@/i18n/I18nProvider";
export default function BillOfLadingDetailPage() {
    const { id } = useParams();
    const { locale } = useI18n();
    const typeLabels = isEs
        ? { HBL: "House B/L", MBL: "Master B/L", SWB: "Sea Waybill" }
        : { HBL: "House B/L", MBL: "Master B/L", SWB: "Sea Waybill" };
    const releaseLabels = isEs
        ? {
            draft: "Borrador",
            original_pending: "Original pendiente",
            original_released: "Original liberado",
            surrendered: "Entregado",
            telex_released: "Liberado por telex",
            sea_waybill: "Sea waybill",
            cancelled: "Cancelado",
        }
        : {
            draft: "Draft",
            original_pending: "Original pending",
            original_released: "Original released",
            surrendered: "Surrendered",
            telex_released: "Telex released",
            sea_waybill: "Sea waybill",
            cancelled: "Cancelled",
        };
    const [bill, setBill] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const ui = {
        loading: isEs ? "Cargando..." : "Loading...",
        back: isEs ? "Volver a conocimientos de embarque" : "Back to bills of lading",
        notFound: isEs ? "BL no encontrado." : "Bill of lading not found.",
        releaseStatus: isEs ? "Estado de liberación" : "Release status",
        shipment: isEs ? "Expedición" : "Shipment",
        noShipment: "Sin shipment vinculado",
        containers: isEs ? "Contenedores" : "Containers",
        noContainers: isEs ? "Sin contenedores vinculados" : "No containers linked",
        documentType: isEs ? "Tipo de documento" : "Document type",
        parties: "Parties",
        customer: isEs ? "Cliente" : "Customer",
        shipper: "Shipper",
        consignee: "Consignee",
        notifyParty: "Notify party",
        notLinked: isEs ? "No vinculado" : "Not linked",
        documentData: isEs ? "Datos del documento" : "Document data",
        blNumber: isEs ? "Número BL" : "BL number",
        created: isEs ? "Creado" : "Created",
        updated: isEs ? "Actualizado" : "Updated",
        notes: isEs ? "Notas" : "Notes",
        issuePending: isEs ? "Fecha de emisión pendiente" : "Issue date pending",
    };
    async function load() {
        if (!id)
            return;
        setLoading(true);
        setError(null);
        try {
            const billRes = await api.get(`/bills-of-lading/${id}/`);
            setBill(billRes.data);
        }
        catch (e) {
            setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error loading bill of lading");
        }
        finally {
            setLoading(false);
        }
    }
    useEffect(() => {
        void load();
    }, [id]);
    if (loading && !bill) {
        return _jsx("div", { className: "p-6 text-sm text-muted-foreground", children: ui.loading });
    }
    if (error) {
        return (_jsxs("div", { className: "p-6 space-y-3", children: [_jsx(Link, { className: "text-sm underline", to: "/bills-of-lading", children: ui.back }), _jsx("div", { className: "text-sm text-red-600", children: error })] }));
    }
    if (!bill) {
        return (_jsxs("div", { className: "p-6 space-y-3", children: [_jsx(Link, { className: "text-sm underline", to: "/bills-of-lading", children: ui.back }), _jsx("div", { className: "text-sm text-muted-foreground", children: ui.notFound })] }));
    }
    return (_jsxs("div", { className: "p-6 space-y-6", children: [_jsxs("div", { className: "flex flex-col gap-3 md:flex-row md:items-start md:justify-between", children: [_jsxs("div", { children: [_jsx(Link, { className: "text-sm underline", to: "/bills-of-lading", children: ui.back }), _jsx("h1", { className: "mt-2 text-2xl font-semibold", children: bill.bl_number }), _jsxs("p", { className: "text-sm text-muted-foreground", children: [typeLabels[bill.bl_type], " \u00B7 ", bill.issue_date || ui.issuePending] })] }), _jsxs("div", { className: "rounded-lg border bg-background p-4 min-w-56", children: [_jsx("div", { className: "text-sm text-muted-foreground", children: ui.releaseStatus }), _jsx("div", { className: "text-2xl font-semibold", children: releaseLabels[bill.release_status] })] })] }), _jsxs("div", { className: "grid grid-cols-1 md:grid-cols-3 gap-3", children: [_jsxs("div", { className: "rounded-lg border bg-background p-4", children: [_jsx("div", { className: "text-sm text-muted-foreground", children: ui.shipment }), _jsx("div", { className: "text-lg font-medium", children: bill.shipment ? (_jsx(Link, { className: "underline", to: `/shipments/${bill.shipment}`, children: bill.shipment_number || "Linked shipment" })) : (ui.noShipment) })] }), _jsxs("div", { className: "rounded-lg border bg-background p-4", children: [_jsx("div", { className: "text-sm text-muted-foreground", children: ui.containers }), _jsx("div", { className: "text-lg font-medium", children: bill.container_numbers?.join(", ") || ui.noContainers })] }), _jsxs("div", { className: "rounded-lg border bg-background p-4", children: [_jsx("div", { className: "text-sm text-muted-foreground", children: ui.documentType }), _jsx("div", { className: "text-lg font-medium", children: typeLabels[bill.bl_type] })] })] }), _jsxs("div", { className: "rounded-lg border bg-background p-4 space-y-3", children: [_jsx("h2", { className: "font-medium", children: ui.parties }), _jsxs("div", { className: "grid grid-cols-1 md:grid-cols-4 gap-3 text-sm", children: [_jsxs("div", { children: [_jsx("div", { className: "text-muted-foreground", children: ui.customer }), _jsx("div", { children: bill.customer_party_name || ui.notLinked })] }), _jsxs("div", { children: [_jsx("div", { className: "text-muted-foreground", children: ui.shipper }), _jsx("div", { children: bill.shipper_party_name || ui.notLinked })] }), _jsxs("div", { children: [_jsx("div", { className: "text-muted-foreground", children: ui.consignee }), _jsx("div", { children: bill.consignee_party_name || ui.notLinked })] }), _jsxs("div", { children: [_jsx("div", { className: "text-muted-foreground", children: ui.notifyParty }), _jsx("div", { children: bill.notify_party_name || ui.notLinked })] })] })] }), _jsxs("div", { className: "rounded-lg border bg-background p-4 space-y-3", children: [_jsx("h2", { className: "font-medium", children: ui.documentData }), _jsxs("div", { className: "grid grid-cols-1 md:grid-cols-3 gap-3 text-sm", children: [_jsxs("div", { children: [_jsx("div", { className: "text-muted-foreground", children: ui.blNumber }), _jsx("div", { children: bill.bl_number })] }), _jsxs("div", { children: [_jsx("div", { className: "text-muted-foreground", children: ui.created }), _jsx("div", { children: bill.created_at })] }), _jsxs("div", { children: [_jsx("div", { className: "text-muted-foreground", children: ui.updated }), _jsx("div", { children: bill.updated_at })] })] })] }), bill.notes ? (_jsxs("div", { className: "rounded-lg border bg-background p-4", children: [_jsx("h2", { className: "font-medium", children: ui.notes }), _jsx("p", { className: "mt-3 text-sm whitespace-pre-wrap", children: bill.notes })] })) : null] }));
}
