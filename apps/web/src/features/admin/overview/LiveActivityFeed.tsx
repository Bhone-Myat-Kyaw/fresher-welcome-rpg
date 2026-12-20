import { EmptyState } from "@/shared/ui";
import type { ActivityItem } from "@/features/admin/events/live-types";

export function LiveActivityFeed({ items }: { items: ActivityItem[] }) {
  if (items.length === 0) {
    return (
      <EmptyState
        title="Waiting for activity"
        description="Players joining, leaving, claiming artifacts, or scoring points will appear here in real time."
      />
    );
  }

  return (
    <ul className="divide-y-2 divide-border border-2 border-border bg-card">
      {items.map((item) => (
        <li key={item.id} className="px-3 py-2 text-sm">
          <ActivityRow item={item} />
        </li>
      ))}
    </ul>
  );
}

function ActivityRow({ item }: { item: ActivityItem }) {
  const frame = item.frame;
  const time = new Date(item.receivedAt).toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  let content: React.ReactNode = null;
  switch (frame.type) {
    case "SESSION_STARTED":
      content = (
        <>
          Player: <strong>{frame.displayName}</strong> joined
        </>
      );
      break;
    case "SESSION_ENDED":
      content = (
        <>
          Player: <strong>{frame.displayName}</strong> left (
          {frame.reason.toLowerCase()})
        </>
      );
      break;
    case "ARTIFACT_CLAIMED":
      content = (
        <>
          <strong>{frame.claimedByName}</strong> claimed{" "}
          <em>{frame.artifactName}</em>
          {" · "}
          {frame.remainingArtifacts} left
        </>
      );
      break;
    case "SCORE_UPDATED": {
      const action =
        frame.sourceType === "ITEM_COLLECTION"
          ? "collecting"
          : frame.sourceType === "BOSS_REWARD"
            ? "defeating"
            : "claiming";
      content = (
        <>
          <strong>{frame.displayName}</strong> +{frame.delta} for {action}{" "}
          <em>{frame.sourceLabel}</em>
          {" · "}
          total {frame.scoreTotal}
        </>
      );
      break;
    }
    case "EVENT_STATUS_CHANGED":
      content = (
        <>
          Event status → <strong>{frame.status}</strong>
        </>
      );
      break;
  }

  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">{content}</div>
      <time className="shrink-0 text-xs tabular-nums text-muted-foreground">
        {time}
      </time>
    </div>
  );
}
