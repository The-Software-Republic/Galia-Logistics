import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Inbox } from "lucide-react";
export default function EmptyState({ icon: Icon = Inbox, title, subtitle, actionLabel, onAction, className, }) {
    return (_jsxs("div", { className: cn("flex flex-col items-center justify-center py-16 px-4", className), children: [_jsx("div", { className: "rounded-full bg-muted p-4 mb-4", children: _jsx(Icon, { className: "h-8 w-8 text-muted-foreground/60" }) }), _jsx("h3", { className: "text-lg font-semibold text-foreground mb-1", children: title }), subtitle && (_jsx("p", { className: "text-sm text-muted-foreground text-center max-w-sm mb-4", children: subtitle })), actionLabel && onAction && (_jsx(Button, { onClick: onAction, size: "sm", children: actionLabel }))] }));
}
