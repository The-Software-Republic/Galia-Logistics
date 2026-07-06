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
import { ArrowLeft, FileText, DollarSign, AlertTriangle, Building2, Calendar, Activity, Trash2, CheckCircle, Receipt, Edit, } from "lucide-react";
import { RoundedDisplay } from "@/components/RoundedDisplay";
const STATUS_BADGE = {
    DRAFT: "secondary",
    ISSUED: "default",
    APPLIED: "success",
};
const STATUS_LABEL = {
    DRAFT: "Borrador",
    ISSUED: "Emitida",
    APPLIED: "Aplicada",
};
const STATUS_ICON = {
    DRAFT: FileText,
    ISSUED: Receipt,
    APPLIED: CheckCircle,
};
export default function CreditNoteDetailPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { success, error } = useToast();
    const [creditNote, setCreditNote] = useState(null);
    const [loading, setLoading] = useState(true);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const fetchCreditNote = useCallback(async () => {
        if (!id)
            return;
        setLoading(true);
        try {
            const res = await api.get(`/credit-notes/${id}/`);
            setCreditNote(res.data);
        }
        catch (err) {
            console.error("Error loading credit note:", err);
        }
        finally {
            setLoading(false);
        }
    }, [id]);
    useEffect(() => {
        fetchCreditNote();
    }, [fetchCreditNote]);
    const handleDelete = async () => {
        if (!creditNote)
            return;
        try {
            await api.delete(`/credit-notes/${creditNote.id}/`);
            success("Nota de crédito eliminada correctamente");
            navigate("/credit-notes");
        }
        catch (err) {
            error(err.message || "Error al eliminar la nota de crédito");
            console.error("Error deleting credit note:", err);
        }
    };
    if (loading) {
        return (_jsxs("div", { className: "space-y-6", children: [_jsxs("div", { className: "flex items-center gap-4", children: [_jsx("div", { className: "h-10 w-10 bg-muted animate-pulse rounded" }), _jsxs("div", { className: "space-y-2", children: [_jsx("div", { className: "h-8 w-64 bg-muted animate-pulse rounded" }), _jsx("div", { className: "h-4 w-40 bg-muted animate-pulse rounded" })] })] }), _jsx("div", { className: "grid grid-cols-1 md:grid-cols-3 gap-4", children: Array.from({ length: 6 }).map((_, i) => (_jsx("div", { className: "h-32 bg-muted animate-pulse rounded-lg" }, i))) })] }));
    }
    if (!creditNote) {
        return (_jsxs("div", { className: "flex flex-col items-center justify-center py-20 space-y-4", children: [_jsx("p", { className: "text-muted-foreground text-lg", children: "Nota de cr\u00E9dito no encontrada" }), _jsxs(Button, { variant: "outline", onClick: () => navigate("/credit-notes"), children: [_jsx(ArrowLeft, { className: "h-4 w-4 mr-2" }), "Back to list\u00E9dito"] })] }));
    }
    const StatusIcon = STATUS_ICON[creditNote.status];
    return (_jsxs("div", { className: "space-y-6", children: [_jsxs("div", { className: "flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6", children: [_jsxs("div", { className: "flex items-start gap-4", children: [_jsx(Button, { variant: "ghost", size: "icon", onClick: () => navigate(-1), children: _jsx(ArrowLeft, { className: "h-5 w-5" }) }), _jsxs("div", { className: "space-y-2", children: [_jsxs("div", { className: "flex items-center gap-3", children: [_jsxs("h1", { className: "text-3xl font-bold tracking-tight", children: ["Nota de Cr\u00E9dito: ", creditNote.credit_note_number] }), _jsxs(Badge, { variant: STATUS_BADGE[creditNote.status], className: "flex items-center gap-1", children: [_jsx(StatusIcon, { className: "h-3 w-3" }), STATUS_LABEL[creditNote.status]] })] }), _jsxs("div", { className: "flex flex-wrap items-center gap-4 text-sm text-muted-foreground", children: [_jsxs("span", { className: "flex items-center gap-1", children: [_jsx(Building2, { className: "h-3.5 w-3.5" }), "Factura: ", creditNote.invoice_number] }), _jsxs("span", { className: "flex items-center gap-1", children: [_jsx(DollarSign, { className: "h-3.5 w-3.5" }), formatCurrency(creditNote.amount)] }), _jsxs("span", { className: "flex items-center gap-1", children: [_jsx(Calendar, { className: "h-3.5 w-3.5" }), formatDate(creditNote.date)] })] })] })] }), _jsx(RoundedDisplay, { value: creditNote.amount, label: "Importe de la nota", colorClass: cn(creditNote.status === "APPLIED" && "border-green-500 bg-green-50", creditNote.status === "ISSUED" && "border-blue-500 bg-blue-50", creditNote.status === "DRAFT" && "border-gray-500 bg-muted/40") })] }), _jsxs(Tabs, { defaultValue: "resumen", className: "space-y-4", children: [_jsxs(TabsList, { children: [_jsx(TabsTrigger, { value: "resumen", children: "Resumen" }), _jsx(TabsTrigger, { value: "detalles", children: "Detalles" }), _jsx(TabsTrigger, { value: "acciones", children: "Acciones" })] }), _jsxs(TabsContent, { value: "resumen", className: "space-y-6", children: [_jsxs("div", { className: "grid grid-cols-2 lg:grid-cols-4 gap-4", children: [_jsx(Card, { className: "hover:shadow-md transition-shadow", children: _jsx(CardContent, { className: "pt-4 pb-4", children: _jsxs("div", { className: "flex items-center gap-3", children: [_jsx("div", { className: "rounded-lg bg-blue-100 dark:bg-blue-900/30 p-2.5", children: _jsx(DollarSign, { className: "h-5 w-5 text-blue-600 dark:text-blue-400" }) }), _jsxs("div", { children: [_jsx("p", { className: "text-xs text-muted-foreground font-medium", children: "Importe" }), _jsx("p", { className: "text-lg font-bold", children: formatCurrency(creditNote.amount) })] })] }) }) }), _jsx(Card, { className: "hover:shadow-md transition-shadow", children: _jsx(CardContent, { className: "pt-4 pb-4", children: _jsxs("div", { className: "flex items-center gap-3", children: [_jsx("div", { className: "rounded-lg bg-amber-100 dark:bg-amber-900/30 p-2.5", children: _jsx(Receipt, { className: "h-5 w-5 text-amber-600 dark:text-amber-400" }) }), _jsxs("div", { children: [_jsx("p", { className: "text-xs text-muted-foreground font-medium", children: "Factura" }), _jsx("p", { className: "text-lg font-bold", children: creditNote.invoice_number })] })] }) }) }), _jsx(Card, { className: "hover:shadow-md transition-shadow", children: _jsx(CardContent, { className: "pt-4 pb-4", children: _jsxs("div", { className: "flex items-center gap-3", children: [_jsx("div", { className: cn("rounded-lg p-2.5", creditNote.status === "APPLIED" && "bg-green-100 dark:bg-green-900/30", creditNote.status === "ISSUED" && "bg-blue-100 dark:bg-blue-900/30", creditNote.status === "DRAFT" && "bg-muted/60 dark:bg-gray-900/30"), children: _jsx(StatusIcon, { className: cn("h-5 w-5", creditNote.status === "APPLIED" && "text-green-600 dark:text-green-400", creditNote.status === "ISSUED" && "text-blue-600 dark:text-blue-400", creditNote.status === "DRAFT" && "text-muted-foreground dark:text-muted-foreground") }) }), _jsxs("div", { children: [_jsx("p", { className: "text-xs text-muted-foreground font-medium", children: "Estado" }), _jsx("p", { className: "text-lg font-bold", children: STATUS_LABEL[creditNote.status] })] })] }) }) }), _jsx(Card, { className: "hover:shadow-md transition-shadow", children: _jsx(CardContent, { className: "pt-4 pb-4", children: _jsxs("div", { className: "flex items-center gap-3", children: [_jsx("div", { className: "rounded-lg bg-purple-100 dark:bg-purple-900/30 p-2.5", children: _jsx(Calendar, { className: "h-5 w-5 text-purple-600 dark:text-purple-400" }) }), _jsxs("div", { children: [_jsx("p", { className: "text-xs text-muted-foreground font-medium", children: "Fecha" }), _jsx("p", { className: "text-lg font-bold", children: formatDate(creditNote.date) })] })] }) }) })] }), _jsxs("div", { className: "grid grid-cols-1 lg:grid-cols-2 gap-6", children: [_jsxs(Card, { children: [_jsx(CardHeader, { children: _jsxs(CardTitle, { className: "flex items-center gap-2", children: [_jsx(Receipt, { className: "h-5 w-5 text-primary" }), "Factura Original"] }) }), _jsxs(CardContent, { className: "space-y-4", children: [_jsx("div", { className: "flex items-start gap-3", children: _jsxs("div", { className: "flex-1", children: [_jsx("p", { className: "text-xs text-muted-foreground", children: "N\u00FAmero de factura" }), _jsx("p", { className: "font-medium font-mono", children: creditNote.invoice_number })] }) }), _jsx("div", { className: "flex items-start gap-3", children: _jsxs("div", { className: "flex-1", children: [_jsx("p", { className: "text-xs text-muted-foreground", children: "N\u00FAmero de nota de cr\u00E9dito" }), _jsx("p", { className: "font-medium font-mono", children: creditNote.credit_note_number })] }) })] })] }), _jsxs(Card, { children: [_jsx(CardHeader, { children: _jsxs(CardTitle, { className: "flex items-center gap-2", children: [_jsx(Calendar, { className: "h-5 w-5 text-primary" }), "Fechas"] }) }), _jsxs(CardContent, { className: "space-y-4", children: [_jsx("div", { className: "flex items-start gap-3", children: _jsxs("div", { className: "flex-1", children: [_jsx("p", { className: "text-xs text-muted-foreground", children: "Fecha de emisi\u00F3n" }), _jsx("p", { className: "font-medium", children: formatDate(creditNote.date) })] }) }), _jsx("div", { className: "flex items-start gap-3", children: _jsxs("div", { className: "flex-1", children: [_jsx("p", { className: "text-xs text-muted-foreground", children: "\u00DAltima actualizaci\u00F3n" }), _jsx("p", { className: "font-medium", children: formatDate(creditNote.updated_at) })] }) })] })] })] }), creditNote.reason && (_jsxs(Card, { children: [_jsx(CardHeader, { children: _jsxs(CardTitle, { className: "flex items-center gap-2", children: [_jsx(FileText, { className: "h-5 w-5 text-primary" }), "Motivo"] }) }), _jsx(CardContent, { children: _jsx("div", { className: "prose prose-sm max-w-none text-muted-foreground whitespace-pre-wrap", children: creditNote.reason }) })] }))] }), _jsx(TabsContent, { value: "detalles", className: "space-y-6", children: _jsxs(Card, { children: [_jsx(CardHeader, { children: _jsxs(CardTitle, { className: "flex items-center gap-2", children: [_jsx(FileText, { className: "h-5 w-5 text-primary" }), "Detalles de la Nota de Cr\u00E9dito"] }) }), _jsxs(CardContent, { className: "space-y-6", children: [_jsxs("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-6", children: [_jsxs("div", { className: "space-y-2", children: [_jsx("p", { className: "text-xs text-muted-foreground", children: "N\u00FAmero de nota de cr\u00E9dito" }), _jsx("p", { className: "font-medium font-mono", children: creditNote.credit_note_number })] }), _jsxs("div", { className: "space-y-2", children: [_jsx("p", { className: "text-xs text-muted-foreground", children: "Estado" }), _jsx(Badge, { variant: STATUS_BADGE[creditNote.status], children: STATUS_LABEL[creditNote.status] })] }), _jsxs("div", { className: "space-y-2", children: [_jsx("p", { className: "text-xs text-muted-foreground", children: "Factura asociada" }), _jsx("p", { className: "font-medium font-mono", children: creditNote.invoice_number })] }), _jsxs("div", { className: "space-y-2", children: [_jsx("p", { className: "text-xs text-muted-foreground", children: "Importe" }), _jsx("p", { className: "font-medium", children: formatCurrency(creditNote.amount) })] }), _jsxs("div", { className: "space-y-2", children: [_jsx("p", { className: "text-xs text-muted-foreground", children: "Fecha de emisi\u00F3n" }), _jsx("p", { className: "font-medium", children: formatDate(creditNote.date) })] }), _jsxs("div", { className: "space-y-2", children: [_jsx("p", { className: "text-xs text-muted-foreground", children: "\u00DAltima actualizaci\u00F3n" }), _jsx("p", { className: "font-medium", children: formatDate(creditNote.updated_at) })] })] }), creditNote.reason && (_jsxs("div", { className: "pt-4 border-t", children: [_jsx("p", { className: "text-xs text-muted-foreground mb-2", children: "Motivo de la nota de cr\u00E9dito" }), _jsx("div", { className: "prose prose-sm max-w-none text-muted-foreground whitespace-pre-wrap bg-muted/50 p-4 rounded-lg", children: creditNote.reason })] }))] })] }) }), _jsx(TabsContent, { value: "acciones", className: "space-y-4", children: _jsxs(Card, { children: [_jsx(CardHeader, { children: _jsxs(CardTitle, { className: "flex items-center gap-2", children: [_jsx(Activity, { className: "h-5 w-5 text-primary" }), "Acciones de la Nota de Cr\u00E9dito"] }) }), _jsxs(CardContent, { className: "space-y-4", children: [creditNote.status === "DRAFT" && (_jsxs("div", { className: "p-4 bg-amber-50 border border-amber-200 rounded-lg", children: [_jsxs("div", { className: "flex items-center gap-2 text-amber-800 mb-2", children: [_jsx(Edit, { className: "h-4 w-4" }), _jsx("span", { className: "font-medium", children: "Borrador" })] }), _jsx("p", { className: "text-sm text-amber-700", children: "Esta nota de cr\u00E9dito est\u00E1 en borrador y puede ser modificada." })] })), _jsx("div", { className: "pt-4 border-t", children: _jsxs(Button, { variant: "destructive", onClick: () => setDeleteOpen(true), className: "w-full justify-start gap-2", children: [_jsx(Trash2, { className: "h-4 w-4" }), "Eliminar nota de cr\u00E9dito"] }) })] })] }) })] }), _jsx(GenericModal, { open: deleteOpen, onOpenChange: setDeleteOpen, title: "Eliminar nota de credito", icon: _jsx(AlertTriangle, { className: "h-5 w-5" }), confirmVariant: "destructive", confirmLabel: "Eliminar", description: _jsxs(_Fragment, { children: ["Esta accion no se puede deshacer. Se eliminara permanentemente la nota de credito", " ", _jsx("strong", { children: creditNote.credit_note_number }), " por ", _jsx("strong", { children: formatCurrency(creditNote.amount) }), "."] }), onConfirm: handleDelete })] }));
}
