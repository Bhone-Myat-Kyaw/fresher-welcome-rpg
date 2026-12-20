import { err, ok, type Result } from "@/shared/result.js";
import {
  buildPaginated,
  toSkipTake,
  type Paginated,
  type PaginationQuery,
} from "../shared/admin.pagination.js";
import type {
  AdminEventPrizeDto,
  AdminEventPrizesRepository,
} from "./admin-event-prizes.repository.js";

export type AdminEventPrizesError =
  | { readonly type: "EVENT_NOT_FOUND"; readonly eventId: string }
  | { readonly type: "EVENT_PRIZE_NOT_FOUND"; readonly id: string }
  | {
      readonly type: "EVENT_PRIZE_RANK_CONFLICT";
      readonly existingPrizeId: string;
    }
  | { readonly type: "EVENT_PRIZE_HAS_AWARDS"; readonly awardCount: number };

export type AdminEventPrizesServiceDeps = {
  repo: AdminEventPrizesRepository;
};

export const createAdminEventPrizesService = ({
  repo,
}: AdminEventPrizesServiceDeps) => {
  const listPrizes = async (
    query: PaginationQuery & { eventId?: string | undefined },
  ): Promise<Result<Paginated<AdminEventPrizeDto>, never>> => {
    const { skip, take } = toSkipTake(query);
    const { items, total } = await repo.list({
      eventId: query.eventId,
      skip,
      take,
    });
    return ok(buildPaginated(items, total, query));
  };

  const createPrize = async (input: {
    eventId: string;
    rank: number;
    prizeName: string;
  }): Promise<Result<AdminEventPrizeDto, AdminEventPrizesError>> => {
    const exists = await repo.eventExists(input.eventId);
    if (!exists) {
      return err({ type: "EVENT_NOT_FOUND", eventId: input.eventId });
    }

    const conflict = await repo.findByEventAndRank(input.eventId, input.rank);
    if (conflict) {
      return err({
        type: "EVENT_PRIZE_RANK_CONFLICT",
        existingPrizeId: conflict.id,
      });
    }

    const created = await repo.create(input);
    return ok(created);
  };

  const updatePrize = async (
    id: string,
    patch: { rank?: number | undefined; prizeName?: string | undefined },
  ): Promise<Result<AdminEventPrizeDto, AdminEventPrizesError>> => {
    const existing = await repo.findById(id);
    if (!existing) {
      return err({ type: "EVENT_PRIZE_NOT_FOUND", id });
    }

    if (patch.rank !== undefined && patch.rank !== existing.rank) {
      const conflict = await repo.findByEventAndRank(
        existing.eventId,
        patch.rank,
      );
      if (conflict && conflict.id !== id) {
        return err({
          type: "EVENT_PRIZE_RANK_CONFLICT",
          existingPrizeId: conflict.id,
        });
      }
    }

    const updated = await repo.update(id, {
      ...(patch.rank !== undefined ? { rank: patch.rank } : {}),
      ...(patch.prizeName !== undefined ? { prizeName: patch.prizeName } : {}),
    });

    return ok(updated);
  };

  const deletePrize = async (
    id: string,
  ): Promise<Result<{ deleted: true }, AdminEventPrizesError>> => {
    const existing = await repo.findById(id);
    if (!existing) {
      return err({ type: "EVENT_PRIZE_NOT_FOUND", id });
    }

    if (existing.awardCount > 0) {
      return err({
        type: "EVENT_PRIZE_HAS_AWARDS",
        awardCount: existing.awardCount,
      });
    }

    await repo.remove(id);
    return ok({ deleted: true });
  };

  return {
    listPrizes,
    createPrize,
    updatePrize,
    deletePrize,
  };
};

export type AdminEventPrizesService = ReturnType<
  typeof createAdminEventPrizesService
>;
