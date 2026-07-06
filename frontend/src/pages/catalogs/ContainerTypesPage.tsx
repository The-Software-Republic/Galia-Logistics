import { useEffect, useState } from "react";
import { useI18n } from "@/i18n";
import api from "@/lib/api";
import { Input } from "@/components/ui/input";
import { PlantillaListaGen } from "@/components/PlantillaListaGen";
import { Search, Box } from "lucide-react";

interface ContainerType {
  id: string;
  iso_code: string;
  name: string;
  teu_equivalent: string;
  is_reefer: boolean;
  is_special: boolean;
  max_payload_kg: number | null;
  internal_volume_m3: string | null;
}

export default function ContainerTypesPage({ embedded = false }: { embedded?: boolean }) {
  const { locale } = useI18n();
  const isEs = locale === "es";
  const [items, setItems] = useState<ContainerType[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(!embedded);

  useEffect(() => {
    setLoading(true);
    api.get("/container-types/", { params: { page_size: 10000 } })
      .then((r) => { const d = r.data; setItems(Array.isArray(d) ? d : Array.isArray(d?.results) ? d.results : []); })
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, []);

  const filtered = !search
    ? items
    : items.filter((i) => `${i.iso_code} ${i.name}`.toLowerCase().includes(search.toLowerCase()));

  const renderTag = (item: ContainerType) => {
    if (item.is_reefer) return <span className="rounded-full px-2 py-0.5 text-xs font-medium bg-blue-100 text-blue-700">Reefer</span>;
    if (item.is_special) return <span className="rounded-full px-2 py-0.5 text-xs font-medium bg-amber-100 text-amber-700">Special</span>;
    return <span className="rounded-full px-2 py-0.5 text-xs font-medium bg-gray-100 text-gray-600">Dry</span>;
  };

  const columns = [
    { key: "iso_code", label: "ISO Code", render: (val: string) => <span className="font-mono font-bold text-cyan-600">{val}</span> },
    { key: "name", label: isEs ? "Nombre" : "Name" },
    { key: "teu_equivalent", label: "TEU" },
    { key: "max_payload_kg", label: isEs ? "Carga máx. kg" : "Max payload", render: (val: number) => <span>{val?.toLocaleString() || "—"}</span> },
    { key: "internal_volume_m3", label: "Vol m³", render: (val: string) => <span>{val || "—"}</span> },
    { key: "tags", label: "Type", render: (_: any, item: ContainerType) => renderTag(item) },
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
          <PlantillaListaGen title={isEs ? "Tipos de Contenedor" : "Container Types"} items={filtered} columns={columns} hideHeader={false} />
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4 p-6">
      <div className="rounded-2xl border bg-gradient-to-r from-cyan-50 to-cyan-100/50 p-6 shadow-sm dark:from-cyan-900/20 dark:to-cyan-800/20">
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-4">
            <Box className="h-8 w-8 text-cyan-600 flex-shrink-0 mt-1" />
            <div>
              <h1 className="text-2xl font-bold">{isEs ? "Tipos de Contenedor" : "Container Types"}</h1>
              <p className="text-sm text-muted-foreground">{isEs ? "Especificaciones ISO" : "ISO specifications"}</p>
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
          <PlantillaListaGen title={isEs ? "Tipos de Contenedor" : "Container Types"} items={filtered} columns={columns} hideHeader={false} />
        )}
      </div>
    </div>
  );
}
