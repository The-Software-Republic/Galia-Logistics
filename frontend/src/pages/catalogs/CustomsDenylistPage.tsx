import { useEffect, useState } from "react";
import { useI18n } from "@/i18n";
import api from "@/lib/api";
import { Input } from "@/components/ui/input";
import { ShieldAlert, Trash2, Plus } from "lucide-react";
import type { CustomsDenylistEntry, PaginatedResponse } from "@/lib/types";

function unwrap<T>(data: PaginatedResponse<T> | T[]): T[] {
  return Array.isArray(data) ? data : data.results;
}

export default function CustomsDenylistPage({ embedded = false }: { embedded?: boolean }) {
  const { locale } = useI18n();
  const isEs = locale === "es";
  const [items, setItems] = useState<CustomsDenylistEntry[]>([]);
  const [loading, setLoading] = useState(!embedded);
  const [entryType, setEntryType] = useState<CustomsDenylistEntry["entry_type"]>("HSCODE");
  const [value, setValue] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    try {
      const res = await api.get<PaginatedResponse<CustomsDenylistEntry> | CustomsDenylistEntry[]>("/customs-denylist/", { params: { page_size: 200 } });
      setItems(unwrap(res.data));
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function addEntry() {
    setError(null);
    if (!value.trim()) {
      setError(isEs ? "El valor es obligatorio" : "Value is required");
      return;
    }
    try {
      await api.post("/customs-denylist/", { entry_type: entryType, value: value.trim(), reason: reason.trim(), is_active: true });
      setValue("");
      setReason("");
      await load();
    } catch (e: any) {
      setError(e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? "Error");
    }
  }

  async function toggleActive(entry: CustomsDenylistEntry) {
    await api.patch(`/customs-denylist/${entry.id}/`, { is_active: !entry.is_active });
    await load();
  }

  async function removeEntry(entry: CustomsDenylistEntry) {
    await api.delete(`/customs-denylist/${entry.id}/`);
    await load();
  }

  const content = (
    <div className="space-y-4">
      <div className="rounded-lg border bg-card p-4 space-y-3">
        <h3 className="text-sm font-semibold">{isEs ? "Añadir entrada" : "Add entry"}</h3>
        <div className="flex flex-wrap gap-2">
          <select
            value={entryType}
            onChange={(e) => setEntryType(e.target.value as CustomsDenylistEntry["entry_type"])}
            className="rounded border bg-background px-2 py-2 text-sm"
          >
            <option value="HSCODE">HS Code</option>
            <option value="PARTY">Party</option>
            <option value="COUNTRY">{isEs ? "País" : "Country"}</option>
          </select>
          <Input placeholder={isEs ? "Valor" : "Value"} value={value} onChange={(e) => setValue(e.target.value)} className="max-w-[200px]" />
          <Input placeholder={isEs ? "Motivo" : "Reason"} value={reason} onChange={(e) => setReason(e.target.value)} className="max-w-[280px]" />
          <button className="flex items-center gap-1 rounded-md border px-3 py-2 text-sm hover:bg-muted" onClick={() => void addEntry()}>
            <Plus className="h-3.5 w-3.5" /> {isEs ? "Añadir" : "Add"}
          </button>
        </div>
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
      </div>

      {loading ? (
        <div className="py-8 text-center text-muted-foreground">{isEs ? "Cargando..." : "Loading..."}</div>
      ) : (
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-xs text-muted-foreground">
              <th className="py-2">{isEs ? "Tipo" : "Type"}</th>
              <th className="py-2">{isEs ? "Valor" : "Value"}</th>
              <th className="py-2">{isEs ? "Motivo" : "Reason"}</th>
              <th className="py-2">{isEs ? "Activo" : "Active"}</th>
              <th className="py-2"></th>
            </tr>
          </thead>
          <tbody>
            {items.map((entry) => (
              <tr key={entry.id} className="border-b last:border-0">
                <td className="py-2 font-mono text-xs">{entry.entry_type}</td>
                <td className="py-2 font-medium">{entry.value}</td>
                <td className="py-2 text-muted-foreground">{entry.reason}</td>
                <td className="py-2">
                  <button
                    className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${entry.is_active ? "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300" : "bg-muted text-muted-foreground"}`}
                    onClick={() => void toggleActive(entry)}
                  >
                    {entry.is_active ? (isEs ? "Bloqueando" : "Blocking") : (isEs ? "Inactivo" : "Inactive")}
                  </button>
                </td>
                <td className="py-2 text-right">
                  <button className="rounded border p-1.5 hover:bg-muted" onClick={() => void removeEntry(entry)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );

  if (embedded) return content;

  return (
    <div className="space-y-4 p-6">
      <div className="rounded-2xl border bg-gradient-to-r from-red-50 to-red-100/50 p-6 shadow-sm dark:from-red-900/20 dark:to-red-800/20">
        <div className="flex items-start gap-4">
          <ShieldAlert className="mt-1 h-8 w-8 flex-shrink-0 text-red-600" />
          <div>
            <h1 className="text-2xl font-bold">{isEs ? "Denylist de aduanas" : "Customs denylist"}</h1>
            <p className="text-sm text-muted-foreground">
              {isEs ? "Parties, HS codes o países bloqueados: fuerzan canal rojo en las declaraciones." : "Blocked parties, HS codes or countries: force red lane on declarations."}
            </p>
          </div>
        </div>
      </div>
      {content}
    </div>
  );
}
