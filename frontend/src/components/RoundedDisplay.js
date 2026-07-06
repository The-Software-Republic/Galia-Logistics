import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { cn, formatCurrency } from "@/lib/utils";
export function RoundedDisplay({ value, label, colorClass = "border-primary/20 bg-primary/5" }) {
    return (_jsxs("div", { className: "flex flex-col items-center gap-1", children: [_jsx("div", { className: cn("flex items-center justify-center w-24 h-24 rounded-full border-4", colorClass), children: _jsx("span", { className: "text-2xl font-bold text-primary", children: formatCurrency(value).replace("€", "") }) }), _jsx("span", { className: "text-sm font-medium text-muted-foreground", children: label })] }));
}
