import { Button } from "@/components/ui/button"
import { ChevronLeft, ChevronRight } from "lucide-react"
import type { PaginationState } from "@/hooks/usePagination"

interface Props {
  pagination: PaginationState
  className?: string
}

export function Pagination({ pagination, className }: Props) {
  const { page, totalPages, count, startItem, endItem, pageNumbers, setPage } = pagination

  if (count === 0) return null

  return (
    <div className={`flex items-center justify-between border-t px-4 py-3 ${className ?? ""}`}>
      <p className="text-sm text-muted-foreground">
        Mostrando {startItem}-{endItem} de {count} resultados
      </p>
      <div className="flex items-center gap-1">
        <Button variant="outline" size="icon" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>
          <ChevronLeft className="h-4 w-4" />
        </Button>
        {pageNumbers.map((p, idx) =>
          p === "ellipsis" ? (
            <span key={`ellipsis-${idx}`} className="px-2 text-muted-foreground">...</span>
          ) : (
            <Button key={p} variant={p === page ? "default" : "outline"} size="icon" onClick={() => setPage(p)}>
              {p}
            </Button>
          )
        )}
        <Button variant="outline" size="icon" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}
