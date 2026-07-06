import type { ReactNode } from "react";
import { Clock3, Package, Route, ShipWheel } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { GenericModal } from "@/components/modals/GenericModal";
import type { Shipment } from "@/lib/types";

interface Props {
  shipment: Shipment | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function ShipmentDetailModal({ shipment, open, onOpenChange }: Props) {
  return (
    <GenericModal open={open} onOpenChange={onOpenChange} title={shipment?.shipment_number || "Shipment"} maxWidth="sm:max-w-4xl">
      {shipment ? (
        <div className="space-y-5">
          <div className="rounded-3xl border border-amber-100 bg-gradient-to-r from-amber-50 via-white to-emerald-50 p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <Badge className="bg-amber-500 text-white">{shipment.status}</Badge>
                <h3 className="mt-3 text-2xl font-semibold text-slate-900">{shipment.customer_party_name || "Shipment"}</h3>
                <p className="text-sm text-slate-500">{shipment.route_label || "No route assigned yet"}</p>
              </div>
              <div className="grid min-w-[16rem] gap-2 text-sm">
                <StatBlock label="Mode" value={shipment.mode || "-"} />
                <StatBlock label="Direction" value={shipment.operation_direction || "-"} />
              </div>
            </div>
          </div>

          <Tabs defaultValue="details" className="space-y-4">
            <TabsList className="bg-amber-50">
              <TabsTrigger value="details">Details</TabsTrigger>
              <TabsTrigger value="voyage">Voyage</TabsTrigger>
              <TabsTrigger value="timeline">Timeline</TabsTrigger>
            </TabsList>

            <TabsContent value="details" className="grid gap-4 md:grid-cols-2">
              <CardItem icon={<Package className="h-4 w-4" />} label="Shipment" value={shipment.shipment_number || "-"} />
              <CardItem icon={<Route className="h-4 w-4" />} label="Route" value={shipment.route_label || "-"} />
              <CardItem icon={<ShipWheel className="h-4 w-4" />} label="Transport" value={shipment.transport || "-"} />
              <CardItem icon={<Clock3 className="h-4 w-4" />} label="ETA" value={shipment.eta || "-"} />
            </TabsContent>

            <TabsContent value="voyage" className="grid gap-4 md:grid-cols-2">
              <StatBlock label="Vessel" value={shipment.vessel || "-"} />
              <StatBlock label="Voyage" value={shipment.voyage || "-"} />
              <StatBlock label="ETD" value={shipment.etd || "-"} />
              <StatBlock label="ETA" value={shipment.eta || "-"} />
            </TabsContent>

            <TabsContent value="timeline" className="rounded-3xl border border-slate-100 bg-white p-5">
              <p className="text-sm text-slate-600">
                Timeline stays inside the modal so operators can validate the shipment without losing context.
              </p>
            </TabsContent>
          </Tabs>
        </div>
      ) : null}
    </GenericModal>
  );
}

function StatBlock({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-white px-4 py-3 shadow-sm">
      <p className="text-xs uppercase tracking-[0.2em] text-slate-400">{label}</p>
      <p className="mt-1 font-semibold text-slate-800">{value}</p>
    </div>
  );
}

function CardItem({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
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
