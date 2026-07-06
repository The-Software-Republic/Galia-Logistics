import { useI18n } from "@/i18n";
import { useCatalog } from "@/i18n/hooks";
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
  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
          <Settings className="h-7 w-7 text-primary" /> {ui.title}
        </h1>
        <p className="text-muted-foreground mt-1">{ui.subtitle}</p>
        <p className="text-xs text-muted-foreground mt-1">{ui.settingsNote}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle className="text-base flex items-center gap-2"><Building2 className="h-4 w-4 text-primary" /> {ui.company}</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div><p className="text-xs text-muted-foreground">{ui.companyName}</p><p className="font-medium">Galia (TheSoftwareRepublic)</p></div>
            <div><p className="text-xs text-muted-foreground">{ui.currency}</p><p className="font-medium">EUR (Euro)</p></div>
            <div><p className="text-xs text-muted-foreground">{ui.country}</p><p className="font-medium">{isEs ? "España" : "Spain"}</p></div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base flex items-center gap-2"><DollarSign className="h-4 w-4 text-primary" /> {ui.billing}</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div><p className="text-xs text-muted-foreground">{ui.defaultVat}</p><p className="font-medium">21% (General)</p></div>
            <div><p className="text-xs text-muted-foreground">{ui.invoiceFormat}</p><p className="font-medium font-mono">FAC-YYYY-NNNN</p></div>
            <div><p className="text-xs text-muted-foreground">{ui.dueDays}</p><p className="font-medium">30 {isEs ? "días" : "days"}</p></div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base flex items-center gap-2"><Bell className="h-4 w-4 text-primary" /> {ui.notifications}</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between"><span className="text-sm">{ui.overdueInvoices}</span><Badge variant="success">{ui.active}</Badge></div>
            <div className="flex items-center justify-between"><span className="text-sm">{ui.delayedMilestones}</span><Badge variant="success">{ui.active}</Badge></div>
            <div className="flex items-center justify-between"><span className="text-sm">{ui.expiringAssets}</span><Badge variant="success">{ui.active}</Badge></div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base flex items-center gap-2"><Shield className="h-4 w-4 text-primary" /> {ui.permissions}</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between"><span className="text-sm font-medium">{ui.admin}</span><span className="text-xs text-muted-foreground">{ui.fullAccess}</span></div>
            <div className="flex items-center justify-between"><span className="text-sm font-medium">{ui.commercial}</span><span className="text-xs text-muted-foreground">{ui.clientsAndAccounting}</span></div>
            <div className="flex items-center justify-between"><span className="text-sm font-medium">{ui.support}</span><span className="text-xs text-muted-foreground">{ui.readOnly}</span></div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
