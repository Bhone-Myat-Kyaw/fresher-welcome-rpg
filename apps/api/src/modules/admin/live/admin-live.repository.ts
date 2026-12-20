import type { AdminEventStatsSnapshot } from "./admin-live.bus.js";
import type { DbClient } from "@/db/prisma.js";

export const createAdminLiveRepository = ({ db }: { db: DbClient }) => {
  const getInitialEventStats = async (
    eventId: string,
    now: Date,
  ): Promise<AdminEventStatsSnapshot | null> => {
    const event = await db.event.findUnique({
      where: { id: eventId },
      select: { id: true },
    });

    if (!event) return null;

    const [
      participantCount,
      activeSessionCount,
      artifactTotal,
      artifactClaimed,
    ] = await Promise.all([
      db.eventParticipant.count({ where: { eventId } }),
      db.gameSession.count({
        where: { participant: { eventId }, expiresAt: { gt: now } },
      }),
      db.itemSpawn.count({
        where: { itemDefinition: { itemType: "ARTIFACT" }, isActive: true },
      }),
      db.artifactClaim.count({ where: { eventId } }),
    ]);

    return {
      participantCount,
      activeSessionCount,
      artifactTotal,
      artifactClaimed,
    };
  };

  return { getInitialEventStats };
};

export type AdminLiveRepository = ReturnType<typeof createAdminLiveRepository>;
