import { Button, Dialog } from "@/shared/ui";
import type { AdminBoss } from "@/shared/types/domain";

export type BossDeleteDialogProps = {
  boss: AdminBoss | null;
  isPending: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export function BossDeleteDialog({
  boss,
  isPending,
  onCancel,
  onConfirm,
}: BossDeleteDialogProps) {
  return (
    <Dialog open={boss !== null} onOpenChange={(o) => !o && onCancel()}>
      <Dialog.Content>
        <Dialog.Header>
          <Dialog.Title>Delete boss?</Dialog.Title>
          <Dialog.Description>
            <strong>{boss?.name}</strong> will be permanently removed. This
            cannot be undone.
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
