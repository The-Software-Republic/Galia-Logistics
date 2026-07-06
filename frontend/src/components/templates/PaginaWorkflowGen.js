import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
export function PaginaWorkflowGen({ title, steps, footer }) {
    return (_jsxs("div", { className: "rounded-2xl border bg-background p-4 shadow-sm", children: [_jsx("div", { className: "text-sm font-medium", children: title }), _jsx("div", { className: "mt-4", children: steps }), footer ? _jsx("div", { className: "mt-4", children: footer }) : null] }));
}
