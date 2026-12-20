import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "@/shared/api/ApiError";
import { useToast } from "@/app/providers/toast-context";
import {
  getPrizeAwards,
  updatePrizeAward,
  type AdminPrizeAwardListQuery,
  type PrizeAwardTransitionStatus,
} from "./api";

export const prizeAwardsKeys = {
  all: ["admin", "prize-awards"] as const,
  list: (query: AdminPrizeAwardListQuery) =>
    [...prizeAwardsKeys.all, "list", query] as const,
};

export function usePrizeAwardsList(
  query: AdminPrizeAwardListQuery,
  enabled = true,
) {
  return useQuery({
    queryKey: prizeAwardsKeys.list(query),
    queryFn: () => getPrizeAwards(query),
    enabled,
  });
}

export function useTransitionPrizeAward() {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: (vars: {
      id: string;
      status: PrizeAwardTransitionStatus;
      winnerRealName?: string;
    }) =>
      updatePrizeAward(vars.id, {
        status: vars.status,
        winnerRealName: vars.winnerRealName,
      }),
    onSuccess: (award) => {
      qc.invalidateQueries({ queryKey: prizeAwardsKeys.all });
      toast({
        title: `Award marked ${award.status.toLowerCase()}`,
        description: `${award.displayName} — ${award.prizeName}`,
        variant: "success",
      });
    },
    onError: (err) => {
      if (err instanceof ApiError && err.is("PRIZE_AWARD_INVALID_TRANSITION")) {
        const from = String(err.details.from ?? "?");
        const to = String(err.details.to ?? "?");
        qc.invalidateQueries({ queryKey: prizeAwardsKeys.all });
        toast({
          title: "Transition not allowed",
          description: `Cannot go from ${from.toLowerCase()} to ${to.toLowerCase()}. The list was refreshed — try again.`,
          variant: "error",
        });
        return;
      }
      if (err instanceof ApiError && err.is("PRIZE_AWARD_NOT_FOUND")) {
        qc.invalidateQueries({ queryKey: prizeAwardsKeys.all });
        toast({
          title: "Award not found",
          description: "It may have been deleted. The list was refreshed.",
          variant: "error",
        });
        return;
      }
      const message =
        err instanceof ApiError ? err.message : "Could not update award";
      toast({ title: "Update failed", description: message, variant: "error" });
    },
  });
}
