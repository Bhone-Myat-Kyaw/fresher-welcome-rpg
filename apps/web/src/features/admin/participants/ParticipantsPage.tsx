import { useState } from "react";
import { useSelectedEventStore } from "@/features/admin/stores/selectedEvent";
import { useParticipantsList } from "@/features/admin/participants/hooks";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import { ParticipantsView } from "./ParticipantsView";

const PAGE_SIZE = 20;
const SEARCH_DEBOUNCE_MS = 300;

export function ParticipantsPage() {
  const { selectedEventId } = useSelectedEventStore();
  const [filter, setFilter] = useState<{ search: string; page: number }>({
    search: "",
    page: 1,
  });


  const [prevEventId, setPrevEventId] = useState(selectedEventId);
  if (prevEventId !== selectedEventId) {
    setPrevEventId(selectedEventId);
    setFilter({ search: "", page: 1 });
  }

  const debouncedSearch = useDebouncedValue(filter.search, SEARCH_DEBOUNCE_MS);

  const query = useParticipantsList(
    {
      eventId: selectedEventId ?? "",
      page: filter.page,
      pageSize: PAGE_SIZE,
      search: debouncedSearch || undefined,
    },
    !!selectedEventId,
  );

  return (
    <ParticipantsView
      query={query}
      filter={filter}
      onFilterChange={setFilter}
      hasSelectedEvent={!!selectedEventId}
    />
  );
}
