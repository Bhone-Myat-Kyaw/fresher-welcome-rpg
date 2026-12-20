import { useQuery } from "@tanstack/react-query";
import { adminEventDtoSchema } from "@fresher/contracts";
import { apiFetch } from "@/shared/api/client";
import { eventsKeys } from "./hooks";

export function useEventDetail(eventId: string | null) {
  return useQuery({
    queryKey: eventId
      ? eventsKeys.detail(eventId)
      : (["admin", "events", "detail", "none"] as const),
    queryFn: () =>
      apiFetch(`/api/admin/events/${eventId}`, {
        schema: adminEventDtoSchema,
      }),
    enabled: !!eventId,
  });
}
