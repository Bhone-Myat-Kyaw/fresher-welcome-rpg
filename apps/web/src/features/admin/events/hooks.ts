import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "@/shared/api/ApiError";
import { useToast } from "@/app/providers/toast-context";
import { useSelectedEventStore } from "@/features/admin/stores/selectedEvent";
import { forceEndSession, getActiveSessions } from "../sessions/api";
import {
  createEvent,
  createEventSnapshot,
  getAdminEvent,
  getAdminEvents,
  transitionEventStatus,
  updateEvent,
  type AdminEventListQuery,
  type CreateEventInput,
  type EventStatusTransition,
  type UpdateEventInput,
} from "./api";

export const eventsKeys = {
  all: ["admin", "events"] as const,
  list: (query: AdminEventListQuery) =>
    [...eventsKeys.all, "list", query] as const,
  detail: (id: string) => [...eventsKeys.all, "detail", id] as const,
};

export function useEventsList(query: AdminEventListQuery = {}) {
  return useQuery({
    queryKey: eventsKeys.list(query),
    queryFn: () => getAdminEvents(query),
  });
}

export function useEventDetail(id: string | null) {
  return useQuery({
    queryKey: id
      ? eventsKeys.detail(id)
      : (["admin", "events", "detail", "none"] as const),
    queryFn: () => getAdminEvent(id!),
    enabled: !!id,
  });
}

export function useCreateEvent() {
  const qc = useQueryClient();
  const { setSelectedEventId } = useSelectedEventStore();
  const { toast } = useToast();
  return useMutation({
    mutationFn: (input: CreateEventInput) => createEvent(input),
    onSuccess: (event) => {
      qc.invalidateQueries({ queryKey: eventsKeys.all });
      setSelectedEventId(event.id);
      toast({
        title: "Event created",
        description: event.name,
        variant: "success",
      });
    },
    onError: (err) => {
      const message =
        err instanceof ApiError ? err.message : "Could not create event";
      toast({ title: "Create failed", description: message, variant: "error" });
    },
  });
}

export function useUpdateEvent() {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateEventInput }) =>
      updateEvent(id, input),
    onSuccess: (event) => {
      qc.setQueryData(eventsKeys.detail(event.id), event);
      qc.invalidateQueries({ queryKey: [...eventsKeys.all, "list"] });
      toast({
        title: "Event updated",
        description: event.name,
        variant: "success",
      });
    },
    onError: (err) => {
      const message =
        err instanceof ApiError ? err.message : "Could not update event";
      toast({ title: "Update failed", description: message, variant: "error" });
    },
  });
}

export function useTransitionEventStatus() {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: string;
      status: EventStatusTransition;
    }) => transitionEventStatus(id, status),
    onSuccess: (event) => {
      qc.setQueryData(eventsKeys.detail(event.id), event);
      qc.invalidateQueries({ queryKey: [...eventsKeys.all, "list"] });
      toast({
        title: `Event ${event.status.toLowerCase()}`,
        description: event.name,
        variant: "success",
      });
    },
    onError: (err) => {

      if (err instanceof ApiError && err.is("EVENT_HAS_ACTIVE_SESSIONS"))
        return;
      const message =
        err instanceof ApiError ? err.message : "Could not change status";
      toast({
        title: "Status change failed",
        description: message,
        variant: "error",
      });
    },
  });
}

export function useCreateEventSnapshot() {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: (id: string) => createEventSnapshot(id),
    onSuccess: (result) => {
      qc.invalidateQueries({ queryKey: eventsKeys.all });
      toast({
        title: "Leaderboard snapshot captured",
        description: `${result.snapshotCount} entries captured`,
        variant: "success",
      });
    },
    onError: (err) => {
      const message = err instanceof ApiError ? err.message : "Snapshot failed";
      toast({
        title: "Snapshot failed",
        description: message,
        variant: "error",
      });
    },
  });
}


export function useForceEndAndTransition() {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: async ({
      eventId,
      target,
    }: {
      eventId: string;
      target: EventStatusTransition;
    }) => {
      const sessions = await getActiveSessions(eventId);
      await Promise.all(sessions.items.map((s) => forceEndSession(s.id)));
      return transitionEventStatus(eventId, target);
    },
    onSuccess: (event) => {
      qc.setQueryData(eventsKeys.detail(event.id), event);
      qc.invalidateQueries({ queryKey: [...eventsKeys.all, "list"] });
      toast({
        title: `Event ${event.status.toLowerCase()}`,
        description: `${event.name} — sessions force-ended`,
        variant: "success",
      });
    },
    onError: (err) => {
      const message =
        err instanceof ApiError ? err.message : "Could not force-end sessions";
      toast({
        title: "Force-end failed",
        description: message,
        variant: "error",
      });
    },
  });
}
