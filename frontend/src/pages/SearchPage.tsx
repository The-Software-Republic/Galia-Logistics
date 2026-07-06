import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Activity,
  Anchor,
  Boxes,
  Building2,
  ClipboardList,
  Clock,
  Container,
  DollarSign,
  FileCheck,
  FileText,
  FolderKanban,
  MapPin,
  Package,
  Receipt,
  Route,
  ScrollText,
  Search,
  Ship,
  Tags,
  Target,
  UserPlus,
  Users,
} from "lucide-react";
import api from "@/lib/api";
import type { SearchResult, SearchResults } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useI18n } from '@/i18n';
import { useIsEs } from '@/hooks/useIsEs';
import { useCatalog } from "@/i18n/hooks";

const GROUPS: Record<string, { icon: React.ElementType; color: string; route: string }> = {
  parties: { icon: Users, color: "text-cyan-600", route: "/parties" },
  clients: { icon: Building2, color: "text-blue-600", route: "/clients" },
  ports: { icon: Anchor, color: "text-sky-600", route: "/ports" },
  locations: { icon: MapPin, color: "text-emerald-600", route: "/locations" },
  routes: { icon: Route, color: "text-teal-600", route: "/routes" },
  rate_concepts: { icon: Tags, color: "text-orange-600", route: "/rate-concepts" },
  tariffs: { icon: DollarSign, color: "text-green-700", route: "/tariffs" },
  quotations: { icon: FileText, color: "text-indigo-600", route: "/quotations" },
  bookings: { icon: ClipboardList, color: "text-violet-600", route: "/bookings" },
  shipments: { icon: Ship, color: "text-blue-700", route: "/shipments" },
  cargo: { icon: Package, color: "text-amber-700", route: "/cargo" },
  packages: { icon: Boxes, color: "text-yellow-700", route: "/packages" },
  containers: { icon: Container, color: "text-muted-foreground", route: "/containers" },
  bills_of_lading: { icon: ScrollText, color: "text-rose-600", route: "/bills-of-lading" },
  shipping_instructions: { icon: FileCheck, color: "text-pink-600", route: "/shipping-instructions" },
  milestones: { icon: Clock, color: "text-lime-700", route: "/milestones" },
  event_tracking: { icon: Activity, color: "text-red-600", route: "/event-trackings" },
  invoices: { icon: Receipt, color: "text-green-600", route: "/invoices" },
  opportunities: { icon: Target, color: "text-violet-600", route: "/opportunities" },
  contracts: { icon: ScrollText, color: "text-amber-600", route: "/contracts" },
  projects: { icon: FolderKanban, color: "text-purple-600", route: "/projects" },
  employees: { icon: UserPlus, color: "text-fuchsia-600", route: "/hr" },
};

function resultUrl(type: string, result: SearchResult) {
  return result.url || GROUPS[type]?.route || "/";
}

export default function SearchPage() {
  const isEs = useIsEs();
  const { locale } = useI18n();
  const catalog = useCatalog();

  const typeLabels = {
    parties: catalog.search.parties,
    locations: catalog.search.locations,
    routes: catalog.search.routes,
    bookings: catalog.search.bookings,
    shipments: catalog.search.shipments,
    bills_of_lading: catalog.search.bills,
    quotations: catalog.search.quotations,
  };
  const [params] = useSearchParams();
  const query = params.get("q")?.trim() || "";
  const [results, setResults] = useState<SearchResults>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!query) {
      setResults({});
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);
    api.get<SearchResults>("/search/", { params: { q: query } })
      .then((res) => setResults(res.data))
      .catch(() => {
        setResults({});
        setError(catalog.search.error);
      })
      .finally(() => setLoading(false));
  }, [query]);

  const groupedResults = useMemo(
    () => Object.entries(results).filter(([, group]) => Array.isArray(group) && group.length > 0),
    [results]
  );
  const total = groupedResults.reduce((sum, [, group]) => sum + group.length, 0);

  return (
    <div className="space-y-5">
      <div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Search className="h-4 w-4" />
          <span>{catalog.search.title}</span>
        </div>
        <h1 className="mt-1 text-2xl font-semibold tracking-normal">
          {query ? catalog.search.resultsFor.replace('{query}', query) : isEs ? 'Buscar en Galia Logistics' : 'Search in Galia Logistics'}
        </h1>
      </div>

      {!query && (
        <div className="rounded-lg border bg-card p-8 text-center text-sm text-muted-foreground">{isEs ? "Escribe una búsqueda en la barra superior y pulsa Enter para ver resultados." : "Type a search in the top bar and press Enter to see results."}</div>
      )}

      {query && loading && (
        <div className="rounded-lg border bg-card p-8 text-center text-sm text-muted-foreground">
          {isEs ? "Buscando en operaciones, pricing, documentación y finanzas..." : "Searching across operations, pricing, documentation and finance..."}
        </div>
      )}

      {query && error && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-5 text-sm text-destructive">
          {error}
        </div>
      )}

      {query && !loading && !error && total === 0 && (
        <div className="rounded-lg border bg-card p-8 text-center text-sm text-muted-foreground">
          {catalog.search.noResults}
        </div>
      )}

      {groupedResults.map(([type, group]) => {
        const config = GROUPS[type];
        if (!config) return null;
        const Icon = config.icon;
        return (
          <section key={type} className="rounded-lg border bg-card">
            <div className="flex items-center justify-between border-b px-4 py-3">
              <div className="flex items-center gap-2">
                <Icon className={cn("h-4 w-4", config.color)} />
                <h2 className="text-sm font-semibold">{typeLabels[type as keyof typeof typeLabels] || type}</h2>
              </div>
              <span className="text-xs text-muted-foreground">{group.length}</span>
            </div>
            <div className="divide-y">
              {group.map((item) => (
                <Link
                  key={`${type}-${item.id}`}
                  to={resultUrl(type, item)}
                  className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-accent"
                >
                  <Icon className={cn("h-4 w-4 shrink-0", config.color)} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{item.label}</p>
                    {item.subtitle && (
                      <p className="truncate text-xs text-muted-foreground">{item.subtitle}</p>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
