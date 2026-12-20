import { createContext, useContext, useEffect } from "react";
import { cn } from "@/shared/lib/cn";
import { Cross } from "pixelarticons/react";

type DialogContextValue = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};
const DialogContext = createContext<DialogContextValue | null>(null);

function useDialogContext() {
  const ctx = useContext(DialogContext);
  if (!ctx) throw new Error("Dialog compound children must be inside <Dialog>");
  return ctx;
}

type DialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
};

export function Dialog({ open, onOpenChange, children }: DialogProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) =>
      e.key === "Escape" && onOpenChange(false);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onOpenChange]);

  if (!open) return null;

  return (
    <DialogContext.Provider value={{ open, onOpenChange }}>
      <div
        className="fixed inset-0 z-40 bg-black/60"
        onClick={() => onOpenChange(false)}
        aria-hidden="true"
      />
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {children}
      </div>
    </DialogContext.Provider>
  );
}

function DialogContent({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      className={cn(
        "w-full max-w-lg border-2 border-border bg-card p-6 text-card-foreground shadow-pixel",
        "max-h-[90vh] overflow-y-auto",
        className,
      )}
      onClick={(e) => e.stopPropagation()}
    >
      {children}
    </div>
  );
}

Dialog.Content = DialogContent;

Dialog.Header = function DialogHeader({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="mb-4 space-y-1">{children}</div>;
};

Dialog.Title = function DialogTitle({
  children,
}: {
  children: React.ReactNode;
}) {
  return <h2 className="text-lg font-semibold">{children}</h2>;
};

Dialog.Description = function DialogDescription({
  children,
}: {
  children: React.ReactNode;
}) {
  return <p className="text-sm text-muted-foreground">{children}</p>;
};

Dialog.Footer = function DialogFooter({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="mt-6 flex justify-end gap-2">{children}</div>;
};

Dialog.Close = function DialogClose({
  children,
}: {
  children?: React.ReactNode;
}) {
  const { onOpenChange } = useDialogContext();
  return (
    <button
      type="button"
      onClick={() => onOpenChange(false)}
      className="text-muted-foreground hover:text-foreground"
      aria-label="Close"
    >
      {children ?? <Cross className="h-4 w-4" />}
    </button>
  );
};
