import { useState } from "react";
import { ApiError } from "@/shared/api/ApiError";
import type { AdminEventPrize } from "@/shared/types/domain";
import { useSelectedEventStore } from "@/features/admin/stores/selectedEvent";
import {
  useCreateEventPrize,
  useDeleteEventPrize,
  useEventPrizesList,
  useUpdateEventPrize,
} from "@/features/admin/event-prizes/hooks";
import type {
  CreateEventPrizeInput,
  UpdateEventPrizeInput,
} from "@/features/admin/event-prizes/api";
import type { EventPrizeFormValues } from "@/features/admin/event-prizes/schema";
import { EventPrizesView } from "./EventPrizesView";
import { EventPrizeFormDialog } from "./EventPrizeFormDialog";
import { EventPrizeDeleteDialog } from "./EventPrizeDeleteDialog";

const PAGE_SIZE = 20;

type FormState =
  | { mode: "closed" }
  | { mode: "create" }
  | { mode: "edit"; prize: AdminEventPrize };

export function EventPrizesPage() {
  const { selectedEventId } = useSelectedEventStore();

  const [page, setPage] = useState(1);
  const [formState, setFormState] = useState<FormState>({ mode: "closed" });
  const [deleteTarget, setDeleteTarget] = useState<AdminEventPrize | null>(
    null,
  );
  const [rankError, setRankError] = useState<string | null>(null);


  const [prevEventId, setPrevEventId] = useState(selectedEventId);
  if (prevEventId !== selectedEventId) {
    setPrevEventId(selectedEventId);
    setPage(1);
    setFormState({ mode: "closed" });
    setDeleteTarget(null);
    setRankError(null);
  }

  const query = useEventPrizesList(
    {
      eventId: selectedEventId ?? "",
      page,
      pageSize: PAGE_SIZE,
    },
    !!selectedEventId,
  );

  const createMutation = useCreateEventPrize();
  const updateMutation = useUpdateEventPrize();
  const deleteMutation = useDeleteEventPrize();

  function openForm(next: FormState) {
    setRankError(null);
    setFormState(next);
  }

  function handleSubmitCreate(input: CreateEventPrizeInput) {
    createMutation.mutate(input, {
      onSuccess: () => setFormState({ mode: "closed" }),
      onError: (err) => {
        if (err instanceof ApiError && err.is("EVENT_PRIZE_RANK_CONFLICT")) {
          setRankError(
            `Rank ${input.rank} is already used by another prize in this event.`,
          );
        }
      },
    });
  }

  function handleSubmitUpdate(id: string, input: UpdateEventPrizeInput) {
    updateMutation.mutate(
      { id, input },
      {
        onSuccess: () => setFormState({ mode: "closed" }),
        onError: (err) => {
          if (err instanceof ApiError && err.is("EVENT_PRIZE_RANK_CONFLICT")) {
            setRankError(
              `Rank ${input.rank ?? "?"} is already used by another prize in this event.`,
            );
          }
        },
      },
    );
  }

  function handleConfirmDelete() {
    if (!deleteTarget) return;
    deleteMutation.mutate(deleteTarget.id, {
      onSettled: () => setDeleteTarget(null),
    });
  }

  const serverFieldErrors:
    Partial<Record<keyof EventPrizeFormValues, string>> | undefined = rankError
    ? { rank: rankError }
    : undefined;

  return (
    <>
      <EventPrizesView
        query={query}
        hasSelectedEvent={!!selectedEventId}
        onPageChange={setPage}
        onCreateClick={() => openForm({ mode: "create" })}
        onEditClick={(prize) => openForm({ mode: "edit", prize })}
        onDeleteClick={setDeleteTarget}
      />

      {selectedEventId && (
        <>
          <EventPrizeFormDialog
            open={formState.mode !== "closed"}
            mode={formState.mode === "edit" ? "edit" : "create"}
            eventId={selectedEventId}
            initialPrize={formState.mode === "edit" ? formState.prize : null}
            serverFieldErrors={serverFieldErrors}
            isPending={createMutation.isPending || updateMutation.isPending}
            onOpenChange={(open) => {
              if (!open) {
                setFormState({ mode: "closed" });
                setRankError(null);
              }
            }}
            onSubmitCreate={handleSubmitCreate}
            onSubmitUpdate={handleSubmitUpdate}
          />

          <EventPrizeDeleteDialog
            prize={deleteTarget}
            isPending={deleteMutation.isPending}
            onCancel={() => setDeleteTarget(null)}
            onConfirm={handleConfirmDelete}
          />
        </>
      )}
    </>
  );
}
