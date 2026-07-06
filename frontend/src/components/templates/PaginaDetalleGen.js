import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
export function PaginaDetalleGen({ eyebrow, title, description, badges = [], actions, summary, cards = [], children, footer, }) {
    return (_jsxs("div", { className: "space-y-6 p-4 sm:p-6", children: [_jsx("div", { className: "rounded-2xl border bg-card p-5 shadow-sm", children: _jsxs("div", { className: "flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between", children: [_jsxs("div", { className: "max-w-4xl", children: [_jsx("div", { className: "inline-flex items-center gap-2 rounded-full border bg-background px-3 py-1 text-xs font-medium text-muted-foreground", children: eyebrow }), _jsx("h1", { className: "mt-3 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl", children: title }), description ? _jsx("div", { className: "mt-2 max-w-4xl text-sm text-muted-foreground", children: description }) : null, badges.length ? _jsx("div", { className: "mt-3 flex flex-wrap gap-2", children: badges.map((badge, index) => _jsx("span", { children: badge }, index)) }) : null] }), actions ? _jsx("div", { className: "flex flex-wrap gap-2", children: actions }) : null] }) }), summary ? _jsx("div", { children: summary }) : null, cards.length ? (_jsx("div", { className: "grid gap-3 sm:grid-cols-2 xl:grid-cols-4", children: cards.map((card) => (_jsxs("div", { className: "rounded-xl border bg-background/80 p-3", children: [_jsx("div", { className: "text-xs uppercase text-muted-foreground", children: card.label }), _jsx("div", { className: "mt-1 text-base font-semibold", children: card.value })] }, card.label))) })) : null, children, footer ? _jsx("div", { children: footer }) : null] }));
}
export function DetailStat({ label, value }) {
    return (_jsxs("div", { className: "rounded-xl border bg-background/80 p-3", children: [_jsx("div", { className: "text-xs uppercase text-muted-foreground", children: label }), _jsx("div", { className: "mt-1 text-base font-semibold", children: value })] }));
}
export function DetailActionBar({ children }) {
    return _jsx("div", { className: "flex flex-wrap gap-2", children: children });
}
export function DetailBadge({ children }) {
    return _jsx(Badge, { variant: "secondary", children: children });
}
export function DetailButton(props) {
    return _jsx(Button, { ...props });
}
