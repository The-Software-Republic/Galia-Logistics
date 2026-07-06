import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

interface SelectableItemProps {
  onClick?: () => void;
  isSelected?: boolean;
  children: ReactNode;
  className?: string;
}

export function SelectableItem({
  onClick,
  isSelected = false,
  children,
  className,
}: SelectableItemProps) {
  return (
    <div
      onClick={onClick}
      className={cn(
        "rounded-lg border p-4 transition-all duration-200",
        isSelected
          ? "border-primary/60 bg-primary/5"
          : "border-muted-foreground/20 hover:border-primary/60 hover:bg-primary/5",
        onClick && "cursor-pointer",
        className
      )}
    >
      {children}
    </div>
  );
}
