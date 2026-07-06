import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { cn } from "@/lib/utils";
// ─── Detail Page Skeleton ───────────────────────────────────────────────────────
export function DetailPageSkeleton() {
    return (_jsxs("div", { className: "space-y-6 animate-pulse", children: [_jsxs("div", { className: "flex items-center gap-4", children: [_jsx("div", { className: "h-10 w-10 bg-muted rounded" }), _jsxs("div", { className: "space-y-2 flex-1", children: [_jsx("div", { className: "h-8 w-64 bg-muted rounded" }), _jsx("div", { className: "h-4 w-40 bg-muted rounded" })] }), _jsx("div", { className: "h-24 w-24 bg-muted rounded-full hidden lg:block" })] }), _jsx("div", { className: "grid grid-cols-2 md:grid-cols-4 gap-4", children: Array.from({ length: 4 }).map((_, i) => (_jsx("div", { className: "h-24 bg-muted rounded-lg" }, i))) }), _jsx("div", { className: "h-10 w-80 bg-muted rounded" }), _jsx("div", { className: "h-96 bg-muted rounded-lg" })] }));
}
// ─── Table Skeleton ─────────────────────────────────────────────────────────────
export function TableSkeleton({ rows = 5, cols = 6 }) {
    return (_jsx("div", { className: "animate-pulse", children: Array.from({ length: rows }).map((_, i) => (_jsx("div", { className: "flex items-center gap-4 px-4 py-3 border-b", children: Array.from({ length: cols }).map((_, j) => (_jsx("div", { className: cn("h-4 bg-muted rounded", j === 0 ? "w-1/4" : j === cols - 1 ? "w-16" : "w-1/6") }, j))) }, i))) }));
}
// ─── KPI Cards Skeleton ─────────────────────────────────────────────────────────
export function KPICardsSkeleton({ count = 4 }) {
    return (_jsx("div", { className: cn("grid gap-4 animate-pulse", `grid-cols-2 lg:grid-cols-${Math.min(count, 4)}`), children: Array.from({ length: count }).map((_, i) => (_jsx("div", { className: "rounded-lg border bg-card p-4", children: _jsxs("div", { className: "flex items-center gap-3", children: [_jsx("div", { className: "h-10 w-10 bg-muted rounded-lg" }), _jsxs("div", { className: "space-y-2 flex-1", children: [_jsx("div", { className: "h-3 w-20 bg-muted rounded" }), _jsx("div", { className: "h-6 w-16 bg-muted rounded" })] })] }) }, i))) }));
}
