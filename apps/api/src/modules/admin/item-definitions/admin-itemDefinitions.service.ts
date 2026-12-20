import type { ItemType } from "@fresher/contracts";
import type { Result } from "@/shared/result.js";
import type {
  AdminItemDefinitionDto,
  AdminItemDefinitionsRepository,
} from "./admin-itemDefinitions.repository.js";
import {
  buildPaginated,
  toSkipTake,
  type Paginated,
  type PaginationQuery,
} from "@/modules/admin/shared/admin.pagination.js";

export type AdminItemDefinitionsError =
  | { type: "ITEM_DEFINITION_NOT_FOUND"; id: string }
  | { type: "ITEM_DEFINITION_IN_USE"; spawnCount: number };

export const createAdminItemDefinitionsService = ({
  repo,
}: {
  repo: AdminItemDefinitionsRepository;
}) => {
  const listItemDefinitions = async (
    query: PaginationQuery & {
      itemType?: ItemType | undefined;
      search?: string | undefined;
    },
  ): Promise<Result<Paginated<AdminItemDefinitionDto>, never>> => {
    const { skip, take } = toSkipTake(query);
    const { items, total } = await repo.list({
      itemType: query.itemType,
      search: query.search,
      skip,
      take,
    });
    return { ok: true, data: buildPaginated(items, total, query) };
  };

  const getItemDefinitionById = async (
    id: string,
  ): Promise<Result<AdminItemDefinitionDto, AdminItemDefinitionsError>> => {
    const item = await repo.findById(id);
    if (!item) {
      return { ok: false, error: { type: "ITEM_DEFINITION_NOT_FOUND", id } };
    }
    return { ok: true, data: item };
  };

  const createItemDefinition = async (input: {
    name: string;
    itemType: ItemType;
    iconKey: string;
    description: string;
    points: number;
  }): Promise<Result<AdminItemDefinitionDto, never>> => {
    const created = await repo.create(input);
    return { ok: true, data: created };
  };

  const updateItemDefinition = async (
    id: string,
    patch: {
      name?: string | undefined;
      itemType?: ItemType | undefined;
      iconKey?: string | undefined;
      description?: string | undefined;
      points?: number | undefined;
    },
  ): Promise<Result<AdminItemDefinitionDto, AdminItemDefinitionsError>> => {
    const existing = await repo.findById(id);
    if (!existing) {
      return { ok: false, error: { type: "ITEM_DEFINITION_NOT_FOUND", id } };
    }

    const updated = await repo.update(id, {
      ...(patch.name !== undefined ? { name: patch.name } : {}),
      ...(patch.itemType !== undefined ? { itemType: patch.itemType } : {}),
      ...(patch.iconKey !== undefined ? { iconKey: patch.iconKey } : {}),
      ...(patch.description !== undefined
        ? { description: patch.description }
        : {}),
      ...(patch.points !== undefined ? { points: patch.points } : {}),
    });

    return { ok: true, data: updated };
  };

  const deleteItemDefinition = async (
    id: string,
  ): Promise<Result<{ deleted: true }, AdminItemDefinitionsError>> => {
    const existing = await repo.findById(id);
    if (!existing) {
      return { ok: false, error: { type: "ITEM_DEFINITION_NOT_FOUND", id } };
    }
    if (existing.usageCount > 0) {
      return {
        ok: false,
        error: {
          type: "ITEM_DEFINITION_IN_USE",
          spawnCount: existing.usageCount,
        },
      };
    }
    await repo.remove(id);
    return { ok: true, data: { deleted: true } };
  };

  return {
    listItemDefinitions,
    getItemDefinitionById,
    createItemDefinition,
    updateItemDefinition,
    deleteItemDefinition,
  };
};

export type AdminItemDefinitionsService = ReturnType<
  typeof createAdminItemDefinitionsService
>;
