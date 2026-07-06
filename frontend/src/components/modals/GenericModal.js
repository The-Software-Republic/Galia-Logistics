import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { AlertTriangle, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useCatalog } from "@/i18n/hooks";
const SIZE_MAP = {
    sm: "sm:max-w-sm",
    md: "sm:max-w-lg",
    lg: "sm:max-w-2xl",
    xl: "sm:max-w-4xl",
    full: "sm:max-w-screen-lg",
};
// Mobile-first breakpoint styles
const MOBILE_STYLES = {
    container: "w-full md:w-auto rounded-t-lg md:rounded-lg animate-in slide-in-from-bottom-1/3 md:zoom-in duration-300 md:duration-200",
    content: "max-h-[90vh] md:max-h-[75vh] overflow-hidden flex flex-col",
    body: "flex-1 overflow-y-auto px-6 py-4",
    buttons: "flex flex-col-reverse md:flex-row gap-2 px-6 py-4 border-t bg-background",
    button: "w-full md:w-auto",
};
export function GenericModal({ open, onOpenChange, title, description, icon, confirmLabel, cancelLabel, confirmVariant = "default", onConfirm, children, maxWidth, size = "md", loading = false, }) {
    const catalog = useCatalog();
    const finalConfirmLabel = confirmLabel || catalog.actions.confirm;
    const finalCancelLabel = cancelLabel || catalog.actions.cancel;
    const isDestructive = confirmVariant === "destructive";
    // size takes precedence over legacy maxWidth
    const widthClass = SIZE_MAP[size] ?? maxWidth ?? SIZE_MAP.md;
    return (_jsx(Dialog, { open: open, onOpenChange: onOpenChange, children: _jsxs(DialogContent, { className: cn(widthClass, "p-0 gap-0 overflow-hidden bg-background", MOBILE_STYLES.container), children: [_jsxs(DialogHeader, { className: cn("px-6 pt-5 pb-4 border-b shrink-0", isDestructive ? "bg-destructive/5" : "bg-primary/5"), children: [_jsxs(DialogTitle, { className: cn("flex items-center gap-2.5 text-base font-semibold", isDestructive && "text-destructive"), children: [isDestructive && !icon && _jsx(AlertTriangle, { className: "w-5 h-5 shrink-0" }), icon && _jsx("span", { className: cn("shrink-0", isDestructive ? "text-destructive" : "text-primary"), children: icon }), title] }), description && (_jsx(DialogDescription, { className: "mt-1 text-sm text-muted-foreground", children: description }))] }), children ? (_jsxs(_Fragment, { children: [_jsx("div", { className: MOBILE_STYLES.body, children: children }), _jsxs("div", { className: MOBILE_STYLES.buttons, children: [_jsx(Button, { variant: "outline", onClick: () => onOpenChange(false), disabled: loading, className: MOBILE_STYLES.button, children: finalCancelLabel }), _jsxs(Button, { variant: confirmVariant, disabled: loading, onClick: () => { onConfirm?.(); }, className: MOBILE_STYLES.button, children: [loading && _jsx(Loader2, { className: "w-4 h-4 mr-2 animate-spin" }), finalConfirmLabel] })] })] })) : (_jsxs("div", { className: MOBILE_STYLES.buttons, children: [_jsx(Button, { variant: "outline", onClick: () => onOpenChange(false), disabled: loading, className: MOBILE_STYLES.button, children: finalCancelLabel }), _jsxs(Button, { variant: confirmVariant, disabled: loading, onClick: () => { onConfirm?.(); }, className: MOBILE_STYLES.button, children: [loading && _jsx(Loader2, { className: "w-4 h-4 mr-2 animate-spin" }), finalConfirmLabel] })] }))] }) }));
}
