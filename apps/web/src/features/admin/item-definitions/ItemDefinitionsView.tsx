import { ChevronLeft, ChevronRight, Plus } from "pixelarticons/react";
import type { UseQueryResult } from "@tanstack/react-query";
import { Button, EmptyState, Input, Select, Spinner } from "@/shared/ui";
import type { Paginated } from "@/shared/types/envelope";
import type { AdminItemDefinition, ItemType } from "@/shared/types/domain";
import { PageHeader } from "../components/PageHeader";

const TYPES: Array<{ value: ItemType | "ALL"; label: string }> = [
  { value: "ALL", label: "All types" },
  { value: "NORMAL", label: "Normal" },
  { value: "ARTIFACT", label: "Artifact" },
];

export type ItemDefinitionsFilter = {
  itemType?: ItemType;
  search: string;
  page: number;
};

export type ItemDefinitionsViewProps = {
  query: UseQueryResult<Paginated<AdminItemDefinition>>;
  filter: ItemDefinitionsFilter;
  onFilterChange: (next: ItemDefinitionsFilter) => void;
  onCreateClick: () => void;
  onEditClick: (def: AdminItemDefinition) => void;
  onDeleteClick: (def: AdminItemDefinition) => void;
};

export function ItemDefinitionsView({
  query,
  filter,
  onFilterChange,
  onCreateClick,
  onEditClick,
  onDeleteClick,
}: ItemDefinitionsViewProps) {
  return (
    <div>
      <PageHeader
        title="Item Definitions"
        description="Define the items players can collect and artifacts they race for."
        actions={
          <Button onClick={onCreateClick}>
            <Plus className="h-4 w-4" />
            New Item
          </Button>
        }
      />

      <div className="mt-4 flex flex-wrap items-end gap-3">
        <div className="min-w-50 flex-1">
          <label
            htmlFor="item-search"
            className="mb-1 block text-xs font-medium text-muted-foreground"
          >
            Search
          </label>
          <Input
            id="item-search"
            type="search"
            placeholder="Search by name or description…"
            value={filter.search}
            onChange={(e) =>
              onFilterChange({ ...filter, search: e.target.value, page: 1 })
            }
          />
        </div>
        <div className="w-48">
          <label
            htmlFor="item-type-filter"
            className="mb-1 block text-xs font-medium text-muted-foreground"
          >
            Type
          </label>
          <Select
            id="item-type-filter"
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
            title="Couldn't load item definitions"
            description="Check your connection and try again."
            action={
              <Button variant="secondary" onClick={() => query.refetch()}>
                Retry
              </Button>
            }
          />
        ) : query.data.items.length === 0 ? (
          <EmptyState
            title="No item definitions yet"
            description="Define your first item to start spawning it in the world."
            action={
              <Button onClick={onCreateClick}>
                <Plus className="h-4 w-4" />
                New Item
              </Button>
            }
          />
        ) : (
          <>
            <ItemDefinitionsTable
              items={query.data.items}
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

function ItemDefinitionsTable({
  items,
  onEditClick,
  onDeleteClick,
}: {
  items: AdminItemDefinition[];
  onEditClick: (def: AdminItemDefinition) => void;
  onDeleteClick: (def: AdminItemDefinition) => void;
}) {
  return (
    <table className="w-full border-2 border-border bg-card">
      <thead>
        <tr className="border-b-2 border-border bg-muted/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
          <th className="px-3 py-2">Name</th>
          <th className="px-3 py-2">Type</th>
          <th className="px-3 py-2">Icon Key</th>
          <th className="px-3 py-2 text-right">Points</th>
          <th className="px-3 py-2 text-right">Usage</th>
          <th className="px-3 py-2 text-right">Actions</th>
        </tr>
      </thead>
      <tbody className="divide-y-2 divide-border">
        {items.map((def) => {
          const inUse = def.usageCount > 0;

          return (
            <tr key={def.id} className="hover:bg-muted/30">
              <td className="px-3 py-2">
                <div className="text-sm font-medium text-foreground">
                  {def.name}
                </div>
                <div className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                  {def.description}
                </div>
              </td>
              <td className="px-3 py-2 text-sm">
                <span className="inline-flex items-center border-2 border-border px-2 py-0.5 text-xs font-medium uppercase tracking-wide">
                  {def.itemType}
                </span>
              </td>
              <td className="px-3 py-2 font-mono text-xs text-muted-foreground">
                {def.iconKey}
              </td>
              <td className="px-3 py-2 text-right text-sm tabular-nums">
                {def.points}
              </td>
              <td className="px-3 py-2 text-right text-sm tabular-nums">
                {inUse ? (
                  <span className="text-foreground">
                    {def.usageCount} spawn{def.usageCount === 1 ? "" : "s"}
                  </span>
                ) : (
                  <span className="text-muted-foreground">0</span>
                )}
              </td>
              <td className="px-3 py-2 text-right">
                <div className="inline-flex gap-1">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => onEditClick(def)}
                  >
                    Edit
                  </Button>
                  {inUse ? (
                    <span
                      className="inline-block"
                      title={`Used by ${def.usageCount} spawn${def.usageCount === 1 ? "" : "s"}. Deactivate them first.`}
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
                      onClick={() => onDeleteClick(def)}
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
  const canPrev = page > 1;
  const canNext = page < totalPages;
  return (
    <div className="mt-3 flex items-center justify-between border-t-2 border-border pt-3">
      <span className="text-xs text-muted-foreground">
        {total} total · page {page} / {totalPages}
      </span>
      <div className="flex gap-2">
        <Button
          size="sm"
          variant="ghost"
          disabled={!canPrev}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft className="h-4 w-4" />
          Prev
        </Button>
        <Button
          size="sm"
          variant="ghost"
          disabled={!canNext}
          onClick={() => onPageChange(page + 1)}
        >
          Next
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
