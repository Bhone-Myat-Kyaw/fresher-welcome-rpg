import type { DbClient } from "@/db/prisma";
import type { ItemType, ProgressionResponse } from "@fresher/contracts";
import { isUniqueConstraintError } from "@/shared/prisma-errors.js";
import { runInTransaction } from "@/shared/transaction.js";

export type ProgressionRepositoryDeps = {
  db: DbClient;
};

export type ActiveSessionContext = {
  sessionId: string;
  expiresAt: Date;
  participantId: string;
  eventId: string;
  participantDisplayName: string;
  eventStatus: string;
};

export type SpawnWithDefinitionRecord = {
  id: string;
  mapKey: string;
  isActive: boolean;
  itemDefinition: {
    id: string;
    name: string;
    itemType: ItemType;
    iconKey: string;
    description: string;
    points: number;
  };
};

export type CollectNormalItemTxInput = {
  participantId: string;
  itemSpawnId: string;
  itemDefinitionId: string;
  points: number;
  idempotencyKey: string;
};

export type CollectNormalItemTxResult =
  | {
      ok: true;
      scoreTotal: number;
      inventoryQuantity: number;
      collectedAt: Date;
    }
  | { ok: false; reason: "ALREADY_COLLECTED" };

export type ParticipantProgressionRecord = ProgressionResponse;

const spawnWithDefinitionSelect = {
  id: true,
  mapKey: true,
  isActive: true,
  itemDefinition: {
    select: {
      id: true,
      name: true,
      itemType: true,
      iconKey: true,
      description: true,
      points: true,
    },
  },
} as const;

type SpawnWithDefinitionRow = SpawnWithDefinitionRecord;

const toSpawnWithDefinitionRecord = (
  row: SpawnWithDefinitionRow,
): SpawnWithDefinitionRecord => ({
  id: row.id,
  mapKey: row.mapKey,
  isActive: row.isActive,
  itemDefinition: {
    id: row.itemDefinition.id,
    name: row.itemDefinition.name,
    itemType: row.itemDefinition.itemType,
    iconKey: row.itemDefinition.iconKey,
    description: row.itemDefinition.description,
    points: row.itemDefinition.points,
  },
});

type ParticipantProgressionRow = {
  id: string;
  displayName: string;
  characterPreset: string;
  scoreTotal: number;
  itemCollections: Array<{ itemSpawnId: string }>;
  inventory: Array<{
    quantity: number;
    itemDefinition: {
      id: string;
      name: string;
      description: string;
      iconKey: string;
    };
  }>;
};

const toParticipantProgressionRecord = (
  row: ParticipantProgressionRow,
): ParticipantProgressionRecord => ({
  participantId: row.id,
  displayName: row.displayName,
  characterPreset: row.characterPreset,
  scoreTotal: row.scoreTotal,
  collectedSpawnIds: row.itemCollections.map((c) => c.itemSpawnId),
  inventory: row.inventory.map((inv) => ({
    itemDefinitionId: inv.itemDefinition.id,
    name: inv.itemDefinition.name,
    description: inv.itemDefinition.description,
    quantity: inv.quantity,
    iconKey: inv.itemDefinition.iconKey,
  })),
});

export const createProgressionRepository = ({
  db,
}: ProgressionRepositoryDeps) => {
  const findSessionContext = async (
    sessionId: string,
  ): Promise<ActiveSessionContext | null> => {
    const session = await db.gameSession.findUnique({
      where: { id: sessionId },
      select: {
        id: true,
        eventParticipantId: true,
        expiresAt: true,
        participant: {
          select: {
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
      participantId: session.eventParticipantId,
      eventId: session.participant.event.id,
      eventStatus: session.participant.event.status,
      participantDisplayName: session.participant.displayName,
    };
  };

  const findItemSpawnById = async (
    itemSpawnId: string,
  ): Promise<SpawnWithDefinitionRecord | null> => {
    const row = await db.itemSpawn.findUnique({
      where: { id: itemSpawnId },
      select: spawnWithDefinitionSelect,
    });

    return row ? toSpawnWithDefinitionRecord(row) : null;
  };

  const collectNormalItem = async (
    input: CollectNormalItemTxInput,
  ): Promise<CollectNormalItemTxResult> => {
    try {
      return await runInTransaction(db, async (tx) => {


        const collection = await tx.participantItemCollection.create({
          data: {
            eventParticipantId: input.participantId,
            itemSpawnId: input.itemSpawnId,
          },
          select: { collectedAt: true },
        });


        const inventoryEntry = await tx.participantInventory.upsert({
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
            quantity: {
              increment: 1,
            },
          },
          select: { quantity: true },
        });


        if (input.points > 0) {
          await tx.scoreTransaction.create({
            data: {
              eventParticipantId: input.participantId,
              sourceType: "ITEM_COLLECTION",
              sourceId: input.itemSpawnId,
              idempotencyKey: input.idempotencyKey,
              points: input.points,
            },
            select: { id: true },
          });

          const updatedParticipant = await tx.eventParticipant.update({
            where: { id: input.participantId },
            data: {
              scoreTotal: { increment: input.points },
            },
            select: { scoreTotal: true },
          });

          return {
            ok: true,
            scoreTotal: updatedParticipant.scoreTotal,
            inventoryQuantity: inventoryEntry.quantity,
            collectedAt: collection.collectedAt,
          };
        }

        const participant = await tx.eventParticipant.findUniqueOrThrow({
          where: { id: input.participantId },
          select: { scoreTotal: true },
        });

        return {
          ok: true,
          scoreTotal: participant.scoreTotal,
          inventoryQuantity: inventoryEntry.quantity,
          collectedAt: collection.collectedAt,
        };
      });
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        return { ok: false, reason: "ALREADY_COLLECTED" };
      }
      throw error;
    }
  };

  const getParticipantProgression = async (
    participantId: string,
  ): Promise<ParticipantProgressionRecord | null> => {
    const participant = await db.eventParticipant.findUnique({
      where: { id: participantId },
      select: {
        id: true,
        displayName: true,
        characterPreset: true,
        scoreTotal: true,
        itemCollections: {
          select: { itemSpawnId: true },
        },
        inventory: {
          where: { quantity: { gt: 0 } },
          select: {
            quantity: true,
            itemDefinition: {
              select: {
                id: true,
                name: true,
                description: true,
                iconKey: true,
              },
            },
          },
        },
      },
    });

    if (!participant) return null;

    return toParticipantProgressionRecord(participant);
  };

  return {
    findSessionContext,
    findItemSpawnById,
    collectNormalItem,
    getParticipantProgression,
  };
};

export type ProgressionRepository = ReturnType<
  typeof createProgressionRepository
>;
