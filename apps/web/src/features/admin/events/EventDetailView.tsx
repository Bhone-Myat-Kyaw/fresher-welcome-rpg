import { ArrowLeft } from "pixelarticons/react";
import { Link } from "@tanstack/react-router";
import { Button, EmptyState, StatusBadge } from "@/shared/ui";
import type { AdminEvent } from "@/shared/types/domain";
import type { EventStatusTransition } from "@/features/admin/events/api";
import { formatDateTime } from "@/shared/lib/datetime";
import { PageHeader } from "../components/PageHeader";

export type EventDetailViewProps = {
  event: AdminEvent;
  onEditClick: () => void;
  onStatusAction: (target: EventStatusTransition) => void;
  onSnapshotClick: () => void;
  isStatusMutating: boolean;
  isSnapshotPending: boolean;
};

export function EventDetailView({
  event,
  onEditClick,
  onStatusAction,
  onSnapshotClick,
  isStatusMutating,
  isSnapshotPending,
}: EventDetailViewProps) {
  return (
    <div>
      <Link
        to="/admin/events"
        className="mb-3 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-3 w-3" />
        Back to events
      </Link>

      <PageHeader
        title={
          <span className="inline-flex items-center gap-3">
            {event.name}
            <StatusBadge status={event.status} />
          </span>
        }
        description={`${formatDateTime(event.startsAt)} → ${formatDateTime(event.endsAt)}`}
        actions={
          <>
            {event.status !== "ARCHIVED" && (
              <Button variant="secondary" size="sm" onClick={onEditClick}>
                Edit
              </Button>
            )}
            {event.status === "DRAFT" && (
              <Button
                size="sm"
                disabled={isStatusMutating}
                onClick={() => onStatusAction("ACTIVE")}
              >
                Activate
              </Button>
            )}
            {event.status === "ACTIVE" && (
              <Button
                size="sm"
                variant="secondary"
                disabled={isStatusMutating}
                onClick={() => onStatusAction("ENDED")}
              >
                End event
              </Button>
            )}
            {event.status === "ENDED" && (
              <>
                <Button
                  size="sm"
                  variant="secondary"
                  loading={isSnapshotPending}
                  onClick={onSnapshotClick}
                >
                  Capture snapshot
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  disabled={isStatusMutating}
                  onClick={() => onStatusAction("ARCHIVED")}
                >
                  Archive
                </Button>
              </>
            )}
          </>
        }
      />

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Participants" value={event.stats.participantCount} />
        <StatCard
          label="Active Sessions"
          value={event.stats.activeSessionCount}
        />
        <StatCard
          label="Artifacts Claimed"
          value={`${event.stats.artifactClaimed} / ${event.stats.artifactTotal}`}
        />
        <StatCard
          label="Created"
          value={formatDateTime(event.createdAt)}
          small
        />
      </div>

      <section className="mt-8">
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-muted-foreground">
          Event Management
        </h2>
        <EmptyState
          title="Sub-resources arrive in later slices"
          description="Item Spawns (Slice 6), Prizes (Slice 8), Participants & Sessions (Slice 9), and Audit views (Slice 10) will live here."
        />
      </section>
    </div>
  );
}

function StatCard({
  label,
  value,
  small,
}: {
  label: string;
  value: string | number;
  small?: boolean;
}) {
  return (
    <div className="border-2 border-border bg-card p-4 shadow-pixel-sm">
      <p className="text-xs uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      <p
        className={
          small
            ? "mt-2 text-sm font-medium text-foreground"
            : "mt-2 text-2xl font-bold text-foreground"
        }
      >
        {value}
      </p>
    </div>
  );
}
