import { cn } from "@/shared/lib/cn";

const STATUS_STYLES: Record<string, string> = {
  DRAFT: "border-muted-foreground text-muted-foreground",
  ACTIVE: "border-primary text-primary",
  ENDED: "border-secondary-foreground text-secondary-foreground",
  ARCHIVED: "border-muted-foreground text-muted-foreground opacity-60",
  PENDING: "border-muted-foreground text-muted-foreground",
  VERIFIED: "border-primary text-primary",
  CLAIMED: "border-primary text-primary",
  FORFEITED: "border-destructive text-destructive",
  IN_PROGRESS: "border-primary text-primary",
  WON: "border-primary text-primary",
  QUIT: "border-muted-foreground text-muted-foreground",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center border-2 px-2 py-0.5 text-xs font-medium uppercase tracking-wide",
        STATUS_STYLES[status] ?? "border-border text-foreground",
      )}
    >
      {status.replaceAll("_", " ")}
    </span>
  );
}
