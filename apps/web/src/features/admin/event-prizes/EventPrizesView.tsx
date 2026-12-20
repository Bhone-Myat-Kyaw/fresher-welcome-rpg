import { ChevronLeft, ChevronRight, Plus } from "pixelarticons/react";
import type { UseQueryResult } from "@tanstack/react-query";
import { Button, EmptyState, Spinner } from "@/shared/ui";
import type { Paginated } from "@/shared/types/envelope";
import type { AdminEventPrize } from "@/shared/types/domain";
import { PageHeader } from "../components/PageHeader";

export type EventPrizesViewProps = {
  query: UseQueryResult<Paginated<AdminEventPrize>>;
  hasSelectedEvent: boolean;
  onPageChange: (next: number) => void;
  onCreateClick: () => void;
  onEditClick: (prize: AdminEventPrize) => void;
  onDeleteClick: (prize: AdminEventPrize) => void;
};

export function EventPrizesView({
  query,
  hasSelectedEvent,
  onPageChange,
  onCreateClick,
  onEditClick,
  onDeleteClick,
}: EventPrizesViewProps) {
  if (!hasSelectedEvent) {
    return (
      <div>
        <PageHeader title="Event Prizes" description="Pick an event first." />
        <div className="mt-6">
          <EmptyState
            title="No event selected"
            description="Prizes are event-scoped. Select an event from the top bar to manage its prize table."
          />
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Event Prizes"
        description="Ranked prizes awarded based on the final leaderboard snapshot."
        actions={
          <Button onClick={onCreateClick}>
            <Plus className="h-4 w-4" />
            New Prize
          </Button>
        }
      />

      <div className="mt-4">
        {query.isLoading ? (
          <div className="flex h-64 items-center justify-center">
            <Spinner size="lg" />
          </div>
        ) : query.isError || !query.data ? (
          <EmptyState
            title="Couldn't load prizes"
            description="Check your connection and try again."
            action={
              <Button variant="secondary" onClick={() => query.refetch()}>
                Retry
              </Button>
            }
          />
        ) : query.data.items.length === 0 ? (
          <EmptyState
            title="No prizes yet"
            description="Define at least one rank and prize. Awards are created when the event ends."
            action={
              <Button onClick={onCreateClick}>
                <Plus className="h-4 w-4" />
                New Prize
              </Button>
            }
          />
        ) : (
          <>
            <PrizesTable
              prizes={query.data.items}
              onEditClick={onEditClick}
              onDeleteClick={onDeleteClick}
            />
            <Pagination
              page={query.data.page}
              pageSize={query.data.pageSize}
              total={query.data.total}
              onPageChange={onPageChange}
            />
          </>
        )}
      </div>
    </div>
  );
}

function PrizesTable({
  prizes,
  onEditClick,
  onDeleteClick,
}: {
  prizes: AdminEventPrize[];
  onEditClick: (prize: AdminEventPrize) => void;
  onDeleteClick: (prize: AdminEventPrize) => void;
}) {
  const sorted = [...prizes].sort((a, b) => a.rank - b.rank);

  return (
    <table className="w-full border-2 border-border bg-card">
      <thead>
        <tr className="border-b-2 border-border bg-muted/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
          <th className="px-3 py-2 w-24">Rank</th>
          <th className="px-3 py-2">Prize</th>
          <th className="px-3 py-2 text-right">Awards</th>
          <th className="px-3 py-2 text-right">Actions</th>
        </tr>
      </thead>
      <tbody className="divide-y-2 divide-border">
        {sorted.map((prize) => {
          const hasAwards = prize.awardCount > 0;
          return (
            <tr key={prize.id} className="hover:bg-muted/30">
              <td className="px-3 py-2 text-sm font-mono tabular-nums">
                #{prize.rank}
              </td>
              <td className="px-3 py-2 text-sm font-medium text-foreground">
                {prize.prizeName}
              </td>
              <td className="px-3 py-2 text-right text-sm tabular-nums">
                {hasAwards ? (
                  <span className="text-foreground">{prize.awardCount}</span>
                ) : (
                  <span className="text-muted-foreground">0</span>
                )}
              </td>
              <td className="px-3 py-2 text-right">
                <div className="inline-flex gap-1">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => onEditClick(prize)}
                  >
                    Edit
                  </Button>
                  {hasAwards ? (
                    <span
                      className="inline-block"
                      title={`Has ${prize.awardCount} award${prize.awardCount === 1 ? "" : "s"}. Cannot delete.`}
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
                      onClick={() => onDeleteClick(prize)}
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
