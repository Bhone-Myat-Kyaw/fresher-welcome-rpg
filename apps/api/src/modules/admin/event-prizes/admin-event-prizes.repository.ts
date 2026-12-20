import type { AdminEventPrizeDto } from "@fresher/contracts";
import type { Prisma } from "@/generated/prisma/client.js";
import type { DbClient } from "@/db/prisma";

export type { AdminEventPrizeDto } from "@fresher/contracts";

const prizeSelect = {
  id: true,
  eventId: true,
  rank: true,
  prizeName: true,
  _count: { select: { awards: true } },
} as const;

type EventPrizeRow = {
  id: string;
  eventId: string;
  rank: number;
  prizeName: string;
  _count: { awards: number };
};

const mapPrizeToDto = (row: EventPrizeRow): AdminEventPrizeDto => ({
  id: row.id,
  eventId: row.eventId,
  rank: row.rank,
  prizeName: row.prizeName,
  awardCount: row._count.awards,
});

export const createAdminEventPrizesRepository = ({
  db,
}: {
  db: DbClient;
}) => {
  const list = async (filters: {
    eventId?: string | undefined;
    skip: number;
    take: number;
  }): Promise<{ items: AdminEventPrizeDto[]; total: number }> => {
    const where: Prisma.EventPrizeWhereInput =
      filters.eventId !== undefined ? { eventId: filters.eventId } : {};

    const [rows, total] = await Promise.all([
      db.eventPrize.findMany({
        where,
        select: prizeSelect,
        orderBy: [{ rank: "asc" }, { id: "asc" }],
        skip: filters.skip,
        take: filters.take,
      }),

      db.eventPrize.count({ where }),
    ]);

    return { items: rows.map(mapPrizeToDto), total };
  };

  const findById = async (id: string): Promise<AdminEventPrizeDto | null> => {
    const prize = await db.eventPrize.findUnique({
      where: { id },
      select: prizeSelect,
    });

    return prize ? mapPrizeToDto(prize) : null;
  };

  const findByEventAndRank = async (
    eventId: string,
    rank: number,
  ): Promise<{ id: string } | null> => {
    const row = await db.eventPrize.findFirst({
      where: { eventId, rank },
      select: { id: true },
    });
    return row ? { id: row.id } : null;
  };

  const eventExists = async (eventId: string): Promise<boolean> => {
    const event = await db.event.findUnique({
      where: { id: eventId },
      select: { id: true },
    });

    return Boolean(event);
  };

  const create = async (data: {
    eventId: string;
    rank: number;
    prizeName: string;
  }): Promise<AdminEventPrizeDto> => {
    const created = await db.eventPrize.create({
      data,
      select: prizeSelect,
    });

    return mapPrizeToDto(created);
  };

  const update = async (
    id: string,
    data: { rank?: number; prizeName?: string },
  ): Promise<AdminEventPrizeDto> => {
    const updated = await db.eventPrize.update({
      where: { id },
      data,
      select: prizeSelect,
    });

    return mapPrizeToDto(updated);
  };

  const remove = async (id: string): Promise<void> => {
    await db.eventPrize.delete({ where: { id } });
  };

  return {
    list,
    findById,
    findByEventAndRank,
    eventExists,
    create,
    update,
    remove,
  };
};

export type AdminEventPrizesRepository = ReturnType<
  typeof createAdminEventPrizesRepository
>;
