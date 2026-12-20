import { ChevronLeft, ChevronRight } from "pixelarticons/react";
import type { UseQueryResult } from "@tanstack/react-query";
import { Button, EmptyState, Input, Spinner } from "@/shared/ui";
import type { Paginated } from "@/shared/types/envelope";
import type { AdminParticipant } from "@/shared/types/domain";
import { formatDateTime } from "@/shared/lib/datetime";
import { PageHeader } from "../components/PageHeader";

export type ParticipantsViewProps = {
  query: UseQueryResult<Paginated<AdminParticipant>>;
  filter: { search: string; page: number };
  onFilterChange: (next: { search: string; page: number }) => void;
  hasSelectedEvent: boolean;
};

export function ParticipantsView({
  query,
  filter,
  onFilterChange,
  hasSelectedEvent,
}: ParticipantsViewProps) {
  if (!hasSelectedEvent) {
    return (
      <div>
        <PageHeader title="Participants" description="Pick an event first." />
        <div className="mt-6">
          <EmptyState
            title="No event selected"
            description="Participants are event-scoped. Select an event from the top bar to view its roster."
          />
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Participants"
        description="Everyone who has joined this event. Read-only — player actions happen in the game."
      />

      <div className="mt-4 flex flex-wrap items-end gap-3">
        <div className="min-w-60 flex-1 max-w-md">
          <label
            htmlFor="participant-search"
            className="mb-1 block text-xs font-medium text-muted-foreground"
          >
            Search
          </label>
          <Input
            id="participant-search"
            type="search"
            placeholder="Search by name or admission ID…"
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
            title="Couldn't load participants"
            description="Check your connection and try again."
            action={
              <Button variant="secondary" onClick={() => query.refetch()}>
                Retry
              </Button>
            }
          />
        ) : query.data.items.length === 0 ? (
          <EmptyState
            title="No participants yet"
            description={
              filter.search
                ? "No one matches that search."
                : "Players will appear here as they join the event."
            }
          />
        ) : (
          <>
            <ParticipantsTable participants={query.data.items} />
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

function ParticipantsTable({
  participants,
}: {
  participants: AdminParticipant[];
}) {
  return (
    <table className="w-full border-2 border-border bg-card">
      <thead>
        <tr className="border-b-2 border-border bg-muted/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
          <th className="px-3 py-2">Display Name</th>
          <th className="px-3 py-2">Admission ID</th>
          <th className="px-3 py-2">Preset</th>
          <th className="px-3 py-2 text-right">Score</th>
          <th className="px-3 py-2">Session</th>
          <th className="px-3 py-2">Joined</th>
        </tr>
      </thead>
      <tbody className="divide-y-2 divide-border">
        {participants.map((p) => (
          <tr key={p.id} className="hover:bg-muted/30">
            <td className="px-3 py-2 text-sm font-medium text-foreground">
              {p.displayName}
            </td>
            <td className="px-3 py-2 font-mono text-xs text-muted-foreground">
              {p.admissionId ?? "—"}
            </td>
            <td className="px-3 py-2 text-xs text-muted-foreground">
              {formatPreset(p.characterPreset)}
            </td>
            <td className="px-3 py-2 text-right text-sm tabular-nums">
              {p.scoreTotal}
            </td>
            <td className="px-3 py-2">
              <SessionBadge session={p.session} />
            </td>
            <td className="px-3 py-2 text-xs tabular-nums text-muted-foreground">
              {formatDateTime(p.joinedAt)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function SessionBadge({ session }: { session: AdminParticipant["session"] }) {
  if (!session) {
    return (
      <span className="inline-flex items-center border-2 border-muted-foreground px-2 py-0.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
        None
      </span>
    );
  }
  if (session.isActive) {
    return (
      <span className="inline-flex items-center gap-1.5 border-2 border-primary px-2 py-0.5 text-xs font-medium uppercase tracking-wide text-primary">
        <span className="inline-block h-2 w-2 bg-primary" aria-hidden="true" />
        Active
      </span>
    );
  }
  return (
    <span className="inline-flex items-center border-2 border-muted-foreground px-2 py-0.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
      Expired
    </span>
  );
}

function formatPreset(preset: string): string {
  return preset.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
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
