import { useState } from "react";
import { ApiError } from "@/shared/api/ApiError";
import type { AdminEvent, EventStatus } from "@/shared/types/domain";
import {
  useCreateEvent,
  useEventsList,
  useForceEndAndTransition,
  useTransitionEventStatus,
  useUpdateEvent,
} from "@/features/admin/events/hooks";
import type {
  CreateEventInput,
  EventStatusTransition,
  UpdateEventInput,
} from "@/features/admin/events/api";
import { EventFormDialog } from "./EventFormDialog";
import { ForceEndSessionsDialog } from "@/features/admin/sessions/ForceEndSessionsDialog";
import { EventsView } from "./EventsView";

const PAGE_SIZE = 20;

type FormState =
  { mode: "closed" } | { mode: "create" } | { mode: "edit"; event: AdminEvent };

type ForceEndState = {
  event: AdminEvent;
  target: EventStatusTransition;
  activeSessionCount: number;
} | null;

export function EventsPage() {
  const [filter, setFilter] = useState<{ status?: EventStatus; page: number }>({
    page: 1,
  });
  const [formState, setFormState] = useState<FormState>({ mode: "closed" });
  const [forceEnd, setForceEnd] = useState<ForceEndState>(null);
  const [archiveConfirm, setArchiveConfirm] = useState<AdminEvent | null>(null);

  const query = useEventsList({
    page: filter.page,
    pageSize: PAGE_SIZE,
    status: filter.status,
  });

  const createMutation = useCreateEvent();
  const updateMutation = useUpdateEvent();
  const transitionMutation = useTransitionEventStatus();
  const forceEndMutation = useForceEndAndTransition();

  function handleStatusAction(
    event: AdminEvent,
    target: EventStatusTransition,
  ) {
    if (target === "ARCHIVED") {
      setArchiveConfirm(event);
      return;
    }
    doTransition(event, target);
  }

  async function doTransition(
    event: AdminEvent,
    target: EventStatusTransition,
  ) {
    try {
      await transitionMutation.mutateAsync({ id: event.id, status: target });
    } catch (err) {
      if (err instanceof ApiError && err.is("EVENT_HAS_ACTIVE_SESSIONS")) {
        const count = Number(err.details.activeSessionCount ?? 0);
        setForceEnd({ event, target, activeSessionCount: count });
      }

    }
  }

  function handleSubmitCreate(input: CreateEventInput) {
    createMutation.mutate(input, {
      onSuccess: () => setFormState({ mode: "closed" }),
    });
  }

  function handleSubmitUpdate(id: string, input: UpdateEventInput) {
    updateMutation.mutate(
      { id, input },
      {
        onSuccess: () => setFormState({ mode: "closed" }),
      },
    );
  }

  async function handleConfirmForceEnd() {
    if (!forceEnd) return;
    try {
      await forceEndMutation.mutateAsync({
        eventId: forceEnd.event.id,
        target: forceEnd.target,
      });
      setForceEnd(null);
    } catch {
      return;
    }
  }

  async function handleConfirmArchive() {
    if (!archiveConfirm) return;
    const ev = archiveConfirm;
    setArchiveConfirm(null);
    await doTransition(ev, "ARCHIVED");
  }

  return (
    <>
      <EventsView
        query={query}
        filter={filter}
        onFilterChange={setFilter}
        onCreateClick={() => setFormState({ mode: "create" })}
        onEditClick={(event) => setFormState({ mode: "edit", event })}
        onStatusAction={handleStatusAction}
        isStatusMutating={transitionMutation.isPending}
      />

      <EventFormDialog
        open={formState.mode !== "closed"}
        mode={formState.mode === "edit" ? "edit" : "create"}
        initialEvent={formState.mode === "edit" ? formState.event : null}
        isPending={createMutation.isPending || updateMutation.isPending}
        onOpenChange={(open) => !open && setFormState({ mode: "closed" })}
        onSubmitCreate={handleSubmitCreate}
        onSubmitUpdate={handleSubmitUpdate}
      />

      <ForceEndSessionsDialog
        open={forceEnd !== null}
        activeSessionCount={forceEnd?.activeSessionCount ?? 0}
        target={forceEnd?.target === "ARCHIVED" ? "ARCHIVED" : "ENDED"}
        isPending={forceEndMutation.isPending}
        onCancel={() => setForceEnd(null)}
        onConfirm={handleConfirmForceEnd}
      />

      <ArchiveConfirmDialog
        event={archiveConfirm}
        isPending={transitionMutation.isPending}
        onCancel={() => setArchiveConfirm(null)}
        onConfirm={handleConfirmArchive}
      />
    </>
  );
}


function ArchiveConfirmDialog({
  event,
  isPending,
  onCancel,
  onConfirm,
}: {
  event: AdminEvent | null;
  isPending: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <Dialog open={event !== null} onOpenChange={(o) => !o && onCancel()}>
      <Dialog.Content>
        <Dialog.Header>
          <Dialog.Title>Archive event?</Dialog.Title>
          <Dialog.Description>
            Archiving <strong>{event?.name}</strong> is permanent. Its
            leaderboard snapshot will be preserved, but no further changes can
            be made.
          </Dialog.Description>
        </Dialog.Header>
        <Dialog.Footer>
          <Dialog.Close>Cancel</Dialog.Close>
          <Button variant="danger" loading={isPending} onClick={onConfirm}>
            Archive
          </Button>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog>
  );
}


import { Button, Dialog } from "@/shared/ui";
