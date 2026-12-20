import { useState } from "react";
import type { AdminSession } from "@/shared/types/domain";
import { useSelectedEventStore } from "@/features/admin/stores/selectedEvent";
import {
  useForceEndSession,
  useSessionsList,
} from "@/features/admin/sessions/hooks";
import { SessionsView, type SessionsFilter } from "./SessionsView";
import { ForceEndSessionDialog } from "./ForceEndSessionDialog";

const PAGE_SIZE = 20;

export function SessionsPage() {
  const { selectedEventId } = useSelectedEventStore();
  const [filter, setFilter] = useState<SessionsFilter>({
    active: "ACTIVE",
    page: 1,
  });
  const [forceEndTarget, setForceEndTarget] = useState<AdminSession | null>(
    null,
  );


  const [prevEventId, setPrevEventId] = useState(selectedEventId);
  if (prevEventId !== selectedEventId) {
    setPrevEventId(selectedEventId);
    setFilter({ active: "ACTIVE", page: 1 });
    setForceEndTarget(null);
  }

  const query = useSessionsList(
    {
      eventId: selectedEventId ?? "",
      page: filter.page,
      pageSize: PAGE_SIZE,
      active: filter.active === "ALL" ? undefined : filter.active === "ACTIVE",
    },
    !!selectedEventId,
  );

  const forceEndMutation = useForceEndSession();

  function handleConfirmForceEnd() {
    if (!forceEndTarget) return;
    forceEndMutation.mutate(forceEndTarget.id, {
      onSettled: () => setForceEndTarget(null),
    });
  }

  return (
    <>
      <SessionsView
        query={query}
        filter={filter}
        onFilterChange={setFilter}
        hasSelectedEvent={!!selectedEventId}
        onForceEndClick={setForceEndTarget}
      />

      <ForceEndSessionDialog
        session={forceEndTarget}
        isPending={forceEndMutation.isPending}
        onCancel={() => setForceEndTarget(null)}
        onConfirm={handleConfirmForceEnd}
      />
    </>
  );
}
