import type { Prisma } from "@/generated/prisma/client.js";
import type { EventStatus } from "@fresher/contracts";
import type { DbClient } from "@/db/prisma";
import { isUniqueConstraintError } from "@/shared/prisma-errors";
import { runInTransaction } from "@/shared/transaction";

export type SessionRepositoryDeps = {
  db: DbClient;
};

export type EventRecord = {
  id: string;
  status: EventStatus;
};

export type ParticipantRecord = {
  id: string;
  eventId: string;
  displayName: string;
  admissionId: string | null;
  characterPreset: string;
  scoreTotal: number;
};

export type ParticipantCredentialRecord = {
  recoveryTokenHash: string;
};

export type ParticipantWithActiveCredentialRecord = ParticipantRecord & {
  credentials: ParticipantCredentialRecord[];
};

export type GameSessionRecord = {
  id: string;
  eventParticipantId: string;
  lastSeenAt: Date;
  expiresAt: Date;
};

export type CreateParticipantInput = {
  eventId: string;
  displayName: string;
  admissionId?: string | undefined;
  characterPreset: string;
  recoveryTokenHash: string;
  now: Date;
  expiresAt: Date;
};

export type CreateParticipantResult =
  | {
      ok: true;
      participant: ParticipantRecord;
      session: GameSessionRecord;
      activeSessionCount: number;
      participantCount: number;
    }
  | { ok: false; conflict: "DISPLAY_NAME" | "ADMISSION_ID" };

export type ResumeSessionRepoResult = {
  session: GameSessionRecord;
  eventId: string;
  displayName: string;
  activeSessionCount: number;
  participantCount: number;
};

export type DeleteSessionRepoResult = {
  sessionId: string;
  eventId: string;
  eventParticipantId: string;
  displayName: string;
  activeSessionCount: number;
};

export type DeleteExpiredSessionsRepoResult = DeleteSessionRepoResult;

const eventSelect = {
  id: true,
  status: true,
} as const;

const participantSelect = {
  id: true,
  eventId: true,
  displayName: true,
  admissionId: true,
  characterPreset: true,
  scoreTotal: true,
} as const;

const sessionSelect = {
  id: true,
  eventParticipantId: true,
  lastSeenAt: true,
  expiresAt: true,
} as const;

const sessionWithParticipantSelect = {
  id: true,
  eventParticipantId: true,
  participant: { select: { eventId: true, displayName: true } },
} as const;

type SessionWithParticipantRow = {
  id: string;
  eventParticipantId: string;
  participant: { eventId: string; displayName: string };
};

const toEventRecord = (row: { id: string; status: EventStatus }): EventRecord => ({
  id: row.id,
  status: row.status,
});

const toParticipantRecord = (
  row: ParticipantRecord,
): ParticipantRecord => ({
  id: row.id,
  eventId: row.eventId,
  displayName: row.displayName,
  admissionId: row.admissionId,
  characterPreset: row.characterPreset,
  scoreTotal: row.scoreTotal,
});

const toSessionRecord = (row: GameSessionRecord): GameSessionRecord => ({
  id: row.id,
  eventParticipantId: row.eventParticipantId,
  lastSeenAt: row.lastSeenAt,
  expiresAt: row.expiresAt,
});

const toSessionWithParticipantRecord = (row: SessionWithParticipantRow) => ({
  sessionId: row.id,
  eventId: row.participant.eventId,
  eventParticipantId: row.eventParticipantId,
  displayName: row.participant.displayName,
});

const detectConflictField = (
  error: Prisma.PrismaClientKnownRequestError,
): "DISPLAY_NAME" | "ADMISSION_ID" => {
  const target = JSON.stringify(error.meta?.target ?? "").toLowerCase();
  if (target.includes("admission")) {
    return "ADMISSION_ID";
  }
  return "DISPLAY_NAME";
};

