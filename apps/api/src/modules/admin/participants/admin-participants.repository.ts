import type { AdminParticipantDto } from "@fresher/contracts";
import type { Prisma } from "@/generated/prisma/client.js";
import type { DbClient } from "@/db/prisma";

export type { AdminParticipantDto } from "@fresher/contracts";

const participantSelect = {
  id: true,
  eventId: true,
  displayName: true,
  admissionId: true,
  characterPreset: true,
  scoreTotal: true,
  joinedAt: true,
  updatedAt: true,
  sessions: {
    orderBy: { expiresAt: "asc" },
    take: 1,
    select: {
      id: true,
      lastSeenAt: true,
      expiresAt: true,
    },
  },
} as const;

type ParticipantRow = {
  id: string;
  eventId: string;
  displayName: string;
  admissionId: string | null;
  characterPreset: string;
  scoreTotal: number;
  joinedAt: Date;
  updatedAt: Date;
  sessions: Array<{
    id: string;
    lastSeenAt: Date;
    expiresAt: Date;
  }>;
};

const mapParticipantToDto = (
  row: ParticipantRow,
  now: Date,
): AdminParticipantDto => {
  const lastSession = row.sessions[0];
  const isActive = lastSession ? lastSession.expiresAt > now : false;

  return {
    id: row.id,
    eventId: row.eventId,
    displayName: row.displayName,
    admissionId: row.admissionId,
    characterPreset: row.characterPreset,
    scoreTotal: row.scoreTotal,
    joinedAt: row.joinedAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    session:
      lastSession && isActive
        ? {
            id: lastSession.id,
            lastSeenAt: lastSession.lastSeenAt.toISOString(),
            expiresAt: lastSession.expiresAt.toISOString(),
            isActive,
          }
        : null,
  };
};

export const createAdminParticipantsRepository = ({ db }: { db: DbClient }) => {
  const list = async (filters: {
    eventId?: string | undefined;
    search?: string | undefined;
    skip: number;
    take: number;
    now: Date;
  }): Promise<{ items: AdminParticipantDto[]; total: number }> => {
    const where: Prisma.EventParticipantWhereInput = {
      ...(filters.eventId !== undefined ? { eventId: filters.eventId } : {}),
      ...(filters.search !== undefined
        ? {
            OR: [
              {
                displayName: { contains: filters.search, mode: "insensitive" },
              },
              {
                admissionId: { contains: filters.search, mode: "insensitive" },
              },
            ],
          }
        : {}),
    };

    const [participants, total] = await Promise.all([
      db.eventParticipant.findMany({
        where,
        select: participantSelect,
        orderBy: [{ scoreTotal: "desc" }, { joinedAt: "asc" }, { id: "asc" }],
        skip: filters.skip,
        take: filters.take,
      }),
      db.eventParticipant.count({ where }),
    ]);

    return {
      items: participants.map((participant) =>
        mapParticipantToDto(participant, filters.now),
      ),
      total,
    };
  };

  return { list };
};

export type AdminParticipantsRepository = ReturnType<
  typeof createAdminParticipantsRepository
>;
