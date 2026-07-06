import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "@/lib/api";
import { useToast } from "@/components/ui/toast";
import type { Contract, Client, Opportunity, PaginatedResponse } from "@/lib/types";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Tabs, TabsList, TabsTrigger, TabsContent,
} from "@/components/ui/tabs";
import { GenericModal } from "@/components/modals/GenericModal";
import {
  ArrowLeft, FileText, DollarSign, AlertTriangle, Clock,
  Building2, Calendar, Activity, Trash2, CheckCircle, XCircle,
  RefreshCw, AlertCircle, Shield, Star,
} from "lucide-react";
import { RoundedDisplay } from "@/components/RoundedDisplay";
import { useI18n } from "@/i18n";

const STATUS_BADGE: Record<Contract["status"], "secondary" | "default" | "success" | "danger" | "destructive"> = {
  DRAFT: "secondary",
  ACTIVE: "success",
  EXPIRED: "danger",
  CANCELLED: "destructive",
  RENEWED: "default",
};

const STATUS_ICON: Record<Contract["status"], typeof FileText> = {
  DRAFT: FileText,
  ACTIVE: CheckCircle,
  EXPIRED: AlertCircle,
  CANCELLED: XCircle,
  RENEWED: RefreshCw,
};

export default function ContractDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { success, error } = useToast();
  const { locale } = useI18n();
  const isEs = locale === "es";
  const STATUS_LABEL: Record<Contract["status"], string> = {
    DRAFT: isEs ? "Borrador" : "Draft",
    ACTIVE: isEs ? "Activo" : "Active",
    EXPIRED: isEs ? "Expirado" : "Expired",
    CANCELLED: isEs ? "Cancelado" : "Cancelled",
    RENEWED: isEs ? "Renovado" : "Renewed",
  };
  const ui = {
    contract: isEs ? "Contrato" : "Contract",
    notFound: isEs ? "Contrato no encontrado" : "Contract not found",
    back: isEs ? "Volver a contratos" : "Back to contracts",
    loading: isEs ? "Cargando contrato..." : "Fetching contract...",
    expiredNotice: isEs ? "Contrato expirado: expiró el" : "Contract expired: expired on",
    expiringSoon: isEs ? "Contrato por expirar en" : "Contract expiring in",
    value: isEs ? "Valor del contrato" : "Contract value",
    summary: isEs ? "Resumen" : "Summary",
    details: isEs ? "Detalles" : "Details",
    actions: isEs ? "Acciones" : "Actions",
    valueLabel: isEs ? "Valor" : "Value",
    duration: isEs ? "Duración" : "Duration",
    days: isEs ? "días" : "days",
    remainingDays: isEs ? "Días restantes" : "Remaining days",
    renewal: isEs ? "Renovación" : "Renewal",
    automatic: isEs ? "Automática" : "Automatic",
    manual: isEs ? "Manual" : "Manual",
    client: isEs ? "Cliente" : "Client",
    clientName: isEs ? "Nombre del cliente" : "Client name",
    contractNumber: isEs ? "Número de contrato" : "Contract number",
    dates: isEs ? "Fechas" : "Dates",
    startDate: isEs ? "Fecha de inicio" : "Start date",
    endDate: isEs ? "Fecha de fin" : "End date",
    updatedAt: isEs ? "Última actualización" : "Last updated",
    conditions: isEs ? "Condiciones" : "Conditions",
    conditionsTitle: isEs ? "Condiciones del contrato" : "Contract conditions",
    detailsTitle: isEs ? "Detalles del contrato" : "Contract details",
    autoRenew: isEs ? "Renovación automática" : "Auto renew",
    yes: isEs ? "Sí" : "Yes",
    no: isEs ? "No" : "No",
    title: isEs ? "Título" : "Title",
    status: isEs ? "Estado" : "Status",
    cancel: isEs ? "Cancelar" : "Cancel",
    forText: isEs ? "por" : "for",
    expired: isEs ? "Contrato expirado" : "Contract expired",
    expiring: isEs ? "Por expirar" : "Expiring soon",
    expiredHelp: isEs ? "Este contrato ha expirado y requiere atención." : "This contract has expired and requires attention.",
    expiringHelp: isEs ? "Este contrato expira en" : "This contract expires in",
    renew: isEs ? "Renovar contrato" : "Renew contract",
    delete: isEs ? "Eliminar contrato" : "Delete contract",
    confirmDelete: isEs ? "Eliminar" : "Delete",
    deleteTitle: isEs ? "Eliminar contrato" : "Delete contract",
    deleteDesc: isEs ? "Esta acción no se puede deshacer. Se eliminará permanentemente el contrato" : "This action cannot be undone. The contract will be permanently deleted",
    renewTitle: isEs ? "Renovar contrato" : "Renew contract",
    renewDesc: isEs ? 'Se creará un nuevo contrato con las mismas condiciones y se marcará el actual como "Renovado".' : 'A new contract will be created with the same conditions and the current one will be marked as "Renewed".',
    renewConfirm: isEs ? "Confirmar renovación" : "Confirm renewal",
    renewing: isEs ? "Renovando..." : "Renewing...",
    newStart: isEs ? "Nuevo inicio" : "New start",
    sameDuration: isEs ? "Misma duración" : "Same duration",
  };

  const [contract, setContract] = useState<Contract | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [renewOpen, setRenewOpen] = useState(false);
  const [renewing, setRenewing] = useState(false);

  const fetchContract = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const res = await api.get<Contract>(`/contracts/${id}/`);
      setContract(res.data);
    } catch (err) {
      console.error("Error loading contract:", err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchContract();
  }, [fetchContract]);

  const handleDelete = async () => {
    if (!contract) return;
    try {
      await api.delete(`/contracts/${contract.id}/`);
      success(isEs ? "Contrato eliminado correctamente" : "Contract deleted successfully");
      navigate("/contracts");
    } catch (err: any) {
      error(err.message || (isEs ? "Error al eliminar el contrato" : "Error deleting contract"));
      console.error("Error deleting contract:", err);
    }
  };

  const handleRenew = async () => {
    if (!contract) return;
    setRenewing(true);
    try {
      // Calculate new dates: start = old end + 1 day, same duration
      const oldStart = new Date(contract.start_date);
      const oldEnd = new Date(contract.end_date);
      const durationMs = oldEnd.getTime() - oldStart.getTime();
      const newStart = new Date(oldEnd.getTime() + 86400000); // +1 day
      const newEnd = new Date(newStart.getTime() + durationMs);

      // Mark current contract as RENEWED
      await api.patch(`/contracts/${contract.id}/`, { status: "RENEWED" });

      // Create new contract
      const res = await api.post("/contracts/", {
        client: contract.client,
        contract_number: `${contract.contract_number}-R`,
        title: contract.title,
        start_date: newStart.toISOString().split("T")[0],
        end_date: newEnd.toISOString().split("T")[0],
        value: contract.value,
        auto_renew: contract.auto_renew,
        conditions: contract.conditions,
        status: "ACTIVE",
      });
      setRenewOpen(false);
      success(isEs ? "Contrato renovado correctamente" : "Contract renewed successfully");
      navigate(`/contracts/${res.data.id}`);
    } catch (err: any) {
      error(err.message || (isEs ? "Error al renovar el contrato" : "Error renewing contract"));
      console.error("Error renewing contract:", err);
    } finally {
      setRenewing(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <div className="h-10 w-10 bg-muted animate-pulse rounded" />
          <div className="space-y-2">
            <div className="h-8 w-64 bg-muted animate-pulse rounded" />
            <div className="h-4 w-40 bg-muted animate-pulse rounded" />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-32 bg-muted animate-pulse rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  if (!contract) {
    return (
      <div className="flex flex-col items-center justify-center py-20 space-y-4">
        <p className="text-muted-foreground text-lg">{ui.notFound}</p>
        <Button variant="outline" onClick={() => navigate("/contracts")}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          {ui.back}
        </Button>
      </div>
    );
  }

  const StatusIcon = STATUS_ICON[contract.status];
  const isExpired = contract.status === "EXPIRED" || (contract.status === "ACTIVE" && new Date(contract.end_date) < new Date());
  const daysUntilExpiry = Math.ceil((new Date(contract.end_date).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  const contractDuration = Math.ceil((new Date(contract.end_date).getTime() - new Date(contract.start_date).getTime()) / (1000 * 60 * 60 * 24));

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
        <div className="flex items-start gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-bold tracking-tight">
                {ui.contract}: {contract.title}
              </h1>
              <Badge
                variant={STATUS_BADGE[contract.status]}
                className="flex items-center gap-1"
              >
                <StatusIcon className="h-3 w-3" />
                {STATUS_LABEL[contract.status]}
              </Badge>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
              <span className="flex items-center gap-1">
                <Building2 className="h-3.5 w-3.5" />
                {contract.client_name}
              </span>
              <span className="flex items-center gap-1">
                <FileText className="h-3.5 w-3.5" />
                {contract.contract_number}
              </span>
              <span className="flex items-center gap-1">
                <DollarSign className="h-3.5 w-3.5" />
                {formatCurrency(contract.value)}
              </span>
              <span className="flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                {formatDate(contract.start_date)} -{" "}
                {formatDate(contract.end_date)}
              </span>
            </div>
            {isExpired && contract.status === "ACTIVE" && (
              <div className="mt-2 p-3 bg-red-50 border border-red-200 rounded-lg">
                <div className="flex items-center gap-2 text-red-800">
                  <AlertTriangle className="h-4 w-4" />
                  <span className="font-medium">
                    {ui.expiredNotice} {formatDate(contract.end_date)}
                  </span>
                </div>
              </div>
            )}
            {!isExpired &&
              contract.status === "ACTIVE" &&
              daysUntilExpiry <= 30 &&
              daysUntilExpiry > 0 && (
                <div className="mt-2 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                  <div className="flex items-center gap-2 text-amber-800">
                    <AlertTriangle className="h-4 w-4" />
                    <span className="font-medium">
                      {ui.expiringSoon} {daysUntilExpiry} {ui.days}
                    </span>
                  </div>
                </div>
              )}
          </div>
        </div>

        <RoundedDisplay
          value={contract.value}
          label={ui.value}
          colorClass={cn(
            contract.status === "ACTIVE" && "border-green-500 bg-green-50",
            isExpired && "border-red-500 bg-red-50",
            contract.status === "DRAFT" && "border-gray-500 bg-muted/40",
            contract.status === "CANCELLED" && "border-gray-500 bg-muted/40",
            contract.status === "RENEWED" && "border-blue-500 bg-blue-50",
          )}
        />
      </div>

      {/* TABS */}
      <Tabs defaultValue="resumen" className="space-y-4">
        <TabsList>
          <TabsTrigger value="resumen">{ui.summary}</TabsTrigger>
          <TabsTrigger value="detalles">{ui.details}</TabsTrigger>
          <TabsTrigger value="acciones">{ui.actions}</TabsTrigger>
        </TabsList>

        {/* TAB: Resumen */}
        <TabsContent value="resumen" className="space-y-6">
          {/* KPI Row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="hover:shadow-md transition-shadow">
              <CardContent className="pt-4 pb-4">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-blue-100 dark:bg-blue-900/30 p-2.5">
                    <DollarSign className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground font-medium">
                      {ui.valueLabel}
                    </p>
                    <p className="text-lg font-bold">
                      {formatCurrency(contract.value)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="hover:shadow-md transition-shadow">
              <CardContent className="pt-4 pb-4">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-amber-100 dark:bg-amber-900/30 p-2.5">
                    <Clock className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground font-medium">
                      {ui.duration}
                    </p>
                    <p className="text-lg font-bold">{contractDuration} {ui.days}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="hover:shadow-md transition-shadow">
              <CardContent className="pt-4 pb-4">
                <div className="flex items-center gap-3">
                  <div
                    className={cn(
                      "rounded-lg p-2.5",
                      contract.status === "ACTIVE" &&
                        !isExpired &&
                        "bg-green-100 dark:bg-green-900/30",
                      (isExpired || contract.status !== "ACTIVE") &&
                        "bg-red-100 dark:bg-red-900/30",
                    )}
                  >
                    <Shield
                      className={cn(
                        "h-5 w-5",
                        contract.status === "ACTIVE" &&
                          !isExpired &&
                          "text-green-600 dark:text-green-400",
                        (isExpired || contract.status !== "ACTIVE") &&
                          "text-red-600 dark:text-red-400",
                      )}
                    />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground font-medium">
                      {ui.remainingDays}
                    </p>
                    <p className="text-lg font-bold">
                      {isExpired || contract.status !== "ACTIVE"
                        ? "—"
                        : daysUntilExpiry}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="hover:shadow-md transition-shadow">
              <CardContent className="pt-4 pb-4">
                <div className="flex items-center gap-3">
                  <div
                    className={cn(
                      "rounded-lg p-2.5",
                      contract.auto_renew
                        ? "bg-purple-100 dark:bg-purple-900/30"
                        : "bg-muted/60 dark:bg-gray-900/30",
                    )}
                  >
                    <RefreshCw
                      className={cn(
                        "h-5 w-5",
                        contract.auto_renew
                          ? "text-purple-600 dark:text-purple-400"
                          : "text-muted-foreground dark:text-muted-foreground",
                      )}
                    />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground font-medium">
                      {ui.renewal}
                    </p>
                    <p className="text-lg font-bold">
                      {contract.auto_renew ? ui.automatic : ui.manual}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Details Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Client Info */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Building2 className="h-5 w-5 text-primary" />
                  {ui.client}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="flex-1">
                    <p className="text-xs text-muted-foreground">
                      {ui.clientName}
                    </p>
                    <p className="font-medium">{contract.client_name}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="flex-1">
                    <p className="text-xs text-muted-foreground">
                      {ui.contractNumber}
                    </p>
                    <p className="font-medium font-mono">
                      {contract.contract_number}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Dates Info */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-primary" />
                  {ui.dates}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="flex-1">
                    <p className="text-xs text-muted-foreground">
                      {ui.startDate}
                    </p>
                    <p className="font-medium">
                      {formatDate(contract.start_date)}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="flex-1">
                    <p className="text-xs text-muted-foreground">
                      {ui.endDate}
                    </p>
                    <p
                      className={cn("font-medium", isExpired && "text-red-600")}
                    >
                      {formatDate(contract.end_date)}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="flex-1">
                    <p className="text-xs text-muted-foreground">
                      {ui.updatedAt}
                    </p>
                    <p className="font-medium">
                      {formatDate(contract.updated_at)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Conditions */}
          {contract.conditions && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5 text-primary" />
                  {ui.conditions}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="prose prose-sm max-w-none text-muted-foreground whitespace-pre-wrap">
                  {contract.conditions}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* TAB: Detalles */}
        <TabsContent value="detalles" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-primary" />
                  {ui.detailsTitle}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground">{ui.title}</p>
                  <p className="font-medium">{contract.title}</p>
                </div>
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground">
                    {ui.contractNumber}
                  </p>
                  <p className="font-medium font-mono">
                    {contract.contract_number}
                  </p>
                </div>
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground">{ui.client}</p>
                  <p className="font-medium">{contract.client_name}</p>
                </div>
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground">{ui.status}</p>
                  <Badge variant={STATUS_BADGE[contract.status]}>
                    {STATUS_LABEL[contract.status]}
                  </Badge>
                </div>
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground">{ui.valueLabel}</p>
                  <p className="font-medium">
                    {formatCurrency(contract.value)}
                  </p>
                </div>
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground">
                    {ui.autoRenew}
                  </p>
                  <p className="font-medium">
                    {contract.auto_renew ? ui.yes : ui.no}
                  </p>
                </div>
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground">
                    {ui.startDate}
                  </p>
                  <p className="font-medium">
                    {formatDate(contract.start_date)}
                  </p>
                </div>
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground">{ui.endDate}</p>
                  <p className={cn("font-medium", isExpired && "text-red-600")}>
                    {formatDate(contract.end_date)}
                  </p>
                </div>
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground">{ui.duration}</p>
                  <p className="font-medium">{contractDuration} {ui.days}</p>
                </div>
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground">
                    {ui.updatedAt}
                  </p>
                  <p className="font-medium">
                    {formatDate(contract.updated_at)}
                  </p>
                </div>
              </div>

              {contract.conditions && (
                <div className="pt-4 border-t">
                  <p className="text-xs text-muted-foreground mb-2">
                  {ui.conditionsTitle}
                  </p>
                  <div className="prose prose-sm max-w-none text-muted-foreground whitespace-pre-wrap bg-muted/50 p-4 rounded-lg">
                    {contract.conditions}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB: Acciones */}
        <TabsContent value="acciones" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5 text-primary" />
                {ui.actions}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {contract.status === "ACTIVE" && isExpired && (
                <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                  <div className="flex items-center gap-2 text-red-800 mb-2">
                    <AlertTriangle className="h-4 w-4" />
                    <span className="font-medium">{ui.expired}</span>
                  </div>
                  <p className="text-sm text-red-700">
                    {ui.expiredHelp}
                  </p>
                </div>
              )}
              {contract.status === "ACTIVE" &&
                !isExpired &&
                daysUntilExpiry <= 30 && (
                  <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
                    <div className="flex items-center gap-2 text-amber-800 mb-2">
                      <AlertTriangle className="h-4 w-4" />
                    <span className="font-medium">{ui.expiring}</span>
                    </div>
                    <p className="text-sm text-amber-700">
                      {ui.expiringHelp} {daysUntilExpiry} {ui.days}.
                    </p>
                  </div>
                )}

              {(contract.status === "ACTIVE" ||
                contract.status === "EXPIRED") && (
                <Button
                  onClick={() => setRenewOpen(true)}
                  className="w-full justify-start gap-2 bg-emerald-600 hover:bg-emerald-700 text-primary-foreground"
                >
                  <RefreshCw className="h-4 w-4" />
                  {ui.renew}
                </Button>
              )}

              <div className="pt-4 border-t">
                <Button
                  variant="destructive"
                  onClick={() => setDeleteOpen(true)}
                  className="w-full justify-start gap-2"
                >
                  <Trash2 className="h-4 w-4" />
                  {ui.delete}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Delete*/}
      <GenericModal
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={ui.deleteTitle}
        icon={<AlertTriangle className="h-5 w-5" />}
        confirmVariant="destructive"
        confirmLabel={ui.confirmDelete}
        description={<>{ui.deleteDesc} <strong>{contract.title}</strong> {ui.forText} <strong>{formatCurrency(contract.value)}</strong>.</>}
        onConfirm={handleDelete}
      />
      {/* Renew Contract Dialog */}
      <GenericModal
        open={renewOpen}
        onOpenChange={setRenewOpen}
        title={ui.renewTitle}
        icon={<RefreshCw className="h-5 w-5 text-emerald-600" />}
        description={ui.renewDesc}
      >
        <div className="space-y-3 py-2">
          <div className="rounded-lg bg-muted/50 p-4 space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">{ui.client}</span><span className="font-medium">{contract.client_name}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">{ui.title}</span><span className="font-medium">{contract.title}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">{ui.valueLabel}</span><span className="font-medium">{formatCurrency(contract.value)}</span></div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">{ui.newStart}</span>
              <span className="font-medium">{formatDate(new Date(new Date(contract.end_date).getTime() + 86400000).toISOString())}</span>
            </div>
            <div className="flex justify-between"><span className="text-muted-foreground">{ui.sameDuration}</span><span className="font-medium">{contractDuration} {ui.days}</span></div>
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={() => setRenewOpen(false)} disabled={renewing}>{ui.cancel}</Button>
          <Button onClick={handleRenew} disabled={renewing} className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-primary-foreground">
            <RefreshCw className="h-4 w-4" />
            {renewing ? ui.renewing : ui.renewConfirm}
          </Button>
        </div>
      </GenericModal>
    </div>
  );
}
