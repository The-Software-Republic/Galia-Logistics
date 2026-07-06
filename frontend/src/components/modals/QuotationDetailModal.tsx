import type { ReactNode } from "react";
import { Anchor, ArrowRight, FileText, Layers3, Route } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { GenericModal } from "@/components/modals/GenericModal";
import type { Quotation } from "@/lib/types";

interface Props {
  quotation: Quotation | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreateBooking?: (quotation: Quotation) => void;
}

export default function QuotationDetailModal({
  quotation,
  open,
  onOpenChange,
  onCreateBooking,
}: Props) {
  return (
    <GenericModal open={open} onOpenChange={onOpenChange} title={quotation?.quotation_number || "Quotation"} maxWidth="sm:max-w-4xl">
      {quotation ? (
        <div className="space-y-5">
          <div className="rounded-3xl border border-emerald-100 bg-gradient-to-r from-emerald-50 via-white to-emerald-50 p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Badge className="bg-emerald-500 text-white">{quotation.status}</Badge>
                  {quotation.validation_status ? <Badge variant="outline">{quotation.validation_status}</Badge> : null}
                </div>
                <h3 className="text-2xl font-semibold text-slate-900">{quotation.client_name || quotation.customer_party_name || "Quotation"}</h3>
                <p className="text-sm text-slate-500">{quotation.route_label || "No route assigned yet"}</p>
              </div>
              <div className="grid min-w-[16rem] gap-2 text-sm">
                <div className="rounded-2xl bg-white px-4 py-3 shadow-sm">
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Mode</p>
                  <p className="mt-1 font-semibold text-slate-800">{quotation.mode || "-"}</p>
                </div>
                <div className="rounded-2xl bg-white px-4 py-3 shadow-sm">
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Direction</p>
                  <p className="mt-1 font-semibold text-slate-800">{quotation.operation_direction || "-"}</p>
                </div>
              </div>
            </div>
          </div>

          <Tabs defaultValue="details" className="space-y-4">
            <TabsList className="bg-emerald-50">
              <TabsTrigger value="details">Details</TabsTrigger>
              <TabsTrigger value="pricing">Pricing</TabsTrigger>
              <TabsTrigger value="workflow">Workflow</TabsTrigger>
            </TabsList>

            <TabsContent value="details" className="grid gap-4 md:grid-cols-2">
              <DetailCard icon={<FileText className="h-4 w-4" />} label="Quotation" value={quotation.quotation_number || "-"} />
              <DetailCard icon={<Route className="h-4 w-4" />} label="Route" value={quotation.route_label || "-"} />
              <DetailCard icon={<Layers3 className="h-4 w-4" />} label="Transport" value={quotation.transport || "-"} />
              <DetailCard icon={<Anchor className="h-4 w-4" />} label="Service scope" value={quotation.service_scope || "-"} />
            </TabsContent>

            <TabsContent value="pricing" className="grid gap-4 md:grid-cols-3">
              <DetailStat label="Currency" value={quotation.currency_code || "-"} />
              <DetailStat label="Transport" value={quotation.transport || "-"} />
              <DetailStat label="Status" value={quotation.status || "-"} />
            </TabsContent>

            <TabsContent value="workflow" className="space-y-4">
              <div className="rounded-3xl border border-emerald-100 bg-white p-5">
                <p className="text-sm text-slate-600">
                  Promote this quotation into an operational booking without leaving the current screen.
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <Button
                    className="bg-emerald-600 text-white hover:bg-emerald-700"
                    onClick={() => onCreateBooking?.(quotation)}
                  >
                    Create Booking <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      ) : null}
    </GenericModal>
  );
}

function DetailCard({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-3xl border border-slate-100 bg-white p-4 shadow-sm">
      <div className="flex items-center gap-2 text-slate-400">
        {icon}
        <p className="text-xs uppercase tracking-[0.22em]">{label}</p>
      </div>
      <p className="mt-3 text-sm font-semibold text-slate-800">{value}</p>
    </div>
  );
}

function DetailStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-3xl border border-emerald-100 bg-emerald-50/70 p-4">
      <p className="text-xs uppercase tracking-[0.22em] text-emerald-600">{label}</p>
      <p className="mt-2 text-lg font-semibold text-slate-900">{value}</p>
    </div>
  );
}
