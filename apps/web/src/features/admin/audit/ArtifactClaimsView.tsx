import { ChevronLeft, ChevronRight } from "pixelarticons/react";
import type { UseQueryResult } from "@tanstack/react-query";
import { Button, EmptyState, Spinner } from "@/shared/ui";
import type { Paginated } from "@/shared/types/envelope";
import type { AdminArtifactClaim } from "@/shared/types/domain";
import { formatDateTime } from "@/shared/lib/datetime";

export type ArtifactClaimsViewProps = {
  query: UseQueryResult<Paginated<AdminArtifactClaim>>;
  onPageChange: (page: number) => void;
  onParticipantClick: (participantId: string) => void;
};

export function ArtifactClaimsView({
  query,
  onPageChange,
  onParticipantClick,
}: ArtifactClaimsViewProps) {
  return (
    <div className="mt-4">
      {query.isLoading ? (
        <div className="flex h-64 items-center justify-center">
          <Spinner size="lg" />
        </div>
      ) : query.isError || !query.data ? (
        <EmptyState
          title="Couldn't load artifact claims"
          description="Check your connection and try again."
          action={
            <Button variant="secondary" onClick={() => query.refetch()}>
              Retry
            </Button>
          }
        />
      ) : query.data.items.length === 0 ? (
        <EmptyState
          title="No artifact claims"
          description="No artifacts have been claimed in this event yet."
        />
      ) : (
        <>
          <table className="w-full border-2 border-border bg-card">
            <thead>
              <tr className="border-b-2 border-border bg-muted/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
                <th className="px-3 py-2">Participant</th>
                <th className="px-3 py-2">Artifact</th>
                <th className="px-3 py-2">Map</th>
                <th className="px-3 py-2">Claimed At</th>
              </tr>
            </thead>
            <tbody className="divide-y-2 divide-border">
              {query.data.items.map((claim) => (
                <tr key={claim.id} className="hover:bg-muted/30">
                  <td className="px-3 py-2 text-sm">
                    <button
                      type="button"
                      onClick={() =>
                        onParticipantClick(claim.eventParticipantId)
                      }
                      className="text-left font-medium text-primary hover:underline"
                    >
                      {claim.participantDisplayName}
                    </button>
                  </td>
                  <td className="px-3 py-2 text-sm text-foreground">
                    {claim.itemSpawn.itemDefinitionName}
                  </td>
                  <td className="px-3 py-2 font-mono text-xs text-muted-foreground">
                    {claim.itemSpawn.mapKey}
                  </td>
                  <td className="px-3 py-2 text-xs tabular-nums text-muted-foreground">
                    {formatDateTime(claim.claimedAt)}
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
