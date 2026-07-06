import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "@/lib/api";
import { useI18n } from "@/i18n";
export default function CargoDetailPage() {
    const { id } = useParams();
    const { locale } = useI18n();
    const [cargo, setCargo] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const ui = {
        loading: isEs ? "Cargondo cargo..." : "Cargando carga...",
        back: "Volver a carga",
        notFound: isEs ? "Cargo no encontrada." : "Cargo not found.",
        shipment: "Shipment",
        linkedShipment: isEs ? "Shipment vinculado" : "Linked shipment",
        packages: "Packages",
        weight: isEs ? "Peso" : "Weight",
        volume: isEs ? "Volumen" : "Volume",
        hsCode: isEs ? "Código HS" : "HS code",
        pending: isEs ? "Pendiente" : "Pending",
        cargoFlags: isEs ? "Flags del cargo" : "Cargo flags",
        dg: isEs ? "Mercancía peligrosa" : "Dangerous goods",
        temperature: isEs ? "Temperatura controlada" : "Temperature controlled",
        yes: isEs ? "Sí" : "Yes",
        no: "No",
        updated: isEs ? "Actualizado" : "Updated",
        notes: isEs ? "Notas" : "Notes",
        cargoItem: isEs ? "Ítem de carga" : "Cargo item",
        emptyNotes: isEs ? "Sin notas" : "No notes",
    };
    async function load() {
        if (!id)
            return;
        setLoading(true);
        setError(null);
        try {
            const cargoRes = await api.get(`/cargo/${id}/`);
            setCargo(cargoRes.data);
        }
        catch (e) {
            setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error loading cargo");
        }
        finally {
            setLoading(false);
        }
    }
    useEffect(() => {
        void load();
    }, [id]);
    if (loading && !cargo) {
        return _jsx("div", { className: "p-6 text-sm text-muted-foreground", children: ui.loading });
    }
    if (error) {
        return (_jsxs("div", { className: "p-6 space-y-3", children: [_jsx(Link, { className: "text-sm underline", to: "/cargo", children: ui.back }), _jsx("div", { className: "text-sm text-red-600", children: error })] }));
    }
    if (!cargo) {
        return (_jsxs("div", { className: "p-6 space-y-3", children: [_jsx(Link, { className: "text-sm underline", to: "/cargo", children: ui.back }), _jsx("div", { className: "text-sm text-muted-foreground", children: ui.notFound })] }));
    }
    return (_jsxs("div", { className: "p-6 space-y-6", children: [_jsxs("div", { className: "flex flex-col gap-3 md:flex-row md:items-start md:justify-between", children: [_jsxs("div", { children: [_jsx(Link, { className: "text-sm underline", to: "/cargo", children: ui.back }), _jsx("h1", { className: "mt-2 text-2xl font-semibold", children: cargo.commodity || ui.cargoItem }), _jsx("p", { className: "text-sm text-muted-foreground", children: cargo.description })] }), _jsxs("div", { className: "rounded-lg border bg-background p-4 min-w-56", children: [_jsx("div", { className: "text-sm text-muted-foreground", children: ui.shipment }), _jsx("div", { className: "text-2xl font-semibold", children: _jsx(Link, { className: "underline", to: `/shipments/${cargo.shipment}`, children: cargo.shipment_number || ui.linkedShipment }) })] })] }), _jsxs("div", { className: "grid grid-cols-1 md:grid-cols-4 gap-3", children: [_jsxs("div", { className: "rounded-lg border bg-background p-4", children: [_jsx("div", { className: "text-sm text-muted-foreground", children: ui.packages }), _jsx("div", { className: "text-lg font-medium", children: cargo.packages })] }), _jsxs("div", { className: "rounded-lg border bg-background p-4", children: [_jsx("div", { className: "text-sm text-muted-foreground", children: ui.weight }), _jsxs("div", { className: "text-lg font-medium", children: [cargo.weight, " kg"] })] }), _jsxs("div", { className: "rounded-lg border bg-background p-4", children: [_jsx("div", { className: "text-sm text-muted-foreground", children: ui.volume }), _jsxs("div", { className: "text-lg font-medium", children: [cargo.volume, " CBM"] })] }), _jsxs("div", { className: "rounded-lg border bg-background p-4", children: [_jsx("div", { className: "text-sm text-muted-foreground", children: ui.hsCode }), _jsx("div", { className: "text-lg font-medium", children: cargo.hs_code || ui.pending })] })] }), _jsxs("div", { className: "rounded-lg border bg-background p-4 space-y-3", children: [_jsx("h2", { className: "font-medium", children: ui.cargoFlags }), _jsxs("div", { className: "grid grid-cols-1 md:grid-cols-3 gap-3 text-sm", children: [_jsxs("div", { children: [_jsx("div", { className: "text-muted-foreground", children: ui.dg }), _jsx("div", { children: cargo.is_dangerous_goods ? ui.yes : ui.no })] }), _jsxs("div", { children: [_jsx("div", { className: "text-muted-foreground", children: ui.temperature }), _jsx("div", { children: cargo.is_temperature_controlled ? ui.yes : ui.no })] }), _jsxs("div", { children: [_jsx("div", { className: "text-muted-foreground", children: ui.updated }), _jsx("div", { children: cargo.updated_at })] })] })] }), cargo.notes ? (_jsxs("div", { className: "rounded-lg border bg-background p-4", children: [_jsx("h2", { className: "font-medium", children: ui.notes }), _jsx("p", { className: "mt-3 text-sm whitespace-pre-wrap", children: cargo.notes })] })) : (_jsx("div", { className: "rounded-lg border bg-background p-4 text-sm text-muted-foreground", children: ui.emptyNotes }))] }));
}
