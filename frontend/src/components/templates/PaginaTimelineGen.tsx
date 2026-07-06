import type { ReactNode } from "react";

interface PaginaTimelineGenProps {
  title: string;
  items: ReactNode;
  summary?: ReactNode;
}

export function PaginaTimelineGen({ title, items, summary }: PaginaTimelineGenProps) {
  return (
    <div className="rounded-2xl border bg-background p-4 shadow-sm">
      <div className="text-sm font-medium">{title}</div>
      {summary ? <div className="mt-2 text-sm text-muted-foreground">{summary}</div> : null}
      <div className="mt-4">{items}</div>
    </div>
  );
}
