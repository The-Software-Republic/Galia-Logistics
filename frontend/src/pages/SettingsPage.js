import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useI18n } from "@/i18n";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Settings, Building2, DollarSign, Bell, Shield } from "lucide-react";
export default function SettingsPage() {
    const { locale } = useI18n();
    const ui = {
        title: isEs ? "Configuración del sistema" : "System settings",
        subtitle: isEs ? "Parámetros generales de la plataforma" : "General platform parameters",
        company: isEs ? "Empresa" : "Company",
        billing: isEs ? "Facturación" : "Billing",
        notifications: isEs ? "Notificaciones" : "Notifications",
        permissions: isEs ? "Roles y permisos" : "Roles and permissions",
        companyName: isEs ? "Nombre de empresa" : "Company name",
        currency: isEs ? "Moneda" : "Currency",
        country: isEs ? "País" : "Country",
        defaultVat: isEs ? "IVA por defecto" : "Default VAT",
        invoiceFormat: isEs ? "Formato número factura" : "Invoice number format",
        dueDays: isEs ? "Días vencimiento por defecto" : "Default due days",
        overdueInvoices: isEs ? "Facturas vencidas" : "Overdue invoices",
        delayedMilestones: isEs ? "Hitos retrasados" : "Delayed milestones",
        expiringAssets: isEs ? "Activos por expirar" : "Assets expiring soon",
        active: isEs ? "Activo" : "Active",
        admin: isEs ? "Administrador" : "Admin",
        commercial: isEs ? "Comercial" : "Commercial",
        support: isEs ? "Soporte" : "Support",
        fullAccess: isEs ? "Acceso completo" : "Full access",
        clientsAndAccounting: isEs ? "Clientes, oportunidades, facturas" : "Clients, opportunities, invoices",
        readOnly: isEs ? "Solo lectura" : "Read only",
        settingsNote: isEs ? "Los valores son de solo lectura en esta vista." : "Values are read-only in this view.",
    };
    return (_jsxs("div", { className: "space-y-6 max-w-3xl mx-auto", children: [_jsxs("div", { children: [_jsxs("h1", { className: "text-3xl font-bold tracking-tight flex items-center gap-2", children: [_jsx(Settings, { className: "h-7 w-7 text-primary" }), " ", ui.title] }), _jsx("p", { className: "text-muted-foreground mt-1", children: ui.subtitle }), _jsx("p", { className: "text-xs text-muted-foreground mt-1", children: ui.settingsNote })] }), _jsxs("div", { className: "grid grid-cols-1 lg:grid-cols-2 gap-6", children: [_jsxs(Card, { children: [_jsx(CardHeader, { children: _jsxs(CardTitle, { className: "text-base flex items-center gap-2", children: [_jsx(Building2, { className: "h-4 w-4 text-primary" }), " ", ui.company] }) }), _jsxs(CardContent, { className: "space-y-3", children: [_jsxs("div", { children: [_jsx("p", { className: "text-xs text-muted-foreground", children: ui.companyName }), _jsx("p", { className: "font-medium", children: "Galia (TheSoftwareRepublic)" })] }), _jsxs("div", { children: [_jsx("p", { className: "text-xs text-muted-foreground", children: ui.currency }), _jsx("p", { className: "font-medium", children: "EUR (Euro)" })] }), _jsxs("div", { children: [_jsx("p", { className: "text-xs text-muted-foreground", children: ui.country }), _jsx("p", { className: "font-medium", children: isEs ? "España" : "Spain" })] })] })] }), _jsxs(Card, { children: [_jsx(CardHeader, { children: _jsxs(CardTitle, { className: "text-base flex items-center gap-2", children: [_jsx(DollarSign, { className: "h-4 w-4 text-primary" }), " ", ui.billing] }) }), _jsxs(CardContent, { className: "space-y-3", children: [_jsxs("div", { children: [_jsx("p", { className: "text-xs text-muted-foreground", children: ui.defaultVat }), _jsx("p", { className: "font-medium", children: "21% (General)" })] }), _jsxs("div", { children: [_jsx("p", { className: "text-xs text-muted-foreground", children: ui.invoiceFormat }), _jsx("p", { className: "font-medium font-mono", children: "FAC-YYYY-NNNN" })] }), _jsxs("div", { children: [_jsx("p", { className: "text-xs text-muted-foreground", children: ui.dueDays }), _jsxs("p", { className: "font-medium", children: ["30 ", isEs ? "días" : "days"] })] })] })] }), _jsxs(Card, { children: [_jsx(CardHeader, { children: _jsxs(CardTitle, { className: "text-base flex items-center gap-2", children: [_jsx(Bell, { className: "h-4 w-4 text-primary" }), " ", ui.notifications] }) }), _jsxs(CardContent, { className: "space-y-3", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsx("span", { className: "text-sm", children: ui.overdueInvoices }), _jsx(Badge, { variant: "success", children: ui.active })] }), _jsxs("div", { className: "flex items-center justify-between", children: [_jsx("span", { className: "text-sm", children: ui.delayedMilestones }), _jsx(Badge, { variant: "success", children: ui.active })] }), _jsxs("div", { className: "flex items-center justify-between", children: [_jsx("span", { className: "text-sm", children: ui.expiringAssets }), _jsx(Badge, { variant: "success", children: ui.active })] })] })] }), _jsxs(Card, { children: [_jsx(CardHeader, { children: _jsxs(CardTitle, { className: "text-base flex items-center gap-2", children: [_jsx(Shield, { className: "h-4 w-4 text-primary" }), " ", ui.permissions] }) }), _jsxs(CardContent, { className: "space-y-3", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsx("span", { className: "text-sm font-medium", children: ui.admin }), _jsx("span", { className: "text-xs text-muted-foreground", children: ui.fullAccess })] }), _jsxs("div", { className: "flex items-center justify-between", children: [_jsx("span", { className: "text-sm font-medium", children: ui.commercial }), _jsx("span", { className: "text-xs text-muted-foreground", children: ui.clientsAndAccounting })] }), _jsxs("div", { className: "flex items-center justify-between", children: [_jsx("span", { className: "text-sm font-medium", children: ui.support }), _jsx("span", { className: "text-xs text-muted-foreground", children: ui.readOnly })] })] })] })] })] }));
}
