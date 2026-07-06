import { cn, formatCurrency } from "@/lib/utils";

interface RoundedDisplayProps {
  value: string | number;
  label: string;
  colorClass?: string;
}

export function RoundedDisplay({ value, label, colorClass = "border-primary/20 bg-primary/5" }: RoundedDisplayProps) {
  return (
    <div className="flex flex-col items-center gap-1">
      <div className={cn("flex items-center justify-center w-24 h-24 rounded-full border-4", colorClass)}>
        <span className="text-2xl font-bold text-primary">
          {formatCurrency(value).replace("€", "")}
        </span>
      </div>
      <span className="text-sm font-medium text-muted-foreground">{label}</span>
    </div>
  );
}
