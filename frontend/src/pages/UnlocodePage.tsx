import { useEffect, useMemo, useState } from "react";
import { Eye } from "lucide-react";
import * as XLSX from "xlsx";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { GenericModal } from "@/components/modals/GenericModal";
import { PlantillaListaGen } from "@/components/PlantillaListaGen";
import { useCatalog } from "@/i18n/hooks";
import type { Location, PaginatedResponse } from "@/lib/types";

type SortKey = "unlocode" | "country" | "state_province" | "city" | "postal_code" | "coordinates";

function errorMessage(e: any, fallback: string) {
  const data = e?.response?.data;
  if (!data) return e?.message ?? fallback;
  if (typeof data === "string") return data;
  if (Array.isArray(data)) return data.join(", ");
  if (typeof data.detail === "string") return data.detail;
  return Object.entries(data)
    .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(", ") : String(value)}`)
    .join(" · ");
}

function downloadBlob(filename: string, mime: string, data: BlobPart) {
  const blob = new Blob([data], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function UnlocodePage({ embedded = false }: { embedded?: boolean }) {
  const catalog = useCatalog();
  const [rows, setRows] = useState<Location[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [countryFilter, setCountryFilter] = useState("__all__");
  const [sortKey, setSortKey] = useState<SortKey>("unlocode");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [pageSize, setPageSize] = useState(15);
  const [page, setPage] = useState(1);
  const [count, setCount] = useState(0);
  const [totalCodes, setTotalCodes] = useState(0);
  const [allCountries, setAllCountries] = useState<string[]>([]);
  const [viewing, setViewing] = useState<Location | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<PaginatedResponse<Location>>("/locations/", {
        params: {
          has_unlocode: true,
          page,
          page_size: pageSize,
          ...(search.trim() ? { search: search.trim() } : {}),
          ...(countryFilter === "__all__" ? {} : { country: countryFilter }),
        },
      });
      setRows(res.data.results ?? []);
      setCount(res.data.count ?? 0);
    } catch (e: any) {
      setError(errorMessage(e, "Error loading UN/LOCODE"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, [page, pageSize, search, countryFilter]);

  useEffect(() => {
    void api.get<{ results: string[]; count: number }>("/locations/unlocode-countries/")
      .then((res) => setAllCountries(res.data.results ?? []))
      .catch(() => setAllCountries([]));
    void api.get<PaginatedResponse<Location>>("/locations/", {
      params: { has_unlocode: true, page: 1, page_size: 1 },
    })
      .then((res) => setTotalCodes(res.data.count ?? 0))
      .catch(() => setTotalCodes(0));
  }, []);

  const sortedRows = useMemo(() => {
    const copy = [...rows];
    copy.sort((a, b) => {
      const getValue = (location: Location) => {
        switch (sortKey) {
          case "unlocode": return location.unlocode;
          case "country": return location.country;
          case "state_province": return location.state_province;
          case "city": return location.city;
          case "postal_code": return location.postal_code;
          case "coordinates": return location.coordinates;
        }
      };
      const left = getValue(a).toLowerCase();
      const right = getValue(b).toLowerCase();
      return sortDirection === "asc" ? left.localeCompare(right) : right.localeCompare(left);
    });
    return copy;
  }, [rows, sortDirection, sortKey]);

  const totalPages = Math.max(1, Math.ceil(count / pageSize));

  function switchSort(next: SortKey) {
    if (sortKey === next) setSortDirection((current) => (current === "asc" ? "desc" : "asc"));
    else {
      setSortKey(next);
      setSortDirection("asc");
    }
  }

  function exportLocations(format: "json" | "csv" | "xlsx", exportItems: Location[] = sortedRows) {
    const rowsToExport = exportItems.map((location) => ({
      unlocode: location.unlocode,
      name: location.name,
      country: location.country,
      state_province: location.state_province,
      city: location.city,
      postal_code: location.postal_code,
      coordinates: location.coordinates,
    }));
    const stamp = new Date().toISOString().slice(0, 10);
    const scope = countryFilter === "__all__" && !search.trim() ? "all" : "filtered";
    if (format === "json") {
      downloadBlob(`unlocode-${scope}-${stamp}.json`, "application/json;charset=utf-8", JSON.stringify(rowsToExport, null, 2));
      return;
    }
    if (format === "csv") {
      const headers = Object.keys(rowsToExport[0] ?? { unlocode: "" });
      const csv = [
        headers.join(","),
        ...rowsToExport.map((row) => headers.map((key) => JSON.stringify(String((row as any)[key] ?? ""))).join(",")),
      ].join("\n");
      downloadBlob(`unlocode-${scope}-${stamp}.csv`, "text/csv;charset=utf-8", csv);
      return;
    }
    const worksheet = XLSX.utils.json_to_sheet(rowsToExport);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "UNLOCODE");
    const buffer = XLSX.write(workbook, { bookType: "xlsx", type: "array" }) as ArrayBuffer;
    downloadBlob(`unlocode-${scope}-${stamp}.xlsx`, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", buffer);
  }

  return (
    <>
      <div className="space-y-4 p-6">
        <div className="flex flex-col gap-4">
          <div>
            <h1 className="text-3xl font-bold">UN/LOCODE</h1>
            <p className="text-sm text-muted-foreground">Global place directory for first mile, last mile and trade location lookup.</p>
          </div>
          <div className="flex gap-4 flex-wrap">
            <div className="bg-card p-3 rounded-lg border">
              <div className="text-xs text-muted-foreground">Total codes</div>
              <div className="text-2xl font-semibold">{totalCodes}</div>
            </div>
            <div className="bg-card p-3 rounded-lg border">
              <div className="text-xs text-muted-foreground">Total countries</div>
              <div className="text-2xl font-semibold">{allCountries.length}</div>
            </div>
            <div className="bg-card p-3 rounded-lg border">
              <div className="text-xs text-muted-foreground">Matches</div>
              <div className="text-2xl font-semibold">{count}</div>
            </div>
          </div>
        </div>

        <div className="flex gap-3">
          <select className="rounded-lg border bg-background px-3 py-2 text-sm" value={countryFilter} onChange={(e) => { setCountryFilter(e.target.value); setPage(1); }}>
            <option value="__all__">All countries</option>
            {allCountries.map((country) => (
              <option key={country} value={country}>{country}</option>
            ))}
          </select>
          {(countryFilter !== "__all__" || search.trim()) && (
            <Button variant="outline" size="sm" onClick={() => { setSearch(""); setCountryFilter("__all__"); setPage(1); }}>
              Clear filters
            </Button>
          )}
        </div>

        <PlantillaListaGen<Location>
          items={sortedRows}
          loading={loading}
          columns={[
            {
              key: "unlocode",
              label: "UN/LOCODE",
              sortable: true,
              render: (v) => <span className="font-medium">{v}</span>,
            },
            {
              key: "name",
              label: "Name",
              sortable: true,
              render: (v) => <span className="font-medium">{v}</span>,
            },
            { key: "country", label: "Country", sortable: true },
            { key: "state_province", label: "State/Province", sortable: true },
            { key: "city", label: "City", sortable: true },
            { key: "postal_code", label: "Postal Code", sortable: true },
            { key: "coordinates", label: "Coordinates", sortable: true },
          ]}
          title="UN/LOCODE directory"
          description="Lookup list for world places."
          onSearch={setSearch}
          onView={setViewing}
          onExport={exportLocations}
          getItemId={(location) => location.id}
          labels={{ search: "Search UN/LOCODE..." }}
        />
      </div>
      <GenericModal open={!!viewing} onOpenChange={(open) => !open && setViewing(null)} title="UN/LOCODE entry" maxWidth="sm:max-w-3xl">
        {viewing ? (
          <div className="space-y-4">
            <div className="rounded-2xl border bg-muted/40 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs uppercase tracking-wide text-muted-foreground">Official UN/LOCODE</div>
                  <h2 className="mt-1 text-2xl font-semibold">{viewing.unlocode}</h2>
                  <div className="mt-1 text-sm text-muted-foreground">{viewing.city || "No city"}</div>
                </div>
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              <div className="rounded-2xl border bg-background p-4">
                <div className="text-sm font-medium">Location</div>
                <div className="mt-3 grid gap-2 text-sm text-muted-foreground">
                  <div><span className="font-medium text-foreground">Country:</span> {viewing.country || "—"}</div>
                  <div><span className="font-medium text-foreground">State/Province:</span> {viewing.state_province || "—"}</div>
                  <div><span className="font-medium text-foreground">City:</span> {viewing.city || "—"}</div>
                  <div><span className="font-medium text-foreground">Postal code:</span> {viewing.postal_code || "—"}</div>
                  <div><span className="font-medium text-foreground">Coordinates:</span> {viewing.coordinates || "—"}</div>
                </div>
              </div>
              <div className="rounded-2xl border bg-background p-4">
                <div className="text-sm font-medium">Reference</div>
                <div className="mt-3 grid gap-2 text-sm text-muted-foreground">
                  <div><span className="font-medium text-foreground">UN/LOCODE:</span> {viewing.unlocode}</div>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setViewing(null)}>Close</Button>
            </div>
          </div>
        ) : null}
      </GenericModal>
    </>
  );
}
