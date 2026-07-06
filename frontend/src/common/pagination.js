import { jsxs as _jsxs, jsx as _jsx } from "react/jsx-runtime";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
export function Pagination({ pagination, className }) {
    const { page, totalPages, count, startItem, endItem, pageNumbers, setPage } = pagination;
    if (count === 0)
        return null;
    return (_jsxs("div", { className: `flex items-center justify-between border-t px-4 py-3 ${className ?? ""}`, children: [_jsxs("p", { className: "text-sm text-muted-foreground", children: ["Mostrando ", startItem, "-", endItem, " de ", count, " resultados"] }), _jsxs("div", { className: "flex items-center gap-1", children: [_jsx(Button, { variant: "outline", size: "icon", disabled: page <= 1, onClick: () => setPage(p => p - 1), children: _jsx(ChevronLeft, { className: "h-4 w-4" }) }), pageNumbers.map((p, idx) => p === "ellipsis" ? (_jsx("span", { className: "px-2 text-muted-foreground", children: "..." }, `ellipsis-${idx}`)) : (_jsx(Button, { variant: p === page ? "default" : "outline", size: "icon", onClick: () => setPage(p), children: p }, p))), _jsx(Button, { variant: "outline", size: "icon", disabled: page >= totalPages, onClick: () => setPage(p => p + 1), children: _jsx(ChevronRight, { className: "h-4 w-4" }) })] })] }));
}
