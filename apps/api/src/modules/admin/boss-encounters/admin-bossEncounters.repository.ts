import type { DbClient } from "@/db/prisma";
import type {
  AdminBossEncounterDto,
  BossEncounterStatus,
} from "@fresher/contracts";
import type { Prisma } from "@/generated/prisma/client.js";

export type { AdminBossEncounterDto } from "@fresher/contracts";

const encounterSelect = {
  id: true,
  eventParticipantId: true,
  bossId: true,
  status: true,
  startedAt: true,
  finishedAt: true,
  participant: {
    select: { displayName: true },
  },
  boss: {
    select: { name: true },
  },
  _count: {
    select: { attempts: true },
  },
  consumedItems: {
    select: {
      itemDefinitionId: true,
      quantity: true,
      itemDefinition: {
        select: { name: true },
      },
    },
  },
} as const;

type BossEncounterRow = {
  id: string;
  eventParticipantId: string;
  bossId: string;
  status: BossEncounterStatus;
  startedAt: Date;
  finishedAt: Date | null;
  participant: { displayName: string };
  boss: { name: string };
  _count: { attempts: number };
  consumedItems: Array<{
    itemDefinitionId: string;
    quantity: number;
    itemDefinition: { name: string };
  }>;
};

const mapEncounterToDto = (
  row: BossEncounterRow,
): AdminBossEncounterDto => ({
  id: row.id,
  eventParticipantId: row.eventParticipantId,
  participantDisplayName: row.participant.displayName,
  bossId: row.bossId,
  bossName: row.boss.name,
  status: row.status,
  startedAt: row.startedAt.toISOString(),
  finishedAt: row.finishedAt ? row.finishedAt.toISOString() : null,
  attemptCount: row._count.attempts,
  consumedItems: row.consumedItems.map((item) => ({
    itemDefinitionId: item.itemDefinitionId,
    name: item.itemDefinition.name,
    quantity: item.quantity,
  })),
});

export const createAdminBossEncountersRepository = ({
  db,
}: {
  db: DbClient;
}) => {
  const list = async (filters: {
    eventId?: string | undefined;
    status?: BossEncounterStatus | undefined;
    skip: number;
    take: number;
  }): Promise<{ items: AdminBossEncounterDto[]; total: number }> => {
    const where: Prisma.BossEncounterWhereInput = {
      ...(filters.eventId !== undefined
        ? { participant: { eventId: filters.eventId } }
        : {}),
      ...(filters.status !== undefined ? { status: filters.status } : {}),
    };

    const [rows, total] = await Promise.all([
      db.bossEncounter.findMany({
        where,
        select: encounterSelect,
        orderBy: [{ startedAt: "desc" }, { id: "asc" }],
        skip: filters.skip,
        take: filters.take,
      }),
      db.bossEncounter.count({ where }),
    ]);

    return { items: rows.map(mapEncounterToDto), total };
  };

  return { list };
};

export type AdminBossEncountersRepository = ReturnType<
  typeof createAdminBossEncountersRepository
>;
