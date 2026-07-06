import { Children, cloneElement, isValidElement, useRef, type MouseEvent, type ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ChevronsUpDown, Plus, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { useI18n } from "@/i18n";

export type ListStat = {
  label: string;
  value: ReactNode;
};

export type ListFilter = {
  key: string;
  node: ReactNode;
};

export type ListAction = {
  label: string;
  onClick: () => void;
  icon?: ReactNode;
  disabled?: boolean;
  variant?: "default" | "outline";
  title?: string;
};

export type ListColumn = {
  key: string;
  label: string;
  sortable?: boolean;
};

interface PaginaListaGenProps {
  eyebrow: string;
  title: string;
  icon?: ReactNode;
  description?: ReactNode;
  stats?: ListStat[];
  actions?: ListAction[];
  searchValue: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  filters?: ListFilter[];
  pageSize?: number;
  pageSizeOptions?: number[];
  onPageSizeChange?: (value: number) => void;
  resetLabel?: string;
  onReset?: () => void;
  tableTitle: string;
  tableDescription?: ReactNode;
  totalCount: number;
  page: number;
  totalPages: number;
  onPrevPage: () => void;
  onNextPage: () => void;
  columns: ListColumn[];
  sortKey?: string;
  sortDirection?: "asc" | "desc";
  onSortChange?: (key: string) => void;
  children: ReactNode;
  emptyState?: ReactNode;
  footer?: ReactNode;
  onRowDoubleClick?: (index: number) => void;
  onRowLongPress?: (index: number) => void;
  prevLabel?: string;
  nextLabel?: string;
  resultsLabel?: string;
  hideHeader?: boolean;
}

export function PaginaListaGen({
  eyebrow,
  title,
  icon,
  description,
  stats = [],
  actions = [],
  searchValue,
  onSearchChange,
  searchPlaceholder = "Search by any column...",
  filters = [],
  pageSize,
  pageSizeOptions = [15, 30, 50],
  onPageSizeChange,
  resetLabel = "Reset",
  onReset,
  tableTitle,
  tableDescription,
  totalCount,
  page,
  totalPages,
  onPrevPage,
  onNextPage,
  columns,
  sortKey,
  sortDirection,
  onSortChange,
  children,
  emptyState,
  footer,
  onRowDoubleClick,
  onRowLongPress,
  prevLabel = "Prev",
  nextLabel = "Next",
  resultsLabel = "results",
  hideHeader = false,
}: PaginaListaGenProps) {
  const { t, locale } = useI18n();
  const pressTimer = useRef<number | null>(null);
  const pressStartAt = useRef<number | null>(null);
  const isEs = locale === "es";
  function clearPressTimer() {
    if (pressTimer.current) window.clearTimeout(pressTimer.current);
    pressTimer.current = null;
    pressStartAt.current = null;
  }
  return (
    <div className="space-y-6 p-4 sm:p-6">
      {hideHeader ? null : <div className="rounded-2xl border bg-gradient-to-r from-primary/5 to-primary/10 p-6 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-4xl">
            <div className="inline-flex items-center gap-2 rounded-full border bg-background px-3 py-1 text-xs font-medium text-muted-foreground">
              <span className="text-base leading-none">▣</span>
              {eyebrow}
            </div>
            <div className="mt-3 flex items-start gap-3">
              {icon ? <span className="mt-1 shrink-0 text-primary [&>svg]:h-7 [&>svg]:w-7">{icon}</span> : null}
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">{title}</h1>
                {description ? <div className="mt-1 max-w-4xl text-sm text-muted-foreground">{description}</div> : null}
              </div>
            </div>
          </div>
        <div className="flex w-full flex-wrap gap-2 lg:w-auto lg:justify-end">
            {actions.some((action) => action.label.startsWith("Export")) ? (
              <details className="relative">
                <summary className="inline-flex h-10 cursor-pointer list-none items-center justify-center rounded-md border px-3 text-sm font-medium hover:bg-accent">{isEs ? "Exportar" : "Export"}</summary>
                <div className="absolute right-0 top-full z-20 mt-2 w-36 rounded-md border bg-card p-1 shadow-lg">
                  {actions.filter((action) => action.label.startsWith("Export")).map((action) => (
                    <button
                      key={action.label}
                      className="flex w-full items-center gap-2 rounded-sm px-3 py-2 text-left text-sm hover:bg-accent disabled:opacity-40"
                      onClick={action.onClick}
                      disabled={action.disabled}
                      type="button"
                    >
                      {action.icon ? <span className="inline-flex">{action.icon}</span> : null}
                      {action.label.replace(/^Export\s*/, "")}
                    </button>
                  ))}
                </div>
              </details>
            ) : null}
            {actions.some((action) => action.label.startsWith("New")) ? (
              actions.filter((action) => action.label.startsWith("New")).map((action) => (
                <Button key={action.label} className="flex-1 sm:flex-none" variant={action.variant ?? "default"} onClick={action.onClick} disabled={action.disabled} title={action.title} aria-label={action.label}>
                  {action.icon ?? <span className="inline-flex"><Plus className="h-4 w-4" /></span>}
                </Button>
              ))
            ) : null}
            {actions.filter((action) => !action.label.startsWith("Export") && !action.label.startsWith("New")).map((action) => (
              <Button key={action.label} className="flex-1 sm:flex-none" variant={action.variant ?? "outline"} onClick={action.onClick} disabled={action.disabled} title={action.title}>
                {action.icon ? <span className="mr-2 inline-flex">{action.icon}</span> : null}
                {action.label}
              </Button>
            ))}
          </div>
        </div>

        {stats.length ? (
          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map((stat) => (
              <div key={stat.label} className="rounded-xl border bg-background/80 p-3">
                <div className="text-xs uppercase text-muted-foreground">{stat.label}</div>
                <div className="mt-1 text-2xl font-semibold">{stat.value}</div>
              </div>
            ))}
          </div>
        ) : null}
      </div>}

      <div className="grid gap-3 rounded-2xl border bg-background p-4 shadow-sm md:grid-cols-[1.6fr_auto_auto_auto]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input className="pl-9" placeholder={searchPlaceholder === "Search by any column..." ? t("common.search") : searchPlaceholder} value={searchValue} onChange={(e) => onSearchChange(e.target.value)} />
        </div>
        {filters.map((filter) => (
          <div key={filter.key} className="min-w-0">
            {filter.node}
          </div>
        ))}
        {typeof pageSize === "number" && onPageSizeChange ? (
          <select className="w-full rounded-xl border bg-background px-3 py-2 font-sans text-[15px] md:w-fit" value={pageSize} onChange={(e) => onPageSizeChange(Number(e.target.value))}>
            {pageSizeOptions.map((option) => (
              <option key={option} value={option}>{option} {isEs ? "por página" : "per page"}</option>
            ))}
          </select>
        ) : null}
        {onReset ? <Button className="w-full md:w-auto" variant="outline" onClick={onReset}>{resetLabel === "Reset" ? (isEs ? "Restablecer" : "Reset") : resetLabel}</Button> : null}
      </div>

      <div className="overflow-hidden rounded-2xl border bg-background shadow-sm">
        <div className="flex flex-col gap-3 border-b px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-medium">{tableTitle}</h2>
            {tableDescription ? <p className="text-sm text-muted-foreground">{tableDescription}</p> : null}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Badge variant="secondary">{`${totalCount} ${resultsLabel}`}</Badge>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" size="sm" onClick={onPrevPage} disabled={page <= 1}>{prevLabel}</Button>
              <span className="text-xs text-muted-foreground">{page} / {totalPages}</span>
              <Button variant="outline" size="sm" onClick={onNextPage} disabled={page >= totalPages}>{nextLabel}</Button>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-[780px] md:min-w-full text-left text-sm">
            <thead className="sticky top-0 bg-muted/40 text-xs uppercase text-muted-foreground">
              <tr>
                {columns.map((column) => (
                  <th key={column.key} className="whitespace-nowrap border-b px-4 py-3">
                    <button
                      className={cn("inline-flex items-center gap-1 font-medium hover:text-foreground", column.sortable ? "text-muted-foreground" : "cursor-default text-muted-foreground/70")}
                      onClick={column.sortable && onSortChange ? () => onSortChange(column.key) : undefined}
                      type="button"
                      disabled={!column.sortable || !onSortChange}
                    >
                      {column.label}
                      {column.sortable ? (
                        <ChevronsUpDown className={cn("h-3.5 w-3.5", sortKey === column.key && sortDirection === "desc" ? "rotate-180" : sortKey === column.key ? "" : "opacity-30")} />
                      ) : null}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Children.map(children, (child, index) => {
                if (!isValidElement(child)) return child;
                const hasRowHandlers = typeof onRowDoubleClick === "function" || typeof onRowLongPress === "function";
                if (!hasRowHandlers) return child;
                return cloneElement(child as any, {
                  onDoubleClick: typeof onRowDoubleClick === "function" ? () => onRowDoubleClick(index) : undefined,
                  className: cn((child.props as any).className, "transition-colors hover:bg-muted/40", hasRowHandlers && "cursor-pointer"),
                  onMouseDown: typeof onRowLongPress === "function" ? (event: MouseEvent) => {
                    (child.props as any).onMouseDown?.(event);
                    pressStartAt.current = Date.now();
                    pressTimer.current = window.setTimeout(() => onRowLongPress(index), 1200);
                  } : (child.props as any).onMouseDown,
                  onMouseUp: typeof onRowLongPress === "function" ? (event: MouseEvent) => {
                    (child.props as any).onMouseUp?.(event);
                    clearPressTimer();
                  } : (child.props as any).onMouseUp,
                  onMouseLeave: typeof onRowLongPress === "function" ? (event: MouseEvent) => {
                    (child.props as any).onMouseLeave?.(event);
                    clearPressTimer();
                  } : (child.props as any).onMouseLeave,
                  onTouchStart: typeof onRowLongPress === "function" ? (event: any) => {
                    (child.props as any).onTouchStart?.(event);
                    pressStartAt.current = Date.now();
                    pressTimer.current = window.setTimeout(() => onRowLongPress(index), 1200);
                  } : (child.props as any).onTouchStart,
                  onTouchEnd: typeof onRowLongPress === "function" ? (event: any) => {
                    (child.props as any).onTouchEnd?.(event);
                    clearPressTimer();
                  } : (child.props as any).onTouchEnd,
                  onTouchCancel: typeof onRowLongPress === "function" ? (event: any) => {
                    (child.props as any).onTouchCancel?.(event);
                    clearPressTimer();
                  } : (child.props as any).onTouchCancel,
                });
              })}
            </tbody>
          </table>
        </div>

        {emptyState ? emptyState : null}
      </div>

      {footer ? <div>{footer}</div> : null}
    </div>
  );
}
