import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "@/lib/api";
import { useI18n } from "@/i18n";
export default function ShippingInstructionDetailPage() {
    const { id } = useParams();
    const { locale } = useI18n();
    const [instruction, setInstruction] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const ui = {
        loading: isEs ? "Cargando instrucción de embarque..." : "Cargando shipping instruction...",
        back: isEs ? "Volver a instrucciones de embarque" : "Back to shipping instructions",
        notFound: isEs ? "Instrucción de embarque no encontrada." : "Shipping instruction not found.",
        shipment: isEs ? "Expedición" : "Shipment",
        shipmentPending: isEs ? "Envío pendiente" : "Shipment pending",
        linkedShipment: isEs ? "Envío vinculado" : "Linked shipment",
        billOfLading: "Bill of Lading",
        linkedBl: isEs ? "BL vinculado" : "Linked BL",
        noBl: isEs ? "Sin BL vinculado" : "No BL linked",
        instruction: isEs ? "Instrucción" : "Instruction",
        status: isEs ? "Estado" : "Status",
        parties: "Parties",
        shipper: "Shipper",
        consignee: "Consignee",
        notifyParty: "Notify party",
        notLinked: isEs ? "Sin vincular" : "Not linked",
        cargoAndInstructions: isEs ? "Carga e instrucciones" : "Cargo and instructions",
        cargoDescription: isEs ? "Descripción de la carga" : "Cargo description",
        marksAndNumbers: isEs ? "Marcas y números" : "Marks and numbers",
        specialInstructions: isEs ? "Instrucciones especiales" : "Special instructions",
        notProvided: isEs ? "No proporcionado" : "Not provided",
        record: isEs ? "Registro" : "Record",
        created: isEs ? "Creado" : "Created",
        updated: isEs ? "Actualizado" : "Updated",
        notes: isEs ? "Notas" : "Notes",
        select: isEs ? "Seleccionar..." : "Select...",
    };
    const statusLabels = {
        draft: isEs ? "Borrador" : "Draft",
        received: isEs ? "Recibida" : "Received",
        under_review: isEs ? "En revisión" : "Under review",
        submitted: isEs ? "Enviada" : "Submitted",
        accepted: isEs ? "Aceptada" : "Accepted",
        cancelled: isEs ? "Cancelada" : "Cancelled",
    };
    async function load() {
        if (!id)
            return;
        setLoading(true);
        setError(null);
        try {
            const instructionRes = await api.get(`/shipping-instructions/${id}/`);
            setInstruction(instructionRes.data);
        }
        catch (e) {
            setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? (isEs ? "Error al cargar la instrucción" : "Error loading shipping instruction"));
        }
        finally {
            setLoading(false);
        }
    }
    useEffect(() => {
        void load();
    }, [id]);
    if (loading && !instruction) {
        return _jsx("div", { className: "p-6 text-sm text-muted-foreground", children: ui.loading });
    }
    if (error) {
        return (_jsxs("div", { className: "p-6 space-y-3", children: [_jsx(Link, { className: "text-sm underline", to: "/shipping-instructions", children: ui.back }), _jsx("div", { className: "text-sm text-red-600", children: error })] }));
    }
    if (!instruction) {
        return (_jsxs("div", { className: "p-6 space-y-3", children: [_jsx(Link, { className: "text-sm underline", to: "/shipping-instructions", children: ui.back }), _jsx("div", { className: "text-sm text-muted-foreground", children: ui.notFound })] }));
    }
    return (_jsxs("div", { className: "p-6 space-y-6", children: [_jsxs("div", { className: "flex flex-col gap-3 md:flex-row md:items-start md:justify-between", children: [_jsxs("div", { children: [_jsx(Link, { className: "text-sm underline", to: "/shipping-instructions", children: ui.back }), _jsx("h1", { className: "mt-2 text-2xl font-semibold", children: instruction.instruction_number }), _jsxs("p", { className: "text-sm text-muted-foreground", children: [instruction.shipment_number || ui.shipmentPending, " \u00B7 ", instruction.bl_number || ui.noBl] })] }), _jsxs("div", { className: "rounded-lg border bg-background p-4 min-w-56", children: [_jsx("div", { className: "text-sm text-muted-foreground", children: ui.status }), _jsx("div", { className: "text-2xl font-semibold", children: statusLabels[instruction.status] })] })] }), _jsxs("div", { className: "grid grid-cols-1 md:grid-cols-3 gap-3", children: [_jsxs("div", { className: "rounded-lg border bg-background p-4", children: [_jsx("div", { className: "text-sm text-muted-foreground", children: ui.shipment }), _jsx("div", { className: "text-lg font-medium", children: _jsx(Link, { className: "underline", to: `/shipments/${instruction.shipment}`, children: instruction.shipment_number || ui.linkedShipment }) })] }), _jsxs("div", { className: "rounded-lg border bg-background p-4", children: [_jsx("div", { className: "text-sm text-muted-foreground", children: ui.billOfLading }), _jsx("div", { className: "text-lg font-medium", children: instruction.bill_of_lading ? (_jsx(Link, { className: "underline", to: `/bills-of-lading/${instruction.bill_of_lading}`, children: instruction.bl_number || ui.linkedBl })) : (ui.noBl) })] }), _jsxs("div", { className: "rounded-lg border bg-background p-4", children: [_jsx("div", { className: "text-sm text-muted-foreground", children: ui.instruction }), _jsx("div", { className: "text-lg font-medium", children: instruction.instruction_number })] })] }), _jsxs("div", { className: "rounded-lg border bg-background p-4 space-y-3", children: [_jsx("h2", { className: "font-medium", children: ui.parties }), _jsxs("div", { className: "grid grid-cols-1 md:grid-cols-3 gap-3 text-sm", children: [_jsxs("div", { children: [_jsx("div", { className: "text-muted-foreground", children: ui.shipper }), _jsx("div", { children: instruction.shipper_party_name || ui.notLinked })] }), _jsxs("div", { children: [_jsx("div", { className: "text-muted-foreground", children: ui.consignee }), _jsx("div", { children: instruction.consignee_party_name || ui.notLinked })] }), _jsxs("div", { children: [_jsx("div", { className: "text-muted-foreground", children: ui.notifyParty }), _jsx("div", { children: instruction.notify_party_name || ui.notLinked })] })] })] }), _jsxs("div", { className: "rounded-lg border bg-background p-4 space-y-3", children: [_jsx("h2", { className: "font-medium", children: ui.cargoAndInstructions }), _jsxs("div", { className: "grid grid-cols-1 md:grid-cols-3 gap-3 text-sm", children: [_jsxs("div", { children: [_jsx("div", { className: "text-muted-foreground", children: ui.cargoDescription }), _jsx("div", { className: "whitespace-pre-wrap", children: instruction.cargo_description || ui.notProvided })] }), _jsxs("div", { children: [_jsx("div", { className: "text-muted-foreground", children: ui.marksAndNumbers }), _jsx("div", { className: "whitespace-pre-wrap", children: instruction.marks_and_numbers || ui.notProvided })] }), _jsxs("div", { children: [_jsx("div", { className: "text-muted-foreground", children: ui.specialInstructions }), _jsx("div", { className: "whitespace-pre-wrap", children: instruction.special_instructions || ui.notProvided })] })] })] }), _jsxs("div", { className: "rounded-lg border bg-background p-4 space-y-3", children: [_jsx("h2", { className: "font-medium", children: ui.record }), _jsxs("div", { className: "grid grid-cols-1 md:grid-cols-3 gap-3 text-sm", children: [_jsxs("div", { children: [_jsx("div", { className: "text-muted-foreground", children: ui.created }), _jsx("div", { children: instruction.created_at })] }), _jsxs("div", { children: [_jsx("div", { className: "text-muted-foreground", children: ui.updated }), _jsx("div", { children: instruction.updated_at })] }), _jsxs("div", { children: [_jsx("div", { className: "text-muted-foreground", children: ui.status }), _jsx("div", { children: statusLabels[instruction.status] })] })] })] }), instruction.notes ? (_jsxs("div", { className: "rounded-lg border bg-background p-4", children: [_jsx("h2", { className: "font-medium", children: ui.notes }), _jsx("p", { className: "mt-3 text-sm whitespace-pre-wrap", children: instruction.notes })] })) : null] }));
}
