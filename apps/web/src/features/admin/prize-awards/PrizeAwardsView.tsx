import { ChevronLeft, ChevronRight } from "pixelarticons/react";
import type { UseQueryResult } from "@tanstack/react-query";
import {
  Button,
  EmptyState,
  Select,
  Spinner,
  StatusBadge,
} from "@/shared/ui";
import type { Paginated } from "@/shared/types/envelope";
import type { AdminPrizeAward, PrizeAwardStatus } from "@/shared/types/domain";
import { formatDateTime } from "@/shared/lib/datetime";
import { PageHeader } from "../components/PageHeader";

export type PrizeAwardsFilterStatus = PrizeAwardStatus | "ALL";
export type PrizeAwardsFilter = {
  status: PrizeAwardsFilterStatus;
  page: number;
};

export type PrizeAwardsViewProps = {
  query: UseQueryResult<Paginated<AdminPrizeAward>>;
  filter: PrizeAwardsFilter;
  onFilterChange: (next: PrizeAwardsFilter) => void;
  hasSelectedEvent: boolean;
  onVerifyClick: (award: AdminPrizeAward) => void;
  onClaimClick: (award: AdminPrizeAward) => void;
  onForfeitClick: (award: AdminPrizeAward) => void;
};

export function PrizeAwardsView({
  query,
  filter,
  onFilterChange,
  hasSelectedEvent,
  onVerifyClick,
  onClaimClick,
  onForfeitClick,
}: PrizeAwardsViewProps) {
  if (!hasSelectedEvent) {
    return (
      <div>
        <PageHeader title="Prize Awards" description="Pick an event first." />
        <div className="mt-6">
          <EmptyState
            title="No event selected"
            description="Prize awards are event-scoped. Select an event from the top bar to distribute its prizes."
          />
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Prize Awards"
        description="Process awards created from the final leaderboard snapshot: verify the winner, then mark claimed (or forfeit)."
      />

      <div className="mt-4 flex flex-wrap items-end gap-3">
        <div className="w-48">
          <label
            htmlFor="pa-status-filter"
            className="mb-1 block text-xs font-medium text-muted-foreground"
          >
            Status
          </label>
          <Select
            id="pa-status-filter"
            value={filter.status}
            onChange={(e) =>
              onFilterChange({
                status: e.target.value as PrizeAwardsFilterStatus,
                page: 1,
              })
            }
          >
            <option value="PENDING">Pending (action needed)</option>
            <option value="VERIFIED">Verified</option>
            <option value="CLAIMED">Claimed</option>
            <option value="FORFEITED">Forfeited</option>
            <option value="ALL">All</option>
          </Select>
        </div>
      </div>

      <div className="mt-4">
        {query.isLoading ? (
          <div className="flex h-64 items-center justify-center">
            <Spinner size="lg" />
          </div>
        ) : query.isError || !query.data ? (
          <EmptyState
            title="Couldn't load prize awards"
            description="Check your connection and try again."
            action={
              <Button variant="secondary" onClick={() => query.refetch()}>
                Retry
              </Button>
            }
          />
        ) : query.data.items.length === 0 ? (
          <EmptyState
            title={
              filter.status === "ALL"
                ? "No prize awards yet"
                : `No ${filter.status.toLowerCase()} awards`
            }
            description={
              filter.status === "ALL"
                ? "Awards are created automatically when the event ends and the final leaderboard snapshot is captured."
                : filter.status === "PENDING"
                  ? "If the event hasn't ended yet, awards will appear here once the final snapshot is captured."
                  : "Nothing matches this filter."
            }
            action={
              filter.status !== "ALL" ? (
                <Button
                  variant="secondary"
                  onClick={() => onFilterChange({ status: "ALL", page: 1 })}
                >
                  Show all awards
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            <PrizeAwardsTable
              awards={query.data.items}
              onVerifyClick={onVerifyClick}
              onClaimClick={onClaimClick}
              onForfeitClick={onForfeitClick}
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

function PrizeAwardsTable({
  awards,
  onVerifyClick,
  onClaimClick,
  onForfeitClick,
}: {
  awards: AdminPrizeAward[];
  onVerifyClick: (award: AdminPrizeAward) => void;
  onClaimClick: (award: AdminPrizeAward) => void;
  onForfeitClick: (award: AdminPrizeAward) => void;
}) {
  return (
    <table className="w-full border-2 border-border bg-card">
      <thead>
        <tr className="border-b-2 border-border bg-muted/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
          <th className="px-3 py-2 w-20">Rank</th>
          <th className="px-3 py-2">Display Name</th>
          <th className="px-3 py-2">Prize</th>
          <th className="px-3 py-2 text-right">Score</th>
          <th className="px-3 py-2">Winner Real Name</th>
          <th className="px-3 py-2">Status</th>
          <th className="px-3 py-2 text-right">Actions</th>
        </tr>
      </thead>
      <tbody className="divide-y-2 divide-border">
        {awards.map((award) => (
          <tr key={award.id} className="hover:bg-muted/30">
            <td className="px-3 py-2 text-sm font-mono tabular-nums">
              #{award.rank}
            </td>
            <td className="px-3 py-2 text-sm font-medium text-foreground">
              {award.displayName}
            </td>
            <td className="px-3 py-2 text-sm text-foreground">
              {award.prizeName}
            </td>
            <td className="px-3 py-2 text-right text-sm tabular-nums">
              {award.finalScore}
            </td>
            <td className="px-3 py-2 text-sm">
              {award.winnerRealName ? (
                <span className="text-foreground">{award.winnerRealName}</span>
              ) : (
                <span className="text-muted-foreground">—</span>
              )}
            </td>
            <td className="px-3 py-2">
              <StatusBadge status={award.status} />
              {award.verifiedAt && (
                <p className="mt-0.5 text-[10px] tabular-nums text-muted-foreground">
                  verified {formatDateTime(award.verifiedAt)}
                </p>
              )}
              {award.claimedAt && (
                <p className="text-[10px] tabular-nums text-muted-foreground">
                  claimed {formatDateTime(award.claimedAt)}
                </p>
              )}
            </td>
            <td className="px-3 py-2 text-right">
              <AwardActions
                award={award}
                onVerifyClick={onVerifyClick}
                onClaimClick={onClaimClick}
                onForfeitClick={onForfeitClick}
              />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function AwardActions({
  award,
  onVerifyClick,
  onClaimClick,
  onForfeitClick,
}: {
  award: AdminPrizeAward;
  onVerifyClick: (award: AdminPrizeAward) => void;
  onClaimClick: (award: AdminPrizeAward) => void;
  onForfeitClick: (award: AdminPrizeAward) => void;
}) {
  if (award.status === "PENDING") {
    return (
      <div className="inline-flex gap-1">
        <Button
          size="sm"
          variant="primary"
          onClick={() => onVerifyClick(award)}
        >
          Verify
        </Button>
        <Button size="sm" variant="ghost" onClick={() => onForfeitClick(award)}>
          Forfeit
        </Button>
      </div>
    );
  }
  if (award.status === "VERIFIED") {
    return (
      <div className="inline-flex gap-1">
        <Button size="sm" variant="primary" onClick={() => onClaimClick(award)}>
          Mark claimed
        </Button>
        <Button size="sm" variant="ghost" onClick={() => onForfeitClick(award)}>
          Forfeit
        </Button>
      </div>
    );
  }
  return <span className="text-xs text-muted-foreground">—</span>;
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
