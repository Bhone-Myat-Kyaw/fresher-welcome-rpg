import { useState, useEffect } from "react";
import { useNavigate, useParams } from "@tanstack/react-router";
import { ApiError } from "@/shared/api/ApiError";
import { EmptyState, Spinner } from "@/shared/ui";
import { Button, Dialog } from "@/shared/ui";
import type { AdminEvent } from "@/shared/types/domain";
import {
  useCreateEventSnapshot,
  useEventDetail,
  useForceEndAndTransition,
  useTransitionEventStatus,
  useUpdateEvent,
} from "@/features/admin/events/hooks";
import type {
  EventStatusTransition,
  UpdateEventInput,
} from "@/features/admin/events/api";
import { EventFormDialog } from "./EventFormDialog";
import { ForceEndSessionsDialog } from "@/features/admin/sessions/ForceEndSessionsDialog";
import { EventDetailView } from "./EventDetailView";
import { PageHeader } from "../components/PageHeader";
import { useSelectedEventStore } from "@/features/admin/stores/selectedEvent";

export function EventDetailPage() {
  const { eventId } = useParams({ from: "/admin/authed/events/$eventId" });
  const navigate = useNavigate();
  const { selectedEventId, setSelectedEventId } = useSelectedEventStore();

  useEffect(() => {
    if (eventId !== selectedEventId) {
      setSelectedEventId(eventId);
    }
  }, [eventId, selectedEventId, setSelectedEventId]);

  const query = useEventDetail(eventId);
  const updateMutation = useUpdateEvent();
  const transitionMutation = useTransitionEventStatus();
  const forceEndMutation = useForceEndAndTransition();
  const snapshotMutation = useCreateEventSnapshot();

  const [editOpen, setEditOpen] = useState(false);
  const [forceEnd, setForceEnd] = useState<{
    event: AdminEvent;
    target: EventStatusTransition;
    activeSessionCount: number;
  } | null>(null);
  const [archiveConfirm, setArchiveConfirm] = useState<AdminEvent | null>(null);

  if (query.isLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (query.isError || !query.data) {
    return (
      <div>
        <PageHeader title="Event not found" />
        <div className="mt-6">
          <EmptyState
            title="This event doesn't exist"
            description="It may have been deleted, or the link is out of date."
            action={
              <Button
                variant="secondary"
                onClick={() => navigate({ to: "/admin/events" })}
              >
                Back to events
              </Button>
            }
          />
        </div>
      </div>
    );
  }

  const event = query.data;

  function handleStatusAction(target: EventStatusTransition) {
    if (target === "ARCHIVED") {
      setArchiveConfirm(event);
      return;
    }
    doTransition(target);
  }

  async function doTransition(target: EventStatusTransition) {
    try {
      await transitionMutation.mutateAsync({ id: event.id, status: target });
    } catch (err) {
      if (err instanceof ApiError && err.is("EVENT_HAS_ACTIVE_SESSIONS")) {
        const count = Number(err.details.activeSessionCount ?? 0);
        setForceEnd({ event, target, activeSessionCount: count });
      }
    }
  }

  function handleSubmitUpdate(_id: string, input: UpdateEventInput) {
    updateMutation.mutate(
      { id: event.id, input },
      {
        onSuccess: () => setEditOpen(false),
      },
    );
  }

  async function handleForceEndConfirm() {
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

  async function handleArchiveConfirm() {
    if (!archiveConfirm) return;
    const ev = archiveConfirm;
    setArchiveConfirm(null);
    await doTransition("ARCHIVED");
    void ev;
  }

  return (
    <>
      <EventDetailView
        event={event}
        onEditClick={() => setEditOpen(true)}
        onStatusAction={handleStatusAction}
        onSnapshotClick={() => snapshotMutation.mutate(event.id)}
        isStatusMutating={transitionMutation.isPending}
        isSnapshotPending={snapshotMutation.isPending}
      />

      <EventFormDialog
        open={editOpen}
        mode="edit"
        initialEvent={event}
        isPending={updateMutation.isPending}
        onOpenChange={(o) => !o && setEditOpen(false)}
        onSubmitCreate={() => {

        }}
        onSubmitUpdate={handleSubmitUpdate}
      />

      <ForceEndSessionsDialog
        open={forceEnd !== null}
        activeSessionCount={forceEnd?.activeSessionCount ?? 0}
        target={forceEnd?.target === "ARCHIVED" ? "ARCHIVED" : "ENDED"}
        isPending={forceEndMutation.isPending}
        onCancel={() => setForceEnd(null)}
        onConfirm={handleForceEndConfirm}
      />

      <Dialog
        open={archiveConfirm !== null}
        onOpenChange={(o) => !o && setArchiveConfirm(null)}
      >
        <Dialog.Content>
          <Dialog.Header>
            <Dialog.Title>Archive event?</Dialog.Title>
            <Dialog.Description>
              Archiving <strong>{event.name}</strong> is permanent. Its
              leaderboard snapshot will be preserved, but no further changes can
              be made.
            </Dialog.Description>
          </Dialog.Header>
          <Dialog.Footer>
            <Dialog.Close>Cancel</Dialog.Close>
            <Button
              variant="danger"
              loading={transitionMutation.isPending}
              onClick={handleArchiveConfirm}
            >
              Archive
            </Button>
          </Dialog.Footer>
        </Dialog.Content>
      </Dialog>
    </>
  );
}
