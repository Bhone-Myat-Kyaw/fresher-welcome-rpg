import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "@/shared/api/ApiError";
import { useToast } from "@/app/providers/toast-context";
import {
  createItemSpawn,
  deleteItemSpawn,
  getItemSpawns,
  getItemSpawn,
  toggleItemSpawn,
  updateItemSpawn,
  type AdminItemSpawnListQuery,
  type CreateItemSpawnInput,
  type UpdateItemSpawnInput,
} from "./api";

export const itemSpawnsKeys = {
  all: ["admin", "item-spawns"] as const,
  list: (query: AdminItemSpawnListQuery) =>
    [...itemSpawnsKeys.all, "list", query] as const,
};

export function useItemSpawnsList(
  query: AdminItemSpawnListQuery,
  enabled = true,
) {
  return useQuery({
    queryKey: itemSpawnsKeys.list(query),
    queryFn: () => getItemSpawns(query),
    enabled,
  });
}

export function useCreateItemSpawn() {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: (input: CreateItemSpawnInput) => createItemSpawn(input),
    onSuccess: (spawn) => {
      qc.invalidateQueries({ queryKey: itemSpawnsKeys.all });
      toast({
        title: "Spawn created",
        description: `${spawn.itemDefinition.name} @ ${spawn.mapKey}`,
        variant: "success",
      });
    },
    onError: (err) => {
      if (err instanceof ApiError && err.is("ITEM_SPAWN_DUPLICATE_POSITION")) {
        toast({
          title: "Position already occupied",
          description:
            "Another spawn sits at these coordinates. Pick a different spot.",
          variant: "error",
        });
        return;
      }
      const message =
        err instanceof ApiError ? err.message : "Could not create spawn";
      toast({ title: "Create failed", description: message, variant: "error" });
    },
  });
}

export function useUpdateItemSpawn() {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateItemSpawnInput }) =>
      updateItemSpawn(id, input),
    onSuccess: (spawn) => {
      qc.invalidateQueries({ queryKey: itemSpawnsKeys.all });
      toast({
        title: "Spawn updated",
        description: `${spawn.itemDefinition.name} @ ${spawn.mapKey}`,
        variant: "success",
      });
    },
    onError: (err) => {
      if (err instanceof ApiError && err.is("ITEM_SPAWN_HAS_HISTORY")) {
        const count = Number(err.details.collectionCount ?? 0);
        qc.invalidateQueries({ queryKey: itemSpawnsKeys.all });
        toast({
          title: "Cannot change item definition",
          description: `This spawn has ${count} collection${count === 1 ? "" : "s"}. Delete and recreate it instead.`,
          variant: "error",
        });
        return;
      }
      if (err instanceof ApiError && err.is("ITEM_SPAWN_DUPLICATE_POSITION")) {
        toast({
          title: "Position already occupied",
          description:
            "Another spawn sits at these coordinates. Pick a different spot.",
          variant: "error",
        });
        return;
      }
      const message =
        err instanceof ApiError ? err.message : "Could not update spawn";
      toast({ title: "Update failed", description: message, variant: "error" });
    },
  });
}

export function useToggleItemSpawn() {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      toggleItemSpawn(id, isActive),
    onSuccess: (spawn) => {
      qc.invalidateQueries({ queryKey: itemSpawnsKeys.all });
      toast({
        title: spawn.isActive ? "Spawn activated" : "Spawn deactivated",
        description: spawn.itemDefinition.name,
        variant: "success",
      });
    },
    onError: (err) => {
      const message =
        err instanceof ApiError ? err.message : "Could not toggle spawn";
      toast({ title: "Toggle failed", description: message, variant: "error" });
    },
  });
}

export function useDeleteItemSpawn() {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: (id: string) => deleteItemSpawn(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: itemSpawnsKeys.all });
      toast({ title: "Spawn deleted", variant: "success" });
    },
    onError: (err) => {
      if (err instanceof ApiError && err.is("ITEM_SPAWN_HAS_HISTORY")) {
        const count = Number(err.details.collectionCount ?? 0);
        qc.invalidateQueries({ queryKey: itemSpawnsKeys.all });
        toast({
          title: "Cannot delete: spawn has history",
          description: `${count} collection${count === 1 ? "" : "s"} — deactivate it instead.`,
          variant: "error",
        });
        return;
      }
      const message =
        err instanceof ApiError ? err.message : "Could not delete spawn";
      toast({ title: "Delete failed", description: message, variant: "error" });
    },
  });
}

export function useItemSpawnDetail(id: string | null) {
  return useQuery({
    queryKey: id
      ? ([...itemSpawnsKeys.all, "detail", id] as const)
      : (["admin", "item-spawns", "detail", "none"] as const),
    queryFn: () => getItemSpawn(id!),
    enabled: !!id,
  });
}
