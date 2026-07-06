import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Children, cloneElement, isValidElement, useRef } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ChevronsUpDown, Plus, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { useI18n } from "@/i18n";
export function PaginaListaGen({ eyebrow, title, icon, description, stats = [], actions = [], searchValue, onSearchChange, searchPlaceholder = "Search by any column...", filters = [], pageSize, pageSizeOptions = [15, 30, 50], onPageSizeChange, resetLabel = "Reset", onReset, tableTitle, tableDescription, totalCount, page, totalPages, onPrevPage, onNextPage, columns, sortKey, sortDirection, onSortChange, children, emptyState, footer, onRowDoubleClick, onRowLongPress, prevLabel = "Prev", nextLabel = "Next", resultsLabel = "results", hideHeader = false, }) {
    const { t, locale } = useI18n();
    const pressTimer = useRef(null);
    const pressStartAt = useRef(null);
    const isEs = locale === "es";
    function clearPressTimer() {
        if (pressTimer.current)
            window.clearTimeout(pressTimer.current);
        pressTimer.current = null;
        pressStartAt.current = null;
    }
    return (_jsxs("div", { className: "space-y-6 p-4 sm:p-6", children: [hideHeader ? null : _jsxs("div", { className: "rounded-2xl border bg-gradient-to-r from-primary/5 to-primary/10 p-6 shadow-sm", children: [_jsxs("div", { className: "flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between", children: [_jsxs("div", { className: "max-w-4xl", children: [_jsxs("div", { className: "inline-flex items-center gap-2 rounded-full border bg-background px-3 py-1 text-xs font-medium text-muted-foreground", children: [_jsx("span", { className: "text-base leading-none", children: "\u25A3" }), eyebrow] }), _jsxs("div", { className: "mt-3 flex items-start gap-3", children: [icon ? _jsx("span", { className: "mt-1 shrink-0 text-primary [&>svg]:h-7 [&>svg]:w-7", children: icon }) : null, _jsxs("div", { children: [_jsx("h1", { className: "text-2xl font-bold tracking-tight text-foreground sm:text-3xl", children: title }), description ? _jsx("div", { className: "mt-1 max-w-4xl text-sm text-muted-foreground", children: description }) : null] })] })] }), _jsxs("div", { className: "flex w-full flex-wrap gap-2 lg:w-auto lg:justify-end", children: [actions.some((action) => action.label.startsWith("Export")) ? (_jsxs("details", { className: "relative", children: [_jsx("summary", { className: "inline-flex h-10 cursor-pointer list-none items-center justify-center rounded-md border px-3 text-sm font-medium hover:bg-accent", children: isEs ? "Exportar" : "Export" }), _jsx("div", { className: "absolute right-0 top-full z-20 mt-2 w-36 rounded-md border bg-card p-1 shadow-lg", children: actions.filter((action) => action.label.startsWith("Export")).map((action) => (_jsxs("button", { className: "flex w-full items-center gap-2 rounded-sm px-3 py-2 text-left text-sm hover:bg-accent disabled:opacity-40", onClick: action.onClick, disabled: action.disabled, type: "button", children: [action.icon ? _jsx("span", { className: "inline-flex", children: action.icon }) : null, action.label.replace(/^Export\s*/, "")] }, action.label))) })] })) : null, actions.some((action) => action.label.startsWith("New")) ? (actions.filter((action) => action.label.startsWith("New")).map((action) => (_jsx(Button, { className: "flex-1 sm:flex-none", variant: action.variant ?? "default", onClick: action.onClick, disabled: action.disabled, title: action.title, "aria-label": action.label, children: action.icon ?? _jsx("span", { className: "inline-flex", children: _jsx(Plus, { className: "h-4 w-4" }) }) }, action.label)))) : null, actions.filter((action) => !action.label.startsWith("Export") && !action.label.startsWith("New")).map((action) => (_jsxs(Button, { className: "flex-1 sm:flex-none", variant: action.variant ?? "outline", onClick: action.onClick, disabled: action.disabled, title: action.title, children: [action.icon ? _jsx("span", { className: "mr-2 inline-flex", children: action.icon }) : null, action.label] }, action.label)))] })] }), stats.length ? (_jsx("div", { className: "mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4", children: stats.map((stat) => (_jsxs("div", { className: "rounded-xl border bg-background/80 p-3", children: [_jsx("div", { className: "text-xs uppercase text-muted-foreground", children: stat.label }), _jsx("div", { className: "mt-1 text-2xl font-semibold", children: stat.value })] }, stat.label))) })) : null] }), _jsxs("div", { className: "grid gap-3 rounded-2xl border bg-background p-4 shadow-sm md:grid-cols-[1.6fr_auto_auto_auto]", children: [_jsxs("div", { className: "relative", children: [_jsx(Search, { className: "pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-foreground" }), _jsx(Input, { className: "pl-9", placeholder: searchPlaceholder === "Search by any column..." ? t("common.search") : searchPlaceholder, value: searchValue, onChange: (e) => onSearchChange(e.target.value) })] }), filters.map((filter) => (_jsx("div", { className: "min-w-0", children: filter.node }, filter.key))), typeof pageSize === "number" && onPageSizeChange ? (_jsx("select", { className: "w-full rounded-xl border bg-background px-3 py-2 font-sans text-[15px] md:w-fit", value: pageSize, onChange: (e) => onPageSizeChange(Number(e.target.value)), children: pageSizeOptions.map((option) => (_jsxs("option", { value: option, children: [option, " ", isEs ? "por página" : "per page"] }, option))) })) : null, onReset ? _jsx(Button, { className: "w-full md:w-auto", variant: "outline", onClick: onReset, children: resetLabel === "Reset" ? (isEs ? "Restablecer" : "Reset") : resetLabel }) : null] }), _jsxs("div", { className: "overflow-hidden rounded-2xl border bg-background shadow-sm", children: [_jsxs("div", { className: "flex flex-col gap-3 border-b px-4 py-3 sm:flex-row sm:items-center sm:justify-between", children: [_jsxs("div", { children: [_jsx("h2", { className: "font-medium", children: tableTitle }), tableDescription ? _jsx("p", { className: "text-sm text-muted-foreground", children: tableDescription }) : null] }), _jsxs("div", { className: "flex flex-wrap items-center gap-3", children: [_jsx(Badge, { variant: "secondary", children: `${totalCount} ${resultsLabel}` }), _jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [_jsx(Button, { variant: "outline", size: "sm", onClick: onPrevPage, disabled: page <= 1, children: prevLabel }), _jsxs("span", { className: "text-xs text-muted-foreground", children: [page, " / ", totalPages] }), _jsx(Button, { variant: "outline", size: "sm", onClick: onNextPage, disabled: page >= totalPages, children: nextLabel })] })] })] }), _jsx("div", { className: "overflow-x-auto", children: _jsxs("table", { className: "min-w-[780px] md:min-w-full text-left text-sm", children: [_jsx("thead", { className: "sticky top-0 bg-muted/40 text-xs uppercase text-muted-foreground", children: _jsx("tr", { children: columns.map((column) => (_jsx("th", { className: "whitespace-nowrap border-b px-4 py-3", children: _jsxs("button", { className: cn("inline-flex items-center gap-1 font-medium hover:text-foreground", column.sortable ? "text-muted-foreground" : "cursor-default text-muted-foreground/70"), onClick: column.sortable && onSortChange ? () => onSortChange(column.key) : undefined, type: "button", disabled: !column.sortable || !onSortChange, children: [column.label, column.sortable ? (_jsx(ChevronsUpDown, { className: cn("h-3.5 w-3.5", sortKey === column.key && sortDirection === "desc" ? "rotate-180" : sortKey === column.key ? "" : "opacity-30") })) : null] }) }, column.key))) }) }), _jsx("tbody", { children: Children.map(children, (child, index) => {
                                        if (!isValidElement(child))
                                            return child;
                                        const hasRowHandlers = typeof onRowDoubleClick === "function" || typeof onRowLongPress === "function";
                                        if (!hasRowHandlers)
                                            return child;
                                        return cloneElement(child, {
                                            onDoubleClick: typeof onRowDoubleClick === "function" ? () => onRowDoubleClick(index) : undefined,
                                            className: cn(child.props.className, "transition-colors hover:bg-muted/40", hasRowHandlers && "cursor-pointer"),
                                            onMouseDown: typeof onRowLongPress === "function" ? (event) => {
                                                child.props.onMouseDown?.(event);
                                                pressStartAt.current = Date.now();
                                                pressTimer.current = window.setTimeout(() => onRowLongPress(index), 1200);
                                            } : child.props.onMouseDown,
                                            onMouseUp: typeof onRowLongPress === "function" ? (event) => {
                                                child.props.onMouseUp?.(event);
                                                clearPressTimer();
                                            } : child.props.onMouseUp,
                                            onMouseLeave: typeof onRowLongPress === "function" ? (event) => {
                                                child.props.onMouseLeave?.(event);
                                                clearPressTimer();
                                            } : child.props.onMouseLeave,
                                            onTouchStart: typeof onRowLongPress === "function" ? (event) => {
                                                child.props.onTouchStart?.(event);
                                                pressStartAt.current = Date.now();
                                                pressTimer.current = window.setTimeout(() => onRowLongPress(index), 1200);
                                            } : child.props.onTouchStart,
                                            onTouchEnd: typeof onRowLongPress === "function" ? (event) => {
                                                child.props.onTouchEnd?.(event);
                                                clearPressTimer();
                                            } : child.props.onTouchEnd,
                                            onTouchCancel: typeof onRowLongPress === "function" ? (event) => {
                                                child.props.onTouchCancel?.(event);
                                                clearPressTimer();
                                            } : child.props.onTouchCancel,
                                        });
                                    }) })] }) }), emptyState ? emptyState : null] }), footer ? _jsx("div", { children: footer }) : null] }));
}
