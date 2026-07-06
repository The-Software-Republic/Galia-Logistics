import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, } from "@/components/ui/select";
import { ChevronLeft, ChevronRight } from "lucide-react";
export function DataTable({ data, columns, loading, totalCount, page, pageSize, onPageChange, onPageSizeChange, pageSizeOptions = [10, 25, 50], onRowClick, }) {
    const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
    const startItem = totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
    const endItem = Math.min(page * pageSize, totalCount);
    if (loading) {
        return (_jsx("div", { className: "w-full space-y-3", children: _jsx("div", { className: "rounded-md border", children: _jsxs(Table, { children: [_jsx(TableHeader, { children: _jsx(TableRow, { children: columns.map((col) => (_jsx(TableHead, { children: col.label }, col.key))) }) }), _jsx(TableBody, { children: Array.from({ length: pageSize > 5 ? 5 : pageSize }).map((_, rowIdx) => (_jsx(TableRow, { children: columns.map((col) => (_jsx(TableCell, { children: _jsx("div", { className: "h-4 w-3/4 animate-pulse rounded bg-muted" }) }, col.key))) }, rowIdx))) })] }) }) }));
    }
    if (data.length === 0) {
        return (_jsx("div", { className: "w-full", children: _jsx("div", { className: "rounded-md border", children: _jsxs(Table, { children: [_jsx(TableHeader, { children: _jsx(TableRow, { children: columns.map((col) => (_jsx(TableHead, { children: col.label }, col.key))) }) }), _jsx(TableBody, { children: _jsx(TableRow, { children: _jsx(TableCell, { colSpan: columns.length, className: "h-24 text-center text-muted-foreground", children: "No se encontraron resultados." }) }) })] }) }) }));
    }
    return (_jsxs("div", { className: "w-full space-y-4", children: [_jsx("div", { className: "rounded-md border", children: _jsxs(Table, { children: [_jsx(TableHeader, { children: _jsx(TableRow, { children: columns.map((col) => (_jsx(TableHead, { children: col.label }, col.key))) }) }), _jsx(TableBody, { children: data.map((item, rowIdx) => (_jsx(TableRow, { className: onRowClick ? "cursor-pointer hover:bg-muted/50" : "", onClick: () => onRowClick?.(item), children: columns.map((col) => (_jsx(TableCell, { children: col.render
                                        ? col.render(item)
                                        : String(item[col.key] ?? "") }, col.key))) }, item.id ?? rowIdx))) })] }) }), _jsxs("div", { className: "flex items-center justify-between px-2", children: [_jsx("div", { className: "flex items-center gap-2 text-sm text-muted-foreground", children: _jsxs("span", { children: ["Mostrando ", startItem, "-", endItem, " de ", totalCount] }) }), _jsxs("div", { className: "flex items-center gap-4", children: [_jsxs("div", { className: "flex items-center gap-2", children: [_jsx("span", { className: "text-sm text-muted-foreground", children: "Filas por pagina" }), _jsxs(Select, { value: String(pageSize), onValueChange: (val) => {
                                            onPageSizeChange(Number(val));
                                            onPageChange(1);
                                        }, children: [_jsx(SelectTrigger, { className: "w-[70px]", children: _jsx(SelectValue, {}) }), _jsx(SelectContent, { children: pageSizeOptions.map((opt) => (_jsx(SelectItem, { value: String(opt), children: opt }, opt))) })] })] }), _jsxs("div", { className: "flex items-center gap-1", children: [_jsx(Button, { variant: "outline", size: "icon", disabled: page <= 1, onClick: () => onPageChange(page - 1), "aria-label": "Pagina anterior", children: _jsx(ChevronLeft, { className: "h-4 w-4" }) }), _jsxs("span", { className: "min-w-[80px] text-center text-sm text-muted-foreground", children: [page, " / ", totalPages] }), _jsx(Button, { variant: "outline", size: "icon", disabled: page >= totalPages, onClick: () => onPageChange(page + 1), "aria-label": "Pagina siguiente", children: _jsx(ChevronRight, { className: "h-4 w-4" }) })] })] })] })] }));
}
