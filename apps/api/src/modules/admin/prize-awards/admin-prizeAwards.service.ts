import type { PrizeAwardStatus } from "@fresher/contracts";
import { err, ok, type Result } from "@/shared/result.js";
import {
  buildPaginated,
  toSkipTake,
  type Paginated,
  type PaginationQuery,
} from "../shared/admin.pagination.js";
import type {
  AdminPrizeAwardDto,
  AdminPrizeAwardsRepository,
} from "./admin-prizeAwards.repository.js";

export type AdminPrizeAwardsError =
  | { readonly type: "PRIZE_AWARD_NOT_FOUND"; readonly id: string }
  | {
      readonly type: "PRIZE_AWARD_INVALID_TRANSITION";
      readonly from: PrizeAwardStatus;
      readonly to: "VERIFIED" | "CLAIMED" | "FORFEITED";
    };

const ALLOWED_TRANSITION: Record<
  PrizeAwardStatus,
  Array<"VERIFIED" | "CLAIMED" | "FORFEITED">
> = {
  PENDING: ["VERIFIED", "FORFEITED"],
  VERIFIED: ["CLAIMED", "FORFEITED"],
  CLAIMED: [],
  FORFEITED: [],
};

export type AdminPrizeAwardsServiceDeps = {
  repo: AdminPrizeAwardsRepository;
  now?: () => Date;
};

export const createAdminPrizeAwardsService = ({
  repo,
  now = () => new Date(),
}: AdminPrizeAwardsServiceDeps) => {
  const listAwards = async (
    query: PaginationQuery & {
      eventId: string | undefined;
      status?: PrizeAwardStatus | undefined;
    },
  ): Promise<Result<Paginated<AdminPrizeAwardDto>, never>> => {
    const { skip, take } = toSkipTake(query);
    const { items, total } = await repo.list({
      eventId: query.eventId,
      status: query.status,
      skip,
      take,
    });

    return ok(buildPaginated(items, total, query));
  };

  const updateAward = async (
    id: string,
    input: {
      status: "VERIFIED" | "CLAIMED" | "FORFEITED";
      winnerRealName?: string | undefined;
    },
  ): Promise<Result<AdminPrizeAwardDto, AdminPrizeAwardsError>> => {
    const existing = await repo.findById(id);
    if (!existing) return err({ type: "PRIZE_AWARD_NOT_FOUND", id });

    if (!ALLOWED_TRANSITION[existing.status].includes(input.status)) {
      return err({
        type: "PRIZE_AWARD_INVALID_TRANSITION",
        from: existing.status,
        to: input.status,
      });
    }

    const currentTime = now();
    const updated = await repo.update(id, {
      status: input.status,
      ...(input.winnerRealName !== undefined
        ? { winnerRealName: input.winnerRealName }
        : {}),
      ...(input.status === "VERIFIED" ? { verifiedAt: currentTime } : {}),
      ...(input.status === "CLAIMED" ? { claimedAt: currentTime } : {}),
    });

    return ok(updated);
  };

  return { listAwards, updateAward };
};

export type AdminPrizeAwardsService = ReturnType<
  typeof createAdminPrizeAwardsService
>;
