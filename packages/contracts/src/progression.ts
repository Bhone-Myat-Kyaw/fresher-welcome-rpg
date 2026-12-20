import { z } from "zod";

export const collectItemBodySchema = z.object({
  sessionId: z.uuid(),
  itemSpawnId: z.uuid(),
});
export type CollectItemBody = z.infer<typeof collectItemBodySchema>;

export const inventoryItemDtoSchema = z.object({
  itemDefinitionId: z.uuid(),
  name: z.string(),
  description: z.string(),
  iconKey: z.string(),
  quantity: z.number().int(),
});
export type InventoryItemDto = z.infer<typeof inventoryItemDtoSchema>;

export const progressionResponseSchema = z.object({
  participantId: z.uuid(),
  displayName: z.string(),
  characterPreset: z.string(),
  scoreTotal: z.number().int(),
  collectedSpawnIds: z.array(z.uuid()),
  inventory: z.array(inventoryItemDtoSchema),
});
export type ProgressionResponse = z.infer<typeof progressionResponseSchema>;

export const collectItemResponseSchema = z.object({
  itemSpawnId: z.uuid(),
  item: z.object({
    id: z.uuid(),
    name: z.string(),
    description: z.string(),
    iconKey: z.string(),
    pointsAwarded: z.number().int(),
  }),
  inventoryQuantity: z.number().int(),
  scoreTotal: z.number().int(),
  collectedAt: z.iso.datetime(),
});
export type CollectItemResponse = z.infer<typeof collectItemResponseSchema>;
