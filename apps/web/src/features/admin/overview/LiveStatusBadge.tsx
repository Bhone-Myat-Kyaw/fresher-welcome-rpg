import { cn } from "@/shared/lib/cn";
import type { LiveConnectionState } from "@/features/admin/events/useEventLiveStream";

const STYLE: Record<
  LiveConnectionState,
  { label: string; dot: string; text: string }
> = {
  idle: {
    label: "Idle",
    dot: "bg-muted-foreground",
    text: "text-muted-foreground",
  },
  connecting: { label: "Connecting", dot: "bg-primary", text: "text-primary" },
  connected: { label: "Live", dot: "bg-primary", text: "text-primary" },
  reconnecting: {
    label: "Reconnecting",
    dot: "bg-destructive",
    text: "text-destructive",
  },
  closed: { label: "Offline", dot: "bg-destructive", text: "text-destructive" },
};

export function LiveStatusBadge({ state }: { state: LiveConnectionState }) {
  const cfg = STYLE[state];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 border-2 border-border px-2 py-0.5 text-xs font-medium uppercase tracking-wider",
        cfg.text,
      )}
    >
      <span className={cn("inline-block h-2 w-2", cfg.dot)} />
      {cfg.label}
    </span>
  );
}
