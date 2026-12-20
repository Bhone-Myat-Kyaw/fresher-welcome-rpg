import { cn } from "@/shared/lib/cn";
import type { AuditTab } from "@/features/admin/audit/search";

const TABS: { id: AuditTab; label: string }[] = [
  { id: "score-transactions", label: "Score Transactions" },
  { id: "artifact-claims", label: "Artifact Claims" },
  { id: "boss-encounters", label: "Boss Encounters" },
];

export function AuditTabs({
  tab,
  onTabChange,
}: {
  tab: AuditTab;
  onTabChange: (t: AuditTab) => void;
}) {
  return (
    <div className="mt-4 flex gap-1 border-b-2 border-border" role="tablist">
      {TABS.map((t) => (
        <button
          key={t.id}
          type="button"
          role="tab"
          aria-selected={tab === t.id}
          onClick={() => onTabChange(t.id)}
          className={cn(
            "border-x-2 border-t-2 px-3 py-2 text-xs font-medium uppercase tracking-wider -mb-0.5",
            tab === t.id
              ? "border-border bg-card text-foreground"
              : "border-transparent bg-transparent text-muted-foreground hover:text-foreground",
          )}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}
