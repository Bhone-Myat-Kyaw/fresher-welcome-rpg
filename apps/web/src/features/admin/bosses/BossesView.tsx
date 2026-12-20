import { ChevronLeft, ChevronRight, Plus } from "pixelarticons/react";
import type { UseQueryResult } from "@tanstack/react-query";
import { Button, EmptyState, Input, Spinner } from "@/shared/ui";
import type { Paginated } from "@/shared/types/envelope";
import type { AdminBoss } from "@/shared/types/domain";
import { PageHeader } from "../components/PageHeader";

export type BossesFilter = { search: string; page: number };

export type BossesViewProps = {
  query: UseQueryResult<Paginated<AdminBoss>>;
  filter: BossesFilter;
  onFilterChange: (next: BossesFilter) => void;
  hasSelectedEvent: boolean;
  onCreateClick: () => void;
  onEditClick: (boss: AdminBoss) => void;
  onDeleteClick: (boss: AdminBoss) => void;
};

export function BossesView({
  query,
  filter,
  onFilterChange,
  hasSelectedEvent,
  onCreateClick,
  onEditClick,
  onDeleteClick,
}: BossesViewProps) {
  if (!hasSelectedEvent) {
    return (
      <div>
        <PageHeader title="Bosses" description="Pick an event first." />
        <div className="mt-6">
          <EmptyState
            title="No event selected"
            description="Bosses are event-scoped. Select an event from the top bar to manage its bosses."
          />
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Bosses"
        description="Define encounter thresholds and one-time rewards for this event."
        actions={
          <Button onClick={onCreateClick}>
            <Plus className="h-4 w-4" />
            New Boss
          </Button>
        }
      />

      <div className="mt-4 flex flex-wrap items-end gap-3">
        <div className="min-w-60 flex-1 max-w-md">
          <label
            htmlFor="boss-search"
            className="mb-1 block text-xs font-medium text-muted-foreground"
          >
            Search
          </label>
          <Input
            id="boss-search"
            type="search"
            placeholder="Search by name…"
            value={filter.search}
            onChange={(e) =>
              onFilterChange({ ...filter, search: e.target.value, page: 1 })
            }
          />
        </div>
      </div>

      <div className="mt-4">
        {query.isLoading ? (
          <div className="flex h-64 items-center justify-center">
            <Spinner size="lg" />
          </div>
        ) : query.isError || !query.data ? (
          <EmptyState
            title="Couldn't load bosses"
            description="Check your connection and try again."
            action={
              <Button variant="secondary" onClick={() => query.refetch()}>
                Retry
              </Button>
            }
          />
        ) : query.data.items.length === 0 ? (
          <EmptyState
            title="No bosses yet"
            description="Create a boss to gate progression behind score and artifact thresholds."
            action={
              <Button onClick={onCreateClick}>
                <Plus className="h-4 w-4" />
                New Boss
              </Button>
            }
          />
        ) : (
          <>
            <BossesTable
              bosses={query.data.items}
              onEditClick={onEditClick}
              onDeleteClick={onDeleteClick}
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

function BossesTable({
  bosses,
  onEditClick,
  onDeleteClick,
}: {
  bosses: AdminBoss[];
  onEditClick: (boss: AdminBoss) => void;
  onDeleteClick: (boss: AdminBoss) => void;
}) {
  return (
    <table className="w-full border-2 border-border bg-card">
      <thead>
        <tr className="border-b-2 border-border bg-muted/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
          <th className="px-3 py-2">Name</th>
          <th className="px-3 py-2 text-right">Min Score</th>
          <th className="px-3 py-2 text-right">Min Artifacts</th>
          <th className="px-3 py-2 text-right">Reward</th>
          <th className="px-3 py-2 text-right">Encounters</th>
          <th className="px-3 py-2 text-right">Actions</th>
        </tr>
      </thead>
      <tbody className="divide-y-2 divide-border">
        {bosses.map((boss) => {
          const hasEncounters = boss.encounterCount > 0;
          return (
            <tr key={boss.id} className="hover:bg-muted/30">
              <td className="px-3 py-2 text-sm font-medium text-foreground">
                {boss.name}
              </td>
              <td className="px-3 py-2 text-right text-sm tabular-nums">
                {boss.minimumScore}
              </td>
              <td className="px-3 py-2 text-right text-sm tabular-nums">
                {boss.minimumArtifactCount}
              </td>
              <td className="px-3 py-2 text-right text-sm tabular-nums">
                {boss.rewardPoints}
              </td>
              <td className="px-3 py-2 text-right text-sm tabular-nums">
                {hasEncounters ? (
                  <span className="text-foreground">{boss.encounterCount}</span>
                ) : (
                  <span className="text-muted-foreground">0</span>
                )}
              </td>
              <td className="px-3 py-2 text-right">
                <div className="inline-flex gap-1">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => onEditClick(boss)}
                  >
                    Edit
                  </Button>
                  {hasEncounters ? (
                    <span
                      className="inline-block"
                      title={`Has ${boss.encounterCount} encounter${boss.encounterCount === 1 ? "" : "s"}. Cannot delete.`}
                    >
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled
                        className="pointer-events-none"
                      >
                        Delete
                      </Button>
                    </span>
                  ) : (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => onDeleteClick(boss)}
                    >
                      Delete
                    </Button>
                  )}
                </div>
              </td>
            </tr>
          );
        })}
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
  return (
    <div className="mt-3 flex items-center justify-between border-t-2 border-border pt-3">
      <span className="text-xs text-muted-foreground">
        {total} total · page {page} / {totalPages}
      </span>
      <div className="flex gap-2">
        <Button
          size="sm"
          variant="ghost"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft className="h-4 w-4" />
          Prev
        </Button>
        <Button
          size="sm"
          variant="ghost"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
