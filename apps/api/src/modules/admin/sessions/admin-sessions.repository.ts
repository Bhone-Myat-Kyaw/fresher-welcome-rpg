import type { AdminSessionDto } from "@fresher/contracts";
import type { DbClient } from "@/db/prisma";
import type { Prisma } from "@/generated/prisma/client.js";
import { runInTransaction } from "@/shared/transaction.js";

export type { AdminSessionDto } from "@fresher/contracts";

const sessionSelect = {
  id: true,
  eventParticipantId: true,
  lastSeenAt: true,
  expiresAt: true,
  createdAt: true,
  participant: {
    select: {
      eventId: true,
      displayName: true,
    },
  },
} as const;

type SessionRow = {
  id: string;
  eventParticipantId: string;
  lastSeenAt: Date;
  expiresAt: Date;
  createdAt: Date;
  participant: {
    eventId: string;
    displayName: string;
  };
};

const sessionLookupSelect = {
  id: true,
  eventParticipantId: true,
  participant: {
    select: {
      eventId: true,
      displayName: true,
    },
  },
} as const;

type SessionLookupRow = {
  id: string;
  eventParticipantId: string;
  participant: {
    eventId: string;
    displayName: string;
  };
};

const mapSessionToDto = (row: SessionRow, now: Date): AdminSessionDto => ({
  id: row.id,
  eventParticipantId: row.eventParticipantId,
  participantDisplayName: row.participant.displayName,
  lastSeenAt: row.lastSeenAt.toISOString(),
  expiresAt: row.expiresAt.toISOString(),
  createdAt: row.createdAt.toISOString(),
  isActive: row.expiresAt > now,
});

const mapSessionLookup = (row: SessionLookupRow) => ({
  id: row.id,
  eventId: row.participant.eventId,
  eventParticipantId: row.eventParticipantId,
  displayName: row.participant.displayName,
});

export const createAdminSessionsRepository = ({ db }: { db: DbClient }) => {
  const list = async (filters: {
    eventId?: string | undefined;
    active?: boolean | undefined;
    skip: number;
    take: number;
    now: Date;
  }): Promise<{ items: AdminSessionDto[]; total: number }> => {
    const where: Prisma.GameSessionWhereInput = {
      ...(filters.eventId !== undefined
        ? { participant: { eventId: filters.eventId } }
        : {}),
      ...(filters.active === true ? { expiresAt: { gt: filters.now } } : {}),
      ...(filters.active === false ? { expiresAt: { lte: filters.now } } : {}),
    };

    const [rows, total] = await Promise.all([
      db.gameSession.findMany({
        where,
        select: sessionSelect,
        orderBy: [{ createdAt: "desc" }, { id: "asc" }],
        skip: filters.skip,
        take: filters.take,
      }),
      db.gameSession.count({ where }),
    ]);

    return {
      items: rows.map((row) => mapSessionToDto(row, filters.now)),
      total,
    };
  };

  const findById = async (
    id: string,
  ): Promise<{
    id: string;
    eventId: string;
    eventParticipantId: string;
    displayName: string;
  } | null> => {
    const row = await db.gameSession.findUnique({
      where: { id },
      select: sessionLookupSelect,
    });
    return row ? mapSessionLookup(row) : null;
  };

  const forceEnd = async (
    id: string,
    eventId: string,
    now: Date,
  ): Promise<{ activeSessionCount: number }> => {
    return runInTransaction(db, async (tx) => {
      await tx.gameSession.delete({ where: { id } });
      const activeSessionCount = await tx.gameSession.count({
        where: { expiresAt: { gt: now }, participant: { eventId } },
      });

      return { activeSessionCount };
    });
  };

  return { list, findById, forceEnd };
};

export type AdminSessionsRepository = ReturnType<
  typeof createAdminSessionsRepository
>;
