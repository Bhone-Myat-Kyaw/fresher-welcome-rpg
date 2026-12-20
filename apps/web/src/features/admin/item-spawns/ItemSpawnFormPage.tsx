import { useNavigate, useParams } from "@tanstack/react-router";
import { Button, EmptyState, Spinner } from "@/shared/ui";
import { useSelectedEventStore } from "@/features/admin/stores/selectedEvent";
import { useItemDefinitionsList } from "@/features/admin/item-definitions/hooks";
import {
  useCreateItemSpawn,
  useItemSpawnDetail,
  useUpdateItemSpawn,
} from "@/features/admin/item-spawns/hooks";
import type {
  CreateItemSpawnInput,
  UpdateItemSpawnInput,
} from "@/features/admin/item-spawns/api";
import { ItemSpawnFormView } from "./ItemSpawnFormView";

export function ItemSpawnFormPage() {
  const params = useParams({ strict: false }) as { spawnId?: string };
  const spawnId = params.spawnId ?? null;
  const isEdit = !!spawnId;

  const navigate = useNavigate();
  const { selectedEventId } = useSelectedEventStore();

  const detailQuery = useItemSpawnDetail(spawnId);
  const definitionsQuery = useItemDefinitionsList({ pageSize: 100 });
  const createMutation = useCreateItemSpawn();
  const updateMutation = useUpdateItemSpawn();

  function goBack() {
    navigate({ to: "/admin/item-spawns" });
  }


  if (!isEdit && !selectedEventId) {
    return (
      <div className="mx-auto max-w-6xl p-6">
        <EmptyState
          title="No event selected"
          description="Pick an event from the top bar, then return here to add a spawn."
          action={
            <Button variant="secondary" onClick={goBack}>
              Back to spawns
            </Button>
          }
        />
      </div>
    );
  }


  if (isEdit && detailQuery.isLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }
  if (isEdit && (detailQuery.isError || !detailQuery.data)) {
    return (
      <div className="mx-auto max-w-6xl p-6">
        <EmptyState
          title="Spawn not found"
          description="It may have been deleted, or the link is out of date."
          action={
            <Button variant="secondary" onClick={goBack}>
              Back to spawns
            </Button>
          }
        />
      </div>
    );
  }

  const initialSpawn = isEdit ? detailQuery.data! : null;
  const eventId = isEdit ? initialSpawn!.eventId : selectedEventId!;

  function handleSubmitCreate(input: CreateItemSpawnInput) {
    createMutation.mutate(input, { onSuccess: goBack });
  }

  function handleSubmitUpdate(id: string, input: UpdateItemSpawnInput) {
    updateMutation.mutate({ id, input }, { onSuccess: goBack });
  }

  return (
    <div className="mx-auto max-w-6xl p-6">
      <ItemSpawnFormView
        mode={isEdit ? "edit" : "create"}
        initialSpawn={initialSpawn}
        eventId={eventId}
        definitions={definitionsQuery.data?.items ?? []}
        isDefinitionsLoading={definitionsQuery.isLoading}
        isPending={createMutation.isPending || updateMutation.isPending}
        onCancel={goBack}
        onSubmitCreate={handleSubmitCreate}
        onSubmitUpdate={handleSubmitUpdate}
      />
    </div>
  );
}
