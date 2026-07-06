import { useState, useMemo, useCallback, useEffect, useRef } from "react";
import { Plus, Search, Download, Eye, PencilLine, Copy, Trash2, ChevronLeft, ChevronRight, ArrowUpDown, ArrowUp, ArrowDown, X } from "lucide-react";
import * as XLSX from "xlsx";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export interface Column<T> {
  key: string;
  label: string;
  width?: number | string;
  sortable?: boolean;
  render?: (value: any, item: T) => React.ReactNode;
  mobileOrder?: number; // 0-1 for display on mobile card
}

export interface PlantillaListaGenProps<T> {
  items: T[];
  loading?: boolean;
  columns: Column<T>[];
  title: string;
  description?: string;
  icon?: React.ReactNode;
  onSearch?: (q: string) => void;
  onCreate?: () => void;
  onEdit?: (item: T) => void;
  onView?: (item: T) => void;
  onClone?: (item: T) => void;
  onDelete?: (item: T) => void;
  onDoubleClick?: (item: T) => void;
  onExport?: (format: "json" | "csv" | "xlsx", items: T[]) => void;
  getItemId?: (item: T) => string;
  pageSize?: number;
  totalItems?: number;
  page?: number;
  onPageChange?: (page: number) => void;
  hideHeader?: boolean;
  labels?: Partial<{
    search: string;
    create: string;
    export: string;
    selected: string;
    deleteSelected: string;
    noResults: string;
  }>;
}

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

