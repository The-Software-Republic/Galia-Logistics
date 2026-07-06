import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
export function PaginaTimelineGen({ title, items, summary }) {
    return (_jsxs("div", { className: "rounded-2xl border bg-background p-4 shadow-sm", children: [_jsx("div", { className: "text-sm font-medium", children: title }), summary ? _jsx("div", { className: "mt-2 text-sm text-muted-foreground", children: summary }) : null, _jsx("div", { className: "mt-4", children: items })] }));
}
