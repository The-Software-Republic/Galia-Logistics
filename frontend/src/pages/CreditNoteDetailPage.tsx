import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "@/lib/api";
import { useToast } from "@/components/ui/toast";
import type { CreditNote, Invoice, PaginatedResponse } from "@/lib/types";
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
  Receipt, Edit,
} from "lucide-react";
import { RoundedDisplay } from "@/components/RoundedDisplay";

const STATUS_BADGE: Record<CreditNote["status"], "secondary" | "default" | "success"> = {
  DRAFT: "secondary",
  ISSUED: "default",
  APPLIED: "success",
};

const STATUS_LABEL: Record<CreditNote["status"], string> = {
  DRAFT: "Borrador",
  ISSUED: "Emitida",
  APPLIED: "Aplicada",
};

const STATUS_ICON: Record<CreditNote["status"], typeof FileText> = {
  DRAFT: FileText,
  ISSUED: Receipt,
  APPLIED: CheckCircle,
};

export default function CreditNoteDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { success, error } = useToast();

  const [creditNote, setCreditNote] = useState<CreditNote | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const fetchCreditNote = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const res = await api.get<CreditNote>(`/credit-notes/${id}/`);
      setCreditNote(res.data);
    } catch (err) {
      console.error("Error loading credit note:", err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchCreditNote();
  }, [fetchCreditNote]);

  const handleDelete = async () => {
    if (!creditNote) return;
    try {
      await api.delete(`/credit-notes/${creditNote.id}/`);
      success("Nota de crédito eliminada correctamente");
      navigate("/credit-notes");
    } catch (err: any) {
      error(err.message || "Error al eliminar la nota de crédito");
      console.error("Error deleting credit note:", err);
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

  if (!creditNote) {
    return (
      <div className="flex flex-col items-center justify-center py-20 space-y-4">
        <p className="text-muted-foreground text-lg">Nota de crédito no encontrada</p>
        <Button variant="outline" onClick={() => navigate("/credit-notes")}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to listédito
        </Button>
      </div>
    );
  }

  const StatusIcon = STATUS_ICON[creditNote.status];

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
                Nota de Crédito: {creditNote.credit_note_number}
              </h1>
              <Badge variant={STATUS_BADGE[creditNote.status]} className="flex items-center gap-1">
                <StatusIcon className="h-3 w-3" />
                {STATUS_LABEL[creditNote.status]}
              </Badge>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
              <span className="flex items-center gap-1">
                <Building2 className="h-3.5 w-3.5" />
                Factura: {creditNote.invoice_number}
              </span>
              <span className="flex items-center gap-1">
                <DollarSign className="h-3.5 w-3.5" />
                {formatCurrency(creditNote.amount)}
              </span>
              <span className="flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                {formatDate(creditNote.date)}
              </span>
            </div>
          </div>
        </div>

        <RoundedDisplay
          value={creditNote.amount}
          label="Importe de la nota"
          colorClass={cn(
            creditNote.status === "APPLIED" && "border-green-500 bg-green-50",
            creditNote.status === "ISSUED" && "border-blue-500 bg-blue-50",
            creditNote.status === "DRAFT" && "border-gray-500 bg-muted/40",
          )}
        />
      </div>

      {/* TABS */}
      <Tabs defaultValue="resumen" className="space-y-4">
        <TabsList>
          <TabsTrigger value="resumen">Resumen</TabsTrigger>
          <TabsTrigger value="detalles">Detalles</TabsTrigger>
          <TabsTrigger value="acciones">Acciones</TabsTrigger>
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
                    <p className="text-xs text-muted-foreground font-medium">Importe</p>
                    <p className="text-lg font-bold">{formatCurrency(creditNote.amount)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="hover:shadow-md transition-shadow">
              <CardContent className="pt-4 pb-4">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-amber-100 dark:bg-amber-900/30 p-2.5">
                    <Receipt className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground font-medium">Factura</p>
                    <p className="text-lg font-bold">{creditNote.invoice_number}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="hover:shadow-md transition-shadow">
              <CardContent className="pt-4 pb-4">
                <div className="flex items-center gap-3">
                  <div className={cn(
                    "rounded-lg p-2.5",
                    creditNote.status === "APPLIED" && "bg-green-100 dark:bg-green-900/30",
                    creditNote.status === "ISSUED" && "bg-blue-100 dark:bg-blue-900/30",
                    creditNote.status === "DRAFT" && "bg-muted/60 dark:bg-gray-900/30",
                  )}>
                    <StatusIcon className={cn(
                      "h-5 w-5",
                      creditNote.status === "APPLIED" && "text-green-600 dark:text-green-400",
                      creditNote.status === "ISSUED" && "text-blue-600 dark:text-blue-400",
                      creditNote.status === "DRAFT" && "text-muted-foreground dark:text-muted-foreground",
                    )} />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground font-medium">Estado</p>
                    <p className="text-lg font-bold">{STATUS_LABEL[creditNote.status]}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="hover:shadow-md transition-shadow">
              <CardContent className="pt-4 pb-4">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-purple-100 dark:bg-purple-900/30 p-2.5">
                    <Calendar className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground font-medium">Fecha</p>
                    <p className="text-lg font-bold">{formatDate(creditNote.date)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Details Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Invoice Info */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Receipt className="h-5 w-5 text-primary" />
                  Factura Original
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="flex-1">
                    <p className="text-xs text-muted-foreground">Número de factura</p>
                    <p className="font-medium font-mono">{creditNote.invoice_number}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="flex-1">
                    <p className="text-xs text-muted-foreground">Número de nota de crédito</p>
                    <p className="font-medium font-mono">{creditNote.credit_note_number}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Dates Info */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-primary" />
                  Fechas
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="flex-1">
                    <p className="text-xs text-muted-foreground">Fecha de emisión</p>
                    <p className="font-medium">{formatDate(creditNote.date)}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="flex-1">
                    <p className="text-xs text-muted-foreground">Última actualización</p>
                    <p className="font-medium">{formatDate(creditNote.updated_at)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Reason */}
          {creditNote.reason && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5 text-primary" />
                  Motivo
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="prose prose-sm max-w-none text-muted-foreground whitespace-pre-wrap">
                  {creditNote.reason}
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
                Detalles de la Nota de Crédito
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground">Número de nota de crédito</p>
                  <p className="font-medium font-mono">{creditNote.credit_note_number}</p>
                </div>
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground">Estado</p>
                  <Badge variant={STATUS_BADGE[creditNote.status]}>{STATUS_LABEL[creditNote.status]}</Badge>
                </div>
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground">Factura asociada</p>
                  <p className="font-medium font-mono">{creditNote.invoice_number}</p>
                </div>
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground">Importe</p>
                  <p className="font-medium">{formatCurrency(creditNote.amount)}</p>
                </div>
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground">Fecha de emisión</p>
                  <p className="font-medium">{formatDate(creditNote.date)}</p>
                </div>
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground">Última actualización</p>
                  <p className="font-medium">{formatDate(creditNote.updated_at)}</p>
                </div>
              </div>

              {creditNote.reason && (
                <div className="pt-4 border-t">
                  <p className="text-xs text-muted-foreground mb-2">Motivo de la nota de crédito</p>
                  <div className="prose prose-sm max-w-none text-muted-foreground whitespace-pre-wrap bg-muted/50 p-4 rounded-lg">
                    {creditNote.reason}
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
                Acciones de la Nota de Crédito
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {creditNote.status === "DRAFT" && (
                <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
                  <div className="flex items-center gap-2 text-amber-800 mb-2">
                    <Edit className="h-4 w-4" />
                    <span className="font-medium">Borrador</span>
                  </div>
                  <p className="text-sm text-amber-700">Esta nota de crédito está en borrador y puede ser modificada.</p>
                </div>
              )}
              <div className="pt-4 border-t">
                <Button variant="destructive" onClick={() => setDeleteOpen(true)} className="w-full justify-start gap-2">
                  <Trash2 className="h-4 w-4" />
                  Eliminar nota de crédito
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Delete onfirmation Dialog */}
      <GenericModal
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Eliminar nota de credito"
        icon={<AlertTriangle className="h-5 w-5" />}
        confirmVariant="destructive"
        confirmLabel="Eliminar"
        description={<>Esta accion no se puede deshacer. Se eliminara permanentemente la nota de credito{" "}<strong>{creditNote.credit_note_number}</strong> por <strong>{formatCurrency(creditNote.amount)}</strong>.</>}
        onConfirm={handleDelete}
      />
    </div>
  );
}