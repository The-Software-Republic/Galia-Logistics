import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Link, useLocation } from "react-router-dom";
import { ChevronRight, Home } from "lucide-react";
// ─── Route label mapping ────────────────────────────────────────────────────────
const ROUTE_LABELS = {
    "": "Dashboard",
    clientes: "Clientes",
    oportunidades: "Oportunidades",
    presupuestos: "Presupuestos",
    facturas: "Invoices",
    "credit-notes": "Notas de Crédito",
    pagos: "Pagos",
    "financial-summary": "Resumen Financiero",
    "cost-centers": "Centros de Costes",
    gastos: "Gastos",
    proyectos: "Projects",
    horas: "Horas",
    contratos: "Contracts",
    activos: "Activos",
    operaciones: "Centro Operaciones",
    personal: "Personal",
    calendario: "Calendario",
    ausencias: "Ausencias",
    proyecciones: "Projections",
    rentabilidad: "Rentabilidad",
    "sales-team": "Team de Ventas",
    perfil: "Mi Perfil",
    configuracion: "Settings",
    usuarios: "User Management",
};
function isUUID(str) {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str);
}
export default function Breadcrumb() {
    const location = useLocation();
    const segments = location.pathname.split("/").filter(Boolean);
    const labels = {
        "": "Dashboard",
        clientes: "Clients",
        oportunidades: "Opportunities",
        presupuestos: "Quotes",
        facturas: "Invoices",
        "credit-notes": "Credit notes",
        pagos: "Payments",
        "financial-summary": "Financial summary",
        "cost-centers": "Cost centers",
        gastos: "Expenses",
        proyectos: "Projects",
        horas: "Hours",
        contratos: "Contracts",
        activos: "Assets",
        operaciones: "Operations center",
        personal: "Staff",
        calendario: "Calendar",
        ausencias: "Absences",
        proyecciones: "Projections",
        rentabilidad: "Profitability",
        "sales-team": "Sales team",
        perfil: "My profile",
        configuracion: "Settings",
        usuarios: "User management",
    };
    // Don't show breadcrumb on dashboard (root)
    if (segments.length === 0)
        return null;
    const crumbs = [
        { label: labels[""], path: "/", isLast: false },
    ];
    let currentPath = "";
    segments.forEach((segment, idx) => {
        currentPath += `/${segment}`;
        const isLast = idx === segments.length - 1;
        const label = isUUID(segment) ? "Detail" : (labels[segment] ?? segment);
        crumbs.push({ label, path: currentPath, isLast });
    });
    return (_jsx("nav", { className: "flex items-center gap-1 text-sm mb-4", "aria-label": "Breadcrumb", children: crumbs.map((crumb, idx) => (_jsxs("div", { className: "flex items-center gap-1", children: [idx > 0 && _jsx(ChevronRight, { className: "h-3.5 w-3.5 text-muted-foreground/50" }), crumb.isLast ? (_jsx("span", { className: "font-medium text-foreground", children: crumb.label })) : (_jsxs(Link, { to: crumb.path, className: "text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1", children: [idx === 0 && _jsx(Home, { className: "h-3.5 w-3.5" }), crumb.label] }))] }, crumb.path))) }));
}
