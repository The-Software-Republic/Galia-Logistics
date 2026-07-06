import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState, useEffect } from "react";
import { AlertTriangle, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle, DialogDescription, } from "@/components/ui/dialog";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import api from "@/lib/api";
import { useI18n } from "@/i18n";
export default function ClientWiki({ clientId }) {
    const { locale } = useI18n();
    const isEs = locale === "es";
    const [client, setClient] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [open, setOpen] = useState(false);
    useEffect(() => {
        if (!open)
            return;
        setLoading(true);
        setError(null);
        api
            .get(`/clients/${clientId}/`)
            .then((res) => {
            setClient(res.data);
        })
            .catch(() => {
            setError(isEs ? "No se han podido cargar los datos del cliente." : "Unable to load client data.");
        })
            .finally(() => {
            setLoading(false);
        });
    }, [clientId, open]);
    return (_jsxs(Dialog, { open: open, onOpenChange: setOpen, children: [_jsx(DialogTrigger, { asChild: true, children: _jsxs(Button, { variant: "outline", size: "sm", className: "gap-2", children: [_jsx(BookOpen, { className: "h-4 w-4" }), isEs ? "Ver wiki de cuenta" : "View account wiki"] }) }), _jsxs(DialogContent, { className: "max-h-[80vh] overflow-y-auto sm:max-w-[600px]", children: [_jsxs(DialogHeader, { children: [_jsxs(DialogTitle, { children: [isEs ? "Wiki de cuenta" : "Account wiki", client && ` - ${client.business_name}`] }), _jsx(DialogDescription, { children: isEs ? "Notas y documentación interna del cliente." : "Internal notes and documentation for the client." })] }), loading && (_jsxs("div", { className: "space-y-3 py-4", children: [_jsx("div", { className: "h-4 w-3/4 animate-pulse rounded bg-muted" }), _jsx("div", { className: "h-4 w-1/2 animate-pulse rounded bg-muted" }), _jsx("div", { className: "h-4 w-5/6 animate-pulse rounded bg-muted" })] })), error && (_jsx("div", { className: "rounded-md bg-destructive/10 p-3 text-sm text-destructive", children: error })), client && !loading && (_jsxs("div", { className: "space-y-4", children: [client.is_complex && (_jsxs(Alert, { variant: "destructive", children: [_jsx(AlertTriangle, { className: "h-4 w-4" }), _jsx(AlertTitle, { children: isEs ? "Cliente complejo" : "Complex client" }), _jsx(AlertDescription, { children: isEs
                                            ? "Este cliente está marcado como complejo. Requiere atención especial y seguimiento detallado en todas las operaciones."
                                            : "This client is marked as complex. It requires special attention and detailed follow-up across all operations." })] })), _jsx("div", { className: "rounded-md border p-4", children: client.wiki_notes ? (_jsx("div", { className: "whitespace-pre-wrap text-sm leading-relaxed", children: client.wiki_notes })) : (_jsx("p", { className: "text-sm text-muted-foreground", children: isEs ? "No hay notas de wiki para este cliente." : "No wiki notes for this client." })) })] }))] })] }));
}
