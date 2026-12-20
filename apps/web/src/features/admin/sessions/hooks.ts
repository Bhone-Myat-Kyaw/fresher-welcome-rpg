import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "@/shared/api/ApiError";
import { useToast } from "@/app/providers/toast-context";
import { eventsKeys } from "../events/hooks";
import { participantsKeys } from "../participants/hooks";
import {
  forceEndSession,
  getSessions,
  type AdminSessionListQuery,
} from "./api";

export const sessionsKeys = {
  all: ["admin", "sessions"] as const,
  list: (query: AdminSessionListQuery) =>
    [...sessionsKeys.all, "list", query] as const,
};

export function useSessionsList(query: AdminSessionListQuery, enabled = true) {
  return useQuery({
    queryKey: sessionsKeys.list(query),
    queryFn: () => getSessions(query),
    enabled,

    refetchInterval: 5_000,
  });
}

export function useForceEndSession() {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: (sessionId: string) => forceEndSession(sessionId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: sessionsKeys.all });
      qc.invalidateQueries({ queryKey: participantsKeys.all });
      qc.invalidateQueries({ queryKey: eventsKeys.all });
      toast({ title: "Session ended", variant: "success" });
    },
    onError: (err) => {
      if (err instanceof ApiError && err.is("SESSION_NOT_FOUND")) {
        qc.invalidateQueries({ queryKey: sessionsKeys.all });
        toast({
          title: "Session already gone",
          description: "It was removed before your request landed.",
          variant: "error",
        });
        return;
      }
      const message =
        err instanceof ApiError ? err.message : "Could not end session";
      toast({
        title: "Force-end failed",
        description: message,
        variant: "error",
      });
    },
  });
}
