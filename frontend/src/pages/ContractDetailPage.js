import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "@/lib/api";
import { useToast } from "@/components/ui/toast";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent, } from "@/components/ui/tabs";
import { GenericModal } from "@/components/modals/GenericModal";
import { ArrowLeft, FileText, DollarSign, AlertTriangle, Clock, Building2, Calendar, Activity, Trash2, CheckCircle, XCircle, RefreshCw, AlertCircle, Shield, } from "lucide-react";
import { RoundedDisplay } from "@/components/RoundedDisplay";
import { useI18n } from "@/i18n";
const STATUS_BADGE = {
    DRAFT: "secondary",
    ACTIVE: "success",
    EXPIRED: "danger",
    CANCELLED: "destructive",
    RENEWED: "default",
};
const STATUS_ICON = {
    DRAFT: FileText,
    ACTIVE: CheckCircle,
    EXPIRED: AlertCircle,
    CANCELLED: XCircle,
    RENEWED: RefreshCw,
};
export default function ContractDetailPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { success, error } = useToast();
    const { locale } = useI18n();
    const isEs = locale === "es";
    const STATUS_LABEL = {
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
    const [contract, setContract] = useState(null);
    const [loading, setLoading] = useState(true);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [renewOpen, setRenewOpen] = useState(false);
    const [renewing, setRenewing] = useState(false);
    const fetchContract = useCallback(async () => {
        if (!id)
            return;
        setLoading(true);
        try {
            const res = await api.get(`/contracts/${id}/`);
            setContract(res.data);
        }
        catch (err) {
            console.error("Error loading contract:", err);
        }
        finally {
            setLoading(false);
        }
    }, [id]);
    useEffect(() => {
        fetchContract();
    }, [fetchContract]);
    const handleDelete = async () => {
        if (!contract)
            return;
        try {
            await api.delete(`/contracts/${contract.id}/`);
            success(isEs ? "Contrato eliminado correctamente" : "Contract deleted successfully");
            navigate("/contracts");
        }
        catch (err) {
            error(err.message || (isEs ? "Error al eliminar el contrato" : "Error deleting contract"));
            console.error("Error deleting contract:", err);
        }
    };
    const handleRenew = async () => {
        if (!contract)
            return;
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
        }
        catch (err) {
            error(err.message || (isEs ? "Error al renovar el contrato" : "Error renewing contract"));
            console.error("Error renewing contract:", err);
        }
        finally {
            setRenewing(false);
        }
    };
    if (loading) {
        return (_jsxs("div", { className: "space-y-6", children: [_jsxs("div", { className: "flex items-center gap-4", children: [_jsx("div", { className: "h-10 w-10 bg-muted animate-pulse rounded" }), _jsxs("div", { className: "space-y-2", children: [_jsx("div", { className: "h-8 w-64 bg-muted animate-pulse rounded" }), _jsx("div", { className: "h-4 w-40 bg-muted animate-pulse rounded" })] })] }), _jsx("div", { className: "grid grid-cols-1 md:grid-cols-3 gap-4", children: Array.from({ length: 6 }).map((_, i) => (_jsx("div", { className: "h-32 bg-muted animate-pulse rounded-lg" }, i))) })] }));
    }
    if (!contract) {
        return (_jsxs("div", { className: "flex flex-col items-center justify-center py-20 space-y-4", children: [_jsx("p", { className: "text-muted-foreground text-lg", children: ui.notFound }), _jsxs(Button, { variant: "outline", onClick: () => navigate("/contracts"), children: [_jsx(ArrowLeft, { className: "h-4 w-4 mr-2" }), ui.back] })] }));
    }
    const StatusIcon = STATUS_ICON[contract.status];
    const isExpired = contract.status === "EXPIRED" || (contract.status === "ACTIVE" && new Date(contract.end_date) < new Date());
    const daysUntilExpiry = Math.ceil((new Date(contract.end_date).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    const contractDuration = Math.ceil((new Date(contract.end_date).getTime() - new Date(contract.start_date).getTime()) / (1000 * 60 * 60 * 24));
    return (_jsxs("div", { className: "space-y-6", children: [_jsxs("div", { className: "flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6", children: [_jsxs("div", { className: "flex items-start gap-4", children: [_jsx(Button, { variant: "ghost", size: "icon", onClick: () => navigate(-1), children: _jsx(ArrowLeft, { className: "h-5 w-5" }) }), _jsxs("div", { className: "space-y-2", children: [_jsxs("div", { className: "flex items-center gap-3", children: [_jsxs("h1", { className: "text-3xl font-bold tracking-tight", children: [ui.contract, ": ", contract.title] }), _jsxs(Badge, { variant: STATUS_BADGE[contract.status], className: "flex items-center gap-1", children: [_jsx(StatusIcon, { className: "h-3 w-3" }), STATUS_LABEL[contract.status]] })] }), _jsxs("div", { className: "flex flex-wrap items-center gap-4 text-sm text-muted-foreground", children: [_jsxs("span", { className: "flex items-center gap-1", children: [_jsx(Building2, { className: "h-3.5 w-3.5" }), contract.client_name] }), _jsxs("span", { className: "flex items-center gap-1", children: [_jsx(FileText, { className: "h-3.5 w-3.5" }), contract.contract_number] }), _jsxs("span", { className: "flex items-center gap-1", children: [_jsx(DollarSign, { className: "h-3.5 w-3.5" }), formatCurrency(contract.value)] }), _jsxs("span", { className: "flex items-center gap-1", children: [_jsx(Calendar, { className: "h-3.5 w-3.5" }), formatDate(contract.start_date), " -", " ", formatDate(contract.end_date)] })] }), isExpired && contract.status === "ACTIVE" && (_jsx("div", { className: "mt-2 p-3 bg-red-50 border border-red-200 rounded-lg", children: _jsxs("div", { className: "flex items-center gap-2 text-red-800", children: [_jsx(AlertTriangle, { className: "h-4 w-4" }), _jsxs("span", { className: "font-medium", children: [ui.expiredNotice, " ", formatDate(contract.end_date)] })] }) })), !isExpired &&
                                        contract.status === "ACTIVE" &&
                                        daysUntilExpiry <= 30 &&
                                        daysUntilExpiry > 0 && (_jsx("div", { className: "mt-2 p-3 bg-amber-50 border border-amber-200 rounded-lg", children: _jsxs("div", { className: "flex items-center gap-2 text-amber-800", children: [_jsx(AlertTriangle, { className: "h-4 w-4" }), _jsxs("span", { className: "font-medium", children: [ui.expiringSoon, " ", daysUntilExpiry, " ", ui.days] })] }) }))] })] }), _jsx(RoundedDisplay, { value: contract.value, label: ui.value, colorClass: cn(contract.status === "ACTIVE" && "border-green-500 bg-green-50", isExpired && "border-red-500 bg-red-50", contract.status === "DRAFT" && "border-gray-500 bg-muted/40", contract.status === "CANCELLED" && "border-gray-500 bg-muted/40", contract.status === "RENEWED" && "border-blue-500 bg-blue-50") })] }), _jsxs(Tabs, { defaultValue: "resumen", className: "space-y-4", children: [_jsxs(TabsList, { children: [_jsx(TabsTrigger, { value: "resumen", children: ui.summary }), _jsx(TabsTrigger, { value: "detalles", children: ui.details }), _jsx(TabsTrigger, { value: "acciones", children: ui.actions })] }), _jsxs(TabsContent, { value: "resumen", className: "space-y-6", children: [_jsxs("div", { className: "grid grid-cols-2 lg:grid-cols-4 gap-4", children: [_jsx(Card, { className: "hover:shadow-md transition-shadow", children: _jsx(CardContent, { className: "pt-4 pb-4", children: _jsxs("div", { className: "flex items-center gap-3", children: [_jsx("div", { className: "rounded-lg bg-blue-100 dark:bg-blue-900/30 p-2.5", children: _jsx(DollarSign, { className: "h-5 w-5 text-blue-600 dark:text-blue-400" }) }), _jsxs("div", { children: [_jsx("p", { className: "text-xs text-muted-foreground font-medium", children: ui.valueLabel }), _jsx("p", { className: "text-lg font-bold", children: formatCurrency(contract.value) })] })] }) }) }), _jsx(Card, { className: "hover:shadow-md transition-shadow", children: _jsx(CardContent, { className: "pt-4 pb-4", children: _jsxs("div", { className: "flex items-center gap-3", children: [_jsx("div", { className: "rounded-lg bg-amber-100 dark:bg-amber-900/30 p-2.5", children: _jsx(Clock, { className: "h-5 w-5 text-amber-600 dark:text-amber-400" }) }), _jsxs("div", { children: [_jsx("p", { className: "text-xs text-muted-foreground font-medium", children: ui.duration }), _jsxs("p", { className: "text-lg font-bold", children: [contractDuration, " ", ui.days] })] })] }) }) }), _jsx(Card, { className: "hover:shadow-md transition-shadow", children: _jsx(CardContent, { className: "pt-4 pb-4", children: _jsxs("div", { className: "flex items-center gap-3", children: [_jsx("div", { className: cn("rounded-lg p-2.5", contract.status === "ACTIVE" &&
                                                            !isExpired &&
                                                            "bg-green-100 dark:bg-green-900/30", (isExpired || contract.status !== "ACTIVE") &&
                                                            "bg-red-100 dark:bg-red-900/30"), children: _jsx(Shield, { className: cn("h-5 w-5", contract.status === "ACTIVE" &&
                                                                !isExpired &&
                                                                "text-green-600 dark:text-green-400", (isExpired || contract.status !== "ACTIVE") &&
                                                                "text-red-600 dark:text-red-400") }) }), _jsxs("div", { children: [_jsx("p", { className: "text-xs text-muted-foreground font-medium", children: ui.remainingDays }), _jsx("p", { className: "text-lg font-bold", children: isExpired || contract.status !== "ACTIVE"
                                                                    ? "—"
                                                                    : daysUntilExpiry })] })] }) }) }), _jsx(Card, { className: "hover:shadow-md transition-shadow", children: _jsx(CardContent, { className: "pt-4 pb-4", children: _jsxs("div", { className: "flex items-center gap-3", children: [_jsx("div", { className: cn("rounded-lg p-2.5", contract.auto_renew
                                                            ? "bg-purple-100 dark:bg-purple-900/30"
                                                            : "bg-muted/60 dark:bg-gray-900/30"), children: _jsx(RefreshCw, { className: cn("h-5 w-5", contract.auto_renew
                                                                ? "text-purple-600 dark:text-purple-400"
                                                                : "text-muted-foreground dark:text-muted-foreground") }) }), _jsxs("div", { children: [_jsx("p", { className: "text-xs text-muted-foreground font-medium", children: ui.renewal }), _jsx("p", { className: "text-lg font-bold", children: contract.auto_renew ? ui.automatic : ui.manual })] })] }) }) })] }), _jsxs("div", { className: "grid grid-cols-1 lg:grid-cols-2 gap-6", children: [_jsxs(Card, { children: [_jsx(CardHeader, { children: _jsxs(CardTitle, { className: "flex items-center gap-2", children: [_jsx(Building2, { className: "h-5 w-5 text-primary" }), ui.client] }) }), _jsxs(CardContent, { className: "space-y-4", children: [_jsx("div", { className: "flex items-start gap-3", children: _jsxs("div", { className: "flex-1", children: [_jsx("p", { className: "text-xs text-muted-foreground", children: ui.clientName }), _jsx("p", { className: "font-medium", children: contract.client_name })] }) }), _jsx("div", { className: "flex items-start gap-3", children: _jsxs("div", { className: "flex-1", children: [_jsx("p", { className: "text-xs text-muted-foreground", children: ui.contractNumber }), _jsx("p", { className: "font-medium font-mono", children: contract.contract_number })] }) })] })] }), _jsxs(Card, { children: [_jsx(CardHeader, { children: _jsxs(CardTitle, { className: "flex items-center gap-2", children: [_jsx(Calendar, { className: "h-5 w-5 text-primary" }), ui.dates] }) }), _jsxs(CardContent, { className: "space-y-4", children: [_jsx("div", { className: "flex items-start gap-3", children: _jsxs("div", { className: "flex-1", children: [_jsx("p", { className: "text-xs text-muted-foreground", children: ui.startDate }), _jsx("p", { className: "font-medium", children: formatDate(contract.start_date) })] }) }), _jsx("div", { className: "flex items-start gap-3", children: _jsxs("div", { className: "flex-1", children: [_jsx("p", { className: "text-xs text-muted-foreground", children: ui.endDate }), _jsx("p", { className: cn("font-medium", isExpired && "text-red-600"), children: formatDate(contract.end_date) })] }) }), _jsx("div", { className: "flex items-start gap-3", children: _jsxs("div", { className: "flex-1", children: [_jsx("p", { className: "text-xs text-muted-foreground", children: ui.updatedAt }), _jsx("p", { className: "font-medium", children: formatDate(contract.updated_at) })] }) })] })] })] }), contract.conditions && (_jsxs(Card, { children: [_jsx(CardHeader, { children: _jsxs(CardTitle, { className: "flex items-center gap-2", children: [_jsx(FileText, { className: "h-5 w-5 text-primary" }), ui.conditions] }) }), _jsx(CardContent, { children: _jsx("div", { className: "prose prose-sm max-w-none text-muted-foreground whitespace-pre-wrap", children: contract.conditions }) })] }))] }), _jsx(TabsContent, { value: "detalles", className: "space-y-6", children: _jsxs(Card, { children: [_jsx(CardHeader, { children: _jsxs(CardTitle, { className: "flex items-center gap-2", children: [_jsx(FileText, { className: "h-5 w-5 text-primary" }), ui.detailsTitle] }) }), _jsxs(CardContent, { className: "space-y-6", children: [_jsxs("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-6", children: [_jsxs("div", { className: "space-y-2", children: [_jsx("p", { className: "text-xs text-muted-foreground", children: ui.title }), _jsx("p", { className: "font-medium", children: contract.title })] }), _jsxs("div", { className: "space-y-2", children: [_jsx("p", { className: "text-xs text-muted-foreground", children: ui.contractNumber }), _jsx("p", { className: "font-medium font-mono", children: contract.contract_number })] }), _jsxs("div", { className: "space-y-2", children: [_jsx("p", { className: "text-xs text-muted-foreground", children: ui.client }), _jsx("p", { className: "font-medium", children: contract.client_name })] }), _jsxs("div", { className: "space-y-2", children: [_jsx("p", { className: "text-xs text-muted-foreground", children: ui.status }), _jsx(Badge, { variant: STATUS_BADGE[contract.status], children: STATUS_LABEL[contract.status] })] }), _jsxs("div", { className: "space-y-2", children: [_jsx("p", { className: "text-xs text-muted-foreground", children: ui.valueLabel }), _jsx("p", { className: "font-medium", children: formatCurrency(contract.value) })] }), _jsxs("div", { className: "space-y-2", children: [_jsx("p", { className: "text-xs text-muted-foreground", children: ui.autoRenew }), _jsx("p", { className: "font-medium", children: contract.auto_renew ? ui.yes : ui.no })] }), _jsxs("div", { className: "space-y-2", children: [_jsx("p", { className: "text-xs text-muted-foreground", children: ui.startDate }), _jsx("p", { className: "font-medium", children: formatDate(contract.start_date) })] }), _jsxs("div", { className: "space-y-2", children: [_jsx("p", { className: "text-xs text-muted-foreground", children: ui.endDate }), _jsx("p", { className: cn("font-medium", isExpired && "text-red-600"), children: formatDate(contract.end_date) })] }), _jsxs("div", { className: "space-y-2", children: [_jsx("p", { className: "text-xs text-muted-foreground", children: ui.duration }), _jsxs("p", { className: "font-medium", children: [contractDuration, " ", ui.days] })] }), _jsxs("div", { className: "space-y-2", children: [_jsx("p", { className: "text-xs text-muted-foreground", children: ui.updatedAt }), _jsx("p", { className: "font-medium", children: formatDate(contract.updated_at) })] })] }), contract.conditions && (_jsxs("div", { className: "pt-4 border-t", children: [_jsx("p", { className: "text-xs text-muted-foreground mb-2", children: ui.conditionsTitle }), _jsx("div", { className: "prose prose-sm max-w-none text-muted-foreground whitespace-pre-wrap bg-muted/50 p-4 rounded-lg", children: contract.conditions })] }))] })] }) }), _jsx(TabsContent, { value: "acciones", className: "space-y-4", children: _jsxs(Card, { children: [_jsx(CardHeader, { children: _jsxs(CardTitle, { className: "flex items-center gap-2", children: [_jsx(Activity, { className: "h-5 w-5 text-primary" }), ui.actions] }) }), _jsxs(CardContent, { className: "space-y-4", children: [contract.status === "ACTIVE" && isExpired && (_jsxs("div", { className: "p-4 bg-red-50 border border-red-200 rounded-lg", children: [_jsxs("div", { className: "flex items-center gap-2 text-red-800 mb-2", children: [_jsx(AlertTriangle, { className: "h-4 w-4" }), _jsx("span", { className: "font-medium", children: ui.expired })] }), _jsx("p", { className: "text-sm text-red-700", children: ui.expiredHelp })] })), contract.status === "ACTIVE" &&
                                            !isExpired &&
                                            daysUntilExpiry <= 30 && (_jsxs("div", { className: "p-4 bg-amber-50 border border-amber-200 rounded-lg", children: [_jsxs("div", { className: "flex items-center gap-2 text-amber-800 mb-2", children: [_jsx(AlertTriangle, { className: "h-4 w-4" }), _jsx("span", { className: "font-medium", children: ui.expiring })] }), _jsxs("p", { className: "text-sm text-amber-700", children: [ui.expiringHelp, " ", daysUntilExpiry, " ", ui.days, "."] })] })), (contract.status === "ACTIVE" ||
                                            contract.status === "EXPIRED") && (_jsxs(Button, { onClick: () => setRenewOpen(true), className: "w-full justify-start gap-2 bg-emerald-600 hover:bg-emerald-700 text-primary-foreground", children: [_jsx(RefreshCw, { className: "h-4 w-4" }), ui.renew] })), _jsx("div", { className: "pt-4 border-t", children: _jsxs(Button, { variant: "destructive", onClick: () => setDeleteOpen(true), className: "w-full justify-start gap-2", children: [_jsx(Trash2, { className: "h-4 w-4" }), ui.delete] }) })] })] }) })] }), _jsx(GenericModal, { open: deleteOpen, onOpenChange: setDeleteOpen, title: ui.deleteTitle, icon: _jsx(AlertTriangle, { className: "h-5 w-5" }), confirmVariant: "destructive", confirmLabel: ui.confirmDelete, description: _jsxs(_Fragment, { children: [ui.deleteDesc, " ", _jsx("strong", { children: contract.title }), " ", ui.forText, " ", _jsx("strong", { children: formatCurrency(contract.value) }), "."] }), onConfirm: handleDelete }), _jsxs(GenericModal, { open: renewOpen, onOpenChange: setRenewOpen, title: ui.renewTitle, icon: _jsx(RefreshCw, { className: "h-5 w-5 text-emerald-600" }), description: ui.renewDesc, children: [_jsx("div", { className: "space-y-3 py-2", children: _jsxs("div", { className: "rounded-lg bg-muted/50 p-4 space-y-2 text-sm", children: [_jsxs("div", { className: "flex justify-between", children: [_jsx("span", { className: "text-muted-foreground", children: ui.client }), _jsx("span", { className: "font-medium", children: contract.client_name })] }), _jsxs("div", { className: "flex justify-between", children: [_jsx("span", { className: "text-muted-foreground", children: ui.title }), _jsx("span", { className: "font-medium", children: contract.title })] }), _jsxs("div", { className: "flex justify-between", children: [_jsx("span", { className: "text-muted-foreground", children: ui.valueLabel }), _jsx("span", { className: "font-medium", children: formatCurrency(contract.value) })] }), _jsxs("div", { className: "flex justify-between", children: [_jsx("span", { className: "text-muted-foreground", children: ui.newStart }), _jsx("span", { className: "font-medium", children: formatDate(new Date(new Date(contract.end_date).getTime() + 86400000).toISOString()) })] }), _jsxs("div", { className: "flex justify-between", children: [_jsx("span", { className: "text-muted-foreground", children: ui.sameDuration }), _jsxs("span", { className: "font-medium", children: [contractDuration, " ", ui.days] })] })] }) }), _jsxs("div", { className: "flex justify-end gap-2 pt-2", children: [_jsx(Button, { variant: "outline", onClick: () => setRenewOpen(false), disabled: renewing, children: ui.cancel }), _jsxs(Button, { onClick: handleRenew, disabled: renewing, className: "gap-2 bg-emerald-600 hover:bg-emerald-700 text-primary-foreground", children: [_jsx(RefreshCw, { className: "h-4 w-4" }), renewing ? ui.renewing : ui.renewConfirm] })] })] })] }));
}
