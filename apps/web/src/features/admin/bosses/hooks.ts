import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "@/shared/api/ApiError";
import { useToast } from "@/app/providers/toast-context";
import {
  createBoss,
  deleteBoss,
  getBosses,
  updateBoss,
  type AdminBossListQuery,
  type CreateBossInput,
  type UpdateBossInput,
} from "./api";

export const bossesKeys = {
  all: ["admin", "bosses"] as const,
  list: (query: AdminBossListQuery) =>
    [...bossesKeys.all, "list", query] as const,
};

export function useBossesList(query: AdminBossListQuery, enabled = true) {
  return useQuery({
    queryKey: bossesKeys.list(query),
    queryFn: () => getBosses(query),
    enabled,
  });
}

export function useCreateBoss() {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: (input: CreateBossInput) => createBoss(input),
    onSuccess: (boss) => {
      qc.invalidateQueries({ queryKey: bossesKeys.all });
      toast({
        title: "Boss created",
        description: boss.name,
        variant: "success",
      });
    },
    onError: (err) => {
      const message =
        err instanceof ApiError ? err.message : "Could not create boss";
      toast({ title: "Create failed", description: message, variant: "error" });
    },
  });
}

export function useUpdateBoss() {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateBossInput }) =>
      updateBoss(id, input),
    onSuccess: (boss) => {
      qc.invalidateQueries({ queryKey: bossesKeys.all });
      toast({
        title: "Boss updated",
        description: boss.name,
        variant: "success",
      });
    },
    onError: (err) => {
      const message =
        err instanceof ApiError ? err.message : "Could not update boss";
      toast({ title: "Update failed", description: message, variant: "error" });
    },
  });
}

export function useDeleteBoss() {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: (id: string) => deleteBoss(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: bossesKeys.all });
      toast({ title: "Boss deleted", variant: "success" });
    },
    onError: (err) => {
      if (err instanceof ApiError && err.is("BOSS_HAS_ENCOUNTERS")) {
        qc.invalidateQueries({ queryKey: bossesKeys.all });
        const count = Number(err.details.encounterCount ?? 0);
        toast({
          title: "Cannot delete: boss has encounters",
          description: `${count} encounter${count === 1 ? "" : "s"} reference this boss.`,
          variant: "error",
        });
        return;
      }
      const message =
        err instanceof ApiError ? err.message : "Could not delete boss";
      toast({ title: "Delete failed", description: message, variant: "error" });
    },
  });
}
