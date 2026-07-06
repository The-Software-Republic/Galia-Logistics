import { useState, useEffect } from "react";
import { Search } from "lucide-react";
import { useI18n } from "@/i18n";
import { Input } from "@/components/ui/input";
import { PlantillaListaGen } from "@/components/PlantillaListaGen";

interface UnLocation {
  locode: string;
  name: string;
  country: string;
  coordinates: string;
}

interface UnlocodePageProps {
  embedded?: boolean;
}

export default function UnlocodePage({ embedded = false }: UnlocodePageProps) {
  const { locale } = useI18n();
  const isEs = locale === "es";
  const [locations, setLocations] = useState<UnLocation[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // ponytail: fetch UN/LOCODE from external source, no storage
    fetch(
      "https://raw.githubusercontent.com/datasets/un-locode/refs/heads/main/data/code-list.csv"
    )
      .then((r) => r.text())
      .then((csv) => {
        const lines = csv.split("\n").slice(1);
        const locs = lines
          .filter((line) => line.trim())
          .map((line) => {
            const [, locode, name, country, , , , , , , , coordinates] =
              line.split(/\t/);
            return {
              locode: locode?.trim() || "",
              name: name?.trim() || "",
              country: country?.trim() || "",
              coordinates: coordinates?.trim() || "",
            };
          })
          .filter((l) => l.locode && l.name && l.country);
        setLocations(locs);
      })
      .catch(() => setLocations([]))
      .finally(() => setLoading(false));
  }, []);

  const filtered = !search
    ? locations
    : locations.filter(
        (l) =>
          l.locode.toLowerCase().includes(search.toLowerCase()) ||
          l.name.toLowerCase().includes(search.toLowerCase()) ||
          l.country.toLowerCase().includes(search.toLowerCase())
      );

  const columns = [
    {
      key: "locode",
      label: isEs ? "LOCODE" : "LOCODE",
      render: (val: string) => <span className="font-mono font-semibold text-primary">{val}</span>,
    },
    {
      key: "name",
      label: isEs ? "Ubicación" : "Location",
      render: (val: string) => <span>{val}</span>,
    },
    {
      key: "country",
      label: isEs ? "País" : "Country",
      render: (val: string) => <span>{val}</span>,
    },
    {
      key: "coordinates",
      label: isEs ? "Coordenadas" : "Coordinates",
      render: (val: string) => <span className="text-xs text-muted-foreground">{val}</span>,
    },
  ];

  if (embedded) {
    return (
      <div className="space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={isEs ? "Buscar LOCODE, puerto..." : "Search LOCODE, port..."}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>

        {loading ? (
          <div className="text-center py-8 text-muted-foreground">
            {isEs ? "Cargando UN/LOCODE..." : "Loading UN/LOCODE..."}
          </div>
        ) : (
          <PlantillaListaGen
            title="UN/LOCODE"
            items={filtered.slice(0, 100)}
            columns={columns}
            hideHeader={false}
          />
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4 p-6">
      <div className="rounded-2xl border bg-gradient-to-r from-primary/5 to-primary/10 p-6 shadow-sm">
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-4">
            <div>
              <h1 className="text-2xl font-bold">
                {isEs ? "UN/LOCODE" : "UN/LOCODE"}
              </h1>
              <p className="text-sm text-muted-foreground">
                {isEs
                  ? "Puertos, aeropuertos y puntos de transporte"
                  : "Ports, airports & transport hubs"}
              </p>
            </div>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold text-primary">
              {filtered.length}
            </div>
            <div className="text-xs text-muted-foreground">
              {isEs ? "total" : "total"}
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={isEs ? "Buscar LOCODE, puerto, ciudad..." : "Search LOCODE, port, city..."}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>

        {loading ? (
          <div className="text-center py-8 text-muted-foreground">
            {isEs ? "Cargando UN/LOCODE..." : "Loading UN/LOCODE..."}
          </div>
        ) : (
          <PlantillaListaGen
            title="UN/LOCODE"
            items={filtered.slice(0, 100)}
            columns={columns}
            hideHeader={false}
          />
        )}
      </div>
    </div>
  );
}
