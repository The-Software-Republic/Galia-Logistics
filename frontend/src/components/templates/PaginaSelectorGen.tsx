import type { ReactNode } from "react";
import { Input } from "@/components/ui/input";

type SelectorOption = {
  id: string;
  title: ReactNode;
  subtitle?: ReactNode;
  selected?: boolean;
  onSelect: () => void;
};

interface PaginaSelectorGenProps {
  title: string;
  searchValue: string;
  onSearchChange: (value: string) => void;
  placeholder?: string;
  options: SelectorOption[];
  emptyState?: ReactNode;
}

export function PaginaSelectorGen({
  title,
  searchValue,
  onSearchChange,
  placeholder = "Search...",
  options,
  emptyState,
}: PaginaSelectorGenProps) {
  return (
    <div className="rounded-2xl border bg-background p-4 shadow-sm">
      <div className="text-sm font-medium">{title}</div>
      <Input className="mt-3" placeholder={placeholder} value={searchValue} onChange={(e) => onSearchChange(e.target.value)} />
      <div className="mt-3 max-h-72 space-y-2 overflow-y-auto pr-1">
        {options.map((option) => (
          <button
            key={option.id}
            type="button"
            onClick={option.onSelect}
            className={`w-full rounded-2xl border px-4 py-3 text-left transition ${option.selected ? "border-primary bg-primary/10" : "bg-muted/20 hover:bg-muted/50"}`}
          >
            <div className="font-medium">{option.title}</div>
            {option.subtitle ? <div className="text-xs text-muted-foreground">{option.subtitle}</div> : null}
          </button>
        ))}
        {!options.length && emptyState ? <div className="py-4 text-sm text-muted-foreground">{emptyState}</div> : null}
      </div>
    </div>
  );
}
