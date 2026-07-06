import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

interface PaginaTablaEditableGenProps {
  title: string;
  addLabel?: string;
  onAdd?: () => void;
  children: ReactNode;
}

export function PaginaTablaEditableGen({
  title,
  addLabel = "Add line",
  onAdd,
  children,
}: PaginaTablaEditableGenProps) {
  return (
    <div className="rounded-2xl border bg-background p-4 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <div className="text-sm font-medium">{title}</div>
        {onAdd ? <Button size="sm" variant="outline" onClick={onAdd} type="button">{addLabel}</Button> : null}
      </div>
      <div className="mt-4 space-y-3">{children}</div>
    </div>
  );
}
