import { useEffect, useState } from "react";
import { useI18n } from "@/i18n";
import api from "@/lib/api";
import { Input } from "@/components/ui/input";
import { PlantillaListaGen } from "@/components/PlantillaListaGen";
import { Search } from "lucide-react";

interface Incoterm {
  id: string;
  code: string;
  name: string;
  mode_scope: string;
  seller_risk?: string;
  buyer_risk?: string;
}

const MODE_BADGE: Record<string, string> = {
  ANY: "bg-gray-100 text-gray-600",
  SEA: "bg-blue-100 text-blue-700",
};

export default function IncotermsPage({ embedded = false }: { embedded?: boolean }) {
  const { locale } = useI18n();
  const isEs = locale === "es";
  const [incoterms, setIncoterms] = useState<Incoterm[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(!embedded);

  useEffect(() => {
    if (!embedded) {
      setLoading(true);
      api.get("/incoterms/", { params: { page_size: 10000 } })
      .then((r) => { const d = r.data; setIncoterms(Array.isArray(d) ? d : Array.isArray(d?.results) ? d.results : []); })
      .catch(() => setIncoterms([]))
      .finally(() => setLoading(false));
    } else {
      api.get("/incoterms/", { params: { page_size: 10000 } })
      .then((r) => { const d = r.data; setIncoterms(Array.isArray(d) ? d : Array.isArray(d?.results) ? d.results : []); })
      .catch(() => setIncoterms([]))
      .finally(() => setLoading(false));
    }
  }, [embedded]);

  const filtered = !search
    ? incoterms
    : incoterms.filter((i) =>
        `${i.code} ${i.name} ${i.mode_scope}`.toLowerCase().includes(search.toLowerCase())
      );

  const columns = [
    {
      key: "code",
      label: "Code",
      render: (val: string) => <span className="font-mono font-bold text-primary">{val}</span>,
    },
    {
      key: "name",
      label: isEs ? "Nombre" : "Name",
      render: (val: string) => <span>{val}</span>,
    },
    {
      key: "mode_scope",
      label: isEs ? "Modo" : "Mode",
      render: (val: string) => (
        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${MODE_BADGE[val] ?? MODE_BADGE.ANY}`}>
          {val === "ANY" ? (isEs ? "Todos los modos" : "All modes") : (isEs ? "Solo mar" : "Sea only")}
        </span>
      ),
    },
  ];

  if (embedded) {
    return (
      <div className="space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={isEs ? "Buscar código, nombre..." : "Search code, name..."}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
        {loading ? (
          <div className="text-center py-8 text-muted-foreground">
            {isEs ? "Cargando..." : "Loading..."}
          </div>
        ) : (
          <PlantillaListaGen title={isEs ? "Incoterms" : "Incoterms 2020"} items={filtered} columns={columns} hideHeader={false} />
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4 p-6">
      <div className="rounded-2xl border bg-gradient-to-r from-yellow-50 to-yellow-100/50 p-6 shadow-sm dark:from-yellow-900/20 dark:to-yellow-800/20">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold">{isEs ? "Incoterms" : "Incoterms 2020"}</h1>
            <p className="text-sm text-muted-foreground">
              {isEs ? "Términos comerciales ICC" : "ICC official trade terms"}
            </p>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold text-primary">{filtered.length}</div>
            <div className="text-xs text-muted-foreground">{isEs ? "total" : "total"}</div>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={isEs ? "Buscar código, nombre..." : "Search code, name..."}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
        {loading ? (
          <div className="text-center py-8 text-muted-foreground">
            {isEs ? "Cargando..." : "Loading..."}
          </div>
        ) : (
          <PlantillaListaGen title={isEs ? "Incoterms" : "Incoterms 2020"} items={filtered} columns={columns} hideHeader={false} />
        )}
      </div>
    </div>
  );
}
