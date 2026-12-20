import { EmptyState, Spinner } from "@/shared/ui";
import { useEventDetail } from "@/features/admin/events/useEventDetail";
import { useEventLiveStream } from "@/features/admin/events/useEventLiveStream";
import { useSelectedEventStore } from "@/features/admin/stores/selectedEvent";
import { PageHeader } from "../components/PageHeader";
import { OverviewView } from "./OverviewView";

export function OverviewPage() {
  const { selectedEventId } = useSelectedEventStore();
  const detailQuery = useEventDetail(selectedEventId);
  const live = useEventLiveStream(selectedEventId);

  if (!selectedEventId) {
    return (
      <div>
        <PageHeader title="Overview" description="Select an event to begin." />
        <div className="mt-6">
          <EmptyState
            title="No event selected"
            description="Pick an event from the top bar to view live stats and manage content."
          />
        </div>
      </div>
    );
  }

  if (detailQuery.isLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (detailQuery.isError || !detailQuery.data) {
    return (
      <div>
        <PageHeader title="Overview" />
        <div className="mt-6">
          <EmptyState
            title="Couldn't load this event"
            description="The event may have been deleted. Try selecting another from the top bar."
          />
        </div>
      </div>
    );
  }

  return (
    <OverviewView
      event={detailQuery.data}
      liveState={live.state}
      activity={live.activity}
    />
  );
}
