import type { AdminBossDto } from "@fresher/contracts";
import type { Prisma } from "@/generated/prisma/client.js";
import type { DbClient } from "@/db/prisma";

export type { AdminBossDto } from "@fresher/contracts";

const bossSelect = {
  id: true,
  eventId: true,
  name: true,
  minimumScore: true,
  minimumArtifactCount: true,
  rewardPoints: true,
  _count: { select: { encounters: true } },
} as const;

type AdminBossRow = {
  id: string;
  eventId: string;
  name: string;
  minimumScore: number;
  minimumArtifactCount: number;
  rewardPoints: number;
  _count: { encounters: number };
};

const mapBossToDto = (row: AdminBossRow): AdminBossDto => ({
  id: row.id,
  eventId: row.eventId,
  name: row.name,
  minimumScore: row.minimumScore,
  minimumArtifactCount: row.minimumArtifactCount,
  rewardPoints: row.rewardPoints,
  encounterCount: row._count.encounters,
});

export const createAdminBossesRepository = ({ db }: { db: DbClient }) => {
  const list = async (filters: {
    eventId?: string | undefined;
    search?: string | undefined;
    skip: number;
    take: number;
  }) => {
    const where: Prisma.BossWhereInput = {
      ...(filters.eventId !== undefined ? { eventId: filters.eventId } : {}),
      ...(filters.search !== undefined
        ? { name: { contains: filters.search, mode: "insensitive" } }
        : {}),
    };

    const [rows, total] = await Promise.all([
      db.boss.findMany({
        where,
        select: bossSelect,
        orderBy: [{ minimumScore: "asc" }, { id: "asc" }],
        skip: filters.skip,
        take: filters.take,
      }),
      db.boss.count({ where }),
    ]);

    return { items: rows.map(mapBossToDto), total };
  };

  const findById = async (id: string): Promise<AdminBossDto | null> => {
    const row = await db.boss.findUnique({
      where: { id },
      select: bossSelect,
    });
    return row ? mapBossToDto(row) : null;
  };

  const eventExists = async (eventId: string): Promise<boolean> => {
    const row = await db.event.findUnique({
      where: { id: eventId },
      select: { id: true },
    });
    return Boolean(row);
  };

  const create = async (data: {
    eventId: string;
    name: string;
    minimumScore: number;
    minimumArtifactCount: number;
    rewardPoints: number;
  }): Promise<AdminBossDto> => {
    const created = await db.boss.create({
      data,
      select: bossSelect,
    });
    return mapBossToDto(created);
  };

  const update = async (
    id: string,
    data: {
      name?: string | undefined;
      minimumScore?: number | undefined;
      minimumArtifactCount?: number | undefined;
      rewardPoints?: number | undefined;
    },
  ): Promise<AdminBossDto> => {
    const updated = await db.boss.update({
      where: { id },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.minimumScore !== undefined
          ? { minimumScore: data.minimumScore }
          : {}),
        ...(data.minimumArtifactCount !== undefined
          ? { minimumArtifactCount: data.minimumArtifactCount }
          : {}),
        ...(data.rewardPoints !== undefined
          ? { rewardPoints: data.rewardPoints }
          : {}),
      },
      select: bossSelect,
    });
    return mapBossToDto(updated);
  };

  const remove = async (id: string): Promise<void> => {
    await db.boss.delete({ where: { id } });
  };

  return { list, findById, eventExists, create, update, remove };
};

export type AdminBossesRepository = ReturnType<
  typeof createAdminBossesRepository
>;
