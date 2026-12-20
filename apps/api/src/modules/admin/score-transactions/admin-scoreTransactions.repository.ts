import type { DbClient } from "@/db/prisma";
import type {
  AdminScoreTransactionDto,
  ScoreSourceType,
} from "@fresher/contracts";
import type { Prisma } from "@/generated/prisma/client.js";

export type { AdminScoreTransactionDto } from "@fresher/contracts";

const scoreTxSelect = {
  id: true,
  eventParticipantId: true,
  sourceType: true,
  sourceId: true,
  idempotencyKey: true,
  points: true,
  createdAt: true,
  participant: {
    select: {
      displayName: true,
    },
  },
} as const;

type ScoreTransactionRow = {
  id: string;
  eventParticipantId: string;
  sourceType: ScoreSourceType;
  sourceId: string;
  idempotencyKey: string;
  points: number;
  createdAt: Date;
  participant: {
    displayName: string;
  };
};

const mapScoreTransactionToDto = (
  row: ScoreTransactionRow,
  labels: Map<string, string>,
): AdminScoreTransactionDto => ({
  id: row.id,
  eventParticipantId: row.eventParticipantId,
  participantDisplayName: row.participant.displayName,
  sourceType: row.sourceType,
  sourceId: row.sourceId,
  sourceLabel:
    labels.get(`${row.sourceType}:${row.sourceId}`) ?? "Unknown source",
  idempotencyKey: row.idempotencyKey,
  points: row.points,
  createdAt: row.createdAt.toISOString(),
});

export const createAdminScoreTransactionsRepository = ({
  db,
}: {
  db: DbClient;
}) => {
  const resolveSourceLabels = async (
    rows: ScoreTransactionRow[],
  ): Promise<Map<string, string>> => {
    const labels = new Map<string, string>();

    const itemSpawnIds = rows
      .filter((row) => row.sourceType === "ITEM_COLLECTION")
      .map((row) => row.sourceId);
    const artifactClaimedIds = rows
      .filter((row) => row.sourceType === "ARTIFACT_CLAIM")
      .map((row) => row.sourceId);
    const bossRewardIds = rows
      .filter((row) => row.sourceType === "BOSS_REWARD")
      .map((row) => row.sourceId);

    const [spawns, claims, bossRewards] = await Promise.all([
      itemSpawnIds.length > 0
        ? db.itemSpawn.findMany({
            where: { id: { in: itemSpawnIds } },
            select: { id: true, itemDefinition: { select: { name: true } } },
          })
        : [],

      artifactClaimedIds.length > 0
        ? db.artifactClaim.findMany({
            where: { id: { in: artifactClaimedIds } },
            select: {
              id: true,
              itemSpawn: {
                select: { itemDefinition: { select: { name: true } } },
              },
            },
          })
        : [],

      bossRewardIds.length > 0
        ? db.participantBossReward.findMany({
            where: { id: { in: bossRewardIds } },
            select: { id: true, boss: { select: { name: true } } },
          })
        : [],
    ]);

    for (const s of spawns) {
      labels.set(`ITEM_COLLECTION:${s.id}`, s.itemDefinition.name);
    }
    for (const c of claims) {
      labels.set(`ARTIFACT_CLAIM:${c.id}`, c.itemSpawn.itemDefinition.name);
    }
    for (const b of bossRewards) {
      labels.set(`BOSS_REWARDS:${b.id}`, b.boss.name);
    }

    return labels;
  };

  const list = async (filters: {
    eventId?: string | undefined;
    participantId?: string | undefined;
    sourceType?: ScoreSourceType | undefined;
    idempotencyKey?: string | undefined;
    skip: number;
    take: number;
  }): Promise<{ items: AdminScoreTransactionDto[]; total: number }> => {
    const where: Prisma.ScoreTransactionWhereInput = {
      ...(filters.eventId !== undefined
        ? { participant: { eventId: filters.eventId } }
        : {}),
      ...(filters.participantId !== undefined
        ? { eventParticipantId: filters.participantId }
        : {}),
      ...(filters.sourceType !== undefined
        ? { sourceType: filters.sourceType }
        : {}),
      ...(filters.idempotencyKey !== undefined
        ? { idempotencyKey: filters.idempotencyKey }
        : {}),
    };

    const [rows, total] = await Promise.all([
      db.scoreTransaction.findMany({
        where,
        select: scoreTxSelect,
        orderBy: [{ createdAt: "desc" }, { id: "asc" }],
        skip: filters.skip,
        take: filters.take,
      }),
      db.scoreTransaction.count({ where }),
    ]);

    const labelMap = await resolveSourceLabels(rows);
    const items = rows.map((row) => mapScoreTransactionToDto(row, labelMap));

    return { items, total };
  };

  return { list };
};

export type AdminScoreTransactionsRepository = ReturnType<
  typeof createAdminScoreTransactionsRepository
>;
