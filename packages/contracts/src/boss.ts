import { z } from "zod";
import { MAX_ATTEMPT_SCORE } from "./enums.js";

export const getEventBossesParamsSchema = z.object({
  eventId: z.uuid("eventId must be a valid UUID"),
});
export type GetEventBossesParams = z.infer<
  typeof getEventBossesParamsSchema
>;

export const enterBossBodySchema = z.object({
  sessionId: z.uuid(),
  bossId: z.uuid(),
});
export type EnterBossBody = z.infer<typeof enterBossBodySchema>;

export const encounterActionBodySchema = z.object({
  sessionId: z.uuid(),
});
export type EncounterActionBody = z.infer<typeof encounterActionBodySchema>;

export const winBossBodySchema = encounterActionBodySchema.extend({
  attemptScore: z
    .number()
    .int("attemptScore must be an integer")
    .min(0, "attemptScore must not be negative")
    .max(
      MAX_ATTEMPT_SCORE,
      `attemptScore must be at most ${MAX_ATTEMPT_SCORE}`,
    ),
});
export type WinBossBody = z.infer<typeof winBossBodySchema>;

export const encounterIdParamsSchema = z.object({
  encounterId: z.uuid(),
});
export type EncounterIdParams = z.infer<typeof encounterIdParamsSchema>;

export const consumedItemDtoSchema = z.object({
  itemDefinitionId: z.uuid(),
  name: z.string(),
  quantity: z.number().int(),
});
export type ConsumedItemDto = z.infer<typeof consumedItemDtoSchema>;

export const enterBossResponseSchema = z.object({
  encounter: z.object({
    id: z.uuid(),
    bossId: z.uuid(),
    bossName: z.string(),
    status: z.literal("IN_PROGRESS"),
    attemptNumber: z.number().int(),
  }),
  consumedItems: z.array(consumedItemDtoSchema),
  resumedExisting: z.boolean(),
});
export type EnterBossResponse = z.infer<typeof enterBossResponseSchema>;

export const retryBossResponseSchema = z.object({
  encounterId: z.uuid(),
  status: z.literal("IN_PROGRESS"),
  attemptNumber: z.number().int(),
});
export type RetryBossResponse = z.infer<typeof retryBossResponseSchema>;

export const quitBossResponseSchema = z.object({
  encounterId: z.uuid(),
  status: z.literal("QUIT"),
});
export type QuitBossResponse = z.infer<typeof quitBossResponseSchema>;

export const winBossResponseSchema = z.object({
  encounterId: z.uuid(),
  status: z.literal("WON"),
  rewardGranted: z.boolean(),
  rewardPointsAwarded: z.number().int(),
  attemptScoreAwarded: z.number().int(),
  pointsAwarded: z.number().int(),
  scoreTotal: z.number().int(),
});
export type WinBossResponse = z.infer<typeof winBossResponseSchema>;

export const bossSummaryDtoSchema = z.object({
  bossId: z.uuid(),
  name: z.string(),
  minimumScore: z.number().int(),
  minimumArtifactCount: z.number().int(),
  rewardPoints: z.number().int(),
});
export type BossSummaryDto = z.infer<typeof bossSummaryDtoSchema>;

export const eventBossesResponseSchema = z.object({
  eventId: z.uuid(),
  bosses: z.array(bossSummaryDtoSchema),
});
export type EventBossesResponse = z.infer<typeof eventBossesResponseSchema>;
