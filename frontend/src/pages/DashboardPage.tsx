import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "@/lib/api";
import type {
  BillOfLading,
  Booking,
  Container,
  EventTracking,
  Milestone,
  PaginatedResponse,
  Party,
  Quotation,
  Shipment,
  ShippingInstruction,
} from "@/lib/types";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PlantillaListaGen, Column } from "@/components/PlantillaListaGen";
import { SelectableItem } from "@/components/SelectableItem";
import {
  AlertTriangle,
  Anchor,
  ArrowRight,
  Boxes,
  ClipboardCheck,
  FileCheck2,
  FileClock,
  FileText,
  Loader2,
  MapPinned,
  RefreshCw,
  Search,
  Ship,
  TrendingDown,
  TrendingUp,
  Users,
} from "lucide-react";
import { useI18n } from "@/i18n"
import { useIsEs } from '@/hooks/useIsEs';
import { useCatalog } from "@/i18n/hooks";

function unwrap<T>(data: PaginatedResponse<T> | T[]): T[] {
  return Array.isArray(data) ? data : data.results ?? [];
}

function quotedValue(items: Quotation[]) {
  return items.reduce((sum, item) => sum + Number(item.value || 0), 0);
}

function isActiveStatus(status: string) {
  return !["completed", "cancelled", "rejected", "expired"].includes(status);
}

function isExport(record: { route_label?: string | null; notes?: string }) {
  const haystack = `${record.route_label || ""} ${record.notes || ""}`.toLowerCase();
  return haystack.includes("export") || haystack.includes("exportacion") || haystack.includes("exportación");
}

function isImport(record: { route_label?: string | null; notes?: string }) {
  const haystack = `${record.route_label || ""} ${record.notes || ""}`.toLowerCase();
  return haystack.includes("import") || haystack.includes("importacion") || haystack.includes("importación");
}

function MetricCard({
  label,
  value,
  sub,
  to,
  icon: Icon,
}: {
  label: string;
  value: string | number;
  sub: string;
  to: string;
  icon: typeof Ship;
}) {
  const navigate = useNavigate();
  return (
    <Card className="cursor-pointer transition-shadow hover:shadow-md" onClick={() => navigate(to)}>
      <CardContent className="flex min-h-[116px] items-start gap-3 p-4">
        <div className="rounded-md bg-primary/10 p-2.5">
          <Icon className="h-5 w-5 text-primary" />
        </div>
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase text-muted-foreground">{label}</p>
          <p className="mt-1 break-words text-2xl font-bold leading-tight">{value}</p>
          <p className="mt-1 text-xs text-muted-foreground">{sub}</p>
        </div>
      </CardContent>
    </Card>
  );
}

interface KPICardProps {
  title: string;
  value: number;
  trend?: number;
  icon: typeof TrendingUp;
  onClick?: () => void;
}

