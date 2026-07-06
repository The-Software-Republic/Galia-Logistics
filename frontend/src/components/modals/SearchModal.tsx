import { useEffect, useMemo, useRef, useState } from "react";
import {
  Anchor,
  Briefcase,
  Building2,
  FileText,
  Package,
  Search,
  Sparkles,
  Tag,
} from "lucide-react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import api from "@/lib/api";

export interface SearchResult {
  id: string;
  label: string;
  subtitle?: string;
}

export type SearchResults = Record<string, SearchResult[]>;

const FILTERS = ["ALL", "QUOTATION", "BOOKING", "SHIPMENT", "PARTY", "TARIFF"] as const;
type SearchFilter = (typeof FILTERS)[number];

const SEARCH_TYPE_CONFIG: Record<
  string,
  { label: string; color: string; icon: typeof FileText; filter: SearchFilter }
> = {
  quotations: { label: "Quotations", color: "text-emerald-500", icon: FileText, filter: "QUOTATION" },
  quotation: { label: "Quotations", color: "text-emerald-500", icon: FileText, filter: "QUOTATION" },
  bookings: { label: "Bookings", color: "text-sky-500", icon: Anchor, filter: "BOOKING" },
  booking: { label: "Bookings", color: "text-sky-500", icon: Anchor, filter: "BOOKING" },
  shipments: { label: "Shipments", color: "text-amber-500", icon: Package, filter: "SHIPMENT" },
  shipment: { label: "Shipments", color: "text-amber-500", icon: Package, filter: "SHIPMENT" },
  parties: { label: "Parties", color: "text-violet-500", icon: Building2, filter: "PARTY" },
  party: { label: "Parties", color: "text-violet-500", icon: Building2, filter: "PARTY" },
  tariffs: { label: "Tariffs", color: "text-rose-500", icon: Tag, filter: "TARIFF" },
  tariff: { label: "Tariffs", color: "text-rose-500", icon: Tag, filter: "TARIFF" },
};

interface SearchModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (type: string, result: SearchResult) => void;
  locale?: string;
}

