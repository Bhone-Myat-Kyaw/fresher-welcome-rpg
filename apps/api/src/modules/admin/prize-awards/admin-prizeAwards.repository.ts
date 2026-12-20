import type { DbClient } from "@/db/prisma";
import type {
  AdminPrizeAwardDto,
  PrizeAwardStatus,
} from "@fresher/contracts";
import type { Prisma } from "@/generated/prisma/client.js";

export type { AdminPrizeAwardDto } from "@fresher/contracts";

const prizeAwardSelect = {
  id: true,
  eventId: true,
  eventPrizeId: true,
  winnerRealName: true,
  status: true,
  verifiedAt: true,
  claimedAt: true,
  eventPrize: {
    select: {
      prizeName: true,
    },
  },
  leaderboardSnapshot: {
    select: {
      finalRank: true,
      displayName: true,
      finalScore: true,
    },
  },
} as const;

type PrizeAwardRow = {
  id: string;
  eventId: string;
  eventPrizeId: string;
  winnerRealName: string | null;
  status: PrizeAwardStatus;
  verifiedAt: Date | null;
  claimedAt: Date | null;
  eventPrize: {
    prizeName: string;
  };
  leaderboardSnapshot: {
    finalRank: number;
    displayName: string;
    finalScore: number;
  };
};

const mapPrizeAwardToDto = (row: PrizeAwardRow): AdminPrizeAwardDto => ({
  id: row.id,
  eventId: row.eventId,
  eventPrizeId: row.eventPrizeId,
  prizeName: row.eventPrize.prizeName,
  rank: row.leaderboardSnapshot.finalRank,
  displayName: row.leaderboardSnapshot.displayName,
  finalScore: row.leaderboardSnapshot.finalScore,
  winnerRealName: row.winnerRealName,
  status: row.status,
  verifiedAt: row.verifiedAt ? row.verifiedAt.toISOString() : null,
  claimedAt: row.claimedAt ? row.claimedAt.toISOString() : null,
});

export const createAdminPrizeAwardsRepository = ({ db }: { db: DbClient }) => {
  const list = async (filters: {
    eventId?: string | undefined;
    status?: PrizeAwardStatus | undefined;
    skip: number;
    take: number;
  }): Promise<{ items: AdminPrizeAwardDto[]; total: number }> => {
    const where: Prisma.EventPrizeAwardWhereInput = {
      ...(filters.eventId !== undefined
        ? { eventPrize: { eventId: filters.eventId } }
        : {}),
      ...(filters.status !== undefined ? { status: filters.status } : {}),
    };


    const [awards, total] = await Promise.all([
      db.eventPrizeAward.findMany({
        where,
        select: prizeAwardSelect,
        orderBy: [{ leaderboardSnapshot: { finalRank: "asc" } }, { id: "asc" }],
        skip: filters.skip,
        take: filters.take,
      }),

      db.eventPrizeAward.count({ where }),
    ]);

    return { items: awards.map(mapPrizeAwardToDto), total };
  };

  const findById = async (id: string): Promise<AdminPrizeAwardDto | null> => {
    const award = await db.eventPrizeAward.findUnique({
      where: { id },
      select: prizeAwardSelect,
    });
    return award ? mapPrizeAwardToDto(award) : null;
  };

  const update = async (
    id: string,
    data: {
      status: PrizeAwardStatus;
      winnerRealName?: string;
      verifiedAt?: Date;
      claimedAt?: Date;
    },
  ): Promise<AdminPrizeAwardDto> => {
    const updated = await db.eventPrizeAward.update({
      where: { id },
      data: {
        status: data.status,
        ...(data.winnerRealName !== undefined
          ? { winnerRealName: data.winnerRealName }
          : {}),
        ...(data.verifiedAt !== undefined
          ? { verifiedAt: data.verifiedAt }
          : {}),
        ...(data.claimedAt !== undefined ? { claimedAt: data.claimedAt } : {}),
      },
      select: prizeAwardSelect,
    });

    return mapPrizeAwardToDto(updated);
  };

  return {
    list,
    findById,
    update,
  };
};

export type AdminPrizeAwardsRepository = ReturnType<
  typeof createAdminPrizeAwardsRepository
>;
