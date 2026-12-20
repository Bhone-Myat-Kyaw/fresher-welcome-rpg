import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "@/shared/api/ApiError";
import { useToast } from "@/app/providers/toast-context";
import {
  createItemDefinition,
  deleteItemDefinition,
  getItemDefinitions,
  updateItemDefinition,
  type AdminItemDefinitionListQuery,
  type CreateItemDefinitionInput,
  type UpdateItemDefinitionInput,
} from "./api";

export const itemDefinitionsKeys = {
  all: ["admin", "item-definitions"] as const,
  list: (query: AdminItemDefinitionListQuery) =>
    [...itemDefinitionsKeys.all, "list", query] as const,
};

export function useItemDefinitionsList(
  query: AdminItemDefinitionListQuery = {},
) {
  return useQuery({
    queryKey: itemDefinitionsKeys.list(query),
    queryFn: () => getItemDefinitions(query),
  });
}

export function useCreateItemDefinition() {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: (input: CreateItemDefinitionInput) =>
      createItemDefinition(input),
    onSuccess: (def) => {
      qc.invalidateQueries({ queryKey: itemDefinitionsKeys.all });
      toast({
        title: "Item definition created",
        description: def.name,
        variant: "success",
      });
    },
    onError: (err) => {
      const message =
        err instanceof ApiError
          ? err.message
          : "Could not create item definition";
      toast({ title: "Create failed", description: message, variant: "error" });
    },
  });
}

export function useUpdateItemDefinition() {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdateItemDefinitionInput;
    }) => updateItemDefinition(id, input),
    onSuccess: (def) => {
      qc.invalidateQueries({ queryKey: itemDefinitionsKeys.all });
      toast({
        title: "Item definition updated",
        description: def.name,
        variant: "success",
      });
    },
    onError: (err) => {
      const message =
        err instanceof ApiError
          ? err.message
          : "Could not update item definition";
      toast({ title: "Update failed", description: message, variant: "error" });
    },
  });
}

export function useDeleteItemDefinition() {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: (id: string) => deleteItemDefinition(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: itemDefinitionsKeys.all });
      toast({ title: "Item definition deleted", variant: "success" });
    },
    onError: (err) => {


      if (err instanceof ApiError && err.is("ITEM_DEFINITION_IN_USE")) {
        qc.invalidateQueries({ queryKey: itemDefinitionsKeys.all });
        const count = Number(err.details.spawnCount ?? 0);
        toast({
          title: "Cannot delete: item is in use",
          description: `Used by ${count} spawn${count === 1 ? "" : "s"}. Deactivate them first.`,
          variant: "error",
        });
        return;
      }
      const message =
        err instanceof ApiError
          ? err.message
          : "Could not delete item definition";
      toast({ title: "Delete failed", description: message, variant: "error" });
    },
  });
}
