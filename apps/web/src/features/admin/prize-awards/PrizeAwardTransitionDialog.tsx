import { Button, Dialog } from "@/shared/ui";
import type { AdminPrizeAward, PrizeAwardStatus } from "@/shared/types/domain";

export type PrizeAwardTerminalTransition = Exclude<
  PrizeAwardStatus,
  "PENDING" | "VERIFIED"
>;

export type PrizeAwardTransitionDialogProps = {
  award: AdminPrizeAward | null;
  target: PrizeAwardTerminalTransition | null;
  isPending: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export function PrizeAwardTransitionDialog({
  award,
  target,
  isPending,
  onCancel,
  onConfirm,
}: PrizeAwardTransitionDialogProps) {
  const isClaim = target === "CLAIMED";
  const title = isClaim ? "Mark award claimed?" : "Forfeit this award?";
  const confirmLabel = isClaim ? "Mark claimed" : "Forfeit";
  const variant = isClaim ? "primary" : "danger";
  const description = isClaim ? (
    <>
      <strong>{award?.displayName}</strong> has received{" "}
      <strong>{award?.prizeName}</strong>. Claiming is final — the award cannot
      be changed afterwards.
    </>
  ) : (
    <>
      <strong>{award?.displayName}</strong> forfeits{" "}
      <strong>{award?.prizeName}</strong>. This is final and cannot be undone.
    </>
  );

  return (
    <Dialog
      open={award !== null && target !== null}
      onOpenChange={(o) => !o && onCancel()}
    >
      <Dialog.Content>
        <Dialog.Header>
          <Dialog.Title>{title}</Dialog.Title>
          <Dialog.Description>{description}</Dialog.Description>
        </Dialog.Header>
        <Dialog.Footer>
          <Dialog.Close>Cancel</Dialog.Close>
          <Button variant={variant} loading={isPending} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog>
  );
}
