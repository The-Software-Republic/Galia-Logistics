import type { ReactNode } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { AlertTriangle, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useCatalog } from "@/i18n/hooks";

type ModalSize = "sm" | "md" | "lg" | "xl" | "full";

const SIZE_MAP: Record<ModalSize, string> = {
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

interface GenericModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: ReactNode;
  icon?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  confirmVariant?: "default" | "destructive";
  onConfirm?: () => void;
  children?: ReactNode;
  // Legacy prop — kept for backward compat, overridden by `size`
  maxWidth?: string;
  // New props
  size?: ModalSize;
  loading?: boolean;
}

export function GenericModal({
  open, onOpenChange, title, description, icon,
  confirmLabel, cancelLabel,
  confirmVariant = "default", onConfirm,
  children, maxWidth,
  size = "md", loading = false,
}: GenericModalProps) {
  const catalog = useCatalog();
  const finalConfirmLabel = confirmLabel || catalog.actions.confirm;
  const finalCancelLabel = cancelLabel || catalog.actions.cancel;
  const isDestructive = confirmVariant === "destructive";
  // size takes precedence over legacy maxWidth
  const widthClass = SIZE_MAP[size] ?? maxWidth ?? SIZE_MAP.md;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={cn(widthClass, "p-0 gap-0 overflow-hidden bg-background", MOBILE_STYLES.container)}>
        {/* Header */}
        <DialogHeader className={cn(
          "px-6 pt-5 pb-4 border-b shrink-0",
          isDestructive ? "bg-destructive/5" : "bg-primary/5"
        )}>
          <DialogTitle className={cn(
            "flex items-center gap-2.5 text-base font-semibold",
            isDestructive && "text-destructive"
          )}>
            {isDestructive && !icon && <AlertTriangle className="w-5 h-5 shrink-0" />}
            {icon && <span className={cn("shrink-0", isDestructive ? "text-destructive" : "text-primary")}>{icon}</span>}
            {title}
          </DialogTitle>
          {description && (
            <DialogDescription className="mt-1 text-sm text-muted-foreground">
              {description}
            </DialogDescription>
          )}
        </DialogHeader>

        {/* Body */}
        {children ? (
          <>
            <div className={MOBILE_STYLES.body}>
              {children}
            </div>
            <div className={MOBILE_STYLES.buttons}>
              <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading} className={MOBILE_STYLES.button}>
                {finalCancelLabel}
              </Button>
              <Button
                variant={confirmVariant}
                disabled={loading}
                onClick={() => { onConfirm?.(); }}
                className={MOBILE_STYLES.button}
              >
                {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                {finalConfirmLabel}
              </Button>
            </div>
          </>
        ) : (
          <div className={MOBILE_STYLES.buttons}>
            <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading} className={MOBILE_STYLES.button}>
              {finalCancelLabel}
            </Button>
            <Button
              variant={confirmVariant}
              disabled={loading}
              onClick={() => { onConfirm?.(); }}
              className={MOBILE_STYLES.button}
            >
              {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {finalConfirmLabel}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
