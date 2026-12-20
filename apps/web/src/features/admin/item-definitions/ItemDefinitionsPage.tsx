import { useState } from "react";
import type { AdminItemDefinition } from "@/shared/types/domain";
import {
  useCreateItemDefinition,
  useDeleteItemDefinition,
  useItemDefinitionsList,
  useUpdateItemDefinition,
} from "@/features/admin/item-definitions/hooks";
import type {
  CreateItemDefinitionInput,
  UpdateItemDefinitionInput,
} from "@/features/admin/item-definitions/api";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import {
  ItemDefinitionsView,
  type ItemDefinitionsFilter,
} from "./ItemDefinitionsView";
import { ItemDefinitionFormDialog } from "./ItemDefinitionFormDialog";
import { ItemDefinitionDeleteDialog } from "./ItemDefinitionDeleteDialog";

const PAGE_SIZE = 20;
const SEARCH_DEBOUNCE_MS = 300;

type FormState =
  | { mode: "closed" }
  | { mode: "create" }
  | { mode: "edit"; item: AdminItemDefinition };

export function ItemDefinitionsPage() {
  const [filter, setFilter] = useState<ItemDefinitionsFilter>({
    search: "",
    page: 1,
  });
  const [formState, setFormState] = useState<FormState>({ mode: "closed" });
  const [deleteTarget, setDeleteTarget] = useState<AdminItemDefinition | null>(
    null,
  );

  const debouncedSearch = useDebouncedValue(filter.search, SEARCH_DEBOUNCE_MS);

  const query = useItemDefinitionsList({
    page: filter.page,
    pageSize: PAGE_SIZE,
    itemType: filter.itemType,
    search: debouncedSearch || undefined,
  });

  const createMutation = useCreateItemDefinition();
  const updateMutation = useUpdateItemDefinition();
  const deleteMutation = useDeleteItemDefinition();

  function handleSubmitCreate(input: CreateItemDefinitionInput) {
    createMutation.mutate(input, {
      onSuccess: () => setFormState({ mode: "closed" }),
    });
  }

  function handleSubmitUpdate(id: string, input: UpdateItemDefinitionInput) {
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
      <ItemDefinitionsView
        query={query}
        filter={filter}
        onFilterChange={setFilter}
        onCreateClick={() => setFormState({ mode: "create" })}
        onEditClick={(item) => setFormState({ mode: "edit", item })}
        onDeleteClick={setDeleteTarget}
      />

      <ItemDefinitionFormDialog
        open={formState.mode !== "closed"}
        mode={formState.mode === "edit" ? "edit" : "create"}
        initialItem={formState.mode === "edit" ? formState.item : null}
        isPending={createMutation.isPending || updateMutation.isPending}
        onOpenChange={(open) => !open && setFormState({ mode: "closed" })}
        onSubmitCreate={handleSubmitCreate}
        onSubmitUpdate={handleSubmitUpdate}
      />

      <ItemDefinitionDeleteDialog
        item={deleteTarget}
        isPending={deleteMutation.isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </>
  );
}
