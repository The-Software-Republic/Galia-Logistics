import { cn } from "@/lib/utils";

// ─── Detail Page Skeleton ───────────────────────────────────────────────────────
export function DetailPageSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      {/* Header */}
      <div className="flex items-center gap-4">
        <div className="h-10 w-10 bg-muted rounded" />
        <div className="space-y-2 flex-1">
          <div className="h-8 w-64 bg-muted rounded" />
          <div className="h-4 w-40 bg-muted rounded" />
        </div>
        <div className="h-24 w-24 bg-muted rounded-full hidden lg:block" />
      </div>
      {/* KPI cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-24 bg-muted rounded-lg" />
        ))}
      </div>
      {/* Tabs placeholder */}
      <div className="h-10 w-80 bg-muted rounded" />
      {/* Content */}
      <div className="h-96 bg-muted rounded-lg" />
    </div>
  );
}

// ─── Table Skeleton ─────────────────────────────────────────────────────────────
export function TableSkeleton({ rows = 5, cols = 6 }: { rows?: number; cols?: number }) {
  return (
    <div className="animate-pulse">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 px-4 py-3 border-b">
          {Array.from({ length: cols }).map((_, j) => (
            <div
              key={j}
              className={cn(
                "h-4 bg-muted rounded",
                j === 0 ? "w-1/4" : j === cols - 1 ? "w-16" : "w-1/6"
              )}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

// ─── KPI Cards Skeleton ─────────────────────────────────────────────────────────
export function KPICardsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className={cn("grid gap-4 animate-pulse", `grid-cols-2 lg:grid-cols-${Math.min(count, 4)}`)}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="rounded-lg border bg-card p-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 bg-muted rounded-lg" />
            <div className="space-y-2 flex-1">
              <div className="h-3 w-20 bg-muted rounded" />
              <div className="h-6 w-16 bg-muted rounded" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
