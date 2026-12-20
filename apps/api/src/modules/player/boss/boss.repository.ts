import type {
  BossAttemptResult,
  BossEncounterStatus,
  ConsumedItemDto,
} from "@fresher/contracts";
import type { DbClient } from "../../../db/prisma.js";
import { isUniqueConstraintError } from "../../../shared/prisma-errors.js";
import { runInTransaction } from "../../../shared/transaction.js";

export type BossRepositoryDeps = {
  db: DbClient;
};

export type BossSessionContext = {
  sessionId: string;
  expiresAt: Date;
  participantId: string;
  scoreTotal: number;
  eventId: string;
  eventStatus: string;
  participantDisplayName: string;
};

export type { ConsumedItemDto } from "@fresher/contracts";

export type BossRecord = {
  id: string;
  eventId: string;
  name: string;
  minimumScore: number;
  minimumArtifactCount: number;
  rewardPoints: number;
};

export type BossAttemptRecord = {
  id: string;
  bossEncounterId: string;
  attemptNumber: number;
  result: BossAttemptResult | null;
  startedAt: Date;
  finishedAt: Date | null;
};

export type BossEncounterRecord = {
  id: string;
  eventParticipantId: string;
  bossId: string;
  status: BossEncounterStatus;
  startedAt: Date;
  finishedAt: Date | null;
};

export type EncounterConsumedItemRecord = {
  itemDefinitionId: string;
  quantity: number;
  itemDefinition: { name: string };
};

export type ActiveEncounterRecord = BossEncounterRecord & {
  boss: { name: string; rewardPoints: number };
  attempts: Array<{ attemptNumber: number }>;
  consumedItems: EncounterConsumedItemRecord[];
};

export type EnterEncounterTxResult = {
  encounter: BossEncounterRecord;
  attempt: BossAttemptRecord;
  consumedItems: ConsumedItemDto[];
};

export type WinEncounterTxResult = {
  encounter: BossEncounterRecord;
  rewardGranted: boolean;
  rewardPointsAwarded: number;
  attemptScoreAwarded: number;
  pointsAwarded: number;
  scoreTotal: number;
};

export type EventBossRecord = {
  id: string;
  name: string;
  minimumScore: number;
  minimumArtifactCount: number;
  rewardPoints: number;
};

const bossSelect = {
  id: true,
  eventId: true,
  name: true,
  minimumScore: true,
  minimumArtifactCount: true,
  rewardPoints: true,
} as const;

const encounterScalarSelect = {
  id: true,
  eventParticipantId: true,
  bossId: true,
  status: true,
  startedAt: true,
  finishedAt: true,
} as const;

const encounterSelect = {
  ...encounterScalarSelect,
  boss: {
    select: { name: true, rewardPoints: true },
  },
  attempts: {
    orderBy: { attemptNumber: "desc" },
    take: 1,
    select: { attemptNumber: true },
  },
  consumedItems: {
    select: {
      itemDefinitionId: true,
      quantity: true,
      itemDefinition: { select: { name: true } },
    },
  },
} as const;

const attemptSelect = {
  id: true,
  bossEncounterId: true,
  attemptNumber: true,
  result: true,
  startedAt: true,
  finishedAt: true,
} as const;

const eventBossSelect = {
  id: true,
  name: true,
  minimumScore: true,
  minimumArtifactCount: true,
  rewardPoints: true,
} as const;

const toBossRecord = (row: BossRecord): BossRecord => ({
  id: row.id,
  eventId: row.eventId,
  name: row.name,
  minimumScore: row.minimumScore,
  minimumArtifactCount: row.minimumArtifactCount,
  rewardPoints: row.rewardPoints,
});

const toBossAttemptRecord = (row: BossAttemptRecord): BossAttemptRecord => ({
  id: row.id,
  bossEncounterId: row.bossEncounterId,
  attemptNumber: row.attemptNumber,
  result: row.result,
  startedAt: row.startedAt,
  finishedAt: row.finishedAt,
});

const toBossEncounterRecord = (row: BossEncounterRecord): BossEncounterRecord => ({
  id: row.id,
  eventParticipantId: row.eventParticipantId,
  bossId: row.bossId,
  status: row.status,
  startedAt: row.startedAt,
  finishedAt: row.finishedAt,
});

const toActiveEncounterRecord = (
  row: ActiveEncounterRecord,
): ActiveEncounterRecord => ({
  ...toBossEncounterRecord(row),
  boss: {
    name: row.boss.name,
    rewardPoints: row.boss.rewardPoints,
  },
  attempts: row.attempts.map((attempt) => ({
    attemptNumber: attempt.attemptNumber,
  })),
  consumedItems: row.consumedItems.map((item) => ({
    itemDefinitionId: item.itemDefinitionId,
    quantity: item.quantity,
    itemDefinition: { name: item.itemDefinition.name },
  })),
});

