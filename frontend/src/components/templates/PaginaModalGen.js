import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Button } from "@/components/ui/button";
import { GenericModal } from "@/components/modals/GenericModal";
export function PaginaModalGen({ open, onOpenChange, title, description, children, maxWidth, footer, confirmLabel, cancelLabel, onConfirm, confirmDisabled, }) {
    return (_jsx(GenericModal, { open: open, onOpenChange: onOpenChange, title: title, description: description, maxWidth: maxWidth, confirmLabel: confirmLabel, cancelLabel: cancelLabel, onConfirm: onConfirm, children: _jsxs("div", { className: "space-y-4", children: [children, footer ? (_jsx("div", { className: "flex justify-end gap-2", children: footer })) : null, onConfirm ? (_jsxs("div", { className: "flex justify-end gap-2", children: [_jsx(Button, { variant: "outline", onClick: () => onOpenChange(false), type: "button", children: cancelLabel ?? "Cancel" }), _jsx(Button, { onClick: onConfirm, disabled: confirmDisabled, type: "button", children: confirmLabel ?? "Save" })] })) : null] }) }));
}
