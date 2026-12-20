import { ChevronLeft, ChevronRight } from "pixelarticons/react";
import type { UseQueryResult } from "@tanstack/react-query";
import { Button, EmptyState, Select, Spinner } from "@/shared/ui";
import type { Paginated } from "@/shared/types/envelope";
import type { AdminSession } from "@/shared/types/domain";
import { formatDateTime } from "@/shared/lib/datetime";
import { PageHeader } from "../components/PageHeader";

export type SessionsFilterValue = "ALL" | "ACTIVE" | "INACTIVE";
export type SessionsFilter = { active: SessionsFilterValue; page: number };

export type SessionsViewProps = {
  query: UseQueryResult<Paginated<AdminSession>>;
  filter: SessionsFilter;
  onFilterChange: (next: SessionsFilter) => void;
  hasSelectedEvent: boolean;
  onForceEndClick: (session: AdminSession) => void;
};

export function SessionsView({
  query,
  filter,
  onFilterChange,
  hasSelectedEvent,
  onForceEndClick,
}: SessionsViewProps) {
  if (!hasSelectedEvent) {
    return (
      <div>
        <PageHeader title="Sessions" description="Pick an event first." />
        <div className="mt-6">
          <EmptyState
            title="No event selected"
            description="Sessions are event-scoped. Select an event from the top bar to monitor its active players."
          />
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Sessions"
        description="Live connections. Sessions expire ~20s after the player closes their tab."
      />

      <div className="mt-4 flex flex-wrap items-end gap-3">
        <div className="w-48">
          <label
            htmlFor="session-filter"
            className="mb-1 block text-xs font-medium text-muted-foreground"
          >
            Status
          </label>
          <Select
            id="session-filter"
            value={filter.active}
            onChange={(e) =>
              onFilterChange({
                active: e.target.value as SessionsFilterValue,
                page: 1,
              })
            }
          >
            <option value="ACTIVE">Active only</option>
            <option value="INACTIVE">Inactive only</option>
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
            title="Couldn't load sessions"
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
              filter.active === "ACTIVE"
                ? "No active sessions"
                : filter.active === "INACTIVE"
                  ? "No inactive sessions"
                  : "No sessions"
            }
            description={
              filter.active === "ACTIVE"
                ? "No players are currently connected to this event."
                : filter.active === "INACTIVE"
                  ? "All sessions are currently active."
                  : "Sessions appear here as players join."
            }
          />
        ) : (
          <>
            <SessionsTable
              sessions={query.data.items}
              onForceEndClick={onForceEndClick}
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

function SessionsTable({
  sessions,
  onForceEndClick,
}: {
  sessions: AdminSession[];
  onForceEndClick: (session: AdminSession) => void;
}) {
  return (
    <table className="w-full border-2 border-border bg-card">
      <thead>
        <tr className="border-b-2 border-border bg-muted/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
          <th className="px-3 py-2">Display Name</th>
          <th className="px-3 py-2">Last Seen</th>
          <th className="px-3 py-2">Expires</th>
          <th className="px-3 py-2">State</th>
          <th className="px-3 py-2 text-right">Actions</th>
        </tr>
      </thead>
      <tbody className="divide-y-2 divide-border">
        {sessions.map((s) => (
          <tr key={s.id} className="hover:bg-muted/30">
            <td className="px-3 py-2 text-sm font-medium text-foreground">
              {s.participantDisplayName}
            </td>
            <td className="px-3 py-2 text-xs tabular-nums text-muted-foreground">
              {formatDateTime(s.lastSeenAt)}
            </td>
            <td className="px-3 py-2 text-xs tabular-nums text-muted-foreground">
              {formatDateTime(s.expiresAt)}
            </td>
            <td className="px-3 py-2">
              {s.isActive ? (
                <span className="inline-flex items-center gap-1.5 border-2 border-primary px-2 py-0.5 text-xs font-medium uppercase tracking-wide text-primary">
                  <span
                    className="inline-block h-2 w-2 bg-primary"
                    aria-hidden="true"
                  />
                  Active
                </span>
              ) : (
                <span className="inline-flex items-center border-2 border-muted-foreground px-2 py-0.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Expired
                </span>
              )}
            </td>
            <td className="px-3 py-2 text-right">
              {s.isActive ? (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => onForceEndClick(s)}
                >
                  Force-end
                </Button>
              ) : (
                <span className="text-xs text-muted-foreground">—</span>
              )}
            </td>
          </tr>
        ))}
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
