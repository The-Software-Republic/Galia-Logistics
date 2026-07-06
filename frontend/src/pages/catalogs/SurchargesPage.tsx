import { useEffect, useState } from "react";
import { useI18n } from "@/i18n";
import { Input } from "@/components/ui/input";
import { PlantillaListaGen } from "@/components/PlantillaListaGen";
import { Search, Zap } from "lucide-react";
import { CatalogPage } from "@/components/CatalogPage";

interface Surcharge { id: string; code: string; name: string; mode: string; unit: string; is_mandatory: boolean; description: string; }

const modeColor: Record<string, string> = {
  SEA: "bg-blue-100 text-blue-700", AIR: "bg-sky-100 text-sky-700",
  ROAD: "bg-amber-100 text-amber-700", RAIL: "bg-purple-100 text-purple-700",
  "": "bg-gray-100 text-gray-600",
};

export default function SurchargesPage({ embedded = false }: { embedded?: boolean }) {
  const { locale } = useI18n();
  const isEs = locale === "es";
  const [items, setItems] = useState<Surcharge[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(!embedded);
  return (
    <CatalogPage<Surcharge>
      eyebrow="Reference Data"
      title="Surcharge Catalog"
      description="Industry-standard surcharges and fees for tariff line building (THC, BAF, VGM, FSC…)."
      endpoint="/surcharge-catalog/"
      searchFields={(s) => `${s.code} ${s.name} ${s.mode} ${s.description}`}
      columns={[
        { key: "code", label: "Code" },
        { key: "name", label: "Name" },
        { key: "mode", label: "Mode" },
        { key: "unit", label: "Unit" },
        { key: "mandatory", label: "Mandatory" },
        { key: "desc", label: "Description" },
      ]}
      canCreate canEdit
      emptyForm={{ code: "", name: "", mode: "", unit: "per_container", is_mandatory: false, description: "" }}
      formTitle="Surcharge"
      renderForm={(form, set) => (
        <>
          <input className="w-full border rounded px-3 py-2 font-mono" placeholder="Code (e.g. THC)" value={(form as any).code ?? ""} onChange={(e) => set((p: any) => ({ ...p, code: e.target.value.toUpperCase() }))} />
          <input className="w-full border rounded px-3 py-2" placeholder="Name" value={(form as any).name ?? ""} onChange={(e) => set((p: any) => ({ ...p, name: e.target.value }))} />
          <select className="w-full border rounded px-3 py-2" value={(form as any).mode ?? ""} onChange={(e) => set((p: any) => ({ ...p, mode: e.target.value }))}>
            <option value="">All modes</option>
            {["SEA","AIR","ROAD","RAIL"].map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
          <select className="w-full border rounded px-3 py-2" value={(form as any).unit ?? "per_container"} onChange={(e) => set((p: any) => ({ ...p, unit: e.target.value }))}>
            {["per_bl","per_container","per_teu","per_kg","per_cbm","flat","percent"].map((u) => <option key={u} value={u}>{u}</option>)}
          </select>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={(form as any).is_mandatory ?? false} onChange={(e) => set((p: any) => ({ ...p, is_mandatory: e.target.checked }))} />
            Mandatory
          </label>
          <textarea className="w-full border rounded px-3 py-2 text-sm" rows={2} placeholder="Description" value={(form as any).description ?? ""} onChange={(e) => set((p: any) => ({ ...p, description: e.target.value }))} />
        </>
      )}
      renderRow={(s, onEdit) => (
        <tr key={s.id} className="border-b last:border-0">
          <td className="px-4 py-3 font-mono font-bold">{s.code}</td>
          <td className="px-4 py-3 text-sm">{s.name}</td>
          <td className="px-4 py-3">
            <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${modeColor[s.mode] ?? modeColor[""]}`}>
              {s.mode || "ALL"}
            </span>
          </td>
          <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{s.unit}</td>
          <td className="px-4 py-3">
            {s.is_mandatory
              ? <span className="rounded-full bg-red-100 text-red-700 px-2 py-0.5 text-xs">Required</span>
              : <span className="rounded-full bg-gray-100 text-gray-500 px-2 py-0.5 text-xs">Optional</span>}
          </td>
          <td className="px-4 py-3 text-xs text-muted-foreground">{s.description}</td>
          {onEdit && <td className="px-4 py-3"><button className="text-xs border rounded px-2 py-1" onClick={() => onEdit(s)}>Edit</button></td>}
        </tr>
      )}
    />
  );
}
