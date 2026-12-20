import type { Prisma } from "@/generated/prisma/client.js";
import type { AdminItemSpawnDto, ItemType } from "@fresher/contracts";
import type { DbClient } from "@/db/prisma";

export type { AdminItemSpawnDto } from "@fresher/contracts";

const spawnSelect = {
  id: true,
  eventId: true,
  itemDefinitionId: true,
  mapKey: true,
  x: true,
  y: true,
  hint: true,
  isActive: true,
  itemDefinition: {
    select: {
      id: true,
      name: true,
      itemType: true,
      iconKey: true,
    },
  },
  _count: {
    select: {
      collections: true, 
    },
  },
  artifactClaims: {
    select: { id: true },
  },
} as const;

type ItemSpawnRow = {
  id: string;
  eventId: string;
  itemDefinitionId: string;
  mapKey: string;
  x: Prisma.Decimal;
  y: Prisma.Decimal;
  hint: string;
  isActive: boolean;
  itemDefinition: {
    id: string;
    name: string;
    itemType: ItemType;
    iconKey: string;
  };
  _count: {
    collections: number;
  };
  artifactClaims: Array<{ id: string }>;
};

const mapSpawnToDto = (row: ItemSpawnRow): AdminItemSpawnDto => ({
  id: row.id,
  eventId: row.eventId,
  itemDefinitionId: row.itemDefinitionId,
  itemDefinition: {
    id: row.itemDefinition.id,
    name: row.itemDefinition.name,
    itemType: row.itemDefinition.itemType,
    iconKey: row.itemDefinition.iconKey,
  },
  mapKey: row.mapKey,
  x: Number(row.x), 
  y: Number(row.y),
  hint: row.hint,
  isActive: row.isActive,
  collectionCount: row._count.collections + (row.artifactClaims ? 1 : 0),
});

export const createAdminItemSpawnsRepository = ({ db }: { db: DbClient }) => {
  const listSpawns = async (filters: {
    eventId?: string | undefined;
    mapKey?: string | undefined;
    isActive?: boolean | undefined;
    itemType?: ItemType | undefined;
    skip: number;
    take: number;
  }) => {
    const where: Prisma.ItemSpawnWhereInput = {
      ...(filters.eventId !== undefined ? { eventId: filters.eventId } : {}),
      ...(filters.mapKey !== undefined ? { mapKey: filters.mapKey } : {}),
      ...(filters.isActive !== undefined ? { isActive: filters.isActive } : {}),
      ...(filters.itemType !== undefined
        ? { itemDefinition: { itemType: filters.itemType } }
        : {}),
    };

    const [rows, total] = await Promise.all([
      db.itemSpawn.findMany({
        where: where,
        select: spawnSelect,
        orderBy: [{ mapKey: "asc" }, { id: "asc" }],
        skip: filters.skip,
        take: filters.take,
      }),

      db.itemSpawn.count({ where }),
    ]);

    return {
      items: rows.map(mapSpawnToDto),
      total,
    };
  };

  const findById = async (id: string): Promise<AdminItemSpawnDto | null> => {
    const row = await db.itemSpawn.findUnique({
      where: { id },
      select: spawnSelect,
    });
    return row ? mapSpawnToDto(row) : null;
  };

  const findDuplicatePosition = async (input: {
    eventId: string;
    mapKey: string;
    x: number;
    y: number;
  }) => {
    const row = await db.itemSpawn.findFirst({
      where: {
        eventId: input.eventId,
        mapKey: input.mapKey,
        x: input.x,
        y: input.y,
      },
      select: { id: true },
    });
    return row ? { id: row.id } : null;
  };

  const eventExists = async (id: string) =>
    Boolean(await db.event.findUnique({ where: { id }, select: { id: true } }));

  const itemDefinitionExists = async (id: string) =>
    Boolean(
      await db.itemDefinition.findUnique({
        where: { id },
        select: { id: true },
      }),
    );

  const createSpawn = async (data: {
    eventId: string;
    itemDefinitionId: string;
    mapKey: string;
    x: number;
    y: number;
    hint: string;
  }): Promise<AdminItemSpawnDto> => {
    const created = await db.itemSpawn.create({
      data,
      select: spawnSelect,
    });
    return mapSpawnToDto(created);
  };

  const updateSpawn = async (
    id: string,
    data: {
      itemDefinitionId?: string | undefined;
      mapKey?: string | undefined;
      x?: number | undefined;
      y?: number | undefined;
      hint?: string | undefined;
      isActive?: boolean | undefined;
    },
  ): Promise<AdminItemSpawnDto> => {
    const updated = await db.itemSpawn.update({
      where: { id },
      data: {
        ...(data.itemDefinitionId !== undefined
          ? { itemDefinitionId: data.itemDefinitionId }
          : {}),
        ...(data.mapKey !== undefined ? { mapKey: data.mapKey } : {}),
        ...(data.x !== undefined ? { x: data.x } : {}),
        ...(data.y !== undefined ? { y: data.y } : {}),
        ...(data.hint !== undefined ? { hint: data.hint } : {}),
        ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
      },
      select: spawnSelect,
    });
    return mapSpawnToDto(updated);
  };

  const deleteSpawn = async (id: string): Promise<void> => {
    await db.itemSpawn.delete({ where: { id } });
  };

  return {
    listSpawns,
    findById,
    findDuplicatePosition,
    eventExists,
    itemDefinitionExists,
    createSpawn,
    updateSpawn,
    deleteSpawn,
  };
};

export type AdminItemSpawnsRepository = ReturnType<
  typeof createAdminItemSpawnsRepository
>;
