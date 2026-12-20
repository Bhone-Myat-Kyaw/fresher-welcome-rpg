import type {
  AdminEventDto,
  AdminEventStatsDto,
  EventStatus,
} from "@fresher/contracts";
import type { Prisma } from "@/generated/prisma/client.js";
import type { DbClient } from "@/db/prisma";
import { runInTransaction } from "@/shared/transaction.js";

export type { AdminEventDto, AdminEventStatsDto } from "@fresher/contracts";

type AdminEventRow = {
  id: string;
  name: string;
  startsAt: Date;
  endsAt: Date;
  status: EventStatus;
  createdAt: Date;
};

const eventSelect = {
  id: true,
  name: true,
  startsAt: true,
  endsAt: true,
  status: true,
  createdAt: true,
} as const;

const createEmptyStats = (): AdminEventStatsDto => ({
  participantCount: 0,
  activeSessionCount: 0,
  artifactTotal: 0,
  artifactClaimed: 0,
});

type AdminEventsRepoDeps = { db: DbClient };
export const createAdminEventsRepository = ({ db }: AdminEventsRepoDeps) => {
  const getStatsForEventId = async (
    client: DbClient,
    eventIds: string[],
    now: Date,
  ): Promise<Map<string, AdminEventStatsDto>> => {
    const statsMap = new Map<string, AdminEventStatsDto>();
    for (const id of eventIds) {
      statsMap.set(id, createEmptyStats());
    }

    if (eventIds.length === 0) return statsMap;

    const [participants, activeSessions, artifacts, claims] = await Promise.all(
      [
        client.eventParticipant.groupBy({
          by: ["eventId"],
          where: { eventId: { in: eventIds } },
          _count: { _all: true },
        }),

        client.gameSession.findMany({
          where: {
            expiresAt: { gt: now },
            participant: { eventId: { in: eventIds } },
          },
          select: { participant: { select: { eventId: true } } },
        }),

        client.itemSpawn.groupBy({
          by: ["eventId"],
          where: {
            eventId: { in: eventIds },
            isActive: true,
            itemDefinition: { itemType: "ARTIFACT" },
          },
          _count: { _all: true },
        }),

        client.artifactClaim.groupBy({
          by: ["eventId"],
          where: {
            eventId: { in: eventIds },
          },
          _count: { _all: true },
        }),
      ],
    );

    for (const row of participants) {
      const entry = statsMap.get(row.eventId);
      if (entry) entry.participantCount = row._count._all;
    }

    for (const row of activeSessions) {
      const entry = statsMap.get(row.participant.eventId);
      if (entry) entry.activeSessionCount += 1;
    }

    for (const row of artifacts) {
      const entry = statsMap.get(row.eventId);
      if (entry) entry.artifactTotal += row._count._all;
    }

    for (const row of claims) {
      const entry = statsMap.get(row.eventId);
      if (entry) entry.artifactClaimed = row._count._all;
    }

    return statsMap;
  };

  const toDto = (
    row: AdminEventRow,
    stats: AdminEventStatsDto,
  ): AdminEventDto => ({
    id: row.id,
    name: row.name,
    startsAt: row.startsAt.toISOString(),
    endsAt: row.endsAt.toISOString(),
    status: row.status,
    createdAt: row.createdAt.toISOString(),
    stats,
  });

  const list = async (filters: {
    status?: EventStatus | undefined;
    skip: number;
    take: number;
    now: Date;
  }): Promise<{ items: AdminEventDto[]; total: number }> => {
    const where: Prisma.EventWhereInput =
      filters.status !== undefined ? { status: filters.status } : {};

    const [rows, total] = await Promise.all([
      db.event.findMany({
        where: where,
        select: eventSelect,
        orderBy: [{ createdAt: "desc" }, { id: "asc" }],
        skip: filters.skip,
        take: filters.take,
      }),

      db.event.count({ where }),
    ]);

    const statsMap = await getStatsForEventId(
      db,
      rows.map((row) => row.id),
      filters.now,
    );

    const items = rows.map((row) =>
      toDto(row, statsMap.get(row.id) ?? createEmptyStats()),
    );

    return { items, total };
  };

  const findById = async (
    id: string,
    now: Date,
  ): Promise<AdminEventDto | null> => {
    const event = await db.event.findUnique({
      where: { id },
      select: eventSelect,
    });
    if (!event) return null;

    const statsMap = await getStatsForEventId(db, [id], now);
    return toDto(event, statsMap.get(id) ?? createEmptyStats());
  };

  const create = async (
    data: { name: string; startsAt: Date; endsAt: Date },
    _now: Date,
  ): Promise<AdminEventDto> => {
    const created = await db.event.create({
      data: {
        name: data.name,
        startsAt: data.startsAt,
        endsAt: data.endsAt,
        status: "DRAFT",
      },
      select: eventSelect,
    });

    return toDto(created, createEmptyStats());
  };

  const update = async (
    id: string,
    data: { name?: string; startsAt?: Date; endsAt?: Date },
    now: Date,
  ): Promise<AdminEventDto> => {
    const updated = await db.event.update({
      where: { id },
      data: {
        ...(data.name !== undefined && { name: data.name }),
        ...(data.startsAt !== undefined && { startsAt: data.startsAt }),
        ...(data.endsAt !== undefined && { endsAt: data.endsAt }),
      },
      select: eventSelect,
    });

    const statsMap = await getStatsForEventId(db, [id], now);
    return toDto(updated, statsMap.get(id) ?? createEmptyStats());
  };

  const captureLeaderboardSnapshotInTx = async (
    tx: DbClient,
    eventId: string,
    capturedAt: Date,
  ): Promise<{ snapshotCount: number; awardCount: number }> => {
    await tx.eventPrizeAward.deleteMany({ where: { eventId } });

    const participants = await tx.eventParticipant.findMany({
      where: { eventId },
      orderBy: [{ scoreTotal: "desc" }, { joinedAt: "asc" }, { id: "asc" }],
      select: {
        id: true,
        displayName: true,
        scoreTotal: true,
      },
    });

    await tx.eventLeaderboardSnapshot.deleteMany({ where: { eventId } });

    if (participants.length === 0) {
      return { snapshotCount: 0, awardCount: 0 };
    }

    await tx.eventLeaderboardSnapshot.createMany({
      data: participants.map((participant, index) => ({
        eventId,
        eventParticipantId: participant.id,
        finalRank: index + 1,
        displayName: participant.displayName,
        finalScore: participant.scoreTotal,

        capturedAt,
      })),
    });

    const [snapshots, prizes] = await Promise.all([
      tx.eventLeaderboardSnapshot.findMany({
        where: { eventId },
        select: { id: true, finalRank: true },
      }),
      tx.eventPrize.findMany({
        where: { eventId },
        select: { id: true, rank: true, prizeName: true },
      }),
    ]);

    const snapshotByRank = new Map(snapshots.map((s) => [s.finalRank, s]));

    const awardsToCreate = prizes
      .map((prize) => {
        const snapshot = snapshotByRank.get(prize.rank);
        if (!snapshot) return null; 
        return {
          eventId,
          leaderboardSnapshotId: snapshot.id,
          eventPrizeId: prize.id,
          prizeName: prize.prizeName,
          status: "PENDING" as const,
        };
      })
      .filter((a): a is NonNullable<typeof a> => a !== null);

    if (awardsToCreate.length > 0) {
      await tx.eventPrizeAward.createMany({ data: awardsToCreate });
    }

    return {
      snapshotCount: participants.length,
      awardCount: awardsToCreate.length,
    };
  };

  const transitionStatus = async (
    id: string,
    nextStatus: "ACTIVE" | "ENDED" | "ARCHIVED",
    now: Date,
  ): Promise<AdminEventDto> => {
    return runInTransaction(db, async (tx) => {
      const updated = await tx.event.update({
        where: { id },
        data: {
          status: nextStatus,
        },
        select: eventSelect,
      });

      if (nextStatus === "ENDED") {
        await captureLeaderboardSnapshotInTx(tx, id, now);
      }

      const statsMap = await getStatsForEventId(tx, [id], now);
      return toDto(updated, statsMap.get(id) ?? createEmptyStats());
    });
  };

  const recaptureSnapshot = async (
    eventId: string,
    now: Date,
  ): Promise<{ snapshotCount: number; awardCount: number }> => {
    return runInTransaction(db, async (tx) =>
      captureLeaderboardSnapshotInTx(tx, eventId, now),
    );
  };

  return {
    list,
    findById,
    create,
    update,
    transitionStatus,
    recaptureSnapshot,
  };
};

export type AdminEventsRepository = ReturnType<
  typeof createAdminEventsRepository
>;
