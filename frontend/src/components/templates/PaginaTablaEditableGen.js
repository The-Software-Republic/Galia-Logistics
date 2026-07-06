import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Button } from "@/components/ui/button";
export function PaginaTablaEditableGen({ title, addLabel = "Add line", onAdd, children, }) {
    return (_jsxs("div", { className: "rounded-2xl border bg-background p-4 shadow-sm", children: [_jsxs("div", { className: "flex items-center justify-between gap-2", children: [_jsx("div", { className: "text-sm font-medium", children: title }), onAdd ? _jsx(Button, { size: "sm", variant: "outline", onClick: onAdd, type: "button", children: addLabel }) : null] }), _jsx("div", { className: "mt-4 space-y-3", children: children })] }));
}
