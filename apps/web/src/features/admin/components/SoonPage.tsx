import { EmptyState } from "@/shared/ui";
import { PageHeader } from "./PageHeader";

export function SoonPage({ title, slice }: { title: string; slice: string }) {
  return (
    <div>
      <PageHeader title={title} />
      <div className="mt-6">
        <EmptyState
          title="Coming soon"
          description={`This section ships in ${slice}. The route, guard, and shell are already wired — the feature slice just hasn't landed yet.`}
        />
      </div>
    </div>
  );
}
