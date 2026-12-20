import { SquareAlert } from "pixelarticons/react";
import { Button, Dialog } from "@/shared/ui";

export type ForceEndSessionsDialogProps = {
  open: boolean;
  activeSessionCount: number;
  target: "ENDED" | "ARCHIVED";
  isPending: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export function ForceEndSessionsDialog({
  open,
  activeSessionCount,
  target,
  isPending,
  onCancel,
  onConfirm,
}: ForceEndSessionsDialogProps) {
  const verb = target === "ENDED" ? "end" : "archive";

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onCancel()}>
      <Dialog.Content>
        <Dialog.Header>
          <Dialog.Title>
            <span className="inline-flex items-center gap-2">
              <SquareAlert className="h-5 w-5 text-destructive" />
              Active sessions block this transition
            </span>
          </Dialog.Title>
          <Dialog.Description>
            There {activeSessionCount === 1 ? "is" : "are"}{" "}
            <strong>{activeSessionCount}</strong> active{" "}
            {activeSessionCount === 1 ? "session" : "sessions"} on this event.
            To {verb} it, we&apos;ll force-end them first. Affected players will
            drop off the leaderboard.
          </Dialog.Description>
        </Dialog.Header>
        <Dialog.Footer>
          <Dialog.Close>Cancel</Dialog.Close>
          <Button variant="danger" loading={isPending} onClick={onConfirm}>
            Force-end {activeSessionCount} and {verb}
          </Button>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog>
  );
}
