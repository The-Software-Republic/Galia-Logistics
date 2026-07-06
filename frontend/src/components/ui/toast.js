import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState, useEffect, useCallback, createContext, useContext } from "react";
import { cn } from "@/lib/utils";
import { CheckCircle, XCircle, AlertTriangle, Info, X } from "lucide-react";
const ICONS = {
    success: CheckCircle,
    error: XCircle,
    warning: AlertTriangle,
    info: Info,
};
const STYLES = {
    success: "border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-100",
    error: "border-red-200 bg-red-50 text-red-900 dark:border-red-800 dark:bg-red-950/80 dark:text-red-100",
    warning: "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/80 dark:text-amber-100",
    info: "border-blue-200 bg-blue-50 text-blue-900 dark:border-blue-800 dark:bg-blue-950/80 dark:text-blue-100",
};
const ICON_STYLES = {
    success: "text-emerald-600 dark:text-emerald-400",
    error: "text-red-600 dark:text-red-400",
    warning: "text-amber-600 dark:text-amber-400",
    info: "text-blue-600 dark:text-blue-400",
};
// ─── Context ────────────────────────────────────────────────────────────────────
const ToastContext = createContext(null);
export function useToast() {
    const ctx = useContext(ToastContext);
    if (!ctx) {
        // Return no-op if outside provider (safe fallback)
        return {
            toast: () => { },
            success: () => { },
            error: () => { },
            warning: () => { },
            info: () => { },
        };
    }
    return ctx;
}
// ─── Provider ───────────────────────────────────────────────────────────────────
export function ToastProvider({ children }) {
    const [toasts, setToasts] = useState([]);
    const removeToast = useCallback((id) => {
        setToasts(prev => prev.filter(t => t.id !== id));
    }, []);
    const addToast = useCallback((message, variant = "info", duration = 4000) => {
        const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
        setToasts(prev => [...prev, { id, message, variant, duration }]);
    }, []);
    const ctx = {
        toast: addToast,
        success: (msg) => addToast(msg, "success"),
        error: (msg) => addToast(msg, "error", 6000),
        warning: (msg) => addToast(msg, "warning", 5000),
        info: (msg) => addToast(msg, "info"),
    };
    return (_jsxs(ToastContext.Provider, { value: ctx, children: [children, _jsx("div", { className: "fixed bottom-4 right-4 z-[100] flex flex-col-reverse gap-2 max-w-sm w-full pointer-events-none", children: toasts.map(t => (_jsx(ToastItem, { toast: t, onRemove: removeToast }, t.id))) })] }));
}
// ─── Toast Item ─────────────────────────────────────────────────────────────────
function ToastItem({ toast, onRemove }) {
    const [visible, setVisible] = useState(false);
    const [exiting, setExiting] = useState(false);
    const Icon = ICONS[toast.variant];
    useEffect(() => {
        // Animate in
        requestAnimationFrame(() => setVisible(true));
        // Auto dismiss
        const timer = setTimeout(() => {
            setExiting(true);
            setTimeout(() => onRemove(toast.id), 300);
        }, toast.duration ?? 4000);
        return () => clearTimeout(timer);
    }, [toast.id, toast.duration, onRemove]);
    return (_jsxs("div", { className: cn("pointer-events-auto flex items-start gap-3 rounded-lg border px-4 py-3 shadow-lg transition-all duration-300", STYLES[toast.variant], visible && !exiting ? "translate-x-0 opacity-100" : "translate-x-full opacity-0"), children: [_jsx(Icon, { className: cn("h-5 w-5 shrink-0 mt-0.5", ICON_STYLES[toast.variant]) }), _jsx("p", { className: "flex-1 text-sm font-medium", children: toast.message }), _jsx("button", { onClick: () => { setExiting(true); setTimeout(() => onRemove(toast.id), 300); }, className: "shrink-0 rounded-md p-0.5 opacity-60 hover:opacity-100 transition-opacity", children: _jsx(X, { className: "h-4 w-4" }) })] }));
}
