import type {
  EventArtifactsResponse,
  ItemType,
} from "@fresher/contracts";
import type { DbClient } from "@/db/prisma";
import { isUniqueConstraintError } from "@/shared/prisma-errors";
import { runInTransaction } from "@/shared/transaction";

export type ArtifactRepositoryDeps = {
  db: DbClient;
};

export type ArtifactSessionContext = {
  sessionId: string;
  expiresAt: Date;
  participantId: string;
  participantDisplayName: string;
  eventId: string;
  eventStatus: string;
};

export type ArtifactSpawnRecord = {
  id: string;
  mapKey: string;
  isActive: boolean;
  itemDefinition: {
    id: string;
    name: string;
    itemType: ItemType;
    description: string;
    points: number;
    iconKey: string;
  };
};

export type ClaimArtifactTxInput = {
  eventId: string;
  participantId: string;
  itemSpawnId: string;
  itemDefinitionId: string;
  points: number;
  idempotencyKey: string;
};

export type ClaimArtifactTxResult =
  | {
      ok: true;
      claimId: string;
      claimedAt: Date;
      scoreTotal: number;
      remainingArtifacts: number;
    }
  | {
      ok: false;
      reason: "ALREADY_CLAIMED";
    };

export type EventArtifactStatusResponse = EventArtifactsResponse;

const artifactSpawnSelect = {
  id: true,
  mapKey: true,
  isActive: true,
  itemDefinition: {
    select: {
      id: true,
      name: true,
      itemType: true,
      description: true,
      points: true,
      iconKey: true,
    },
  },
} as const;

const toArtifactSpawnRecord = (row: ArtifactSpawnRecord): ArtifactSpawnRecord => ({
  id: row.id,
  mapKey: row.mapKey,
  isActive: row.isActive,
  itemDefinition: {
    id: row.itemDefinition.id,
    name: row.itemDefinition.name,
    itemType: row.itemDefinition.itemType,
    description: row.itemDefinition.description,
    points: row.itemDefinition.points,
    iconKey: row.itemDefinition.iconKey,
  },
});

const artifactStatusSpawnSelect = {
  id: true,
  mapKey: true,
  itemDefinition: {
    select: {
      name: true,
      description: true,
      points: true,
    },
  },
} as const;

const artifactStatusClaimSelect = {
  itemSpawnId: true,
  claimedAt: true,
  participant: { select: { displayName: true } },
} as const;

export const createArtifactRepository = ({ db }: ArtifactRepositoryDeps) => {
  const findSessionContext = async (
    sessionId: string,
  ): Promise<ArtifactSessionContext | null> => {
    const session = await db.gameSession.findUnique({
      where: { id: sessionId },
      select: {
        id: true,
        expiresAt: true,
        participant: {
          select: {
            id: true,
            displayName: true,
            event: {
              select: { id: true, status: true },
            },
          },
        },
      },
    });

    if (!session) return null;

    return {
      sessionId: session.id,
      expiresAt: session.expiresAt,
      participantId: session.participant.id,
      participantDisplayName: session.participant.displayName,
      eventId: session.participant.event.id,
      eventStatus: session.participant.event.status,
    };
  };

  const findItemSpawnById = async (
    itemSpawnId: string,
  ): Promise<ArtifactSpawnRecord | null> => {
    const row = await db.itemSpawn.findUnique({
      where: { id: itemSpawnId },
      select: artifactSpawnSelect,
    });
    return row ? toArtifactSpawnRecord(row) : null;
  };

  const claimArtifactAtomically = async (
    input: ClaimArtifactTxInput,
  ): Promise<ClaimArtifactTxResult> => {
    try {
      return await runInTransaction(db, async (tx) => {

        const claim = await tx.artifactClaim.create({
          data: {
            eventId: input.eventId,
            itemSpawnId: input.itemSpawnId,
            eventParticipantId: input.participantId,
          },
          select: { id: true, claimedAt: true },
        });


        await tx.participantInventory.upsert({
          where: {
            eventParticipantId_itemDefinitionId: {
              eventParticipantId: input.participantId,
              itemDefinitionId: input.itemDefinitionId,
            },
          },
          create: {
            eventParticipantId: input.participantId,
            itemDefinitionId: input.itemDefinitionId,
            quantity: 1,
          },
          update: {
            quantity: { increment: 1 },
          },
          select: { id: true },
        });


        let scoreTotal: number;
        if (input.points > 0) {
          await tx.scoreTransaction.create({
            data: {
              eventParticipantId: input.participantId,
              sourceId: input.itemSpawnId,
              sourceType: "ARTIFACT_CLAIM",
              idempotencyKey: input.idempotencyKey,
              points: input.points,
            },
            select: { id: true },
          });

          const updated = await tx.eventParticipant.update({
            where: { id: input.participantId },
            data: { scoreTotal: { increment: input.points } },
            select: { scoreTotal: true },
          });

          scoreTotal = updated.scoreTotal;
        } else {
          const current = await tx.eventParticipant.findUniqueOrThrow({
            where: { id: input.participantId },
            select: { scoreTotal: true },
          });
          scoreTotal = current.scoreTotal;
        }


        const [totalActiveArtifacts, claimedInEvent] = await Promise.all([
          tx.itemSpawn.count({
            where: {
              eventId: input.eventId,
              isActive: true,
              itemDefinition: { itemType: "ARTIFACT" },
            },
          }),
          tx.artifactClaim.count({
            where: {
              eventId: input.eventId,
              itemSpawn: { eventId: input.eventId, isActive: true },
            },
          }),
        ]);

        const remainingArtifacts = Math.max(
          0,
          totalActiveArtifacts - claimedInEvent,
        );

        return {
          ok: true,
          claimId: claim.id,
          claimedAt: claim.claimedAt,
          scoreTotal,
          remainingArtifacts,
        };
      });
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        return {
          ok: false,
          reason: "ALREADY_CLAIMED",
        };
      }
      throw error;
    }
  };

  const getEventArtifactStatus = async (
    eventId: string,
  ): Promise<EventArtifactStatusResponse> => {
    const [spawns, claims] = await Promise.all([
      db.itemSpawn.findMany({
        where: {
          eventId: eventId,
          isActive: true,
          itemDefinition: { itemType: "ARTIFACT" },
        },
        select: artifactStatusSpawnSelect,
      }),

      db.artifactClaim.findMany({
        where: {
          eventId: eventId,
        },
        select: artifactStatusClaimSelect,
      }),
    ]);

    const claimBySpawnId = new Map(claims.map((c) => [c.itemSpawnId, c]));

    const artifacts = spawns.map((spawn) => {
      const claim = claimBySpawnId.get(spawn.id);
      return {
        itemSpawnId: spawn.id,
        mapKey: spawn.mapKey,
        name: spawn.itemDefinition.name,
        description: spawn.itemDefinition.description,
        points: spawn.itemDefinition.points,
        isClaimed: Boolean(claim),
        claimedByName: claim?.participant.displayName ?? null,
        claimedAt: claim ? claim.claimedAt.toISOString() : null,
      };
    });
    const remainingArtifacts = artifacts.filter(
      (artifact) => !artifact.isClaimed,
    ).length;

    return {
      totalArtifacts: artifacts.length,
      remainingArtifacts,
      artifacts,
    };
  };

  return {
    findSessionContext,
    findItemSpawnById,
    claimArtifactAtomically,
    getEventArtifactStatus,
  };
};

export type ArtifactRepository = ReturnType<typeof createArtifactRepository>;
