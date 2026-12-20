import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button, Dialog, Input } from "@/shared/ui";
import type { AdminEvent } from "@/shared/types/domain";
import {
  eventFormSchema,
  type EventFormValues,
} from "@/features/admin/events/schema";
import type {
  CreateEventInput,
  UpdateEventInput,
} from "@/features/admin/events/api";
import { fromDatetimeLocalValue, toDatetimeLocalValue } from "@/shared/lib/datetime";

export type EventFormDialogProps = {
  open: boolean;
  mode: "create" | "edit";
  initialEvent?: AdminEvent | null;
  isPending: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmitCreate: (input: CreateEventInput) => void;
  onSubmitUpdate: (id: string, input: UpdateEventInput) => void;
};

export function EventFormDialog({
  open,
  mode,
  initialEvent,
  isPending,
  onOpenChange,
  onSubmitCreate,
  onSubmitUpdate,
}: EventFormDialogProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EventFormValues>({
    resolver: zodResolver(eventFormSchema),
    defaultValues: emptyDefaults(),
  });


  useEffect(() => {
    if (!open) return;
    if (mode === "edit" && initialEvent) {
      reset({
        name: initialEvent.name,
        startsAt: toDatetimeLocalValue(initialEvent.startsAt),
        endsAt: toDatetimeLocalValue(initialEvent.endsAt),
      });
    } else {
      reset(emptyDefaults());
    }
  }, [open, mode, initialEvent, reset]);

  function submit(values: EventFormValues) {
    const payload = {
      name: values.name.trim(),
      startsAt: fromDatetimeLocalValue(values.startsAt),
      endsAt: fromDatetimeLocalValue(values.endsAt),
    };
    if (mode === "edit" && initialEvent) {
      onSubmitUpdate(initialEvent.id, payload);
    } else {
      onSubmitCreate(payload);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <Dialog.Content>
        <form onSubmit={handleSubmit(submit)}>
          <Dialog.Header>
            <Dialog.Title>
              {mode === "edit" ? "Edit Event" : "New Event"}
            </Dialog.Title>
            <Dialog.Description>
              {mode === "edit"
                ? "Update the event details. Status changes are separate actions."
                : "New events start in DRAFT. Activate when ready for players to join."}
            </Dialog.Description>
          </Dialog.Header>

          <div className="space-y-4">
            <Field label="Name" htmlFor="ev-name" error={errors.name?.message}>
              <Input id="ev-name" autoFocus {...register("name")} />
            </Field>
            <Field
              label="Starts at"
              htmlFor="ev-starts"
              error={errors.startsAt?.message}
            >
              <Input
                id="ev-starts"
                type="datetime-local"
                {...register("startsAt")}
              />
            </Field>
            <Field
              label="Ends at"
              htmlFor="ev-ends"
              error={errors.endsAt?.message}
            >
              <Input
                id="ev-ends"
                type="datetime-local"
                {...register("endsAt")}
              />
            </Field>
          </div>

          <Dialog.Footer>
            <Dialog.Close>Cancel</Dialog.Close>
            <Button type="submit" loading={isPending}>
              {mode === "edit" ? "Save changes" : "Create event"}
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

function emptyDefaults(): EventFormValues {

  const now = new Date();
  now.setMinutes(0, 0, 0);
  const end = new Date(now.getTime() + 4 * 60 * 60 * 1000);
  const toLocal = (d: Date) => toDatetimeLocalValue(d.toISOString());
  return {
    name: "",
    startsAt: toLocal(now),
    endsAt: toLocal(end),
  };
}
