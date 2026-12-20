import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button, Dialog, Input } from "@/shared/ui";
import type { AdminEventPrize } from "@/shared/types/domain";
import {
  eventPrizeFormSchema,
  type EventPrizeFormValues,
} from "@/features/admin/event-prizes/schema";
import type {
  CreateEventPrizeInput,
  UpdateEventPrizeInput,
} from "@/features/admin/event-prizes/api";

export type EventPrizeFormDialogProps = {
  open: boolean;
  mode: "create" | "edit";
  eventId: string;
  initialPrize?: AdminEventPrize | null;

  serverFieldErrors?: Partial<Record<keyof EventPrizeFormValues, string>>;
  isPending: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmitCreate: (input: CreateEventPrizeInput) => void;
  onSubmitUpdate: (id: string, input: UpdateEventPrizeInput) => void;
};

export function EventPrizeFormDialog({
  open,
  mode,
  eventId,
  initialPrize,
  serverFieldErrors,
  isPending,
  onOpenChange,
  onSubmitCreate,
  onSubmitUpdate,
}: EventPrizeFormDialogProps) {
  const {
    register,
    handleSubmit,
    reset,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<EventPrizeFormValues>({
    resolver: zodResolver(eventPrizeFormSchema),
    defaultValues: emptyDefaults(),
  });


  useEffect(() => {
    if (!open) return;
    if (mode === "edit" && initialPrize) {
      reset({ rank: initialPrize.rank, prizeName: initialPrize.prizeName });
    } else {
      reset(emptyDefaults());
    }
    clearErrors();
  }, [open, mode, initialPrize, reset, clearErrors]);


  useEffect(() => {
    if (!open || !serverFieldErrors) return;
    for (const [field, message] of Object.entries(serverFieldErrors)) {
      if (message) {
        setError(field as keyof EventPrizeFormValues, {
          type: "server",
          message,
        });
      }
    }
  }, [open, serverFieldErrors, setError]);

  function submit(values: EventPrizeFormValues) {
    const payload = {
      rank: values.rank,
      prizeName: values.prizeName.trim(),
    };
    if (mode === "edit" && initialPrize) {
      onSubmitUpdate(initialPrize.id, payload);
    } else {
      onSubmitCreate({ eventId, ...payload });
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <Dialog.Content>
        <form onSubmit={handleSubmit(submit)}>
          <Dialog.Header>
            <Dialog.Title>
              {mode === "edit" ? "Edit Prize" : "New Prize"}
            </Dialog.Title>
            <Dialog.Description>
              {mode === "edit"
                ? "Update the rank or prize name. Rank must remain unique within the event."
                : "Attach a prize to a leaderboard rank. When the event ends, the final snapshot will populate award rows."}
            </Dialog.Description>
          </Dialog.Header>

          <div className="space-y-4">
            <Field
              label="Rank"
              htmlFor="prize-rank"
              error={errors.rank?.message}
            >
              <Input
                id="prize-rank"
                type="number"
                min={1}
                step={1}
                autoFocus
                {...register("rank", { valueAsNumber: true })}
              />
            </Field>
            <Field
              label="Prize Name"
              htmlFor="prize-name"
              error={errors.prizeName?.message}
            >
              <Input id="prize-name" {...register("prizeName")} />
            </Field>
          </div>

          <Dialog.Footer>
            <Dialog.Close>Cancel</Dialog.Close>
            <Button type="submit" loading={isPending}>
              {mode === "edit" ? "Save changes" : "Create prize"}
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

function emptyDefaults(): EventPrizeFormValues {
  return { rank: 1, prizeName: "" };
}
