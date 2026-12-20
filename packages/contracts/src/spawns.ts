import { z } from "zod";
import { itemTypeSchema } from "./enums.js";

export const getMapSpawnsParamsSchema = z.object({
  eventId: z.uuid("eventId must be a valid UUID"),
});
export type GetMapSpawnsParams = z.infer<typeof getMapSpawnsParamsSchema>;

export const getMapSpawnsQuerySchema = z.object({
  mapKey: z.string().min(1).optional(),
});
export type GetMapSpawnsQuery = z.infer<typeof getMapSpawnsQuerySchema>;

export const mapSpawnDtoSchema = z.object({
  itemSpawnId: z.uuid(),
  mapKey: z.string(),
  x: z.number(),
  y: z.number(),
  itemType: itemTypeSchema,
  hint: z.string(),
  iconKey: z.string().optional(),
  isClaimed: z.boolean(),
});
export type MapSpawnDto = z.infer<typeof mapSpawnDtoSchema>;

export const mapSpawnsResponseSchema = z.object({
  eventId: z.uuid(),
  spawns: z.array(mapSpawnDtoSchema),
});
export type MapSpawnsResponse = z.infer<typeof mapSpawnsResponseSchema>;
