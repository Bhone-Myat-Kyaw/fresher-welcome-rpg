import { Button, Dialog } from "@/shared/ui";
import type { AdminItemSpawn } from "@/shared/types/domain";

export type ItemSpawnDeleteDialogProps = {
  spawn: AdminItemSpawn | null;
  isPending: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export function ItemSpawnDeleteDialog({
  spawn,
  isPending,
  onCancel,
  onConfirm,
}: ItemSpawnDeleteDialogProps) {
  return (
    <Dialog open={spawn !== null} onOpenChange={(o) => !o && onCancel()}>
      <Dialog.Content>
        <Dialog.Header>
          <Dialog.Title>Delete spawn?</Dialog.Title>
          <Dialog.Description>
            <strong>{spawn?.itemDefinition.name}</strong> at{" "}
            <code className="font-mono">
              {spawn?.mapKey} ({spawn?.x}, {spawn?.y})
            </code>{" "}
            will be permanently removed.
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
