import type { Prisma } from "../../../generated/prisma/client.js";
import type { DbClient } from "../../../db/prisma.js";

export type LeaderboardRepositoryDeps = {
  db: DbClient;
};

export type ActiveParticipantRow = {
  id: string;
  displayName: string;
  characterPreset: string;
  scoreTotal: number;
};

const activeParticipantSelect = {
  id: true,
  displayName: true,
  characterPreset: true,
  scoreTotal: true,
} as const;

const toActiveParticipantRow = (
  row: ActiveParticipantRow,
): ActiveParticipantRow => ({
  id: row.id,
  displayName: row.displayName,
  characterPreset: row.characterPreset,
  scoreTotal: row.scoreTotal,
});

export const createLeaderboardRepository = ({
  db,
}: LeaderboardRepositoryDeps) => {
  const eventExists = async (eventId: string): Promise<boolean> => {
    const count = await db.event.count({
      where: { id: eventId },
    });
    return count > 0;
  };

  const findActiveLeaderboard = async (
    eventId: string,
    now: Date,
    limit: number,
  ): Promise<{ totalActive: number; rows: ActiveParticipantRow[] }> => {
    const activeWhere: Prisma.EventParticipantWhereInput = {
      eventId,
      sessions: {
        some: {


        },
      },
    };

    const [totalActive, rows] = await Promise.all([
      db.eventParticipant.count({ where: activeWhere }),
      db.eventParticipant.findMany({
        where: activeWhere,
        orderBy: [{ scoreTotal: "desc" }, { joinedAt: "asc" }],
        take: limit,
        select: activeParticipantSelect,
      }),
    ]);

    return { totalActive, rows: rows.map(toActiveParticipantRow) };
  };

  return {
    eventExists,
    findActiveLeaderboard,
  };
};

export type LeaderboardRepository = ReturnType<
  typeof createLeaderboardRepository
>;
