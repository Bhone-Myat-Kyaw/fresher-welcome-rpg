import type { ItemType } from "@fresher/contracts";
import type {
  AdminItemSpawnDto,
  AdminItemSpawnsRepository,
} from "./admin-item-spawns.repository.js";
import {
  buildPaginated,
  toSkipTake,
  type Paginated,
  type PaginationQuery,
} from "../shared/admin.pagination.js";
import { ok, Result } from "@/shared/result.js";

export type AdminItemSpawnsError =
  | { type: "EVENT_NOT_FOUND"; eventId: string }
  | { type: "ITEM_DEFINITION_NOT_FOUND"; itemDefinitionId: string }
  | { type: "ITEM_SPAWN_NOT_FOUND"; id: string }
  | { type: "ITEM_SPAWN_DUPLICATE_POSITION"; existingSpawnId: string }
  | { type: "ITEM_SPAWN_HAS_HISTORY"; collectionCount: number };

const DEFAULT_HINT = "Something is hidden nearby...";

export const createAdminItemSpawnsService = ({
  repo,
}: {
  repo: AdminItemSpawnsRepository;
}) => {
  const listSpawns = async (
    query: PaginationQuery & {
      eventId?: string | undefined;
      mapKey?: string | undefined;
      isActive?: boolean | undefined;
      itemType?: ItemType | undefined;
    },
  ): Promise<Result<Paginated<AdminItemSpawnDto>, never>> => {
    const { skip, take } = toSkipTake(query);

    const { items, total } = await repo.listSpawns({
      eventId: query.eventId,
      mapKey: query.mapKey,
      isActive: query.isActive,
      itemType: query.itemType,
      skip,
      take,
    });

    return ok(buildPaginated(items, total, query));
  };

  const getSpawnById = async (
    id: string,
  ): Promise<Result<AdminItemSpawnDto, AdminItemSpawnsError>> => {
    const spawn = await repo.findById(id);
    if (!spawn) {
      return { ok: false, error: { type: "ITEM_SPAWN_NOT_FOUND", id } };
    }
    return { ok: true, data: spawn };
  };

  const createSpawn = async (input: {
    eventId: string;
    itemDefinitionId: string;
    mapKey: string;
    x: number;
    y: number;
    hint?: string | undefined;
    allowDuplicate?: boolean | undefined;
  }): Promise<Result<AdminItemSpawnDto, AdminItemSpawnsError>> => {
    const [hasEvent, hasDef] = await Promise.all([
      repo.eventExists(input.eventId),
      repo.itemDefinitionExists(input.itemDefinitionId),
    ]);

    if (!hasEvent) {
      return {
        ok: false,
        error: { type: "EVENT_NOT_FOUND", eventId: input.eventId },
      };
    }
    if (!hasDef) {
      return {
        ok: false,
        error: {
          type: "ITEM_DEFINITION_NOT_FOUND",
          itemDefinitionId: input.itemDefinitionId,
        },
      };
    }

    if (!input.allowDuplicate) {
      const duplicate = await repo.findDuplicatePosition({
        eventId: input.eventId,
        mapKey: input.mapKey,
        x: input.x,
        y: input.y,
      });
      if (duplicate) {
        return {
          ok: false,
          error: {
            type: "ITEM_SPAWN_DUPLICATE_POSITION",
            existingSpawnId: duplicate.id,
          },
        };
      }
    }

    const created = await repo.createSpawn({
      eventId: input.eventId,
      itemDefinitionId: input.itemDefinitionId,
      mapKey: input.mapKey,
      x: input.x,
      y: input.y,
      hint: input.hint ?? DEFAULT_HINT,
    });

    return { ok: true, data: created };
  };

  const updateSpawn = async (
    id: string,
    patch: {
      itemDefinitionId?: string | undefined;
      mapKey?: string | undefined;
      x?: number | undefined;
      y?: number | undefined;
      hint?: string | undefined;
      isActive?: boolean | undefined;
    },
  ): Promise<Result<AdminItemSpawnDto, AdminItemSpawnsError>> => {
    const existing = await repo.findById(id);
    if (!existing) {
      return { ok: false, error: { type: "ITEM_SPAWN_NOT_FOUND", id } };
    }

    if (
      patch.itemDefinitionId !== undefined &&
      patch.itemDefinitionId !== existing.itemDefinitionId
    ) {
      if (existing.collectionCount > 0) {
        return {
          ok: false,
          error: {
            type: "ITEM_SPAWN_HAS_HISTORY",
            collectionCount: existing.collectionCount,
          },
        };
      }
      const hasDef = await repo.itemDefinitionExists(patch.itemDefinitionId);
      if (!hasDef) {
        return {
          ok: false,
          error: {
            type: "ITEM_DEFINITION_NOT_FOUND",
            itemDefinitionId: patch.itemDefinitionId,
          },
        };
      }
    }

    const updated = await repo.updateSpawn(id, {
      ...(patch.itemDefinitionId !== undefined
        ? { itemDefinitionId: patch.itemDefinitionId }
        : {}),
      ...(patch.mapKey !== undefined ? { mapKey: patch.mapKey } : {}),
      ...(patch.x !== undefined ? { x: patch.x } : {}),
      ...(patch.y !== undefined ? { y: patch.y } : {}),
      ...(patch.hint !== undefined ? { hint: patch.hint } : {}),
      ...(patch.isActive !== undefined ? { isActive: patch.isActive } : {}),
    });

    return { ok: true, data: updated };
  };

  const toggleSpawn = async (
    id: string,
    isActive: boolean,
  ): Promise<Result<AdminItemSpawnDto, AdminItemSpawnsError>> => {
    const existing = await repo.findById(id);
    if (!existing) {
      return { ok: false, error: { type: "ITEM_SPAWN_NOT_FOUND", id } };
    }
    const updated = await repo.updateSpawn(id, { isActive });
    return { ok: true, data: updated };
  };

  const deleteSpawn = async (
    id: string,
  ): Promise<Result<{ deleted: true }, AdminItemSpawnsError>> => {
    const existing = await repo.findById(id);
    if (!existing) {
      return { ok: false, error: { type: "ITEM_SPAWN_NOT_FOUND", id } };
    }
    if (existing.collectionCount > 0) {
      return {
        ok: false,
        error: {
          type: "ITEM_SPAWN_HAS_HISTORY",
          collectionCount: existing.collectionCount,
        },
      };
    }
    await repo.deleteSpawn(id);
    return { ok: true, data: { deleted: true } };
  };

  return {
    listSpawns,
    getSpawnById,
    createSpawn,
    updateSpawn,
    toggleSpawn,
    deleteSpawn,
  };
};

export type AdminItemSpawnsService = ReturnType<typeof createAdminItemSpawnsService>;