const toConsumedItemDto = (
  item: EncounterConsumedItemRecord,
): ConsumedItemDto => ({
  itemDefinitionId: item.itemDefinitionId,
  name: item.itemDefinition.name,
  quantity: item.quantity,
});

const toEventBossRecord = (row: EventBossRecord): EventBossRecord => ({
  id: row.id,
  name: row.name,
  minimumScore: row.minimumScore,
  minimumArtifactCount: row.minimumArtifactCount,
  rewardPoints: row.rewardPoints,
});

export const createBossRepository = ({ db }: BossRepositoryDeps) => {
  const findSessionContext = async (
    sessionId: string,
  ): Promise<BossSessionContext | null> => {
    const session = await db.gameSession.findUnique({
      where: { id: sessionId },
      select: {
        id: true,
        expiresAt: true,
        eventParticipantId: true,
        participant: {
          select: {
            displayName: true,
            scoreTotal: true,
            eventId: true,
            event: { select: { status: true } },
          },
        },
      },
    });

    if (!session) return null;

    return {
      sessionId: session.id,
      expiresAt: session.expiresAt,
      participantId: session.eventParticipantId,
      scoreTotal: session.participant.scoreTotal,
      eventId: session.participant.eventId,
      eventStatus: session.participant.event.status,
      participantDisplayName: session.participant.displayName,
    };
  };

  const findBossById = async (bossId: string): Promise<BossRecord | null> => {
    const row = await db.boss.findUnique({
      where: { id: bossId },
      select: bossSelect,
    });
    return row ? toBossRecord(row) : null;
  };

  const countParticipantArtifactsInEvent = async (
    eventId: string,
    participantId: string,
  ) => {
    return db.artifactClaim.count({
      where: {
        eventId,
        participant: { id: participantId },
      },
    });
  };

  const findInProgressEncounter = async (
    participantId: string,
    bossId: string,
  ): Promise<ActiveEncounterRecord | null> => {
    const row = await db.bossEncounter.findFirst({
      where: {
        eventParticipantId: participantId,
        bossId,
        status: "IN_PROGRESS",
      },
      select: encounterSelect,
    });
    return row ? toActiveEncounterRecord(row) : null;
  };

  const findEncounterById = async (
    encounterId: string,
  ): Promise<ActiveEncounterRecord | null> => {
    const row = await db.bossEncounter.findUnique({
      where: { id: encounterId },
      select: encounterSelect,
    });
    return row ? toActiveEncounterRecord(row) : null;
  };

  const enterEncounterAtomically = async (
    participantId: string,
    bossId: string,
    now: Date,
  ): Promise<EnterEncounterTxResult> => {
    return runInTransaction(db, async (tx) => {

      const inventoryRows = await tx.participantInventory.findMany({
        where: {
          eventParticipantId: participantId,
          quantity: { gt: 0 },
        },
        select: {
          itemDefinitionId: true,
          quantity: true,
          itemDefinition: { select: { name: true } },
        },
      });


      const encounterRow = await tx.bossEncounter.create({
        data: {
          eventParticipantId: participantId,
          bossId,
          status: "IN_PROGRESS",
          startedAt: now,
          attempts: {
            create: {
              attemptNumber: 1,
              startedAt: now,
            },
          },
          ...(inventoryRows.length > 0
            ? {
                consumedItems: {
                  create: inventoryRows.map((row) => ({
                    itemDefinitionId: row.itemDefinitionId,
                    quantity: row.quantity,
                  })),
                },
              }
            : {}),
        },
        select: {
          ...encounterScalarSelect,
          attempts: { select: attemptSelect },
        },
      });


      if (inventoryRows.length > 0) {
        await tx.participantInventory.deleteMany({
          where: { eventParticipantId: participantId },
        });
      }

      const [attemptRow] = encounterRow.attempts;
      if (!attemptRow) {
        throw new Error(
          "Invariant violated: initial boss attempt was not created.",
        );
      }

      return {
        encounter: toBossEncounterRecord(encounterRow),
        attempt: toBossAttemptRecord(attemptRow),
        consumedItems: inventoryRows.map(toConsumedItemDto),
      };
    });
  };

  const retryEncounterAtomically = async (
    encounterId: string,
    nextAttemptNumber: number,
    now: Date,
  ): Promise<BossAttemptRecord> => {
    return runInTransaction(db, async (tx) => {

      await tx.bossAttempt.updateMany({
        where: {
          bossEncounterId: encounterId,
          result: null,
        },
        data: {
          result: "LOSS",
          finishedAt: now,
        },
      });

      const row = await tx.bossAttempt.create({
        data: {
          bossEncounterId: encounterId,
          attemptNumber: nextAttemptNumber,
          startedAt: now,
        },
        select: attemptSelect,
      });
      return toBossAttemptRecord(row);
    });
  };

  const quitEncounterAtomically = async (
    encounterId: string,
    now: Date,
  ): Promise<BossEncounterRecord> => {
    return runInTransaction(db, async (tx) => {
      await tx.bossAttempt.updateMany({
        where: {
          bossEncounterId: encounterId,
          result: null,
        },
        data: {
          result: "QUIT",
          finishedAt: now,
        },
      });

      const row = await tx.bossEncounter.update({
        where: { id: encounterId },
        data: {
          status: "QUIT",
          finishedAt: now,
        },
        select: encounterScalarSelect,
      });
      return toBossEncounterRecord(row);
    });
  };

  const completeEncounterWinAtomically = async (
    input: {
      encounterId: string;
      participantId: string;
      bossId: string;
      rewardPoints: number;
      attemptScore: number;
      idempotencyKey: string;
    },
    now: Date,
  ): Promise<WinEncounterTxResult> => {
    return runInTransaction(db, async (tx) => {

      await tx.bossAttempt.updateMany({
        where: {
          bossEncounterId: input.encounterId,
          result: null,
        },
        data: {
          result: "WIN",
          finishedAt: now,
        },
      });

      const encounterRow = await tx.bossEncounter.update({
        where: { id: input.encounterId },
        data: {
          status: "WON",
          finishedAt: now,
        },
        select: encounterScalarSelect,
      });
      const encounter = toBossEncounterRecord(encounterRow);


      let rewardGranted = false;
      if (input.rewardPoints > 0) {
        let rewardInserted = false;
        try {
          const rewardResult = await tx.participantBossReward.createMany({
            data: [
              {
                eventParticipantId: input.participantId,
                bossId: input.bossId,
                pointsAwarded: input.rewardPoints,
                awardedAt: now,
              },
            ],
            skipDuplicates: true,
          });
          rewardInserted = rewardResult.count > 0;
        } catch (error) {
          if (!isUniqueConstraintError(error)) {
            throw error;
          }

        }

        if (rewardInserted) {
          await tx.scoreTransaction.create({
            data: {
              eventParticipantId: input.participantId,
              sourceType: "BOSS_REWARD",
              sourceId: input.bossId,
              idempotencyKey: input.idempotencyKey,
              points: input.rewardPoints,
            },
            select: { id: true },
          });
          rewardGranted = true;
        }
      }
      const rewardPointsAwarded = rewardGranted ? input.rewardPoints : 0;


      let attemptScoreAwarded = 0;
      if (input.attemptScore > 0) {
        await tx.scoreTransaction.create({
          data: {
            eventParticipantId: input.participantId,
            sourceType: "BOSS_REWARD",
            sourceId: input.encounterId,
            idempotencyKey: `BOSS_ATTEMPT:${input.encounterId}`,
            points: input.attemptScore,
          },
          select: { id: true },
        });
        attemptScoreAwarded = input.attemptScore;
      }


      const pointsAwarded = rewardPointsAwarded + attemptScoreAwarded;

      if (pointsAwarded > 0) {
        const updatedParticipant = await tx.eventParticipant.update({
          where: { id: input.participantId },
          data: { scoreTotal: { increment: pointsAwarded } },
          select: { scoreTotal: true },
        });

        return {
          encounter,
          rewardGranted,
          rewardPointsAwarded,
          attemptScoreAwarded,
          pointsAwarded,
          scoreTotal: updatedParticipant.scoreTotal,
        };
      }

      const participant = await tx.eventParticipant.findUniqueOrThrow({
        where: { id: input.participantId },
        select: { scoreTotal: true },
      });

      return {
        encounter,
        rewardGranted,
        rewardPointsAwarded,
        attemptScoreAwarded,
        pointsAwarded,
        scoreTotal: participant.scoreTotal,
      };
    });
  };

  const findEventById = async (
    eventId: string,
  ): Promise<{ id: string } | null> => {
    const row = await db.event.findUnique({
      where: { id: eventId },
      select: { id: true },
    });
    return row ? { id: row.id } : null;
  };

  const findBossesByEventId = async (
    eventId: string,
  ): Promise<EventBossRecord[]> => {
    const rows = await db.boss.findMany({
      where: { eventId },
      select: eventBossSelect,
      orderBy: [{ minimumScore: "asc" }, { id: "asc" }],
    });
    return rows.map(toEventBossRecord);
  };

  return {
    findSessionContext,
    findBossById,
    countParticipantArtifactsInEvent,
    findInProgressEncounter,
    findEncounterById,
    enterEncounterAtomically,
    retryEncounterAtomically,
    quitEncounterAtomically,
    completeEncounterWinAtomically,
    findBossesByEventId,
    findEventById,
  };
};

export type BossRepository = ReturnType<typeof createBossRepository>;
