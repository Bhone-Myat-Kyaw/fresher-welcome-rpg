import { ChevronRight } from "pixelarticons/react";
import { Link } from "@tanstack/react-router";
import type { AdminEvent } from "@/shared/types/domain";
import type { ActivityItem } from "@/features/admin/events/live-types";
import type { LiveConnectionState } from "@/features/admin/events/useEventLiveStream";
import { cn } from "@/shared/lib/cn";
import { PageHeader } from "../components/PageHeader";
import { LiveStatusBadge } from "./LiveStatusBadge";
import { LiveActivityFeed } from "./LiveActivityFeed";

export function OverviewView({
  event,
  liveState,
  activity,
}: {
  event: AdminEvent;
  liveState: LiveConnectionState;
  activity: ActivityItem[];
}) {
  return (
    <div>
      <PageHeader
        title={event.name}
        description={`${event.status} · ${formatRange(event.startsAt, event.endsAt)}`}
        actions={
          <>
            <LiveStatusBadge state={liveState} />
            <Link
              to="/admin/events/$eventId"
              params={{ eventId: event.id }}
              className={cn(
                "inline-flex h-8 items-center gap-1 rounded-none border-2 border-border bg-secondary px-3 text-xs font-medium text-secondary-foreground shadow-pixel",
                "hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none",
                "active:translate-x-0.5 active:translate-y-0.5",
              )}
            >
              View details
              <ChevronRight className="h-3 w-3" />
            </Link>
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
          label="Artifacts"
          value={`${event.stats.artifactClaimed} / ${event.stats.artifactTotal}`}
        />
        <StatCard label="Status" value={event.status} />
      </div>

      <section className="mt-8">
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-muted-foreground">
          Live Activity
        </h2>
        <LiveActivityFeed items={activity} />
      </section>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="border-2 border-border bg-card p-4 shadow-pixel-sm">
      <p className="text-xs uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      <p className="mt-2 text-2xl font-bold text-foreground">{value}</p>
    </div>
  );
}

function formatRange(startIso: string, endIso: string) {
  const start = new Date(startIso).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
  const end = new Date(endIso).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
  return `${start} → ${end}`;
}
