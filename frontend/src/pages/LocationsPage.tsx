import { MapPin, Search } from "lucide-react";
import { useI18n } from "@/i18n";
import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";

interface UnLocation {
  locode: string;
  name: string;
  country: string;
  coordinates: string;
}

export default function LocationsPage({ embedded = false }: { embedded?: boolean }) {
  const { locale } = useI18n();
  const isEs = locale === "es";
  const [locations, setLocations] = useState<UnLocation[]>([]);
  const [filtered, setFiltered] = useState<UnLocation[]>([]);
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
        setFiltered(locs);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!search) {
      setFiltered(locations);
    } else {
      const q = search.toLowerCase();
      setFiltered(
        locations.filter(
          (l) =>
            l.locode.toLowerCase().includes(q) ||
            l.name.toLowerCase().includes(q) ||
            l.country.toLowerCase().includes(q)
        )
      );
    }
  }, [search, locations]);

  return (
    <div className="space-y-4 p-6">
      {!embedded && (
        <div className="rounded-2xl border bg-gradient-to-r from-primary/5 to-primary/10 p-6 shadow-sm">
          <div className="flex items-start justify-between">
            <div className="flex items-start gap-4">
              <MapPin className="h-8 w-8 text-cyan-600 flex-shrink-0 mt-1" />
              <div>
                <h1 className="text-2xl font-bold">
                  {isEs ? "Ubicaciones" : "Locations"}
                </h1>
                <p className="text-sm text-muted-foreground">
                  {isEs
                    ? "UN/LOCODE - Puertos, aeropuertos y puntos de transporte"
                    : "UN/LOCODE - Ports, airports & transport hubs"}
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
      )}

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
          <div className="rounded-lg border overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 border-b">
                <tr>
                  <th className="text-left p-3 font-semibold">
                    {isEs ? "LOCODE" : "LOCODE"}
                  </th>
                  <th className="text-left p-3 font-semibold">
                    {isEs ? "Ubicación" : "Location"}
                  </th>
                  <th className="text-left p-3 font-semibold">
                    {isEs ? "País" : "Country"}
                  </th>
                  <th className="text-left p-3 font-semibold">
                    {isEs ? "Coordenadas" : "Coordinates"}
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.slice(0, 100).map((loc) => (
                  <tr
                    key={loc.locode}
                    className="border-b hover:bg-muted/50 cursor-pointer"
                  >
                    <td className="p-3 font-mono text-primary">
                      {loc.locode}
                    </td>
                    <td className="p-3">{loc.name}</td>
                    <td className="p-3">{loc.country}</td>
                    <td className="p-3 text-xs text-muted-foreground">
                      {loc.coordinates}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
