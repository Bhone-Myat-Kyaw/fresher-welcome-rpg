import type {
  AdminBossDto,
  AdminBossesRepository,
} from "./admin-bosses.repository.js";
import {
  buildPaginated,
  toSkipTake,
  type Paginated,
  type PaginationQuery,
} from "@/modules/admin/shared/admin.pagination.js";
import type { Result } from "@/shared/result.js";

export type AdminBossesError =
  | { type: "EVENT_NOT_FOUND"; eventId: string }
  | { type: "BOSS_NOT_FOUND"; id: string }
  | { type: "BOSS_HAS_ENCOUNTERS"; encounterCount: number };

export const createAdminBossesService = ({
  repo,
}: {
  repo: AdminBossesRepository;
}) => {
  const listBosses = async (
    query: PaginationQuery & {
      eventId?: string | undefined;
      search?: string | undefined;
    },
  ): Promise<Result<Paginated<AdminBossDto>, never>> => {
    const { skip, take } = toSkipTake(query);
    const { items, total } = await repo.list({
      eventId: query.eventId,
      search: query.search,
      skip,
      take,
    });
    return { ok: true, data: buildPaginated(items, total, query) };
  };

  const createBoss = async (input: {
    eventId: string;
    name: string;
    minimumScore: number;
    minimumArtifactCount: number;
    rewardPoints: number;
  }): Promise<Result<AdminBossDto, AdminBossesError>> => {
    const exists = await repo.eventExists(input.eventId);
    if (!exists) {
      return {
        ok: false,
        error: { type: "EVENT_NOT_FOUND", eventId: input.eventId },
      };
    }
    const created = await repo.create(input);
    return { ok: true, data: created };
  };

  const updateBoss = async (
    id: string,
    patch: {
      name?: string | undefined;
      minimumScore?: number | undefined;
      minimumArtifactCount?: number | undefined;
      rewardPoints?: number | undefined;
    },
  ): Promise<Result<AdminBossDto, AdminBossesError>> => {
    const existing = await repo.findById(id);
    if (!existing) {
      return { ok: false, error: { type: "BOSS_NOT_FOUND", id } };
    }
    const updated = await repo.update(id, {
      ...(patch.name !== undefined ? { name: patch.name } : {}),
      ...(patch.minimumScore !== undefined
        ? { minimumScore: patch.minimumScore }
        : {}),
      ...(patch.minimumArtifactCount !== undefined
        ? { minimumArtifactCount: patch.minimumArtifactCount }
        : {}),
      ...(patch.rewardPoints !== undefined
        ? { rewardPoints: patch.rewardPoints }
        : {}),
    });
    return { ok: true, data: updated };
  };

  const deleteBoss = async (
    id: string,
  ): Promise<Result<{ deleted: true }, AdminBossesError>> => {
    const existing = await repo.findById(id);
    if (!existing) {
      return { ok: false, error: { type: "BOSS_NOT_FOUND", id } };
    }
    if (existing.encounterCount > 0) {
      return {
        ok: false,
        error: {
          type: "BOSS_HAS_ENCOUNTERS",
          encounterCount: existing.encounterCount,
        },
      };
    }
    await repo.remove(id);
    return { ok: true, data: { deleted: true } };
  };

  return { listBosses, createBoss, updateBoss, deleteBoss };
};

export type AdminBossesService = ReturnType<typeof createAdminBossesService>;