function KPICard({ title, value, trend = 0, icon: Icon, onClick }: KPICardProps) {
  const isPositive = trend >= 0;
  const TrendIcon = isPositive ? TrendingUp : TrendingDown;
  const trendColor = isPositive ? "text-green-600" : "text-red-600";
  const bgGradient = isPositive
    ? "from-primary/5 to-primary/10 border-primary/20"
    : "from-red-500/5 to-red-500/10 border-red-500/20";

  return (
    <Card
      className={`cursor-pointer border bg-gradient-to-br ${bgGradient} transition-all hover:shadow-lg`}
      onClick={onClick}
    >
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <p className="text-xs font-medium uppercase text-muted-foreground">{title}</p>
            <p className="mt-3 text-3xl font-bold leading-tight">{value.toLocaleString()}</p>
            {trend !== 0 && (
              <div className="mt-3 flex items-center gap-1">
                <TrendIcon className={`h-4 w-4 ${trendColor}`} />
                <span className={`text-sm font-semibold ${trendColor}`}>{Math.abs(trend)}%</span>
                <span className="text-xs text-muted-foreground">vs last month</span>
              </div>
            )}
          </div>
          <div className="rounded-lg bg-primary/10 p-3">
            <Icon className="h-6 w-6 text-primary" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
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
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [containers, setContainers] = useState<Container[]>([]);
  const [bls, setBls] = useState<BillOfLading[]>([]);
  const [shippingInstructions, setShippingInstructions] = useState<ShippingInstruction[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [events, setEvents] = useState<EventTracking[]>([]);
  const [parties, setParties] = useState<Party[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [q, b, s, c, bl, si, m, e, p] = await Promise.allSettled([
        api.get<PaginatedResponse<Quotation> | Quotation[]>("/quotations/", { params: { page_size: 10000 } }),
        api.get<PaginatedResponse<Booking> | Booking[]>("/bookings/", { params: { page_size: 10000 } }),
        api.get<PaginatedResponse<Shipment> | Shipment[]>("/shipments/", { params: { page_size: 10000 } }),
        api.get<PaginatedResponse<Container> | Container[]>("/containers/", { params: { page_size: 10000 } }),
        api.get<PaginatedResponse<BillOfLading> | BillOfLading[]>("/bills-of-lading/", { params: { page_size: 10000 } }),
        api.get<PaginatedResponse<ShippingInstruction> | ShippingInstruction[]>("/shipping-instructions/", { params: { page_size: 10000 } }),
        api.get<PaginatedResponse<Milestone> | Milestone[]>("/milestones/", { params: { page_size: 10000 } }),
        api.get<PaginatedResponse<EventTracking> | EventTracking[]>("/event-trackings/", { params: { page_size: 10000 } }),
        api.get<PaginatedResponse<Party> | Party[]>("/parties/", { params: { page_size: 10000, summary: 1 } }),
      ]);
      if (q.status === "fulfilled") setQuotations(unwrap(q.value.data));
      if (b.status === "fulfilled") setBookings(unwrap(b.value.data));
      if (s.status === "fulfilled") setShipments(unwrap(s.value.data));
      if (c.status === "fulfilled") setContainers(unwrap(c.value.data));
      if (bl.status === "fulfilled") setBls(unwrap(bl.value.data));
      if (si.status === "fulfilled") setShippingInstructions(unwrap(si.value.data));
      if (m.status === "fulfilled") setMilestones(unwrap(m.value.data));
      if (e.status === "fulfilled") setEvents(unwrap(e.value.data));
      if (p.status === "fulfilled") setParties(unwrap(p.value.data));
    } finally {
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
    return <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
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

  const recentEventsColumns: Column<EventTracking>[] = [
    { key: "shipment_number", label: "Shipment/Booking", width: "150px" },
    { key: "event_code", label: "Code", width: "80px" },
    { key: "location", label: "Location", sortable: true },
    { key: "event_type", label: "Type", width: "100px", render: (val) => <Badge variant={val === "exception" ? "danger" : "secondary"}>{val}</Badge> },
    { key: "event_timestamp", label: "Timestamp", width: "150px", render: (val) => formatDate(val) },
  ];

  const alertsColumns: Column<typeof dashboard.alerts[0]>[] = [
    { key: "label", label: "Alert", sortable: true },
    { key: "detail", label: "Details" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="max-w-4xl">
          <h1 className="text-2xl font-bold tracking-tight">{ui.title}</h1>
          <p className="text-sm text-muted-foreground">{ui.subtitle}</p>
        </div>
        <Button variant="outline" onClick={() => void load()}>
          <RefreshCw className="mr-2 h-4 w-4" />{ui.refresh}
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-6">
        {quickLinks.map((link) => (
          <Button key={link.label} asChild variant="outline" className="h-auto min-h-10 justify-start whitespace-normal text-left">
            <Link to={link.to}>{link.label}</Link>
          </Button>
        ))}
      </div>

      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KPICard
            title={isEs ? "Cotizaciones pendientes" : "Quotations pending"}
            value={dashboard.pendingApproval.length}
            trend={8}
            icon={FileClock}
            onClick={() => navigate("/quotations?search=pending")}
          />
          <KPICard
            title={ui.activeBookings}
            value={dashboard.activeBookings.length}
            trend={12}
            icon={Anchor}
            onClick={() => navigate("/bookings")}
          />
          <KPICard
            title={ui.activeShipments}
            value={dashboard.activeShipments.length}
            trend={5}
            icon={Ship}
            onClick={() => navigate("/shipments")}
          />
          <KPICard
            title={isEs ? "Ingresos (mes)" : "Revenue (month)"}
            value={Math.floor(dashboard.openValue / 100)}
            trend={15}
            icon={ClipboardCheck}
            onClick={() => navigate("/quotations?search=accepted")}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {metrics.map((metric) => (
            <MetricCard key={metric.label} {...metric} />
          ))}
        </div>

        <Card className="border-emerald-100 bg-gradient-to-r from-emerald-50 via-white to-emerald-50 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base">{locale === "es" ? "Acciones Rápidas" : "Quick Actions"}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 md:grid-cols-3">
              <Button className="h-auto min-h-20 flex-col gap-2 bg-emerald-600 text-white hover:bg-emerald-700" onClick={() => navigate("/quotations?create=1")}>
                <FileText className="h-5 w-5" />
                <span>{locale === "es" ? "Nueva Cotización" : "New Quotation"}</span>
              </Button>
              <Button className="h-auto min-h-20 flex-col gap-2" variant="secondary" onClick={() => navigate("/bookings?create=1")}>
                <Anchor className="h-5 w-5" />
                <span>{locale === "es" ? "Nuevo Booking" : "New Booking"}</span>
              </Button>
              <Button className="h-auto min-h-20 flex-col gap-2" variant="outline" onClick={() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", metaKey: true }))}>
                <Search className="h-5 w-5" />
                <span>{locale === "es" ? "Buscar y Abrir" : "Search & Open"}</span>
                <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                  Cmd+K <ArrowRight className="h-3 w-3" />
                </span>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{ui.operations}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-md border p-3">
              <div className="flex items-center gap-2 text-sm font-medium"><MapPinned className="h-4 w-4 text-primary" />{ui.directionSplit}</div>
              <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                <div><p className="text-muted-foreground">{ui.exportBookings}</p><p className="text-xl font-semibold">{dashboard.exportBookings.length}</p></div>
                <div><p className="text-muted-foreground">{ui.importBookings}</p><p className="text-xl font-semibold">{dashboard.importBookings.length}</p></div>
                <div><p className="text-muted-foreground">{ui.exportShipments}</p><p className="text-xl font-semibold">{dashboard.exportShipments.length}</p></div>
                <div><p className="text-muted-foreground">{ui.importShipments}</p><p className="text-xl font-semibold">{dashboard.importShipments.length}</p></div>
              </div>
            </div>
            <div className="rounded-md border p-3">
              <p className="text-sm font-medium">{ui.openQuotedValue}</p>
              <p className="mt-1 text-2xl font-semibold">{formatCurrency(dashboard.openValue)}</p>
              <p className="text-xs text-muted-foreground">{dashboard.activeQuotations.length} {ui.activeQuotationsFeed}</p>
            </div>
            <div className="rounded-md border p-3">
              <p className="text-sm font-medium">{ui.activeParties}</p>
              <p className="mt-1 text-2xl font-semibold">{dashboard.activeParties.length}</p>
              <p className="text-xs text-muted-foreground">{ui.masterData}</p>
            </div>
          </CardContent>
        </Card>

        <div className="xl:col-span-2">
          <PlantillaListaGen<EventTracking>
            items={dashboard.recentEvents}
            columns={recentEventsColumns}
            title={ui.recentEvents}
            getItemId={(e) => e.id}
            pageSize={7}
            onView={(e) => navigate(e.shipment ? `/shipments/${e.shipment}/timeline` : "/event-trackings")}
          />
        </div>
      </div>

      {dashboard.alerts.length > 0 && (
        <PlantillaListaGen<typeof dashboard.alerts[0]>
          items={dashboard.alerts}
          columns={alertsColumns}
          title={ui.alerts}
          description="Actionable alerts and follow-ups"
          getItemId={(a) => `${a.label}-${a.detail}`}
          pageSize={8}
          onView={(a) => navigate(a.to)}
        />
      )}
    </div>
  );
}