export function PlantillaListaGen<T extends Record<string, any>>({
  items = [],
  loading = false,
  columns,
  title,
  description,
  icon,
  onSearch,
  onCreate,
  onEdit,
  onView,
  onClone,
  onDelete,
  onDoubleClick,
  onExport,
  getItemId = (item: T) => String(item.id ?? item.code ?? JSON.stringify(item)),
  pageSize = 50,
  totalItems,
  page: controlledPage,
  onPageChange,
  hideHeader = false,
  labels = {},
}: PlantillaListaGenProps<T>) {
  const L = {
    search: "Buscar...",
    create: "Nuevo",
    export: "Exportar",
    selected: "seleccionados",
    deleteSelected: "Eliminar selección",
    noResults: "No se encontraron resultados.",
    ...labels,
  };

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [localPage, setLocalPage] = useState(1);
  const page = controlledPage ?? localPage;
  const setPage = (next: React.SetStateAction<number>) => {
    const value = typeof next === "function" ? next(page) : next;
    if (onPageChange) onPageChange(value);
    else setLocalPage(value);
  };
  const [exportOpen, setExportOpen] = useState(false);
  const exportRef = useRef<HTMLDivElement>(null);
  const holdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Close export dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (exportRef.current && !exportRef.current.contains(e.target as Node)) setExportOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Notify parent of search
  useEffect(() => {
    onSearch?.(debouncedSearch);
  }, [debouncedSearch]);

  // Reset page on search
  useEffect(() => {
    setPage(1);
  }, [debouncedSearch]);

  const sorted = useMemo(() => {
    if (!sortKey) return items;
    return [...items].sort((a, b) => {
      const av = a[sortKey] ?? "";
      const bv = b[sortKey] ?? "";
      const cmp = String(av).localeCompare(String(bv), undefined, { numeric: true });
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [items, sortKey, sortDir]);

  const filtered = useMemo(() => {
    if (!debouncedSearch || onSearch) return sorted;
    const q = debouncedSearch.toLowerCase();
    return sorted.filter((item) =>
      columns.some((col) => String(item[col.key] ?? "").toLowerCase().includes(q))
    );
  }, [sorted, debouncedSearch, onSearch, columns]);

  const itemCount = totalItems ?? filtered.length;
  const totalPages = Math.max(1, Math.ceil(itemCount / pageSize));
  const paginated = useMemo(
    () => (totalItems === undefined ? filtered.slice((page - 1) * pageSize, page * pageSize) : filtered),
    [filtered, page, pageSize, totalItems]
  );

  const handleSort = useCallback((key: string) => {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  }, [sortKey]);

  const handleSelectAll = useCallback(() => {
    if (paginated.every((i) => selected.has(getItemId(i)))) {
      setSelected((s) => {
        const next = new Set(s);
        paginated.forEach((i) => next.delete(getItemId(i)));
        return next;
      });
    } else {
      setSelected((s) => {
        const next = new Set(s);
        paginated.forEach((i) => next.add(getItemId(i)));
        return next;
      });
    }
  }, [paginated, selected, getItemId]);

  const handleSelectItem = useCallback((item: T) => {
    const id = getItemId(item);
    setSelected((s) => {
      const next = new Set(s);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }, [getItemId]);

  const handleHoldStart = useCallback((item: T) => {
    holdTimerRef.current = setTimeout(() => {
      handleSelectItem(item);
    }, 500);
  }, [handleSelectItem]);

  const handleHoldEnd = useCallback(() => {
    if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
  }, []);

  const handleExport = useCallback((format: "json" | "csv" | "xlsx") => {
    setExportOpen(false);
    const exportItems = selected.size > 0
      ? filtered.filter((i) => selected.has(getItemId(i)))
      : filtered;
    if (onExport) {
      onExport(format, exportItems);
      return;
    }
    // Default export
    const stamp = new Date().toISOString().slice(0, 10);
    const rows = exportItems.map((item) =>
      Object.fromEntries(columns.map((col) => [col.key, item[col.key] ?? ""]))
    );
    if (format === "json") {
      const blob = new Blob([JSON.stringify(rows, null, 2)], { type: "application/json" });
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `export-${stamp}.json`; a.click();
    } else if (format === "csv") {
      const headers = columns.map((c) => c.key);
      const csv = [headers.join(","), ...rows.map((r) => headers.map((h) => JSON.stringify(r[h] ?? "")).join(","))].join("\n");
      const blob = new Blob([csv], { type: "text/csv" });
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `export-${stamp}.csv`; a.click();
    } else {
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), "Data");
      XLSX.writeFile(wb, `export-${stamp}.xlsx`);
    }
  }, [filtered, selected, getItemId, columns, onExport]);

  const handleDeleteSelected = useCallback(() => {
    if (!onDelete) return;
    const toDelete = filtered.filter((i) => selected.has(getItemId(i)));
    if (!window.confirm(`¿Eliminar ${toDelete.length} registros?`)) return;
    toDelete.forEach((i) => onDelete(i));
    setSelected(new Set());
  }, [filtered, selected, getItemId, onDelete]);

  const allSelectedOnPage = paginated.length > 0 && paginated.every((i) => selected.has(getItemId(i)));
  const gridCols = `${selected.size > 0 ? "36px " : ""}${columns.map((c) => c.width ? (typeof c.width === "number" ? `${c.width}px` : c.width) : "1fr").join(" ")} 80px`;

  const SortIcon = ({ col }: { col: Column<T> }) => {
    if (!col.sortable) return null;
    if (sortKey !== col.key) return <ArrowUpDown className="w-3 h-3 ml-1 opacity-40" />;
    return sortDir === "asc" ? <ArrowUp className="w-3 h-3 ml-1 text-primary" /> : <ArrowDown className="w-3 h-3 ml-1 text-primary" />;
  };

  return (
    <div className="space-y-4">
      {/* HERO */}
      {!hideHeader ? (
        <div className="rounded-lg border bg-gradient-to-r from-primary/5 to-primary/10 dark:from-primary/10 dark:to-primary/5 p-6">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              {icon && <div className="text-primary">{icon}</div>}
              <div>
                <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
                {description && <p className="text-sm text-muted-foreground mt-0.5">{description}</p>}
              </div>
            </div>
            <div className="flex gap-2 text-xs text-muted-foreground">
              <span className="bg-background/80 border rounded px-2 py-1">{filtered.length} total</span>
              {selected.size > 0 && (
                <span className="bg-primary text-primary-foreground rounded px-2 py-1">{selected.size} {L.selected}</span>
              )}
            </div>
          </div>
        </div>
      ) : null}

      {/* TOOLBAR */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder={L.search}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
          {search && (
            <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <div className="flex gap-2">
          {/* Export */}
          <div className="relative" ref={exportRef}>
            <Button variant="outline" size="sm" onClick={() => setExportOpen((v) => !v)} className="gap-1.5">
              <Download className="w-4 h-4" />
              {L.export}
            </Button>
            {exportOpen && (
              <div className="absolute right-0 mt-1 w-36 bg-popover border rounded-md shadow-lg z-20 py-1">
                {(["json", "csv", "xlsx"] as const).map((fmt) => (
                  <button key={fmt} onClick={() => handleExport(fmt)} disabled={filtered.length === 0}
                    className="w-full text-left px-3 py-1.5 text-sm hover:bg-accent disabled:opacity-50 uppercase font-mono">
                    {fmt}
                  </button>
                ))}
              </div>
            )}
          </div>
          {/* Create */}
          {onCreate && (
            <Button size="sm" onClick={onCreate} className="gap-1.5">
              <Plus className="w-4 h-4" />
              {L.create}
            </Button>
          )}
        </div>
      </div>

      {/* TABLE - DESKTOP */}
      {/* DESKTOP TABLE VIEW */}
      <div className="hidden lg:block rounded-lg border overflow-hidden">
        {/* Header */}
        <div className="bg-muted/50 border-b" style={{ display: "grid", gridTemplateColumns: gridCols, gap: 0 }}>
          {selected.size > 0 && (
            <div className="flex items-center justify-center p-3">
              <input type="checkbox" checked={allSelectedOnPage} onChange={handleSelectAll} className="rounded" />
            </div>
          )}
          {columns.map((col) => (
            <div
              key={col.key}
              className={`flex items-center px-3 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wide ${col.sortable ? "cursor-pointer hover:text-foreground select-none" : ""}`}
              onClick={() => col.sortable && handleSort(col.key)}
            >
              {col.label}
              <SortIcon col={col} />
            </div>
          ))}
          <div className="px-3 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wide text-right">Acc.</div>
        </div>

        {/* Skeleton */}
        {loading && (
          <div className="divide-y">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="grid p-3 gap-3 animate-pulse" style={{ gridTemplateColumns: gridCols }}>
                {columns.map((col) => <div key={col.key} className="h-4 bg-muted rounded" />)}
                <div className="h-4 bg-muted rounded" />
              </div>
            ))}
          </div>
        )}

        {/* Empty */}
        {!loading && paginated.length === 0 && (
          <div className="text-center py-12 text-muted-foreground text-sm">{L.noResults}</div>
        )}

        {/* Rows */}
        {!loading && (
          <div className="divide-y">
            {paginated.map((item) => {
              const id = getItemId(item);
              const isSelected = selected.has(id);
              return (
                <div
                  key={id}
                  className={`transition-colors hover:bg-muted/30 cursor-pointer ${isSelected ? "bg-primary/5" : ""}`}
                  style={{ display: "grid", gridTemplateColumns: gridCols, gap: 0 }}
                  onDoubleClick={() => (onDoubleClick ?? onEdit)?.(item)}
                  onMouseDown={() => handleHoldStart(item)}
                  onMouseUp={handleHoldEnd}
                  onMouseLeave={handleHoldEnd}
                >
                  {selected.size > 0 && (
                    <div className="flex items-center justify-center p-3" onClick={(e) => { e.stopPropagation(); handleSelectItem(item); }}>
                      <input type="checkbox" checked={isSelected} onChange={() => handleSelectItem(item)} className="rounded" onClick={(e) => e.stopPropagation()} />
                    </div>
                  )}
                  {columns.map((col) => (
                    <div key={col.key} className="px-3 py-2.5 text-sm truncate flex items-center">
                      {col.render ? col.render(item[col.key], item) : (item[col.key] != null ? String(item[col.key]) : "—")}
                    </div>
                  ))}
                  <div className="px-2 py-2 flex items-center justify-end gap-0.5 opacity-0 hover:opacity-100 group-hover:opacity-100 [&>*]:opacity-100">
                    {onView && (
                      <button onClick={(e) => { e.stopPropagation(); onView(item); }} title="Ver" className="p-1.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground">
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {onEdit && (
                      <button onClick={(e) => { e.stopPropagation(); onEdit(item); }} title="Editar" className="p-1.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground">
                        <PencilLine className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {onClone && (
                      <button onClick={(e) => { e.stopPropagation(); onClone(item); }} title="Clonar" className="p-1.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground">
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {onDelete && (
                      <button onClick={(e) => { e.stopPropagation(); if (window.confirm("¿Eliminar?")) onDelete(item); }} title="Eliminar" className="p-1.5 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* MOBILE CARDS VIEW - Hidden on desktop */}
      <div className="lg:hidden space-y-3 pb-24">
        {/* Skeleton */}
        {loading && (
          <>
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="border rounded-lg p-4 space-y-3 animate-pulse">
                <div className="h-4 bg-muted rounded w-3/4" />
                <div className="h-4 bg-muted rounded w-1/2" />
                <div className="flex gap-2">
                  <div className="h-8 w-8 bg-muted rounded" />
                  <div className="h-8 w-8 bg-muted rounded" />
                </div>
              </div>
            ))}
          </>
        )}

        {/* Empty */}
        {!loading && paginated.length === 0 && (
          <div className="text-center py-12 text-muted-foreground text-sm">{L.noResults}</div>
        )}

        {/* Cards */}
        {!loading && (
          <>
            {paginated.map((item) => {
              const id = getItemId(item);
              const isSelected = selected.has(id);
              const mobileFields = columns.filter((col) => col.mobileOrder !== undefined).sort((a, b) => (a.mobileOrder ?? 999) - (b.mobileOrder ?? 999)).slice(0, 2);
              return (
                <div
                  key={id}
                  className={`border rounded-lg p-4 transition-colors ${isSelected ? "bg-primary/5 border-primary" : "hover:bg-muted/30"} cursor-pointer`}
                  onDoubleClick={() => (onDoubleClick ?? onEdit)?.(item)}
                >
                  {/* Checkbox & Title */}
                  <div className="flex items-start gap-3 mb-3">
                    {selected.size > 0 && (
                      <input type="checkbox" checked={isSelected} onChange={() => handleSelectItem(item)} className="mt-1 rounded" />
                    )}
                    <div className="flex-1 min-w-0">
                      {mobileFields.length > 0 && (
                        <div className="font-semibold text-sm truncate">
                          {mobileFields[0].render ? mobileFields[0].render(item[mobileFields[0].key], item) : (item[mobileFields[0].key] != null ? String(item[mobileFields[0].key]) : "—")}
                        </div>
                      )}
                      {mobileFields.length > 1 && (
                        <div className="text-xs text-muted-foreground mt-1">
                          {mobileFields[1].render ? mobileFields[1].render(item[mobileFields[1].key], item) : (item[mobileFields[1].key] != null ? String(item[mobileFields[1].key]) : "—")}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Action Buttons - Always visible, 44px touch targets */}
                  <div className="flex gap-2 mt-3">
                    {onView && (
                      <button onClick={(e) => { e.stopPropagation(); onView(item); }} title="Ver" className="flex-1 p-2.5 rounded border border-border/50 hover:bg-muted text-muted-foreground hover:text-foreground flex items-center justify-center min-h-[44px]">
                        <Eye className="w-4 h-4" />
                      </button>
                    )}
                    {onEdit && (
                      <button onClick={(e) => { e.stopPropagation(); onEdit(item); }} title="Editar" className="flex-1 p-2.5 rounded border border-border/50 hover:bg-muted text-muted-foreground hover:text-foreground flex items-center justify-center min-h-[44px]">
                        <PencilLine className="w-4 h-4" />
                      </button>
                    )}
                    {onClone && (
                      <button onClick={(e) => { e.stopPropagation(); onClone(item); }} title="Clonar" className="flex-1 p-2.5 rounded border border-border/50 hover:bg-muted text-muted-foreground hover:text-foreground flex items-center justify-center min-h-[44px]">
                        <Copy className="w-4 h-4" />
                      </button>
                    )}
                    {onDelete && (
                      <button onClick={(e) => { e.stopPropagation(); if (window.confirm("¿Eliminar?")) onDelete(item); }} title="Eliminar" className="flex-1 p-2.5 rounded border border-border/50 hover:bg-destructive/10 text-muted-foreground hover:text-destructive flex items-center justify-center min-h-[44px]">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </>
        )}
      </div>

      {/* BULK ACTIONS - Desktop */}
      {selected.size > 0 && (
        <div className="hidden md:flex fixed bottom-6 left-1/2 -translate-x-1/2 z-30 bg-foreground text-background rounded-full shadow-xl px-5 py-2.5 items-center gap-4 text-sm">
          <span className="font-medium">{selected.size} {L.selected}</span>
          <span className="opacity-30">|</span>
          <button onClick={() => handleExport("csv")} className="hover:opacity-70">Exportar CSV</button>
          {onDelete && <button onClick={handleDeleteSelected} className="hover:opacity-70 text-red-300">{L.deleteSelected}</button>}
          <button onClick={() => setSelected(new Set())} className="hover:opacity-70 opacity-60">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* BULK ACTIONS - Mobile */}
      {selected.size > 0 && (
        <div className="md:hidden fixed bottom-0 left-0 right-0 bg-foreground text-background p-4 flex flex-col gap-2 shadow-xl z-30 safe-area-inset-bottom">
          <div className="text-sm font-medium">{selected.size} {L.selected}</div>
          <div className="flex gap-2">
            <button onClick={() => handleExport("csv")} className="flex-1 px-3 py-2.5 rounded bg-background/20 hover:bg-background/30 text-sm font-medium min-h-[44px] flex items-center justify-center">
              Exportar CSV
            </button>
            {onDelete && (
              <button onClick={handleDeleteSelected} className="flex-1 px-3 py-2.5 rounded bg-destructive/20 hover:bg-destructive/30 text-destructive text-sm font-medium min-h-[44px] flex items-center justify-center">
                {L.deleteSelected}
              </button>
            )}
            <button onClick={() => setSelected(new Set())} className="px-3 py-2.5 rounded bg-background/20 hover:bg-background/30 min-h-[44px] flex items-center justify-center">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* PAGINATION */}
      {totalPages > 1 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2 text-sm text-muted-foreground">
          <span>{(page - 1) * pageSize + 1}–{Math.min(page * pageSize, itemCount)} de {itemCount}</span>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}>
              <ChevronLeft className="w-4 h-4" />
            </Button>
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              const p = totalPages <= 5 ? i + 1 : page <= 3 ? i + 1 : page >= totalPages - 2 ? totalPages - 4 + i : page - 2 + i;
              return (
                <Button key={p} variant={page === p ? "default" : "outline"} size="sm" onClick={() => setPage(p)} className="w-8 h-8 p-0 text-xs">
                  {p}
                </Button>
              );
            })}
            <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages}>
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
