import type { DbClient } from "@/db/prisma";
import type { AdminArtifactClaimDto } from "@fresher/contracts";
import type { Prisma } from "@/generated/prisma/client.js";

export type { AdminArtifactClaimDto } from "@fresher/contracts";

const artifactClaimSelect = {
  id: true,
  eventId: true,
  eventParticipantId: true,
  itemSpawnId: true,
  claimedAt: true,
  participant: {
    select: { displayName: true },
  },
  itemSpawn: {
    select: {
      mapKey: true,
      itemDefinition: {
        select: { name: true },
      },
    },
  },
} as const;

type ArtifactClaimRow = {
  id: string;
  eventId: string;
  eventParticipantId: string;
  itemSpawnId: string;
  claimedAt: Date;
  participant: { displayName: string };
  itemSpawn: {
    mapKey: string;
    itemDefinition: { name: string };
  };
};

const mapArtifactClaimToDto = (
  row: ArtifactClaimRow,
): AdminArtifactClaimDto => ({
  id: row.id,
  eventId: row.eventId,
  eventParticipantId: row.eventParticipantId,
  participantDisplayName: row.participant.displayName,
  itemSpawnId: row.itemSpawnId,
  itemSpawn: {
    mapKey: row.itemSpawn.mapKey,
    itemDefinitionName: row.itemSpawn.itemDefinition.name,
  },
  claimedAt: row.claimedAt.toISOString(),
});

export const createAdminArtifactClaimsRepository = ({
  db,
}: {
  db: DbClient;
}) => {
  const list = async (filters: {
    eventId?: string | undefined;
    skip: number;
    take: number;
  }): Promise<{ items: AdminArtifactClaimDto[]; total: number }> => {
    const where: Prisma.ArtifactClaimWhereInput =
      filters.eventId !== undefined ? { eventId: filters.eventId } : {};

    const [rows, total] = await Promise.all([
      db.artifactClaim.findMany({
        where,
        select: artifactClaimSelect,
        orderBy: [{ claimedAt: "desc" }, { id: "asc" }],
        skip: filters.skip,
        take: filters.take,
      }),
      db.artifactClaim.count({ where }),
    ]);

    return { items: rows.map(mapArtifactClaimToDto), total };
  };

  return { list };
};

export type AdminArtifactClaimsRepository = ReturnType<
  typeof createAdminArtifactClaimsRepository
>;
