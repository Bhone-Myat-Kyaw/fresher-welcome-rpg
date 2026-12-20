import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button, Dialog, Input } from "@/shared/ui";
import type { AdminPrizeAward } from "@/shared/types/domain";
import {
  prizeAwardVerifySchema,
  type PrizeAwardVerifyFormValues,
} from "@/features/admin/prize-awards/schema";

export type PrizeAwardVerifyDialogProps = {
  award: AdminPrizeAward | null;
  isPending: boolean;
  onCancel: () => void;
  onConfirm: (winnerRealName: string) => void;
};

export function PrizeAwardVerifyDialog({
  award,
  isPending,
  onCancel,
  onConfirm,
}: PrizeAwardVerifyDialogProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PrizeAwardVerifyFormValues>({
    resolver: zodResolver(prizeAwardVerifySchema),
    defaultValues: { winnerRealName: "" },
  });


  useEffect(() => {
    if (award) reset({ winnerRealName: "" });
  }, [award, reset]);

  function submit(values: PrizeAwardVerifyFormValues) {
    onConfirm(values.winnerRealName.trim());
  }

  return (
    <Dialog open={award !== null} onOpenChange={(o) => !o && onCancel()}>
      <Dialog.Content>
        <form onSubmit={handleSubmit(submit)}>
          <Dialog.Header>
            <Dialog.Title>Verify winner</Dialog.Title>
            <Dialog.Description>
              Confirm the real name of the participant who finished rank{" "}
              <strong>#{award?.rank}</strong>. This is recorded with the award
              and shown on the pickup list.
            </Dialog.Description>
          </Dialog.Header>

          <div className="mb-4 space-y-1 border-2 border-border bg-muted/30 p-3 text-sm">
            <p>
              <span className="text-muted-foreground">Display name:</span>{" "}
              <strong>{award?.displayName}</strong>
            </p>
            <p>
              <span className="text-muted-foreground">Prize:</span>{" "}
              <strong>{award?.prizeName}</strong>
            </p>
            <p>
              <span className="text-muted-foreground">Final score:</span>{" "}
              <strong className="tabular-nums">{award?.finalScore}</strong>
            </p>
          </div>

          <div>
            <label
              htmlFor="verify-realname"
              className="mb-1 block text-xs font-medium"
            >
              Winner real name
            </label>
            <Input
              id="verify-realname"
              autoFocus
              autoComplete="off"
              {...register("winnerRealName")}
            />
            {errors.winnerRealName && (
              <p className="mt-1 text-xs text-destructive">
                {errors.winnerRealName.message}
              </p>
            )}
          </div>

          <Dialog.Footer>
            <Dialog.Close>Cancel</Dialog.Close>
            <Button type="submit" loading={isPending}>
              Verify winner
            </Button>
          </Dialog.Footer>
        </form>
      </Dialog.Content>
    </Dialog>
  );
}
