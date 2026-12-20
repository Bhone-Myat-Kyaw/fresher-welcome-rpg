import { ChevronLeft, ChevronRight, Plus } from "pixelarticons/react";
import type { UseQueryResult } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  Button,
  EmptyState,
  Select,
  Spinner,
  StatusBadge,
} from "@/shared/ui";
import type { Paginated } from "@/shared/types/envelope";
import type { AdminEvent, EventStatus } from "@/shared/types/domain";
import type { EventStatusTransition } from "@/features/admin/events/api";
import { formatShortDate } from "@/shared/lib/datetime";
import { PageHeader } from "../components/PageHeader";

const STATUSES: Array<{ value: EventStatus | "ALL"; label: string }> = [
  { value: "ALL", label: "All statuses" },
  { value: "DRAFT", label: "Draft" },
  { value: "ACTIVE", label: "Active" },
  { value: "ENDED", label: "Ended" },
  { value: "ARCHIVED", label: "Archived" },
];

export type EventsViewProps = {
  query: UseQueryResult<Paginated<AdminEvent>>;
  filter: { status?: EventStatus; page: number };
  onFilterChange: (next: { status?: EventStatus; page: number }) => void;
  onCreateClick: () => void;
  onEditClick: (event: AdminEvent) => void;
  onStatusAction: (event: AdminEvent, target: EventStatusTransition) => void;
  isStatusMutating: boolean;
};

export function EventsView({
  query,
  filter,
  onFilterChange,
  onCreateClick,
  onEditClick,
  onStatusAction,
  isStatusMutating,
}: EventsViewProps) {
  return (
    <div>
      <PageHeader
        title="Events"
        description="Create, edit, and transition events through their lifecycle."
        actions={
          <Button onClick={onCreateClick}>
            <Plus className="h-4 w-4" />
            New Event
          </Button>
        }
      />

      <div className="mt-4 flex items-end gap-3">
        <div className="w-48">
          <label
            htmlFor="status-filter"
            className="mb-1 block text-xs font-medium text-muted-foreground"
          >
            Status
          </label>
          <Select
            id="status-filter"
            value={filter.status ?? "ALL"}
            onChange={(e) => {
              const v = e.target.value;
              onFilterChange({
                status: v === "ALL" ? undefined : (v as EventStatus),
                page: 1,
              });
            }}
          >
            {STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="mt-4">
        {query.isLoading ? (
          <div className="flex h-64 items-center justify-center">
            <Spinner size="lg" />
          </div>
        ) : query.isError || !query.data ? (
          <EmptyState
            title="Couldn't load events"
            description="Check your connection and try again."
            action={
              <Button variant="secondary" onClick={() => query.refetch()}>
                Retry
              </Button>
            }
          />
        ) : query.data.items.length === 0 ? (
          <EmptyState
            title="No events yet"
            description="Create your first event to start managing it."
            action={
              <Button onClick={onCreateClick}>
                <Plus className="h-4 w-4" />
                New Event
              </Button>
            }
          />
        ) : (
          <>
            <EventsTable
              events={query.data.items}
              onEditClick={onEditClick}
              onStatusAction={onStatusAction}
              isStatusMutating={isStatusMutating}
            />
            <Pagination
              page={query.data.page}
              pageSize={query.data.pageSize}
              total={query.data.total}
              onPageChange={(page) => onFilterChange({ ...filter, page })}
            />
          </>
        )}
      </div>
    </div>
  );
}

function EventsTable({
  events,
  onEditClick,
  onStatusAction,
  isStatusMutating,
}: {
  events: AdminEvent[];
  onEditClick: (event: AdminEvent) => void;
  onStatusAction: (event: AdminEvent, target: EventStatusTransition) => void;
  isStatusMutating: boolean;
}) {
  return (
    <table className="w-full border-2 border-border bg-card">
      <thead>
        <tr className="border-b-2 border-border bg-muted/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
          <th className="px-3 py-2">Name</th>
          <th className="px-3 py-2">Status</th>
          <th className="px-3 py-2">Starts</th>
          <th className="px-3 py-2">Ends</th>
          <th className="px-3 py-2 text-right">Participants</th>
          <th className="px-3 py-2 text-right">Active</th>
          <th className="px-3 py-2 text-right">Actions</th>
        </tr>
      </thead>
      <tbody className="divide-y-2 divide-border">
        {events.map((ev) => (
          <tr key={ev.id} className="hover:bg-muted/30">
            <td className="px-3 py-2 text-sm">
              <Link
                to="/admin/events/$eventId"
                params={{ eventId: ev.id }}
                className="font-medium text-foreground hover:underline"
              >
                {ev.name}
              </Link>
            </td>
            <td className="px-3 py-2">
              <StatusBadge status={ev.status} />
            </td>
            <td className="px-3 py-2 text-sm tabular-nums">
              {formatShortDate(ev.startsAt)}
            </td>
            <td className="px-3 py-2 text-sm tabular-nums">
              {formatShortDate(ev.endsAt)}
            </td>
            <td className="px-3 py-2 text-right text-sm tabular-nums">
              {ev.stats.participantCount}
            </td>
            <td className="px-3 py-2 text-right text-sm tabular-nums">
              <span className="inline-flex items-center justify-end gap-2">
                {ev.stats.activeSessionCount > 0 && (
                  <span
                    className="inline-block h-2 w-2 bg-primary"
                    aria-hidden="true"
                  />
                )}
                {ev.stats.activeSessionCount}
              </span>
            </td>
            <td className="px-3 py-2 text-right">
              <div className="inline-flex gap-1">
                {ev.status !== "ARCHIVED" && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => onEditClick(ev)}
                  >
                    Edit
                  </Button>
                )}
                {ev.status === "DRAFT" && (
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={isStatusMutating}
                    onClick={() => onStatusAction(ev, "ACTIVE")}
                  >
                    Activate
                  </Button>
                )}
                {ev.status === "ACTIVE" && (
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={isStatusMutating}
                    onClick={() => onStatusAction(ev, "ENDED")}
                  >
                    End
                  </Button>
                )}
                {ev.status === "ENDED" && (
                  <Button
                    size="sm"
                    variant="danger"
                    disabled={isStatusMutating}
                    onClick={() => onStatusAction(ev, "ARCHIVED")}
                  >
                    Archive
                  </Button>
                )}
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Pagination({
  page,
  pageSize,
  total,
  onPageChange,
}: {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (next: number) => void;
}) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const canPrev = page > 1;
  const canNext = page < totalPages;

  return (
    <div className="mt-3 flex items-center justify-between border-t-2 border-border pt-3">
      <span className="text-xs text-muted-foreground">
        {total} total · page {page} / {totalPages}
      </span>
      <div className="flex gap-2">
        <Button
          size="sm"
          variant="ghost"
          disabled={!canPrev}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft className="h-4 w-4" />
          Prev
        </Button>
        <Button
          size="sm"
          variant="ghost"
          disabled={!canNext}
          onClick={() => onPageChange(page + 1)}
        >
          Next
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
