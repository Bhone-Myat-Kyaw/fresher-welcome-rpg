import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import type { AdminItemSpawn } from "@/shared/types/domain";
import { useSelectedEventStore } from "@/features/admin/stores/selectedEvent";
import {
  useDeleteItemSpawn,
  useItemSpawnsList,
  useToggleItemSpawn,
} from "@/features/admin/item-spawns/hooks";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import { ItemSpawnsView, type ItemSpawnsFilter } from "./ItemSpawnsView";
import { ItemSpawnDeleteDialog } from "./ItemSpawnDeleteDialog";

const PAGE_SIZE = 20;
const FILTER_DEBOUNCE_MS = 300;

export function ItemSpawnsPage() {
  const { selectedEventId } = useSelectedEventStore();
  const navigate = useNavigate();

  const [filter, setFilter] = useState<ItemSpawnsFilter>({
    mapKey: "",
    isActive: "ALL",
    page: 1,
  });
  const [deleteTarget, setDeleteTarget] = useState<AdminItemSpawn | null>(null);


  const [prevEventId, setPrevEventId] = useState(selectedEventId);
  if (prevEventId !== selectedEventId) {
    setPrevEventId(selectedEventId);
    setFilter({ mapKey: "", isActive: "ALL", page: 1 });
    setDeleteTarget(null);
  }

  const debouncedMapKey = useDebouncedValue(filter.mapKey, FILTER_DEBOUNCE_MS);

  const listQuery = useItemSpawnsList(
    {
      eventId: selectedEventId ?? "",
      page: filter.page,
      pageSize: PAGE_SIZE,
      mapKey: debouncedMapKey || undefined,
      isActive:
        filter.isActive === "ALL" ? undefined : filter.isActive === "ACTIVE",
      itemType: filter.itemType,
    },
    !!selectedEventId,
  );

  const toggleMutation = useToggleItemSpawn();
  const deleteMutation = useDeleteItemSpawn();

  function handleToggle(spawn: AdminItemSpawn) {
    toggleMutation.mutate({ id: spawn.id, isActive: !spawn.isActive });
  }

  function handleConfirmDelete() {
    if (!deleteTarget) return;
    deleteMutation.mutate(deleteTarget.id, {
      onSettled: () => setDeleteTarget(null),
    });
  }

  return (
    <>
      <ItemSpawnsView
        query={listQuery}
        filter={filter}
        onFilterChange={setFilter}
        hasSelectedEvent={!!selectedEventId}
        onCreateClick={() => navigate({ to: "/admin/item-spawns/new" })}
        onEditClick={(spawn) =>
          navigate({
            to: "/admin/item-spawns/$spawnId/edit",
            params: { spawnId: spawn.id },
          })
        }
        onToggleClick={handleToggle}
        onDeleteClick={setDeleteTarget}
        isTogglePending={toggleMutation.isPending}
      />

      {selectedEventId && (
        <ItemSpawnDeleteDialog
          spawn={deleteTarget}
          isPending={deleteMutation.isPending}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={handleConfirmDelete}
        />
      )}
    </>
  );
}
