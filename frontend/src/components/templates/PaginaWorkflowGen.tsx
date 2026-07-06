import type { ReactNode } from "react";

interface PaginaWorkflowGenProps {
  title: string;
  steps: ReactNode;
  footer?: ReactNode;
}

export function PaginaWorkflowGen({ title, steps, footer }: PaginaWorkflowGenProps) {
  return (
    <div className="rounded-2xl border bg-background p-4 shadow-sm">
      <div className="text-sm font-medium">{title}</div>
      <div className="mt-4">{steps}</div>
      {footer ? <div className="mt-4">{footer}</div> : null}
    </div>
  );
}
