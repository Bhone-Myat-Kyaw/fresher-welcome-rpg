import { useEffect } from "react";
import { useNavigate, useParams } from "@tanstack/react-router";
import { Select } from "@/shared/ui";
import { useEventsList } from "@/features/admin/events/hooks";
import { useSelectedEventStore } from "@/features/admin/stores/selectedEvent";
import type { EventStatus } from "@/shared/types/domain";

const STATUS_ORDER: Record<EventStatus, number> = {
  ACTIVE: 0,
  DRAFT: 1,
  ENDED: 2,
  ARCHIVED: 3,
};

export function EventPicker() {
  const { selectedEventId, setSelectedEventId } = useSelectedEventStore();
  const navigate = useNavigate();
  const params = useParams({ strict: false }) as { eventId?: string };
  const isOnDetail = !!params.eventId;

  const { data, isLoading } = useEventsList({ pageSize: 100 });

  const events = data?.items ?? [];
  const sorted = [...events].sort(
    (a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status],
  );
  const autoPickId = sorted.length === 1 ? sorted[0].id : null;


  useEffect(() => {
    if (isOnDetail) return;
    if (!selectedEventId && autoPickId) {
      setSelectedEventId(autoPickId);
    }
  }, [isOnDetail, selectedEventId, autoPickId, setSelectedEventId]);

  const pickerValue = isOnDetail
    ? (params.eventId ?? "")
    : (selectedEventId ?? "");

  function handleChange(raw: string) {
    const id = raw || null;
    if (isOnDetail) {
      if (id) {
        navigate({
          to: "/admin/events/$eventId",
          params: { eventId: id },
          replace: true,
        });
      } else {
        navigate({ to: "/admin/events", replace: true });
      }

    } else {
      setSelectedEventId(id);
    }
  }

  return (
    <Select
      value={pickerValue}
      onChange={(e) => handleChange(e.target.value)}
      disabled={isLoading}
      className="max-w-sm"
    >
      <option value="">
        {isLoading
          ? "Loading events…"
          : sorted.length === 0
            ? "No events yet"
            : "Select an event"}
      </option>
      {sorted.map((ev) => (
        <option key={ev.id} value={ev.id}>
          {ev.name} — {ev.status}
        </option>
      ))}
    </Select>
  );
}
