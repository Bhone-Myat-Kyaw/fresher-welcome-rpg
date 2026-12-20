import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button, Dialog, Input } from "@/shared/ui";
import type { AdminBoss } from "@/shared/types/domain";
import {
  bossFormSchema,
  type BossFormValues,
} from "@/features/admin/bosses/schema";
import type {
  CreateBossInput,
  UpdateBossInput,
} from "@/features/admin/bosses/api";

export type BossFormDialogProps = {
  open: boolean;
  mode: "create" | "edit";

  eventId: string;
  initialBoss?: AdminBoss | null;
  isPending: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmitCreate: (input: CreateBossInput) => void;
  onSubmitUpdate: (id: string, input: UpdateBossInput) => void;
};

export function BossFormDialog({
  open,
  mode,
  eventId,
  initialBoss,
  isPending,
  onOpenChange,
  onSubmitCreate,
  onSubmitUpdate,
}: BossFormDialogProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<BossFormValues>({
    resolver: zodResolver(bossFormSchema),
    defaultValues: emptyDefaults(),
  });

  useEffect(() => {
    if (!open) return;
    if (mode === "edit" && initialBoss) {
      reset({
        name: initialBoss.name,
        minimumScore: initialBoss.minimumScore,
        minimumArtifactCount: initialBoss.minimumArtifactCount,
        rewardPoints: initialBoss.rewardPoints,
      });
    } else {
      reset(emptyDefaults());
    }
  }, [open, mode, initialBoss, reset]);

  function submit(values: BossFormValues) {
    const base = {
      name: values.name.trim(),
      minimumScore: values.minimumScore,
      minimumArtifactCount: values.minimumArtifactCount,
      rewardPoints: values.rewardPoints,
    };
    if (mode === "edit" && initialBoss) {
      onSubmitUpdate(initialBoss.id, base);
    } else {
      onSubmitCreate({ eventId, ...base });
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <Dialog.Content>
        <form onSubmit={handleSubmit(submit)}>
          <Dialog.Header>
            <Dialog.Title>
              {mode === "edit" ? "Edit Boss" : "New Boss"}
            </Dialog.Title>
            <Dialog.Description>
              {mode === "edit"
                ? "Update thresholds and reward. Entry eligibility is re-evaluated on the next enter call."
                : "Define the thresholds players must meet to attempt this boss. It will be attached to the currently selected event."}
            </Dialog.Description>
          </Dialog.Header>

          <div className="space-y-4">
            <Field
              label="Name"
              htmlFor="boss-name"
              error={errors.name?.message}
            >
              <Input id="boss-name" autoFocus {...register("name")} />
            </Field>
            <Field
              label="Minimum Score"
              htmlFor="boss-minscore"
              error={errors.minimumScore?.message}
            >
              <Input
                id="boss-minscore"
                type="number"
                min={0}
                step={1}
                {...register("minimumScore", { valueAsNumber: true })}
              />
            </Field>
            <Field
              label="Minimum Artifact Count"
              htmlFor="boss-minartifacts"
              error={errors.minimumArtifactCount?.message}
            >
              <Input
                id="boss-minartifacts"
                type="number"
                min={0}
                step={1}
                {...register("minimumArtifactCount", { valueAsNumber: true })}
              />
            </Field>
            <Field
              label="Reward Points"
              htmlFor="boss-reward"
              error={errors.rewardPoints?.message}
            >
              <Input
                id="boss-reward"
                type="number"
                min={0}
                step={1}
                {...register("rewardPoints", { valueAsNumber: true })}
              />
            </Field>
          </div>

          <Dialog.Footer>
            <Dialog.Close>Cancel</Dialog.Close>
            <Button type="submit" loading={isPending}>
              {mode === "edit" ? "Save changes" : "Create boss"}
            </Button>
          </Dialog.Footer>
        </form>
      </Dialog.Content>
    </Dialog>
  );
}

function Field({
  label,
  htmlFor,
  error,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1 block text-xs font-medium">
        {label}
      </label>
      {children}
      {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
    </div>
  );
}

function emptyDefaults(): BossFormValues {
  return {
    name: "",
    minimumScore: 0,
    minimumArtifactCount: 0,
    rewardPoints: 0,
  };
}
