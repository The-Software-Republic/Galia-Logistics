import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "@/lib/api";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PlantillaListaGen } from "@/components/PlantillaListaGen";
import { AlertTriangle, Anchor, Boxes, ClipboardCheck, FileCheck2, FileClock, FileText, Loader2, MapPinned, RefreshCw, Ship, TrendingDown, TrendingUp, } from "lucide-react";
import { useI18n } from "@/i18n";
import { useIsEs } from '@/hooks/useIsEs';
function unwrap(data) {
    return Array.isArray(data) ? data : data.results ?? [];
}
function quotedValue(items) {
    return items.reduce((sum, item) => sum + Number(item.value || 0), 0);
}
function isActiveStatus(status) {
    return !["completed", "cancelled", "rejected", "expired"].includes(status);
}
function isExport(record) {
    const haystack = `${record.route_label || ""} ${record.notes || ""}`.toLowerCase();
    return haystack.includes("export") || haystack.includes("exportacion") || haystack.includes("exportación");
}
function isImport(record) {
    const haystack = `${record.route_label || ""} ${record.notes || ""}`.toLowerCase();
    return haystack.includes("import") || haystack.includes("importacion") || haystack.includes("importación");
}
function MetricCard({ label, value, sub, to, icon: Icon, }) {
    const navigate = useNavigate();
    return (_jsx(Card, { className: "cursor-pointer transition-shadow hover:shadow-md", onClick: () => navigate(to), children: _jsxs(CardContent, { className: "flex min-h-[116px] items-start gap-3 p-4", children: [_jsx("div", { className: "rounded-md bg-primary/10 p-2.5", children: _jsx(Icon, { className: "h-5 w-5 text-primary" }) }), _jsxs("div", { className: "min-w-0", children: [_jsx("p", { className: "text-xs font-medium uppercase text-muted-foreground", children: label }), _jsx("p", { className: "mt-1 break-words text-2xl font-bold leading-tight", children: value }), _jsx("p", { className: "mt-1 text-xs text-muted-foreground", children: sub })] })] }) }));
}
function KPICard({ title, value, trend = 0, icon: Icon, onClick }) {
    const isPositive = trend >= 0;
    const TrendIcon = isPositive ? TrendingUp : TrendingDown;
    const trendColor = isPositive ? "text-green-600" : "text-red-600";
    const bgGradient = isPositive
        ? "from-primary/5 to-primary/10 border-primary/20"
        : "from-red-500/5 to-red-500/10 border-red-500/20";
    return (_jsx(Card, { className: `cursor-pointer border bg-gradient-to-br ${bgGradient} transition-all hover:shadow-lg`, onClick: onClick, children: _jsx(CardContent, { className: "p-5", children: _jsxs("div", { className: "flex items-start justify-between", children: [_jsxs("div", { className: "flex-1", children: [_jsx("p", { className: "text-xs font-medium uppercase text-muted-foreground", children: title }), _jsx("p", { className: "mt-3 text-3xl font-bold leading-tight", children: value.toLocaleString() }), trend !== 0 && (_jsxs("div", { className: "mt-3 flex items-center gap-1", children: [_jsx(TrendIcon, { className: `h-4 w-4 ${trendColor}` }), _jsxs("span", { className: `text-sm font-semibold ${trendColor}`, children: [Math.abs(trend), "%"] }), _jsx("span", { className: "text-xs text-muted-foreground", children: "vs last month" })] }))] }), _jsx("div", { className: "rounded-lg bg-primary/10 p-3", children: _jsx(Icon, { className: "h-6 w-6 text-primary" }) })] }) }) }));
}
export default function DashboardPage() {
    const navigate = useNavigate();
    const isEs = useIsEs();
    const { locale } = useI18n();
    const ui = {
        title: isEs ? "Panel de control NVOCC" : "NVOCC Control Panel",
        subtitle: isEs ? "Vista ejecutiva de cotizaciones, bookings, expedientes, contenedores, documentación, hitos y tracking." : "Executive view of quotations, bookings, shipments, containers, documentation, milestones and tracking exceptions.",
        refresh: isEs ? "Recargar" : "Refresh",
        activeQuotations: isEs ? "Cotizaciones activas" : "Active quotations",
        pendingApproval: isEs ? "pendientes de aprobación" : "pending approval",
        acceptedQuotations: isEs ? "Cotizaciones aceptadas" : "Accepted quotations",
        openValue: isEs ? "valor abierto cotizado" : "open quoted value",
        activeBookings: isEs ? "Bookings activos" : "Active bookings",
        activeShipments: isEs ? "Shipments activos" : "Active shipments",
        containers: isEs ? "Contenedores" : "Containers",
        assigned: isEs ? "asignados" : "assigned",
        inTransit: isEs ? "en tránsito" : "in transit",
        billsOfLading: "Bills of lading",
        pendingIssuedReleased: isEs ? "pendiente / emitido / liberado" : "pending / issued / released",
        shippingInstructions: "Shipping instructions",
        delayedMilestones: isEs ? "Hitos retrasados" : "Delayed milestones",
        requireFollowUp: isEs ? "requiere seguimiento operativo" : "requires operational follow-up",
        exportImport: isEs ? "exportación / importación" : "export / import",
        newQuotation: isEs ? "Nueva cotización" : "New quotation",
        viewBookings: isEs ? "Ver bookings" : "View bookings",
        viewShipments: isEs ? "Ver expedientes" : "View shipments",
        viewDocumentation: isEs ? "Ver documentación" : "View documentation",
        viewTrackingDashboard: isEs ? "Ver tracking" : "View tracking dashboard",
        viewParties: isEs ? "Ver parties/clients" : "View parties/customers",
        alerts: isEs ? "Alertas operativas" : "Operational Alerts",
        noAlerts: isEs ? "No hay alertas activas del NVOCC." : "No active NVOCC alerts.",
        recentEvents: isEs ? "Eventos recientes de tracking" : "Recent Tracking Events",
        noRecentEvents: isEs ? "Todavía no hay actividad de tracking." : "No tracking activity yet.",
        operations: isEs ? "Resumen operativo" : "Operations Snapshot",
        directionSplit: isEs ? "Reparto por dirección" : "Direction split",
        exportBookings: isEs ? "Bookings export" : "Export bookings",
        importBookings: isEs ? "Bookings import" : "Import bookings",
        exportShipments: isEs ? "Expedientes export" : "Export shipments",
        importShipments: isEs ? "Expedientes import" : "Import shipments",
        openQuotedValue: isEs ? "Valor cotizado abierto" : "Open quoted value",
        activeQuotationsFeed: isEs ? "quotations activas alimentan el pipeline de bookings." : "active quotations feed the booking pipeline.",
        activeParties: isEs ? "Parties/clients activos" : "Active parties/customers",
        masterData: isEs ? "Datos maestros disponibles para cliente, shipper, consignee, carrier, agente y proveedor." : "Master data available for customer, shipper, consignee, carrier, agent and supplier roles.",
    };
    const [loading, setLoading] = useState(true);
    const [quotations, setQuotations] = useState([]);
    const [bookings, setBookings] = useState([]);
    const [shipments, setShipments] = useState([]);
    const [containers, setContainers] = useState([]);
    const [bls, setBls] = useState([]);
    const [shippingInstructions, setShippingInstructions] = useState([]);
    const [milestones, setMilestones] = useState([]);
    const [events, setEvents] = useState([]);
    const [parties, setParties] = useState([]);
    const load = useCallback(async () => {
        setLoading(true);
        try {
            const [q, b, s, c, bl, si, m, e, p] = await Promise.allSettled([
                api.get("/quotations/", { params: { page_size: 10000 } }),
                api.get("/bookings/", { params: { page_size: 10000 } }),
                api.get("/shipments/", { params: { page_size: 10000 } }),
                api.get("/containers/", { params: { page_size: 10000 } }),
                api.get("/bills-of-lading/", { params: { page_size: 10000 } }),
                api.get("/shipping-instructions/", { params: { page_size: 10000 } }),
                api.get("/milestones/", { params: { page_size: 10000 } }),
                api.get("/event-trackings/", { params: { page_size: 10000 } }),
                api.get("/parties/", { params: { page_size: 10000, summary: 1 } }),
            ]);
            if (q.status === "fulfilled")
                setQuotations(unwrap(q.value.data));
            if (b.status === "fulfilled")
                setBookings(unwrap(b.value.data));
            if (s.status === "fulfilled")
                setShipments(unwrap(s.value.data));
            if (c.status === "fulfilled")
                setContainers(unwrap(c.value.data));
            if (bl.status === "fulfilled")
                setBls(unwrap(bl.value.data));
            if (si.status === "fulfilled")
                setShippingInstructions(unwrap(si.value.data));
            if (m.status === "fulfilled")
                setMilestones(unwrap(m.value.data));
            if (e.status === "fulfilled")
                setEvents(unwrap(e.value.data));
            if (p.status === "fulfilled")
                setParties(unwrap(p.value.data));
        }
        finally {
            setLoading(false);
        }
    }, []);
    useEffect(() => {
        void load();
    }, [load]);
    const dashboard = useMemo(() => {
        const activeQuotations = quotations.filter((q) => ["draft", "sent", "accepted"].includes(q.status));
        const pendingApproval = quotations.filter((q) => q.validation_status === "PENDING");
        const acceptedQuotations = quotations.filter((q) => q.status === "accepted");
        const activeBookings = bookings.filter((b) => isActiveStatus(b.status));
        const activeShipments = shipments.filter((s) => isActiveStatus(s.status));
        const exportBookings = activeBookings.filter(isExport);
        const importBookings = activeBookings.filter(isImport);
        const exportShipments = activeShipments.filter(isExport);
        const importShipments = activeShipments.filter(isImport);
        const assignedContainers = containers.filter((c) => c.shipment);
        const inTransitContainers = containers.filter((c) => ["loaded", "gated_in", "on_board", "discharged"].includes(c.status));
        const pendingBls = bls.filter((b) => ["draft", "original_pending"].includes(b.release_status));
        const issuedBls = bls.filter((b) => b.issue_date || !["draft", "cancelled"].includes(b.release_status));
        const releasedBls = bls.filter((b) => ["original_released", "surrendered", "telex_released", "sea_waybill"].includes(b.release_status));
        const pendingSi = shippingInstructions.filter((si) => ["draft", "received", "under_review"].includes(si.status));
        const now = new Date();
        const delayedMilestones = milestones.filter((m) => m.status === "DELAYED" || (!m.actual_date && m.due_date && new Date(m.due_date) < now));
        const exceptionEvents = events.filter((e) => e.event_type === "exception");
        const recentEvents = events
            .slice()
            .sort((a, b) => new Date(b.event_timestamp).getTime() - new Date(a.event_timestamp).getTime())
            .slice(0, 7);
        const alerts = [
            ...delayedMilestones.slice(0, 4).map((m) => ({
                label: m.name || m.code,
                detail: `${m.shipment ? (isEs ? "Hito de shipment" : "Shipment milestone") : (isEs ? "Hito operativo" : "Operational milestone")} · ${m.location || (isEs ? "Sin ubicación" : "No location")} · ${isEs ? "vence" : "due"} ${formatDate(m.due_date)}`,
                to: m.shipment ? `/shipments/${m.shipment}/timeline` : "/milestones",
            })),
            ...pendingSi.slice(0, 3).map((si) => ({
                label: `SI ${si.instruction_number}`,
                detail: `${si.shipment_number || ("Shipment")} · ${si.status.replace("_", " ")}`,
                to: `/shipping-instructions/${si.id}`,
            })),
            ...pendingBls.slice(0, 3).map((bl) => ({
                label: `BL ${bl.bl_number}`,
                detail: `${bl.shipment_number || ("Shipment")} · ${bl.release_status.replace("_", " ")}`,
                to: `/bills-of-lading/${bl.id}`,
            })),
            ...exceptionEvents.slice(0, 3).map((event) => ({
                label: event.event_code,
                detail: `${event.shipment_number || event.booking_number || (isEs ? "Operación" : "Operation")} · ${event.location || (isEs ? "Sin ubicación" : "No location")}`,
                to: event.shipment ? `/shipments/${event.shipment}/timeline` : "/event-trackings",
            })),
        ].slice(0, 8);
        return {
            activeQuotations,
            pendingApproval,
            acceptedQuotations,
            activeBookings,
            activeShipments,
            exportBookings,
            importBookings,
            exportShipments,
            importShipments,
            assignedContainers,
            inTransitContainers,
            pendingBls,
            issuedBls,
            releasedBls,
            pendingSi,
            delayedMilestones,
            recentEvents,
            alerts,
            openValue: quotedValue(activeQuotations),
            activeParties: parties.filter((party) => party.is_active),
        };
    }, [bls, bookings, containers, events, milestones, parties, quotations, shipments, shippingInstructions]);
    if (loading) {
        return _jsx("div", { className: "flex justify-center py-20", children: _jsx(Loader2, { className: "h-8 w-8 animate-spin text-primary" }) });
    }
    const metrics = [
        { label: ui.activeQuotations, value: dashboard.activeQuotations.length, sub: `${dashboard.pendingApproval.length} ${ui.pendingApproval}`, icon: FileClock, to: "/quotations" },
        { label: ui.acceptedQuotations, value: dashboard.acceptedQuotations.length, sub: `${formatCurrency(dashboard.openValue)} ${ui.openValue}`, icon: ClipboardCheck, to: "/quotations?search=accepted" },
        { label: ui.activeBookings, value: dashboard.activeBookings.length, sub: `${dashboard.exportBookings.length} ${ui.exportImport}`, icon: Anchor, to: "/bookings" },
        { label: ui.activeShipments, value: dashboard.activeShipments.length, sub: `${dashboard.exportShipments.length} ${ui.exportImport}`, icon: Ship, to: "/shipments" },
        { label: ui.containers, value: `${dashboard.assignedContainers.length}/${dashboard.inTransitContainers.length}`, sub: `${ui.assigned} / ${ui.inTransit}`, icon: Boxes, to: "/containers" },
        { label: ui.billsOfLading, value: `${dashboard.pendingBls.length}/${dashboard.issuedBls.length}/${dashboard.releasedBls.length}`, sub: ui.pendingIssuedReleased, icon: FileCheck2, to: "/bills-of-lading" },
        { label: ui.shippingInstructions, value: dashboard.pendingSi.length, sub: isEs ? "datos de cliente/carrier pendientes" : "pending customer/carrier data", icon: FileText, to: "/shipping-instructions" },
        { label: ui.delayedMilestones, value: dashboard.delayedMilestones.length, sub: ui.requireFollowUp, icon: AlertTriangle, to: "/tracking-dashboard" },
    ];
    const quickLinks = [
        { label: ui.newQuotation, to: "/quotations" },
        { label: ui.viewBookings, to: "/bookings" },
        { label: ui.viewShipments, to: "/shipments" },
        { label: ui.viewDocumentation, to: "/bills-of-lading" },
        { label: ui.viewTrackingDashboard, to: "/tracking-dashboard" },
        { label: ui.viewParties, to: "/parties" },
    ];
    const recentEventsColumns = [
        { key: "shipment_number", label: "Shipment/Booking", width: "150px" },
        { key: "event_code", label: "Code", width: "80px" },
        { key: "location", label: "Location", sortable: true },
        { key: "event_type", label: "Type", width: "100px", render: (val) => _jsx(Badge, { variant: val === "exception" ? "danger" : "secondary", children: val }) },
        { key: "event_timestamp", label: "Timestamp", width: "150px", render: (val) => formatDate(val) },
    ];
    const alertsColumns = [
        { key: "label", label: "Alert", sortable: true },
        { key: "detail", label: "Details" },
    ];
    return (_jsxs("div", { className: "space-y-6", children: [_jsxs("div", { className: "flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between", children: [_jsxs("div", { className: "max-w-4xl", children: [_jsx("h1", { className: "text-2xl font-bold tracking-tight", children: ui.title }), _jsx("p", { className: "text-sm text-muted-foreground", children: ui.subtitle })] }), _jsxs(Button, { variant: "outline", onClick: () => void load(), children: [_jsx(RefreshCw, { className: "mr-2 h-4 w-4" }), ui.refresh] })] }), _jsx("div", { className: "grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-6", children: quickLinks.map((link) => (_jsx(Button, { asChild: true, variant: "outline", className: "h-auto min-h-10 justify-start whitespace-normal text-left", children: _jsx(Link, { to: link.to, children: link.label }) }, link.label))) }), _jsxs("div", { className: "space-y-6", children: [_jsxs("div", { className: "grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4", children: [_jsx(KPICard, { title: isEs ? "Cotizaciones pendientes" : "Quotations pending", value: dashboard.pendingApproval.length, trend: 8, icon: FileClock, onClick: () => navigate("/quotations?search=pending") }), _jsx(KPICard, { title: ui.activeBookings, value: dashboard.activeBookings.length, trend: 12, icon: Anchor, onClick: () => navigate("/bookings") }), _jsx(KPICard, { title: ui.activeShipments, value: dashboard.activeShipments.length, trend: 5, icon: Ship, onClick: () => navigate("/shipments") }), _jsx(KPICard, { title: isEs ? "Ingresos (mes)" : "Revenue (month)", value: Math.floor(dashboard.openValue / 100), trend: 15, icon: ClipboardCheck, onClick: () => navigate("/quotations?search=accepted") })] }), _jsx("div", { className: "grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4", children: metrics.map((metric) => (_jsx(MetricCard, { ...metric }, metric.label))) })] }), _jsxs("div", { className: "grid grid-cols-1 gap-6 xl:grid-cols-3", children: [_jsxs(Card, { children: [_jsx(CardHeader, { children: _jsx(CardTitle, { className: "text-base", children: ui.operations }) }), _jsxs(CardContent, { className: "space-y-4", children: [_jsxs("div", { className: "rounded-md border p-3", children: [_jsxs("div", { className: "flex items-center gap-2 text-sm font-medium", children: [_jsx(MapPinned, { className: "h-4 w-4 text-primary" }), ui.directionSplit] }), _jsxs("div", { className: "mt-3 grid grid-cols-2 gap-3 text-sm", children: [_jsxs("div", { children: [_jsx("p", { className: "text-muted-foreground", children: ui.exportBookings }), _jsx("p", { className: "text-xl font-semibold", children: dashboard.exportBookings.length })] }), _jsxs("div", { children: [_jsx("p", { className: "text-muted-foreground", children: ui.importBookings }), _jsx("p", { className: "text-xl font-semibold", children: dashboard.importBookings.length })] }), _jsxs("div", { children: [_jsx("p", { className: "text-muted-foreground", children: ui.exportShipments }), _jsx("p", { className: "text-xl font-semibold", children: dashboard.exportShipments.length })] }), _jsxs("div", { children: [_jsx("p", { className: "text-muted-foreground", children: ui.importShipments }), _jsx("p", { className: "text-xl font-semibold", children: dashboard.importShipments.length })] })] })] }), _jsxs("div", { className: "rounded-md border p-3", children: [_jsx("p", { className: "text-sm font-medium", children: ui.openQuotedValue }), _jsx("p", { className: "mt-1 text-2xl font-semibold", children: formatCurrency(dashboard.openValue) }), _jsxs("p", { className: "text-xs text-muted-foreground", children: [dashboard.activeQuotations.length, " ", ui.activeQuotationsFeed] })] }), _jsxs("div", { className: "rounded-md border p-3", children: [_jsx("p", { className: "text-sm font-medium", children: ui.activeParties }), _jsx("p", { className: "mt-1 text-2xl font-semibold", children: dashboard.activeParties.length }), _jsx("p", { className: "text-xs text-muted-foreground", children: ui.masterData })] })] })] }), _jsx("div", { className: "xl:col-span-2", children: _jsx(PlantillaListaGen, { items: dashboard.recentEvents, columns: recentEventsColumns, title: ui.recentEvents, getItemId: (e) => e.id, pageSize: 7, onView: (e) => navigate(e.shipment ? `/shipments/${e.shipment}/timeline` : "/event-trackings") }) })] }), dashboard.alerts.length > 0 && (_jsx(PlantillaListaGen, { items: dashboard.alerts, columns: alertsColumns, title: ui.alerts, description: "Actionable alerts and follow-ups", getItemId: (a) => `${a.label}-${a.detail}`, pageSize: 8, onView: (a) => navigate(a.to) }))] }));
}
