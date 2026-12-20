import type { QueryClient } from "@tanstack/react-query";
import type { AdminEvent } from "@/shared/types/domain";
import type { Paginated } from "@/shared/types/envelope";
import { eventsKeys } from "./hooks";
import type { LiveStats } from "./live-types";






export function patchEventStats(
  queryClient: QueryClient,
  eventId: string,
  stats: LiveStats,
) {

  queryClient.setQueryData<AdminEvent>(eventsKeys.detail(eventId), (prev) => {
    if (!prev) return prev;
    return { ...prev, stats: { ...prev.stats, ...stats } };
  });


  queryClient.setQueriesData<Paginated<AdminEvent>>(
    { queryKey: [...eventsKeys.all, "list"] },
    (prev) => {
      if (!prev) return prev;
      const idx = prev.items.findIndex((e) => e.id === eventId);
      if (idx === -1) return prev;
      const next = [...prev.items];
      next[idx] = { ...next[idx], stats: { ...next[idx].stats, ...stats } };
      return { ...prev, items: next };
    },
  );
}
