import { ChevronLeft, ChevronRight, Plus } from "pixelarticons/react";
import type { UseQueryResult } from "@tanstack/react-query";
import { Button, EmptyState, Input, Select, Spinner } from "@/shared/ui";
import type { Paginated } from "@/shared/types/envelope";
import type { AdminItemSpawn, ItemType } from "@/shared/types/domain";
import { PageHeader } from "../components/PageHeader";

const TYPES: Array<{ value: ItemType | "ALL"; label: string }> = [
  { value: "ALL", label: "All types" },
  { value: "NORMAL", label: "Normal" },
  { value: "ARTIFACT", label: "Artifact" },
];

export type ItemSpawnsFilter = {
  mapKey: string;
  isActive: "ALL" | "ACTIVE" | "INACTIVE";
  itemType?: ItemType;
  page: number;
};

export type ItemSpawnsViewProps = {
  query: UseQueryResult<Paginated<AdminItemSpawn>>;
  filter: ItemSpawnsFilter;
  onFilterChange: (next: ItemSpawnsFilter) => void;
  hasSelectedEvent: boolean;
  onCreateClick: () => void;
  onEditClick: (spawn: AdminItemSpawn) => void;
  onToggleClick: (spawn: AdminItemSpawn) => void;
  onDeleteClick: (spawn: AdminItemSpawn) => void;
  isTogglePending: boolean;
};

export function ItemSpawnsView({
  query,
  filter,
  onFilterChange,
  hasSelectedEvent,
  onCreateClick,
  onEditClick,
  onToggleClick,
  onDeleteClick,
  isTogglePending,
}: ItemSpawnsViewProps) {
  if (!hasSelectedEvent) {
    return (
      <div>
        <PageHeader title="Item Spawns" description="Pick an event first." />
        <div className="mt-6">
          <EmptyState
            title="No event selected"
            description="Spawns are event-scoped. Select an event from the top bar to manage its spawns."
          />
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Item Spawns"
        description="Place items on maps. Click a row's Edit to reposition via the picker."
        actions={
          <Button onClick={onCreateClick}>
            <Plus className="h-4 w-4" />
            New Spawn
          </Button>
        }
      />

      <div className="mt-4 flex flex-wrap items-end gap-3">
        <div className="w-48">
          <label
            htmlFor="spawn-map-filter"
            className="mb-1 block text-xs font-medium text-muted-foreground"
          >
            Map Key
          </label>
          <Input
            id="spawn-map-filter"
            placeholder="library_hall"
            value={filter.mapKey}
            onChange={(e) =>
              onFilterChange({ ...filter, mapKey: e.target.value, page: 1 })
            }
          />
        </div>
        <div className="w-40">
          <label
            htmlFor="spawn-active-filter"
            className="mb-1 block text-xs font-medium text-muted-foreground"
          >
            Active
          </label>
          <Select
            id="spawn-active-filter"
            value={filter.isActive}
            onChange={(e) =>
              onFilterChange({
                ...filter,
                isActive: e.target.value as ItemSpawnsFilter["isActive"],
                page: 1,
              })
            }
          >
            <option value="ALL">All</option>
            <option value="ACTIVE">Active only</option>
            <option value="INACTIVE">Inactive only</option>
          </Select>
        </div>
        <div className="w-40">
          <label
            htmlFor="spawn-type-filter"
            className="mb-1 block text-xs font-medium text-muted-foreground"
          >
            Item Type
          </label>
          <Select
            id="spawn-type-filter"
            value={filter.itemType ?? "ALL"}
            onChange={(e) => {
              const v = e.target.value;
              onFilterChange({
                ...filter,
                itemType: v === "ALL" ? undefined : (v as ItemType),
                page: 1,
              });
            }}
          >
            {TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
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
            title="Couldn't load spawns"
            description="Check your connection and try again."
            action={
              <Button variant="secondary" onClick={() => query.refetch()}>
                Retry
              </Button>
            }
          />
        ) : query.data.items.length === 0 ? (
          <EmptyState
            title="No spawns yet"
            description="Place your first item on a map to make it collectable."
            action={
              <Button onClick={onCreateClick}>
                <Plus className="h-4 w-4" />
                New Spawn
              </Button>
            }
          />
        ) : (
          <>
            <SpawnsTable
              spawns={query.data.items}
              onEditClick={onEditClick}
              onToggleClick={onToggleClick}
              onDeleteClick={onDeleteClick}
              isTogglePending={isTogglePending}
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

function SpawnsTable({
  spawns,
  onEditClick,
  onToggleClick,
  onDeleteClick,
  isTogglePending,
}: {
  spawns: AdminItemSpawn[];
  onEditClick: (spawn: AdminItemSpawn) => void;
  onToggleClick: (spawn: AdminItemSpawn) => void;
  onDeleteClick: (spawn: AdminItemSpawn) => void;
  isTogglePending: boolean;
}) {
  return (
    <table className="w-full border-2 border-border bg-card">
      <thead>
        <tr className="border-b-2 border-border bg-muted/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
          <th className="px-3 py-2">Item</th>
          <th className="px-3 py-2">Type</th>
          <th className="px-3 py-2">Map</th>
          <th className="px-3 py-2 text-right">Position</th>
          <th className="px-3 py-2 text-right">Collections</th>
          <th className="px-3 py-2">State</th>
          <th className="px-3 py-2 text-right">Actions</th>
        </tr>
      </thead>
      <tbody className="divide-y-2 divide-border">
        {spawns.map((spawn) => {
          const hasHistory = spawn.collectionCount > 0;
          return (
            <tr key={spawn.id} className="hover:bg-muted/30">
              <td className="px-3 py-2 text-sm font-medium text-foreground">
                {spawn.itemDefinition.name}
              </td>
              <td className="px-3 py-2 text-xs uppercase tracking-wide text-muted-foreground">
                {spawn.itemDefinition.itemType}
              </td>
              <td className="px-3 py-2 font-mono text-xs text-muted-foreground">
                {spawn.mapKey}
              </td>
              <td className="px-3 py-2 text-right text-sm tabular-nums">
                {spawn.x}, {spawn.y}
              </td>
              <td className="px-3 py-2 text-right text-sm tabular-nums">
                {hasHistory ? (
                  <span className="text-foreground">
                    {spawn.collectionCount}
                  </span>
                ) : (
                  <span className="text-muted-foreground">0</span>
                )}
              </td>
              <td className="px-3 py-2">
                <span
                  className={
                    spawn.isActive
                      ? "inline-flex items-center border-2 border-primary px-2 py-0.5 text-xs font-medium uppercase tracking-wide text-primary"
                      : "inline-flex items-center border-2 border-muted-foreground px-2 py-0.5 text-xs font-medium uppercase tracking-wide text-muted-foreground"
                  }
                >
                  {spawn.isActive ? "Active" : "Inactive"}
                </span>
              </td>
              <td className="px-3 py-2 text-right">
                <div className="inline-flex gap-1">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => onEditClick(spawn)}
                  >
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={isTogglePending}
                    onClick={() => onToggleClick(spawn)}
                  >
                    {spawn.isActive ? "Deactivate" : "Activate"}
                  </Button>
                  {hasHistory ? (
                    <span
                      className="inline-block"
                      title={`Has ${spawn.collectionCount} collection${spawn.collectionCount === 1 ? "" : "s"}. Deactivate instead of deleting.`}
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
                      onClick={() => onDeleteClick(spawn)}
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
