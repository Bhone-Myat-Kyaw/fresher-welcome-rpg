import { Button, Dialog } from "@/shared/ui";
import type { AdminSession } from "@/shared/types/domain";

export type ForceEndSessionDialogProps = {
  session: AdminSession | null;
  isPending: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export function ForceEndSessionDialog({
  session,
  isPending,
  onCancel,
  onConfirm,
}: ForceEndSessionDialogProps) {
  return (
    <Dialog open={session !== null} onOpenChange={(o) => !o && onCancel()}>
      <Dialog.Content>
        <Dialog.Header>
          <Dialog.Title>Force-end session?</Dialog.Title>
          <Dialog.Description>
            <strong>{session?.participantDisplayName}</strong>&apos;s session
            ends immediately. They drop off the leaderboard and can&apos;t
            continue until their client resumes.
          </Dialog.Description>
        </Dialog.Header>
        <Dialog.Footer>
          <Dialog.Close>Cancel</Dialog.Close>
          <Button variant="danger" loading={isPending} onClick={onConfirm}>
            End session
          </Button>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog>
  );
}
