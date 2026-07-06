import { useState, useEffect } from "react";
import { AlertTriangle, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import api from "@/lib/api";
import type { Client } from "@/lib/types";
import { useI18n } from "@/i18n";

interface ClientWikiProps {
  clientId: string;
}

export default function ClientWiki({ clientId }: ClientWikiProps) {
  const { locale } = useI18n();
  const isEs = locale === "es";
  const [client, setClient] = useState<Client | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;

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

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <BookOpen className="h-4 w-4" />
          {isEs ? "Ver wiki de cuenta" : "View account wiki"}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[80vh] overflow-y-auto sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>
            {isEs ? "Wiki de cuenta" : "Account wiki"}
            {client && ` - ${client.business_name}`}
          </DialogTitle>
          <DialogDescription>
            {isEs ? "Notas y documentación interna del cliente." : "Internal notes and documentation for the client."}
          </DialogDescription>
        </DialogHeader>

        {loading && (
          <div className="space-y-3 py-4">
            <div className="h-4 w-3/4 animate-pulse rounded bg-muted" />
            <div className="h-4 w-1/2 animate-pulse rounded bg-muted" />
            <div className="h-4 w-5/6 animate-pulse rounded bg-muted" />
          </div>
        )}

        {error && (
          <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
            {error}
          </div>
        )}

        {client && !loading && (
          <div className="space-y-4">
            {client.is_complex && (
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle>{isEs ? "Cliente complejo" : "Complex client"}</AlertTitle>
                <AlertDescription>
                  {isEs
                    ? "Este cliente está marcado como complejo. Requiere atención especial y seguimiento detallado en todas las operaciones."
                    : "This client is marked as complex. It requires special attention and detailed follow-up across all operations."}
                </AlertDescription>
              </Alert>
            )}

            <div className="rounded-md border p-4">
              {client.wiki_notes ? (
                <div className="whitespace-pre-wrap text-sm leading-relaxed">
                  {client.wiki_notes}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  {isEs ? "No hay notas de wiki para este cliente." : "No wiki notes for this client."}
                </p>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