export default function SearchModal({
  open,
  onOpenChange,
  onSelect,
  locale = "en",
}: SearchModalProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResults | null>(null);
  const [searchLoading, setSearchLoading] = useState(false);
  const [filter, setFilter] = useState<SearchFilter>("ALL");
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const searchDebounceRef = useRef<number | null>(null);
  const isEs = locale === "es";

  useEffect(() => {
    if (!open) {
      setQuery("");
      setResults(null);
      setFilter("ALL");
      return;
    }

    const timeout = window.setTimeout(() => searchInputRef.current?.focus(), 80);
    return () => window.clearTimeout(timeout);
  }, [open]);

  useEffect(() => {
    if (!query.trim()) {
      setResults(null);
      setSearchLoading(false);
      return;
    }

    if (searchDebounceRef.current) {
      window.clearTimeout(searchDebounceRef.current);
    }

    searchDebounceRef.current = window.setTimeout(async () => {
      try {
        setSearchLoading(true);
        const res = await api.get<SearchResults>("/search/", { params: { q: query.trim() } });
        setResults(res.data);
      } catch {
        setResults(null);
      } finally {
        setSearchLoading(false);
      }
    }, 300);

    return () => {
      if (searchDebounceRef.current) {
        window.clearTimeout(searchDebounceRef.current);
      }
    };
  }, [query]);

  const visibleGroups = useMemo(() => {
    if (!results) return [];
    return Object.entries(results).filter(([type, items]) => {
      if (!Array.isArray(items) || items.length === 0) return false;
      const config = SEARCH_TYPE_CONFIG[type];
      if (!config) return false;
      return filter === "ALL" || config.filter === filter;
    });
  }, [filter, results]);

  const totalResults = visibleGroups.reduce((sum, [, items]) => sum + items.length, 0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="overflow-hidden border-emerald-200/70 bg-white/95 p-0 shadow-2xl shadow-emerald-950/10 backdrop-blur sm:max-w-4xl">
        <div className="border-b border-emerald-100 bg-gradient-to-r from-emerald-50 via-white to-emerald-50 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-emerald-500/10 p-2 text-emerald-600">
              <Sparkles className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-3 rounded-2xl border border-emerald-100 bg-white px-4 py-3 shadow-sm">
                <Search className="h-5 w-5 shrink-0 text-emerald-500" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={isEs ? "Buscar cotizaciones, bookings, shipments, partes..." : "Search quotations, bookings, shipments, parties..."}
                  className="flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400"
                  autoComplete="off"
                />
                {searchLoading ? (
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent" />
                ) : null}
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {FILTERS.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setFilter(item)}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-xs font-semibold tracking-wide transition",
                  filter === item
                    ? "border-emerald-500 bg-emerald-500 text-white shadow-sm"
                    : "border-emerald-100 bg-white text-slate-600 hover:border-emerald-300 hover:text-emerald-700",
                )}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        <div className="grid max-h-[68vh] min-h-[28rem] grid-cols-1 overflow-hidden lg:grid-cols-[1.3fr_0.7fr]">
          <div className="overflow-y-auto">
            {!query.trim() ? (
              <div className="flex h-full min-h-[20rem] items-center justify-center px-8 py-12 text-center">
                <div className="max-w-sm space-y-2">
                  <p className="text-sm font-semibold text-slate-700">
                    {isEs ? "Pulsa Cmd+K o Ctrl+K para saltar a cualquier entidad." : "Press Cmd+K or Ctrl+K to jump to any entity."}
                  </p>
                  <p className="text-sm text-slate-500">
                    {isEs ? "Filtra por tipo y abre el detalle sin cambiar de pantalla." : "Filter by type and open details without leaving the current screen."}
                  </p>
                </div>
              </div>
            ) : null}

            {query.trim() && !searchLoading && totalResults === 0 ? (
              <div className="flex h-full min-h-[20rem] items-center justify-center px-8 py-12 text-center">
                <div className="space-y-2">
                  <p className="text-sm font-semibold text-slate-700">
                    {isEs ? "Sin resultados" : "No results"}
                  </p>
                  <p className="text-sm text-slate-500">
                    {isEs ? "Prueba otro texto o cambia el filtro." : "Try another query or switch the filter."}
                  </p>
                </div>
              </div>
            ) : null}

            {visibleGroups.map(([type, items]) => {
              const config = SEARCH_TYPE_CONFIG[type];
              const TypeIcon = config.icon;
              return (
                <div key={type} className="border-b border-slate-100 last:border-b-0">
                  <div className="sticky top-0 z-10 bg-white/90 px-5 py-2 backdrop-blur">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-slate-400">
                      {config.label} <span className="text-slate-300">({items.length})</span>
                    </p>
                  </div>
                  {items.map((result) => (
                    <button
                      key={`${type}-${result.id}`}
                      type="button"
                      className="group flex w-full items-center gap-3 px-5 py-3 text-left transition hover:bg-emerald-50/70"
                      onClick={() => onSelect(type, result)}
                    >
                      <div className={cn("rounded-2xl bg-slate-50 p-2 transition group-hover:bg-white", config.color)}>
                        <TypeIcon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-800">{result.label}</p>
                        {result.subtitle ? (
                          <p className="truncate text-xs text-slate-500">{result.subtitle}</p>
                        ) : null}
                      </div>
                    </button>
                  ))}
                </div>
              );
            })}
          </div>

          <aside className="border-l border-emerald-100 bg-gradient-to-b from-emerald-50/80 to-white px-5 py-5">
            <div className="space-y-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-emerald-500">
                  {isEs ? "Atajos" : "Shortcuts"}
                </p>
                <div className="mt-3 space-y-2 text-sm text-slate-600">
                  <div className="flex items-center justify-between rounded-2xl border border-emerald-100 bg-white px-3 py-2">
                    <span>{isEs ? "Abrir búsqueda" : "Open search"}</span>
                    <kbd className="rounded border bg-slate-50 px-2 py-1 font-mono text-[11px]">Cmd K</kbd>
                  </div>
                  <div className="flex items-center justify-between rounded-2xl border border-emerald-100 bg-white px-3 py-2">
                    <span>{isEs ? "Cerrar modal" : "Close modal"}</span>
                    <kbd className="rounded border bg-slate-50 px-2 py-1 font-mono text-[11px]">Esc</kbd>
                  </div>
                </div>
              </div>

              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-emerald-500">
                  {isEs ? "Tipos disponibles" : "Available types"}
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {Object.values(SEARCH_TYPE_CONFIG)
                    .filter((value, index, array) => array.findIndex((item) => item.filter === value.filter) === index)
                    .map((value) => {
                      const Icon = value.icon;
                      return (
                        <div key={value.filter} className="rounded-2xl border border-emerald-100 bg-white px-3 py-2">
                          <div className="flex items-center gap-2">
                            <Icon className={cn("h-4 w-4", value.color)} />
                            <span className="text-xs font-medium text-slate-700">{value.label}</span>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            </div>
          </aside>
        </div>
      </DialogContent>
    </Dialog>
  );
}
