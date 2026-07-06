import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { GenericModal } from "@/components/modals/GenericModal";

interface PaginaModalGenProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: ReactNode;
  children: ReactNode;
  maxWidth?: string;
  footer?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm?: () => void;
  confirmDisabled?: boolean;
}

export function PaginaModalGen({
  open,
  onOpenChange,
  title,
  description,
  children,
  maxWidth,
  footer,
  confirmLabel,
  cancelLabel,
  onConfirm,
  confirmDisabled,
}: PaginaModalGenProps) {
  return (
    <GenericModal
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={description}
      maxWidth={maxWidth}
      confirmLabel={confirmLabel}
      cancelLabel={cancelLabel}
      onConfirm={onConfirm}
    >
      <div className="space-y-4">
        {children}
        {footer ? (
          <div className="flex justify-end gap-2">
            {footer}
          </div>
        ) : null}
        {onConfirm ? (
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)} type="button">{cancelLabel ?? "Cancel"}</Button>
            <Button onClick={onConfirm} disabled={confirmDisabled} type="button">{confirmLabel ?? "Save"}</Button>
          </div>
        ) : null}
      </div>
    </GenericModal>
  );
}
