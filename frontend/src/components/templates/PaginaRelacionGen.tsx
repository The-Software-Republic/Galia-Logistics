import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

interface PaginaRelacionGenProps {
  title: string;
  leftTitle: string;
  rightTitle: string;
  left: ReactNode;
  right: ReactNode;
  onAddAll?: () => void;
  onRemoveAll?: () => void;
  addAllLabel?: string;
  removeAllLabel?: string;
}

export function PaginaRelacionGen({
  title,
  leftTitle,
  rightTitle,
  left,
  right,
  onAddAll,
  onRemoveAll,
  addAllLabel = "Add all",
  removeAllLabel = "Remove all",
}: PaginaRelacionGenProps) {
  return (
    <div className="rounded-2xl border bg-background p-4 shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-sm font-medium">{title}</div>
        {(onAddAll || onRemoveAll) ? (
          <div className="flex gap-2">
            {onAddAll ? <Button variant="outline" size="sm" onClick={onAddAll} type="button">{addAllLabel}</Button> : null}
            {onRemoveAll ? <Button variant="outline" size="sm" onClick={onRemoveAll} type="button">{removeAllLabel}</Button> : null}
          </div>
        ) : null}
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_auto_1fr]">
        <div>
          <div className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">{leftTitle}</div>
          {left}
        </div>
        <div />
        <div>
          <div className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">{rightTitle}</div>
          {right}
        </div>
      </div>
    </div>
  );
}
