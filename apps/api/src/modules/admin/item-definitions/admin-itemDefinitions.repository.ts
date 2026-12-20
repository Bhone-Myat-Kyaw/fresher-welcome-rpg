import type {
  AdminItemDefinitionDto,
  ItemType,
} from "@fresher/contracts";
import type { Prisma } from "@/generated/prisma/client.js";
import type { DbClient } from "@/db/prisma";

export type { AdminItemDefinitionDto } from "@fresher/contracts";

const itemDefinitionSelect = {
  id: true,
  name: true,
  itemType: true,
  iconKey: true,
  description: true,
  points: true,
  _count: {
    select: { spawns: true },
  },
} as const;

type ItemDefinitionRow = {
  id: string;
  name: string;
  itemType: ItemType;
  iconKey: string;
  description: string;
  points: number;
  _count: { spawns: number };
};

const mapItemDefinitionToDto = (
  row: ItemDefinitionRow,
): AdminItemDefinitionDto => ({
  id: row.id,
  name: row.name,
  itemType: row.itemType,
  iconKey: row.iconKey,
  description: row.description,
  points: row.points,
  usageCount: row._count.spawns,
});

export const createAdminItemDefinitionsRepository = ({
  db,
}: {
  db: DbClient;
}) => {
  const list = async (filters: {
    itemType?: ItemType | undefined;
    search?: string | undefined;
    skip: number;
    take: number;
  }) => {
    const where: Prisma.ItemDefinitionWhereInput = {
      ...(filters.itemType !== undefined ? { itemType: filters.itemType } : {}),
      ...(filters.search !== undefined
        ? { name: { contains: filters.search, mode: "insensitive" } }
        : {}),
    };

    const [rows, total] = await Promise.all([
      db.itemDefinition.findMany({
        where,
        select: itemDefinitionSelect,
        orderBy: [{ name: "asc" }, { id: "asc" }],
        skip: filters.skip,
        take: filters.take,
      }),
      db.itemDefinition.count({ where }),
    ]);

    return { items: rows.map(mapItemDefinitionToDto), total };
  };

  const findById = async (
    id: string,
  ): Promise<AdminItemDefinitionDto | null> => {
    const row = await db.itemDefinition.findUnique({
      where: { id },
      select: itemDefinitionSelect,
    });
    return row ? mapItemDefinitionToDto(row) : null;
  };

  const create = async (data: {
    name: string;
    itemType: ItemType;
    iconKey: string;
    description: string;
    points: number;
  }): Promise<AdminItemDefinitionDto> => {
    const created = await db.itemDefinition.create({
      data,
      select: itemDefinitionSelect,
    });
    return mapItemDefinitionToDto(created);
  };

  const update = async (
    id: string,
    data: {
      name?: string | undefined;
      itemType?: ItemType | undefined;
      iconKey?: string | undefined;
      description?: string | undefined;
      points?: number | undefined;
    },
  ): Promise<AdminItemDefinitionDto> => {
    const updated = await db.itemDefinition.update({
      where: { id },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.itemType !== undefined ? { itemType: data.itemType } : {}),
        ...(data.iconKey !== undefined ? { iconKey: data.iconKey } : {}),
        ...(data.description !== undefined
          ? { description: data.description }
          : {}),
        ...(data.points !== undefined ? { points: data.points } : {}),
      },
      select: itemDefinitionSelect,
    });
    return mapItemDefinitionToDto(updated);
  };

  const remove = async (id: string): Promise<void> => {
    await db.itemDefinition.delete({ where: { id } });
  };

  return { list, findById, create, update, remove };
};

export type AdminItemDefinitionsRepository = ReturnType<
  typeof createAdminItemDefinitionsRepository
>;
