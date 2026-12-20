import { useState } from "react";
import type { AdminBoss } from "@/shared/types/domain";
import { useSelectedEventStore } from "@/features/admin/stores/selectedEvent";
import {
  useBossesList,
  useCreateBoss,
  useDeleteBoss,
  useUpdateBoss,
} from "@/features/admin/bosses/hooks";
import type {
  CreateBossInput,
  UpdateBossInput,
} from "@/features/admin/bosses/api";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import { BossesView, type BossesFilter } from "./BossesView";
import { BossFormDialog } from "./BossFormDialog";
import { BossDeleteDialog } from "./BossDeleteDialog";

const PAGE_SIZE = 20;
const SEARCH_DEBOUNCE_MS = 300;

type FormState =
  { mode: "closed" } | { mode: "create" } | { mode: "edit"; boss: AdminBoss };

export function BossesPage() {
  const { selectedEventId } = useSelectedEventStore();

  const [filter, setFilter] = useState<BossesFilter>({ search: "", page: 1 });
  const [formState, setFormState] = useState<FormState>({ mode: "closed" });
  const [deleteTarget, setDeleteTarget] = useState<AdminBoss | null>(null);


  const [prevEventId, setPrevEventId] = useState(selectedEventId);
  if (prevEventId !== selectedEventId) {
    setPrevEventId(selectedEventId);
    setFilter({ search: "", page: 1 });
    setFormState({ mode: "closed" });
    setDeleteTarget(null);
  }

  const debouncedSearch = useDebouncedValue(filter.search, SEARCH_DEBOUNCE_MS);

  const query = useBossesList(
    {
      eventId: selectedEventId ?? "",
      page: filter.page,
      pageSize: PAGE_SIZE,
      search: debouncedSearch || undefined,
    },
    !!selectedEventId,
  );

  const createMutation = useCreateBoss();
  const updateMutation = useUpdateBoss();
  const deleteMutation = useDeleteBoss();

  function handleSubmitCreate(input: CreateBossInput) {
    createMutation.mutate(input, {
      onSuccess: () => setFormState({ mode: "closed" }),
    });
  }

  function handleSubmitUpdate(id: string, input: UpdateBossInput) {
    updateMutation.mutate(
      { id, input },
      {
        onSuccess: () => setFormState({ mode: "closed" }),
      },
    );
  }

  function handleConfirmDelete() {
    if (!deleteTarget) return;
    deleteMutation.mutate(deleteTarget.id, {
      onSettled: () => setDeleteTarget(null),
    });
  }

  return (
    <>
      <BossesView
        query={query}
        filter={filter}
        onFilterChange={setFilter}
        hasSelectedEvent={!!selectedEventId}
        onCreateClick={() => setFormState({ mode: "create" })}
        onEditClick={(boss) => setFormState({ mode: "edit", boss })}
        onDeleteClick={setDeleteTarget}
      />

      {selectedEventId && (
        <>
          <BossFormDialog
            open={formState.mode !== "closed"}
            mode={formState.mode === "edit" ? "edit" : "create"}
            eventId={selectedEventId}
            initialBoss={formState.mode === "edit" ? formState.boss : null}
            isPending={createMutation.isPending || updateMutation.isPending}
            onOpenChange={(open) => !open && setFormState({ mode: "closed" })}
            onSubmitCreate={handleSubmitCreate}
            onSubmitUpdate={handleSubmitUpdate}
          />

          <BossDeleteDialog
            boss={deleteTarget}
            isPending={deleteMutation.isPending}
            onCancel={() => setDeleteTarget(null)}
            onConfirm={handleConfirmDelete}
          />
        </>
      )}
    </>
  );
}
