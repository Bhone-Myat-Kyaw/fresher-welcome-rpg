import { Button, Dialog } from "@/shared/ui";
import type { AdminEventPrize } from "@/shared/types/domain";

export type EventPrizeDeleteDialogProps = {
  prize: AdminEventPrize | null;
  isPending: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export function EventPrizeDeleteDialog({
  prize,
  isPending,
  onCancel,
  onConfirm,
}: EventPrizeDeleteDialogProps) {
  return (
    <Dialog open={prize !== null} onOpenChange={(o) => !o && onCancel()}>
      <Dialog.Content>
        <Dialog.Header>
          <Dialog.Title>Delete prize?</Dialog.Title>
          <Dialog.Description>
            Rank <strong>#{prize?.rank}</strong> —{" "}
            <strong>{prize?.prizeName}</strong> will be permanently removed.
            This cannot be undone.
          </Dialog.Description>
        </Dialog.Header>
        <Dialog.Footer>
          <Dialog.Close>Cancel</Dialog.Close>
          <Button variant="danger" loading={isPending} onClick={onConfirm}>
            Delete
          </Button>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog>
  );
}
