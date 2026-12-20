import type { ItemType } from "@fresher/contracts";
import type { DbClient } from "@/db/prisma";

export interface FindActiveSpawnsFilter {
  eventId: string;
  mapKey?: string | undefined;
}

export interface SpawnsRepositoryDeps {
  db: DbClient;
}

export interface ActiveSpawnRecord {
  id: string;
  mapKey: string;
  x: number;
  y: number;
  hint: string;
  itemDefinition: {
    itemType: ItemType;
    iconKey: string;
  };
  artifactClaims: Array<{ id: string }>;
}

type ActiveSpawnRow = {
  id: string;
  mapKey: string;
  x: { toNumber(): number };
  y: { toNumber(): number };
  hint: string;
  itemDefinition: {
    itemType: ItemType;
    iconKey: string;
  };
  artifactClaims: Array<{ id: string }>;
};

const activeSpawnSelect = {
  id: true,
  mapKey: true,
  x: true,
  y: true,
  hint: true,
  itemDefinition: {
    select: {
      itemType: true,
      iconKey: true,
    },
  },
  artifactClaims: {
    select: {
      id: true,
    },
  },
} as const;

const toActiveSpawnRecord = (spawn: ActiveSpawnRow): ActiveSpawnRecord => ({
  id: spawn.id,
  mapKey: spawn.mapKey,
  x: spawn.x.toNumber(),
  y: spawn.y.toNumber(),
  itemDefinition: {
    itemType: spawn.itemDefinition.itemType,
    iconKey: spawn.itemDefinition.iconKey,
  },
  hint: spawn.hint ?? "",
  artifactClaims: spawn.artifactClaims.map((claim) => ({ id: claim.id })),
});

export const createSpawnsRepository = ({ db }: SpawnsRepositoryDeps) => {
  const findEventById = async (
    eventId: string,
  ): Promise<{ id: string } | null> => {
    const row = await db.event.findUnique({
      where: { id: eventId },
      select: { id: true },
    });
    return row ? { id: row.id } : null;
  };

  const findActiveSpawns = async ({
    eventId,
    mapKey,
  }: FindActiveSpawnsFilter): Promise<ActiveSpawnRecord[]> => {
    const spawns = await db.itemSpawn.findMany({
      where: {
        eventId,
        isActive: true,
        ...(mapKey !== undefined ? { mapKey } : {}),
      },
      select: activeSpawnSelect,
      orderBy: {
        id: "asc",
      },
    });

    return spawns.map(toActiveSpawnRecord);
  };

  return {
    findEventById,
    findActiveSpawns,
  };
};

export type SpawnsRepository = ReturnType<typeof createSpawnsRepository>;