export const createSessionRepository = ({ db }: SessionRepositoryDeps) => {
  const findEventById = async (
    eventId: string,
  ): Promise<EventRecord | null> => {
    const row = await db.event.findUnique({
      where: { id: eventId },
      select: eventSelect,
    });
    return row ? toEventRecord(row) : null;
  };

  const findParticipantWithActiveCredential = async (
    participantId: string,
  ): Promise<ParticipantWithActiveCredentialRecord | null> => {
    const row = await db.eventParticipant.findUnique({
      where: { id: participantId },
      select: {
        ...participantSelect,
        credentials: {
          where: { revokedAt: null },
          take: 1,
          select: { recoveryTokenHash: true },
        },
      },
    });
    if (!row) return null;

    return {
      ...toParticipantRecord(row),
      credentials: row.credentials.map((credential) => ({
        recoveryTokenHash: credential.recoveryTokenHash,
      })),
    };
  };

  const createParticipantWithSession = async (
    input: CreateParticipantInput,
  ): Promise<CreateParticipantResult> => {
    try {
      return await runInTransaction(db, async (tx) => {
        const participant = await tx.eventParticipant.create({
          data: {
            eventId: input.eventId,
            displayName: input.displayName,
            admissionId: input.admissionId ?? null,
            characterPreset: input.characterPreset,
            credentials: {
              create: {
                recoveryTokenHash: input.recoveryTokenHash,
              },
            },
            sessions: {
              create: {
                lastSeenAt: input.now,
                expiresAt: input.expiresAt,
              },
            },
          },
          select: {
            ...participantSelect,
            sessions: {
              orderBy: { createdAt: "desc" },
              take: 1,
              select: sessionSelect,
            },
          },
        });

        const [sessionRow] = participant.sessions;
        if (!sessionRow) {
          throw new Error(
            "Invariant violated: initial game session was not created.",
          );
        }

        const [activeSessionCount, participantCount] = await Promise.all([
          tx.gameSession.count({
            where: {
              expiresAt: { gt: input.now },
              participant: { eventId: input.eventId },
            },
          }),

          tx.eventParticipant.count({
            where: { eventId: input.eventId },
          }),
        ]);

        return {
          ok: true,
          participant: toParticipantRecord(participant),
          session: toSessionRecord(sessionRow),
          activeSessionCount,
          participantCount,
        };
      });
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        return { ok: false, conflict: detectConflictField(error) };
      }
      throw error;
    }
  };

  const resumeSession = async (
    participantId: string,
    now: Date,
    expiresAt: Date,
  ): Promise<ResumeSessionRepoResult> => {
    return runInTransaction(db, async (tx) => {
      await tx.gameSession.deleteMany({
        where: { eventParticipantId: participantId },
      });

      const sessionRow = await tx.gameSession.create({
        data: {
          eventParticipantId: participantId,
          lastSeenAt: now,
          expiresAt,
        },
        select: {
          ...sessionSelect,
          participant: {
            select: {
              eventId: true,
              displayName: true,
            },
          },
        },
      });

      const { eventId, displayName } = sessionRow.participant;

      const [activeSessionCount, participantCount] = await Promise.all([
        tx.gameSession.count({
          where: {
            expiresAt: { gt: now },
            participant: { eventId },
          },
        }),
        tx.eventParticipant.count({
          where: { eventId },
        }),
      ]);

      return {
        session: toSessionRecord(sessionRow),
        eventId,
        displayName,
        activeSessionCount,
        participantCount,
      };
    });
  };

  const findSessionById = async (
    sessionId: string,
  ): Promise<GameSessionRecord | null> => {
    const row = await db.gameSession.findUnique({
      where: { id: sessionId },
      select: sessionSelect,
    });
    return row ? toSessionRecord(row) : null;
  };

  const renewSession = async (
    sessionId: string,
    now: Date,
    expiresAt: Date,
  ): Promise<GameSessionRecord> => {
    const row = await db.gameSession.update({
      where: { id: sessionId },
      data: {
        lastSeenAt: now,
        expiresAt,
      },
      select: sessionSelect,
    });
    return toSessionRecord(row);
  };

  const deleteSession = async (
    sessionId: string,
    now: Date,
  ): Promise<DeleteSessionRepoResult | null> => {
    return runInTransaction(db, async (tx) => {
      const existing = await tx.gameSession.findUnique({
        where: { id: sessionId },
        select: sessionWithParticipantSelect,
      });

      if (!existing) {
        return null;
      }

      await tx.gameSession.deleteMany({
        where: { id: sessionId },
      });

      const activeSessionCount = await tx.gameSession.count({
        where: {
          expiresAt: { gt: now },
          participant: { eventId: existing.participant.eventId },
        },
      });

      return {
        ...toSessionWithParticipantRecord(existing),
        activeSessionCount,
      };
    });
  };

  const deleteExpiredSessions = async (
    now: Date,
  ): Promise<DeleteExpiredSessionsRepoResult[]> => {
    return runInTransaction(db, async (tx) => {
      const expiredRows = await tx.gameSession.findMany({
        where: { expiresAt: { lt: now } },
        select: sessionWithParticipantSelect,
      });

      if (expiredRows.length === 0) {
        return [];
      }

      const expired = expiredRows.map(toSessionWithParticipantRecord);



      const deleted: typeof expired = [];
      for (const session of expired) {
        const result = await tx.gameSession.deleteMany({
          where: { id: session.sessionId, expiresAt: { lt: now } },
        });

        if (result.count > 0) {
          deleted.push(session);
        }
      }

      if (deleted.length === 0) {
        return [];
      }

      const eventIds = [...new Set(deleted.map((session) => session.eventId))];
      const activeSessionCountByEvent = new Map<string, number>();

      for (const eventId of eventIds) {
        const activeSessionCount = await tx.gameSession.count({
          where: { expiresAt: { gt: now }, participant: { eventId } },
        });
        activeSessionCountByEvent.set(eventId, activeSessionCount);
      }

      return deleted.map((session) => ({
        ...session,
        activeSessionCount: activeSessionCountByEvent.get(session.eventId) ?? 0,
      }));
    });
  };

  return {
    findEventById,
    findParticipantWithActiveCredential,
    createParticipantWithSession,
    resumeSession,
    findSessionById,
    renewSession,
    deleteSession,
    deleteExpiredSessions,
  };
};

export type SessionRepository = ReturnType<typeof createSessionRepository>;
