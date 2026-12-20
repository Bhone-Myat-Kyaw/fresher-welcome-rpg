import { ChevronLeft, ChevronRight } from "pixelarticons/react";
import type { UseQueryResult } from "@tanstack/react-query";
import { Button, EmptyState, Input, Select, Spinner } from "@/shared/ui";
import type { Paginated } from "@/shared/types/envelope";
import type { AdminScoreTransaction, ScoreSourceType } from "@/shared/types/domain";
import { formatDateTime } from "@/shared/lib/datetime";

export type ScoreTransactionsViewProps = {
  query: UseQueryResult<Paginated<AdminScoreTransaction>>;
  participantId: string;
  sourceType: ScoreSourceType | "ALL";
  idempotencyKey: string;
  onFilterChange: (patch: {
    participantId?: string;
    sourceType?: ScoreSourceType | "ALL";
    idempotencyKey?: string;
  }) => void;
  onPageChange: (page: number) => void;
  onParticipantClick: (participantId: string) => void;
  onClearFilters: () => void;
};

export function ScoreTransactionsView({
  query,
  participantId,
  sourceType,
  idempotencyKey,
  onFilterChange,
  onPageChange,
  onParticipantClick,
  onClearFilters,
}: ScoreTransactionsViewProps) {
  const hasFilters =
    !!participantId || sourceType !== "ALL" || !!idempotencyKey;

  return (
    <>
      <div className="mt-4 flex flex-wrap items-end gap-3">
        <div className="min-w-50">
          <label
            htmlFor="st-participant"
            className="mb-1 block text-xs font-medium text-muted-foreground"
          >
            Participant ID
          </label>
          <Input
            id="st-participant"
            placeholder="UUID"
            value={participantId}
            onChange={(e) =>
              onFilterChange({ participantId: e.target.value || undefined })
            }
          />
        </div>
        <div className="w-48">
          <label
            htmlFor="st-source"
            className="mb-1 block text-xs font-medium text-muted-foreground"
          >
            Source
          </label>
          <Select
            id="st-source"
            value={sourceType}
            onChange={(e) =>
              onFilterChange({
                sourceType: e.target.value as ScoreSourceType | "ALL",
              })
            }
          >
            <option value="ALL">All sources</option>
            <option value="ITEM_COLLECTION">Item Collection</option>
            <option value="ARTIFACT_CLAIM">Artifact Claim</option>
            <option value="BOSS_REWARD">Boss Reward</option>
          </Select>
        </div>


















        {hasFilters && (
          <Button variant="ghost" size="sm" onClick={onClearFilters}>
            Clear filters
          </Button>
        )}
      </div>

      <div className="mt-4">
        {query.isLoading ? (
          <div className="flex h-64 items-center justify-center">
            <Spinner size="lg" />
          </div>
        ) : query.isError || !query.data ? (
          <EmptyState
            title="Couldn't load score transactions"
            description="Check your connection and try again."
            action={
              <Button variant="secondary" onClick={() => query.refetch()}>
                Retry
              </Button>
            }
          />
        ) : query.data.items.length === 0 ? (
          <EmptyState
            title="No score transactions"
            description={
              hasFilters
                ? "No matches for these filters."
                : "No score activity yet."
            }
          />
        ) : (
          <>
            <table className="w-full border-2 border-border bg-card">
              <thead>
                <tr className="border-b-2 border-border bg-muted/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
                  <th className="px-3 py-2">Participant</th>
                  <th className="px-3 py-2">Source Type</th>
                  <th className="px-3 py-2">Source</th>
                  <th className="px-3 py-2 text-right">Points</th>
                  <th className="px-3 py-2">Idempotency Key</th>
                  <th className="px-3 py-2">When</th>
                </tr>
              </thead>
              <tbody className="divide-y-2 divide-border">
                {query.data.items.map((tx) => (
                  <tr key={tx.id} className="hover:bg-muted/30">
                    <td className="px-3 py-2 text-sm">
                      <button
                        type="button"
                        onClick={() =>
                          onParticipantClick(tx.eventParticipantId)
                        }
                        className="text-left font-medium text-primary hover:underline"
                      >
                        {tx.participantDisplayName}
                      </button>
                    </td>
                    <td className="px-3 py-2 text-xs uppercase tracking-wide text-muted-foreground">
                      {tx.sourceType.replaceAll("_", " ")}
                    </td>
                    <td className="px-3 py-2 text-sm text-foreground">
                      {tx.sourceLabel}
                    </td>
                    <td className="px-3 py-2 text-right text-sm font-medium tabular-nums">
                      +{tx.points}
                    </td>
                    <td className="max-w-55 truncate px-3 py-2 font-mono text-xs text-muted-foreground">
                      {tx.idempotencyKey}
                    </td>
                    <td className="px-3 py-2 text-xs tabular-nums text-muted-foreground">
                      {formatDateTime(tx.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Pagination
              page={query.data.page}
              pageSize={query.data.pageSize}
              total={query.data.total}
              onPageChange={onPageChange}
            />
          </>
        )}
      </div>
    </>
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
  onPageChange: (n: number) => void;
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
