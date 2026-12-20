import { Button, Dialog } from "@/shared/ui";
import type { AdminItemDefinition } from "@/shared/types/domain";

export type ItemDefinitionDeleteDialogProps = {
  item: AdminItemDefinition | null;
  isPending: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export function ItemDefinitionDeleteDialog({
  item,
  isPending,
  onCancel,
  onConfirm,
}: ItemDefinitionDeleteDialogProps) {
  return (
    <Dialog open={item !== null} onOpenChange={(o) => !o && onCancel()}>
      <Dialog.Content>
        <Dialog.Header>
          <Dialog.Title>Delete item definition?</Dialog.Title>
          <Dialog.Description>
            <strong>{item?.name}</strong> will be permanently removed. This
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
