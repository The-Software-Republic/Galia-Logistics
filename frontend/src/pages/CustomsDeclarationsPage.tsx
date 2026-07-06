import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "@/lib/api";
import { PaginaListaGen } from "@/components/PaginaListaGen";
import { GenericModal } from "@/components/modals/GenericModal";
import { useI18n } from "@/i18n";
import { getBadgeClass } from "@/lib/badge-utils";
import type { CustomsDeclaration, PaginatedResponse } from "@/lib/types";
import { Stamp } from "lucide-react";

function unwrap<T>(data: PaginatedResponse<T> | T[]): T[] {
  return Array.isArray(data) ? data : data.results;
}

const actionLinkClass = "rounded-md border px-3 py-2 text-sm hover:bg-muted";

export default function CustomsDeclarationsPage() {
  const { locale } = useI18n();
  const isEs = locale === "es";
  const ui = {
    eyebrow: isEs ? "Aduanas" : "Customs",
    title: isEs ? "Declaraciones aduaneras" : "Customs declarations",
    description: isEs
      ? "Declaraciones con líneas por HS code y resultado de canal (GREEN/RED) simulado por riesgo."
      : "Declarations with HS-code lines and a simulated risk-based GREEN/RED lane result.",
    total: isEs ? "Total" : "Total",
    submitted: isEs ? "Enviadas" : "Submitted",
    redLane: isEs ? "Canal rojo" : "Red lane",
    tableTitle: isEs ? "Directorio de declaraciones" : "Declaration directory",
    tableDescription: isEs ? "Declaraciones con acciones rápidas." : "Declarations with quick actions.",
    number: isEs ? "N.º declaración" : "Declaration #",
    shipment: "Shipment",
    status: isEs ? "Estado" : "Status",
    lane: isEs ? "Canal" : "Lane",
    submit: isEs ? "Enviar" : "Submit",
    detail: isEs ? "Detalle" : "Detail",
    noShipment: isEs ? "Sin shipment" : "No shipment",
    lines: isEs ? "Líneas" : "Lines",
    forcedByDenylist: isEs ? "Forzado por denylist interno" : "Forced by internal denylist",
    hsCode: "HS code",
    value: isEs ? "Valor" : "Value",
    duty: isEs ? "Derechos" : "Duty",
  };

  const [rows, setRows] = useState<CustomsDeclaration[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [viewing, setViewing] = useState<CustomsDeclaration | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const params = search.trim() ? { search: search.trim(), page_size: 100 } : { page_size: 100 };
      const res = await api.get<PaginatedResponse<CustomsDeclaration> | CustomsDeclaration[]>("/customs-declarations/", { params });
      setRows(unwrap(res.data));
    } catch (e: any) {
      setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error loading customs declarations");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function submitDeclaration(row: CustomsDeclaration) {
    setError(null);
    try {
      await api.post(`/customs-declarations/${row.id}/submit/`);
      await load();
    } catch (e: any) {
      setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error submitting declaration");
    }
  }

  const submittedCount = rows.filter((r) => r.status !== "DRAFT").length;
  const redLaneCount = rows.filter((r) => r.lane_result === "RED").length;

  return (
    <>
      <PaginaListaGen
        eyebrow={ui.eyebrow}
        title={ui.title}
        icon={<Stamp />}
        description={ui.description}
        stats={[
          { label: ui.total, value: rows.length },
          { label: ui.submitted, value: submittedCount },
          { label: ui.redLane, value: redLaneCount },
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
          { key: "declaration_number", label: ui.number, sortable: true },
          { key: "shipment", label: ui.shipment, sortable: true },
          { key: "status", label: ui.status, sortable: true },
          { key: "lane_result", label: ui.lane, sortable: true },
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
            <td className="px-4 py-4">
              <div className="font-medium">{row.declaration_number}</div>
            </td>
            <td className="px-4 py-4 text-sm text-muted-foreground">{row.shipment_number || ui.noShipment}</td>
            <td className="px-4 py-4 text-sm">
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${getBadgeClass(row.status, "status")}`}>{row.status}</span>
            </td>
            <td className="px-4 py-4 text-sm">
              {row.lane_result ? (
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    row.lane_result === "RED"
                      ? "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300"
                      : "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300"
                  }`}
                >
                  {row.lane_result}
                </span>
              ) : (
                "—"
              )}
            </td>
            <td className="px-4 py-4">
              <div className="flex flex-wrap justify-end gap-2">
                {row.shipment ? <Link className={actionLinkClass} to={`/shipments/${row.shipment}`}>Shipment</Link> : null}
                {row.status === "DRAFT" ? (
                  <button className="px-3 py-2 rounded border text-sm" onClick={() => void submitDeclaration(row)} disabled={loading}>{ui.submit}</button>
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
              <h2 className="text-lg font-semibold">{viewing.declaration_number} — {viewing.shipment_number || ui.noShipment}</h2>
              <p className="text-sm text-muted-foreground">{ui.status}: {viewing.status}</p>
              {viewing.lane_result ? (
                <p className="text-sm text-muted-foreground">
                  {ui.lane}: {viewing.lane_result} ({viewing.lane_probability})
                  {viewing.lane_forced_by_denylist ? ` — ${ui.forcedByDenylist}` : ""}
                </p>
              ) : null}
            </div>
            {viewing.lines?.length ? (
              <div className="rounded-lg border bg-card p-4">
                <h3 className="mb-2 text-sm font-semibold">{ui.lines}</h3>
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-muted-foreground">
                      <th className="pb-1">{ui.hsCode}</th>
                      <th className="pb-1">{ui.value}</th>
                      <th className="pb-1">{ui.duty}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {viewing.lines.map((line) => (
                      <tr key={line.id} className="border-t">
                        <td className="py-1">{line.hs_code_display || "—"}</td>
                        <td className="py-1">{line.customs_value}</td>
                        <td className="py-1">{line.duty_amount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
          </div>
        ) : null}
      </GenericModal>
    </>
  );
}
