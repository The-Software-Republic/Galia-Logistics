import type { ReactNode } from "react";
import { ArrowRight, BookOpen, Package, Route } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { GenericModal } from "@/components/modals/GenericModal";
import type { Booking } from "@/lib/types";

interface Props {
  booking: Booking | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreateShipment?: (booking: Booking) => void;
}

export default function BookingDetailModal({ booking, open, onOpenChange, onCreateShipment }: Props) {
  return (
    <GenericModal open={open} onOpenChange={onOpenChange} title={booking?.booking_number || "Booking"} maxWidth="sm:max-w-4xl">
      {booking ? (
        <div className="space-y-5">
          <div className="rounded-3xl border border-sky-100 bg-gradient-to-r from-sky-50 via-white to-emerald-50 p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <Badge className="bg-sky-600 text-white">{booking.status}</Badge>
                <h3 className="mt-3 text-2xl font-semibold text-slate-900">{booking.customer_party_name || "Booking"}</h3>
                <p className="text-sm text-slate-500">{booking.route_label || "No route assigned yet"}</p>
              </div>
              <div className="grid min-w-[16rem] gap-2 text-sm">
                <DetailBox label="Mode" value={booking.mode || "-"} />
                <DetailBox label="Direction" value={booking.operation_direction || "-"} />
              </div>
            </div>
          </div>

          <Tabs defaultValue="details" className="space-y-4">
            <TabsList className="bg-sky-50">
              <TabsTrigger value="details">Details</TabsTrigger>
              <TabsTrigger value="ops">Operations</TabsTrigger>
              <TabsTrigger value="workflow">Workflow</TabsTrigger>
            </TabsList>

            <TabsContent value="details" className="grid gap-4 md:grid-cols-2">
              <InfoCard icon={<BookOpen className="h-4 w-4" />} label="Booking" value={booking.booking_number || "-"} />
              <InfoCard icon={<Route className="h-4 w-4" />} label="Route" value={booking.route_label || "-"} />
              <InfoCard icon={<Package className="h-4 w-4" />} label="Transport" value={booking.transport || "-"} />
              <InfoCard icon={<ArrowRight className="h-4 w-4" />} label="Quotation" value={booking.quotation_number || "-"} />
            </TabsContent>

            <TabsContent value="ops" className="rounded-3xl border border-slate-100 bg-white p-5">
              <p className="text-sm text-slate-600">{booking.notes || "No operational notes yet."}</p>
            </TabsContent>

            <TabsContent value="workflow" className="rounded-3xl border border-sky-100 bg-sky-50/70 p-5">
              <p className="text-sm text-slate-600">
                Spin this booking into a shipment and keep the operational chain moving in-place.
              </p>
              <Button className="mt-4 bg-sky-600 text-white hover:bg-sky-700" onClick={() => onCreateShipment?.(booking)}>
                Create Shipment <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </TabsContent>
          </Tabs>
        </div>
      ) : null}
    </GenericModal>
  );
}

function DetailBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-white px-4 py-3 shadow-sm">
      <p className="text-xs uppercase tracking-[0.2em] text-slate-400">{label}</p>
      <p className="mt-1 font-semibold text-slate-800">{value}</p>
    </div>
  );
}

function InfoCard({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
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
