import { useEffect, useState } from "react";
import { useI18n } from "@/i18n";
import api from "@/lib/api";
import { Input } from "@/components/ui/input";
import { PlantillaListaGen } from "@/components/PlantillaListaGen";
import { Search, Shield } from "lucide-react";

interface CustomsRegime {
  id: string;
  code: string;
  name: string;
  description?: string;
  status: "active" | "inactive";
  direction?: string;
  requires_guarantee?: boolean;
  requires_fumigation?: boolean;
}

const dirColor: Record<string, string> = {
  IMPORT: "bg-orange-100 text-orange-700",
  EXPORT: "bg-amber-100 text-amber-700",
  "": "bg-gray-100 text-gray-600",
};

export default function CustomsRegimesPage({ embedded = false }: { embedded?: boolean }) {
  const { locale } = useI18n();
  const isEs = locale === "es";
  const [items, setItems] = useState<CustomsRegime[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(!embedded);

  useEffect(() => {
    setLoading(true);
    api.get("/customs-regimes/", { params: { page_size: 10000 } })
      .then((r) => { const d = r.data; setItems(Array.isArray(d) ? d : Array.isArray(d?.results) ? d.results : []); })
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, []);

  const filtered = !search
    ? items
    : items.filter((i) => `${i.code} ${i.name} ${i.direction} ${i.description}`.toLowerCase().includes(search.toLowerCase()));

  const yes = (v: boolean) => (
    <span className={`rounded px-1.5 py-0.5 text-xs font-medium ${v ? "bg-orange-100 text-orange-700" : "text-gray-400"}`}>
      {v ? "Yes" : "No"}
    </span>
  );

  const columns = [
    { key: "code", label: "Code", render: (val: string) => <span className="font-mono font-bold text-orange-600">{val}</span> },
    { key: "name", label: isEs ? "Nombre" : "Name" },
    { key: "direction", label: isEs ? "Dirección" : "Direction", render: (val: string) => <span className={`rounded px-2 py-0.5 text-xs font-medium ${dirColor[val] ?? dirColor[""]}`}>{val || "Both"}</span> },
    { key: "requires_guarantee", label: isEs ? "Garantía" : "Guarantee", render: (val: boolean) => yes(val) },
    { key: "requires_fumigation", label: isEs ? "Fumigación" : "Fumigation", render: (val: boolean) => yes(val) },
  ];

  if (embedded) {
    return (
      <div className="space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={isEs ? "Buscar código..." : "Search code..."}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
        {loading ? (
          <div className="text-center py-8 text-muted-foreground">{isEs ? "Cargando..." : "Loading..."}</div>
        ) : (
          <PlantillaListaGen title={isEs ? "Regímenes Aduanales" : "Customs Regimes"} items={filtered} columns={columns} hideHeader={false} />
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4 p-6">
      <div className="rounded-2xl border bg-gradient-to-r from-orange-50 to-orange-100/50 p-6 shadow-sm dark:from-orange-900/20 dark:to-orange-800/20">
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-4">
            <Shield className="h-8 w-8 text-orange-600 flex-shrink-0 mt-1" />
            <div>
              <h1 className="text-2xl font-bold">{isEs ? "Regímenes Aduanales" : "Customs Regimes"}</h1>
              <p className="text-sm text-muted-foreground">{isEs ? "Para clasificación arancelaria" : "For tariff classification"}</p>
            </div>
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
            placeholder={isEs ? "Buscar código..." : "Search code..."}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
        {loading ? (
          <div className="text-center py-8 text-muted-foreground">{isEs ? "Cargando..." : "Loading..."}</div>
        ) : (
          <PlantillaListaGen title={isEs ? "Regímenes Aduanales" : "Customs Regimes"} items={filtered} columns={columns} hideHeader={false} />
        )}
      </div>
    </div>
  );
}
