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
import type { AdminBossEncounter, BossEncounterStatus } from "@/shared/types/domain";
import { formatDateTime } from "@/shared/lib/datetime";

export type BossEncountersViewProps = {
  query: UseQueryResult<Paginated<AdminBossEncounter>>;
  bossStatus: BossEncounterStatus | "ALL";
  onStatusChange: (status: BossEncounterStatus | "ALL") => void;
  onPageChange: (page: number) => void;
  onParticipantClick: (participantId: string) => void;
};

export function BossEncountersView({
  query,
  bossStatus,
  onStatusChange,
  onPageChange,
  onParticipantClick,
}: BossEncountersViewProps) {
  return (
    <>
      <div className="mt-4 flex flex-wrap items-end gap-3">
        <div className="w-48">
          <label
            htmlFor="be-status"
            className="mb-1 block text-xs font-medium text-muted-foreground"
          >
            Status
          </label>
          <Select
            id="be-status"
            value={bossStatus}
            onChange={(e) =>
              onStatusChange(e.target.value as BossEncounterStatus | "ALL")
            }
          >
            <option value="ALL">All statuses</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="WON">Won</option>
            <option value="QUIT">Quit</option>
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
            title="Couldn't load boss encounters"
            description="Check your connection and try again."
            action={
              <Button variant="secondary" onClick={() => query.refetch()}>
                Retry
              </Button>
            }
          />
        ) : query.data.items.length === 0 ? (
          <EmptyState
            title="No boss encounters"
            description={
              bossStatus === "ALL"
                ? "No encounters yet."
                : "No matches for this status."
            }
          />
        ) : (
          <>
            <table className="w-full border-2 border-border bg-card">
              <thead>
                <tr className="border-b-2 border-border bg-muted/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
                  <th className="px-3 py-2">Participant</th>
                  <th className="px-3 py-2">Boss</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2 text-right">Attempts</th>
                  <th className="px-3 py-2 text-right">Items</th>
                  <th className="px-3 py-2">Started</th>
                  <th className="px-3 py-2">Finished</th>
                </tr>
              </thead>
              <tbody className="divide-y-2 divide-border">
                {query.data.items.map((enc) => (
                  <tr key={enc.id} className="hover:bg-muted/30">
                    <td className="px-3 py-2 text-sm">
                      <button
                        type="button"
                        onClick={() =>
                          onParticipantClick(enc.eventParticipantId)
                        }
                        className="text-left font-medium text-primary hover:underline"
                      >
                        {enc.participantDisplayName}
                      </button>
                    </td>
                    <td className="px-3 py-2 text-sm text-foreground">
                      {enc.bossName}
                    </td>
                    <td className="px-3 py-2">
                      <StatusBadge status={enc.status} />
                    </td>
                    <td className="px-3 py-2 text-right text-sm tabular-nums">
                      {enc.attemptCount}
                    </td>
                    <td className="px-3 py-2 text-right text-sm tabular-nums">
                      <span
                        title={
                          enc.consumedItems
                            .map((i) => `${i.quantity}× ${i.name}`)
                            .join(", ") || "No items"
                        }
                        className="cursor-help underline decoration-dotted underline-offset-2"
                      >
                        {enc.consumedItems.length}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-xs tabular-nums text-muted-foreground">
                      {formatDateTime(enc.startedAt)}
                    </td>
                    <td className="px-3 py-2 text-xs tabular-nums text-muted-foreground">
                      {enc.finishedAt ? formatDateTime(enc.finishedAt) : "—"}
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
