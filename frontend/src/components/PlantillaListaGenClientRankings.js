import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo } from "react";
import { Award } from "lucide-react";
import * as XLSX from "xlsx";
import { PlantillaListaGen } from "@/components/PlantillaListaGen";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";
export function PlantillaListaGenClientRankings({ items, isEs = false, }) {
    const columns = useMemo(() => [
        {
            key: "business_name",
            label: isEs ? "Cliente" : "Client",
            width: 250,
            sortable: true,
        },
        {
            key: "total_revenue",
            label: isEs ? "Ingresos" : "Revenue",
            width: 150,
            sortable: true,
            render: (value) => formatCurrency(value),
        },
        {
            key: "health_score",
            label: isEs ? "Salud" : "Health",
            width: 120,
            sortable: true,
            render: (value) => (_jsxs("div", { className: "flex items-center gap-2", children: [_jsx("div", { className: "flex-1 h-1.5 bg-muted rounded-full overflow-hidden min-w-[60px]", children: _jsx("div", { className: "h-full rounded-full bg-primary", style: { width: `${Math.min(value, 100)}%` } }) }), _jsx(Badge, { variant: value >= 70 ? "success" : value >= 40 ? "warning" : "danger", className: "text-[9px] px-1.5 whitespace-nowrap", children: value })] })),
        },
        {
            key: "risk_status",
            label: isEs ? "Riesgo" : "Risk",
            width: 100,
            sortable: true,
            render: (value) => (_jsx(Badge, { variant: value === "GREEN" ? "success" : value === "YELLOW" ? "warning" : "danger", className: "text-[9px] px-1.5", children: value })),
        },
    ], [isEs]);
    const handleExport = (format, exportItems) => {
        const data = exportItems.map((item) => ({
            [isEs ? "Cliente" : "Client"]: item.business_name,
            [isEs ? "Ingresos" : "Revenue"]: item.total_revenue,
            [isEs ? "Salud" : "Health"]: item.health_score,
            [isEs ? "Riesgo" : "Risk"]: item.risk_status,
        }));
        if (format === "json") {
            const json = JSON.stringify(data, null, 2);
            const blob = new Blob([json], { type: "application/json" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = "client-rankings.json";
            a.click();
            URL.revokeObjectURL(url);
        }
        else if (format === "csv") {
            const csv = [
                Object.keys(data[0]).join(","),
                ...data.map((row) => Object.values(row)
                    .map((v) => typeof v === "string" && v.includes(",") ? `"${v}"` : v)
                    .join(",")),
            ].join("\n");
            const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = "client-rankings.csv";
            a.click();
            URL.revokeObjectURL(url);
        }
        else if (format === "xlsx") {
            const ws = XLSX.utils.json_to_sheet(data);
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, "Rankings");
            XLSX.writeFile(wb, "client-rankings.xlsx");
        }
    };
    return (_jsx(PlantillaListaGen, { items: items, columns: columns, title: isEs ? "Ranking de clientes" : "Client ranking", description: isEs
            ? "Top 10 por ingresos con health score"
            : "Top 10 by revenue with health score", icon: _jsx(Award, { className: "h-5 w-5 text-amber-500" }), getItemId: (item) => item.id, pageSize: 10, labels: {
            search: isEs ? "Buscar cliente..." : "Search client...",
            noResults: isEs ? "No se encontraron clientes." : "No clients found.",
        }, onExport: handleExport }));
}
