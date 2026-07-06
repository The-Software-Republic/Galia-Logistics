import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

type DetailCard = {
  label: string;
  value: ReactNode;
};

interface PaginaDetalleGenProps {
  eyebrow: string;
  title: string;
  description?: ReactNode;
  badges?: ReactNode[];
  actions?: ReactNode;
  summary?: ReactNode;
  cards?: DetailCard[];
  children?: ReactNode;
  footer?: ReactNode;
}

export function PaginaDetalleGen({
  eyebrow,
  title,
  description,
  badges = [],
  actions,
  summary,
  cards = [],
  children,
  footer,
}: PaginaDetalleGenProps) {
  return (
    <div className="space-y-6 p-4 sm:p-6">
      <div className="rounded-2xl border bg-card p-5 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-4xl">
            <div className="inline-flex items-center gap-2 rounded-full border bg-background px-3 py-1 text-xs font-medium text-muted-foreground">{eyebrow}</div>
            <h1 className="mt-3 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">{title}</h1>
            {description ? <div className="mt-2 max-w-4xl text-sm text-muted-foreground">{description}</div> : null}
            {badges.length ? <div className="mt-3 flex flex-wrap gap-2">{badges.map((badge, index) => <span key={index}>{badge}</span>)}</div> : null}
          </div>
          {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
        </div>
      </div>

      {summary ? <div>{summary}</div> : null}

      {cards.length ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map((card) => (
            <div key={card.label} className="rounded-xl border bg-background/80 p-3">
              <div className="text-xs uppercase text-muted-foreground">{card.label}</div>
              <div className="mt-1 text-base font-semibold">{card.value}</div>
            </div>
          ))}
        </div>
      ) : null}

      {children}

      {footer ? <div>{footer}</div> : null}
    </div>
  );
}

export function DetailStat({ label, value }: DetailCard) {
  return (
    <div className="rounded-xl border bg-background/80 p-3">
      <div className="text-xs uppercase text-muted-foreground">{label}</div>
      <div className="mt-1 text-base font-semibold">{value}</div>
    </div>
  );
}

export function DetailActionBar({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap gap-2">{children}</div>;
}

export function DetailBadge({ children }: { children: ReactNode }) {
  return <Badge variant="secondary">{children}</Badge>;
}

export function DetailButton(props: React.ComponentProps<typeof Button>) {
  return <Button {...props} />;
}
