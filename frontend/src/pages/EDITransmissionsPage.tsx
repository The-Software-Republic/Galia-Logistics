import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "@/lib/api";
import { PaginaListaGen } from "@/components/PaginaListaGen";
import { GenericModal } from "@/components/modals/GenericModal";
import { useI18n } from "@/i18n";
import { getBadgeClass } from "@/lib/badge-utils";
import type { EDITransmissionLog, PaginatedResponse } from "@/lib/types";
import { Radio } from "lucide-react";

function unwrap<T>(data: PaginatedResponse<T> | T[]): T[] {
  return Array.isArray(data) ? data : data.results;
}

const actionLinkClass = "rounded-md border px-3 py-2 text-sm hover:bg-muted";

export default function EDITransmissionsPage() {
  const { locale } = useI18n();
  const isEs = locale === "es";
  const ui = {
    eyebrow: isEs ? "Documentación" : "Documentation",
    title: isEs ? "Transmisiones EDI" : "EDI transmissions",
    description: isEs
      ? "AMS/ISF autogenerados para embarques marítimos con destino/origen EE.UU. — costes obligatorios no opcionales."
      : "Auto-generated AMS/ISF filings for ocean shipments to/from the US — mandatory, non-optional costs.",
    total: isEs ? "Total" : "Total",
    queued: isEs ? "En cola" : "Queued",
    sent: isEs ? "Enviados" : "Sent",
    tableTitle: isEs ? "Cola de transmisiones" : "Transmission queue",
    tableDescription: isEs ? "AMS/ISF por shipment con acción de envío simulado." : "AMS/ISF per shipment with a simulated transmit action.",
    shipment: "Shipment",
    type: isEs ? "Tipo" : "Type",
    status: isEs ? "Estado" : "Status",
    fee: isEs ? "Coste obligatorio" : "Mandatory fee",
    transmit: isEs ? "Transmitir" : "Transmit",
    detail: isEs ? "Detalle" : "Detail",
    noShipment: isEs ? "Sin shipment" : "No shipment",
  };

  const [rows, setRows] = useState<EDITransmissionLog[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [viewing, setViewing] = useState<EDITransmissionLog | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const params = search.trim() ? { search: search.trim(), page_size: 100 } : { page_size: 100 };
      const res = await api.get<PaginatedResponse<EDITransmissionLog> | EDITransmissionLog[]>("/edi-transmissions/", { params });
      setRows(unwrap(res.data));
    } catch (e: any) {
      setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error loading EDI transmissions");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function transmit(row: EDITransmissionLog) {
    setError(null);
    try {
      await api.post(`/edi-transmissions/${row.id}/transmit/`);
      await load();
    } catch (e: any) {
      setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error transmitting");
    }
  }

  const queuedCount = rows.filter((r) => r.status === "QUEUED").length;
  const sentCount = rows.filter((r) => r.status !== "QUEUED").length;

  return (
    <>
      <PaginaListaGen
        eyebrow={ui.eyebrow}
        title={ui.title}
        icon={<Radio />}
        description={ui.description}
        stats={[
          { label: ui.total, value: rows.length },
          { label: ui.queued, value: queuedCount },
          { label: ui.sent, value: sentCount },
        ]}
        actions={[]}
        searchValue={search}
        onSearchChange={setSearch}
        pageSize={15}
        onPageSizeChange={() => {}}
        onReset={() => setSearch("")}
        tableTitle={ui.tableTitle}
        tableDescription={ui.tableDescription}
        totalCount={rows.length}
        page={1}
        totalPages={1}
        onPrevPage={() => {}}
        onNextPage={() => {}}
        columns={[
          { key: "shipment", label: ui.shipment, sortable: true },
          { key: "transmission_type", label: ui.type, sortable: true },
          { key: "status", label: ui.status, sortable: true },
          { key: "fee_amount", label: ui.fee, sortable: false },
        ]}
        onRowDoubleClick={(index) => { const row = rows[index]; if (row) setViewing(row); }}
        onRowLongPress={() => {}}
      >
        {error ? (
          <tr>
            <td colSpan={5} className="px-4 py-3 text-sm text-destructive">{error}</td>
          </tr>
        ) : null}
        {rows.map((row) => (
          <tr key={row.id} className="border-b last:border-0">
            <td className="px-4 py-4 text-sm text-muted-foreground">{row.shipment_number || ui.noShipment}</td>
            <td className="px-4 py-4">
              <span className="font-medium">{row.transmission_type}</span>
            </td>
            <td className="px-4 py-4 text-sm">
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${getBadgeClass(row.status, "status")}`}>{row.status}</span>
            </td>
            <td className="px-4 py-4 text-sm text-muted-foreground">
              {row.fee_amount ? `${row.fee_amount} ${row.fee_currency}` : "—"}
            </td>
            <td className="px-4 py-4">
              <div className="flex flex-wrap justify-end gap-2">
                {row.shipment ? <Link className={actionLinkClass} to={`/shipments/${row.shipment}`}>Shipment</Link> : null}
                {row.status === "QUEUED" ? (
                  <button className="px-3 py-2 rounded border text-sm" onClick={() => void transmit(row)} disabled={loading}>{ui.transmit}</button>
                ) : null}
                <button className="px-3 py-2 rounded border text-sm" onClick={() => setViewing(row)}>{ui.detail}</button>
              </div>
            </td>
          </tr>
        ))}
      </PaginaListaGen>

      <GenericModal open={!!viewing} onOpenChange={(open) => !open && setViewing(null)} title={ui.detail} maxWidth="sm:max-w-2xl">
        {viewing ? (
          <div className="max-h-[70vh] space-y-4 overflow-y-auto">
            <div className="rounded-lg border bg-card p-4">
              <h2 className="text-lg font-semibold">{viewing.transmission_type} — {viewing.shipment_number || ui.noShipment}</h2>
              <p className="text-sm text-muted-foreground">{ui.status}: {viewing.status}</p>
              {viewing.sent_at ? <p className="text-sm text-muted-foreground">{isEs ? "Enviado" : "Sent"}: {viewing.sent_at}</p> : null}
              {viewing.response ? <p className="text-sm text-muted-foreground mt-2">{viewing.response}</p> : null}
              {viewing.error_message ? <p className="text-sm text-destructive mt-2">{viewing.error_message}</p> : null}
            </div>
          </div>
        ) : null}
      </GenericModal>
    </>
  );
}
