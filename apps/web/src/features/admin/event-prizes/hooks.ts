import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "@/shared/api/ApiError";
import { useToast } from "@/app/providers/toast-context";
import {
  createEventPrize,
  deleteEventPrize,
  getEventPrizes,
  updateEventPrize,
  type AdminEventPrizeListQuery,
  type CreateEventPrizeInput,
  type UpdateEventPrizeInput,
} from "./api";

export const eventPrizesKeys = {
  all: ["admin", "event-prizes"] as const,
  list: (query: AdminEventPrizeListQuery) =>
    [...eventPrizesKeys.all, "list", query] as const,
};

export function useEventPrizesList(
  query: AdminEventPrizeListQuery,
  enabled = true,
) {
  return useQuery({
    queryKey: eventPrizesKeys.list(query),
    queryFn: () => getEventPrizes(query),
    enabled,
  });
}

export function useCreateEventPrize() {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: (input: CreateEventPrizeInput) => createEventPrize(input),
    onSuccess: (prize) => {
      qc.invalidateQueries({ queryKey: eventPrizesKeys.all });
      toast({
        title: "Prize created",
        description: `Rank ${prize.rank} · ${prize.prizeName}`,
        variant: "success",
      });
    },
    onError: (err) => {

      if (err instanceof ApiError && err.is("EVENT_PRIZE_RANK_CONFLICT"))
        return;
      const message =
        err instanceof ApiError ? err.message : "Could not create prize";
      toast({ title: "Create failed", description: message, variant: "error" });
    },
  });
}

export function useUpdateEventPrize() {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateEventPrizeInput }) =>
      updateEventPrize(id, input),
    onSuccess: (prize) => {
      qc.invalidateQueries({ queryKey: eventPrizesKeys.all });
      toast({
        title: "Prize updated",
        description: `Rank ${prize.rank} · ${prize.prizeName}`,
        variant: "success",
      });
    },
    onError: (err) => {
      if (err instanceof ApiError && err.is("EVENT_PRIZE_RANK_CONFLICT"))
        return;
      const message =
        err instanceof ApiError ? err.message : "Could not update prize";
      toast({ title: "Update failed", description: message, variant: "error" });
    },
  });
}

export function useDeleteEventPrize() {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: (id: string) => deleteEventPrize(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: eventPrizesKeys.all });
      toast({ title: "Prize deleted", variant: "success" });
    },
    onError: (err) => {
      if (err instanceof ApiError && err.is("EVENT_PRIZE_HAS_AWARDS")) {
        const count = Number(err.details.awardCount ?? 0);
        qc.invalidateQueries({ queryKey: eventPrizesKeys.all });
        toast({
          title: "Cannot delete: prize has awards",
          description: `${count} award${count === 1 ? "" : "s"} reference this prize.`,
          variant: "error",
        });
        return;
      }
      const message =
        err instanceof ApiError ? err.message : "Could not delete prize";
      toast({ title: "Delete failed", description: message, variant: "error" });
    },
  });
}
