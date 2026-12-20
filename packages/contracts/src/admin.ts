import { z } from "zod";
import {
  bossEncounterStatusSchema,
  eventStatusSchema,
  itemTypeSchema,
  prizeAwardStatusSchema,
  scoreSourceTypeSchema,
} from "./enums.js";
import { paginationQuerySchema } from "./common.js";



export const adminLoginBodySchema = z.object({
  email: z.email(),
  password: z.string().min(1, "Password is required"),
});
export type AdminLoginBody = z.infer<typeof adminLoginBodySchema>;

export const listAdminArtifactClaimsQuerySchema = paginationQuerySchema.extend({
  eventId: z.uuid().optional(),
});
export type ListAdminArtifactClaimsQuery = z.infer<
  typeof listAdminArtifactClaimsQuerySchema
>;

export const listAdminBossEncountersQuerySchema =
  paginationQuerySchema.extend({
    eventId: z.uuid().optional(),
    status: bossEncounterStatusSchema.optional(),
  });
export type ListAdminBossEncountersQuery = z.infer<
  typeof listAdminBossEncountersQuerySchema
>;

export const listAdminBossesQuerySchema = paginationQuerySchema.extend({
  eventId: z.uuid().optional(),
  search: z.string().trim().min(1).optional(),
});
export type ListAdminBossesQuery = z.infer<
  typeof listAdminBossesQuerySchema
>;

export const createAdminBossBodySchema = z.object({
  eventId: z.uuid(),
  name: z.string().trim().min(1).max(100),
  minimumScore: z.number().int().min(0),
  minimumArtifactCount: z.number().int().min(0),
  rewardPoints: z.number().int().min(0),
});
export type CreateAdminBossBody = z.infer<
  typeof createAdminBossBodySchema
>;

export const updateAdminBossBodySchema = createAdminBossBodySchema
  .omit({ eventId: true })
  .partial();
export type UpdateAdminBossBody = z.infer<
  typeof updateAdminBossBodySchema
>;

export const bossIdParamsSchema = z.object({ id: z.uuid() });
export type BossIdParams = z.infer<typeof bossIdParamsSchema>;

export const listAdminEventPrizesQuerySchema = paginationQuerySchema.extend({
  eventId: z.uuid().optional(),
});
export type ListAdminEventPrizesQuery = z.infer<
  typeof listAdminEventPrizesQuerySchema
>;

export const createAdminEventPrizeBodySchema = z.object({
  eventId: z.uuid(),
  rank: z.number().int().min(1),
  prizeName: z.string().trim().min(1).max(150),
});
export type CreateAdminEventPrizeBody = z.infer<
  typeof createAdminEventPrizeBodySchema
>;

export const updateAdminEventPrizeBodySchema = z.object({
  rank: z.number().int().min(1).optional(),
  prizeName: z.string().trim().min(1).max(150).optional(),
});
export type UpdateAdminEventPrizeBody = z.infer<
  typeof updateAdminEventPrizeBodySchema
>;

export const eventPrizeIdParamsSchema = z.object({
  id: z.uuid(),
});
export type EventPrizeIdParams = z.infer<typeof eventPrizeIdParamsSchema>;

export const listAdminEventsQuerySchema = paginationQuerySchema.extend({
  status: eventStatusSchema.optional(),
});
export type ListAdminEventsQuery = z.infer<
  typeof listAdminEventsQuerySchema
>;

export const adminEventIdParamsSchema = z.object({
  id: z.uuid(),
});
export type AdminEventIdParams = z.infer<typeof adminEventIdParamsSchema>;

export const createAdminEventBodySchema = z
  .object({
    name: z.string().trim().min(1).max(120),
    startsAt: z.iso.datetime(),
    endsAt: z.iso.datetime(),
  })
  .refine((data) => new Date(data.endsAt) > new Date(data.startsAt), {
    message: "endsAt must be after startsAt",
    path: ["endsAt"],
  });
export type CreateAdminEventBody = z.infer<
  typeof createAdminEventBodySchema
>;

export const updateAdminEventBodySchema = z
  .object({
    name: z.string().trim().min(1).max(120).optional(),
    startsAt: z.iso.datetime().optional(),
    endsAt: z.iso.datetime().optional(),
  })
  .refine(
    (data) => {
      if (data.startsAt && data.endsAt) {
        return new Date(data.endsAt) > new Date(data.startsAt);
      }
      return true;
    },
    { message: "endsAt must be after startsAt", path: ["endsAt"] },
  );
export type UpdateAdminEventBody = z.infer<
  typeof updateAdminEventBodySchema
>;

export const transitionEventStatusBodySchema = z.object({
  status: z.enum(["ACTIVE", "ENDED", "ARCHIVED"]),
});
export type TransitionEventStatusBody = z.infer<
  typeof transitionEventStatusBodySchema
>;

export const listAdminItemDefinitionsQuerySchema =
  paginationQuerySchema.extend({
    itemType: itemTypeSchema.optional(),
    search: z.string().trim().min(1).optional(),
  });
export type ListAdminItemDefinitionsQuery = z.infer<
  typeof listAdminItemDefinitionsQuerySchema
>;

export const createAdminItemDefinitionBodySchema = z.object({
  name: z.string().trim().min(1).max(100),
  itemType: itemTypeSchema,
  iconKey: z.string().trim().min(1),
  description: z.string(),
  points: z.number().int().min(0),
});
export type CreateAdminItemDefinitionBody = z.infer<
  typeof createAdminItemDefinitionBodySchema
>;

export const updateAdminItemDefinitionBodySchema =
  createAdminItemDefinitionBodySchema.partial();
export type UpdateAdminItemDefinitionBody = z.infer<
  typeof updateAdminItemDefinitionBodySchema
>;

export const itemDefinitionIdParamsSchema = z.object({
  id: z.uuid(),
});
export type ItemDefinitionIdParams = z.infer<
  typeof itemDefinitionIdParamsSchema
>;

export const listAdminItemSpawnsQuerySchema = paginationQuerySchema.extend({
  eventId: z.uuid().optional(),
  mapKey: z.string().min(1).optional(),
  isActive: z
    .enum(["true", "false"])
    .transform((v) => v === "true")
    .optional(),
  itemType: itemTypeSchema.optional(),
});
export type ListAdminItemSpawnsQuery = z.infer<
  typeof listAdminItemSpawnsQuerySchema
>;

export const createAdminItemSpawnBodySchema = z.object({
  eventId: z.uuid(),
  itemDefinitionId: z.uuid(),
  mapKey: z.string().min(1),
  x: z.number(),
  y: z.number(),
  hint: z.string().min(1).optional(),
});
export type CreateAdminItemSpawnBody = z.infer<
  typeof createAdminItemSpawnBodySchema
>;

export const createAdminItemSpawnQuerySchema = z.object({
  allowDuplicate: z
    .enum(["true", "false"])
    .transform((v) => v === "true")
    .optional(),
});
export type CreateAdminItemSpawnQuery = z.infer<
  typeof createAdminItemSpawnQuerySchema
>;

export const updateAdminItemSpawnBodySchema = z.object({
  itemDefinitionId: z.uuid().optional(),
  mapKey: z.string().min(1).optional(),
  x: z.number().optional(),
  y: z.number().optional(),
  hint: z.string().min(1).optional(),
  isActive: z.boolean().optional(),
});
export type UpdateAdminItemSpawnBody = z.infer<
  typeof updateAdminItemSpawnBodySchema
>;

export const toggleAdminItemSpawnBodySchema = z.object({
  isActive: z.boolean(),
});
export type ToggleAdminItemSpawnBody = z.infer<
  typeof toggleAdminItemSpawnBodySchema
>;

export const itemSpawnIdParamsSchema = z.object({
  id: z.uuid(),
});
export type ItemSpawnIdParams = z.infer<typeof itemSpawnIdParamsSchema>;

export const adminLiveParamsSchema = z.object({
  eventId: z.uuid(),
});
export type AdminLiveParams = z.infer<typeof adminLiveParamsSchema>;

export const listAdminParticipantsQuerySchema = paginationQuerySchema.extend({
  eventId: z.uuid().optional(),
  search: z.string().trim().min(1).max(100).optional(),
});
export type ListAdminParticipantsQuery = z.infer<
  typeof listAdminParticipantsQuerySchema
>;

export const listAdminPrizeAwardsQuerySchema = paginationQuerySchema.extend({
  eventId: z.uuid(),
  status: prizeAwardStatusSchema.optional(),
});
export type ListAdminPrizeAwardsQuery = z.infer<
  typeof listAdminPrizeAwardsQuerySchema
>;

export const updateAdminPrizeAwardBodySchema = z.object({
  status: z.enum(["VERIFIED", "CLAIMED", "FORFEITED"]),
  winnerRealName: z.string().trim().min(1).max(120).optional(),
});
export type UpdateAdminPrizeAwardBody = z.infer<
  typeof updateAdminPrizeAwardBodySchema
>;

export const prizeAwardIdParamsSchema = z.object({
  id: z.uuid(),
});
export type PrizeAwardIdParams = z.infer<typeof prizeAwardIdParamsSchema>;

export const listAdminScoreTransactionsQuerySchema =
  paginationQuerySchema.extend({
    eventId: z.uuid().optional(),
    participantId: z.uuid().optional(),
    sourceType: scoreSourceTypeSchema.optional(),
    idempotencyKey: z.string().trim().min(1).max(200).optional(),
  });
export type ListAdminScoreTransactionsQuery = z.infer<
  typeof listAdminScoreTransactionsQuerySchema
>;

export const listAdminSessionsQuerySchema = paginationQuerySchema.extend({
  eventId: z.uuid().optional(),
  active: z
    .enum(["true", "false"])
    .transform((val) => val === "true")
    .optional(),
});
export type ListAdminSessionsQuery = z.infer<
  typeof listAdminSessionsQuerySchema
>;

export const adminSessionIdParamsSchema = z.object({
  id: z.uuid(),
});
export type AdminSessionIdParams = z.infer<
  typeof adminSessionIdParamsSchema
>;



export const adminUserSchema = z.object({
  id: z.string(),
  email: z.string(),
  displayName: z.string(),
});
export type AdminUser = z.infer<typeof adminUserSchema>;

export const adminLoginResponseSchema = z.object({
  user: adminUserSchema,
});
export type AdminLoginResponse = z.infer<typeof adminLoginResponseSchema>;

export const adminMeResponseSchema = z.object({
  user: adminUserSchema,
});
export type AdminMeResponse = z.infer<typeof adminMeResponseSchema>;

export const adminLogoutResponseSchema = z.object({
  loggedOut: z.literal(true),
});
export type AdminLogoutResponse = z.infer<
  typeof adminLogoutResponseSchema
>;

export const adminEventStatsDtoSchema = z.object({
  participantCount: z.number().int(),
  activeSessionCount: z.number().int(),
  artifactTotal: z.number().int(),
  artifactClaimed: z.number().int(),
});
export type AdminEventStatsDto = z.infer<
  typeof adminEventStatsDtoSchema
>;

export const adminEventDtoSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  startsAt: z.iso.datetime(),
  endsAt: z.iso.datetime(),
  status: eventStatusSchema,
  createdAt: z.iso.datetime(),
  stats: adminEventStatsDtoSchema,
});
export type AdminEventDto = z.infer<typeof adminEventDtoSchema>;

export const adminEventSnapshotResponseSchema = z.object({
  eventId: z.uuid(),
  snapshotCount: z.number().int(),
  awardCount: z.number().int(),
  capturedAt: z.iso.datetime(),
});
export type AdminEventSnapshotResponse = z.infer<
  typeof adminEventSnapshotResponseSchema
>;

export const adminItemDefinitionDtoSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  itemType: itemTypeSchema,
  iconKey: z.string(),
  description: z.string(),
  points: z.number().int(),
  usageCount: z.number().int(),
});
export type AdminItemDefinitionDto = z.infer<
  typeof adminItemDefinitionDtoSchema
>;

export const adminItemSpawnDtoSchema = z.object({
  id: z.uuid(),
  eventId: z.uuid(),
  itemDefinitionId: z.uuid(),
  itemDefinition: z.object({
    id: z.uuid(),
    name: z.string(),
    itemType: itemTypeSchema,
    iconKey: z.string(),
  }),
  mapKey: z.string(),
  x: z.number(),
  y: z.number(),
  hint: z.string(),
  isActive: z.boolean(),
  collectionCount: z.number().int(),
});
export type AdminItemSpawnDto = z.infer<typeof adminItemSpawnDtoSchema>;

export const adminBossDtoSchema = z.object({
  id: z.uuid(),
  eventId: z.uuid(),
  name: z.string(),
  minimumScore: z.number().int(),
  minimumArtifactCount: z.number().int(),
  rewardPoints: z.number().int(),
  encounterCount: z.number().int(),
});
export type AdminBossDto = z.infer<typeof adminBossDtoSchema>;

export const adminEventPrizeDtoSchema = z.object({
  id: z.uuid(),
  eventId: z.uuid(),
  rank: z.number().int(),
  prizeName: z.string(),
  awardCount: z.number().int(),
});
export type AdminEventPrizeDto = z.infer<
  typeof adminEventPrizeDtoSchema
>;

export const adminParticipantDtoSchema = z.object({
  id: z.uuid(),
  eventId: z.uuid(),
  displayName: z.string(),
  admissionId: z.string().nullable(),
  characterPreset: z.string(),
  scoreTotal: z.number().int(),
  joinedAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  session: z
    .object({
      id: z.uuid(),
      lastSeenAt: z.iso.datetime(),
      expiresAt: z.iso.datetime(),
      isActive: z.boolean(),
    })
    .nullable(),
});
export type AdminParticipantDto = z.infer<
  typeof adminParticipantDtoSchema
>;

export const adminSessionDtoSchema = z.object({
  id: z.uuid(),
  eventParticipantId: z.uuid(),
  participantDisplayName: z.string(),
  lastSeenAt: z.iso.datetime(),
  expiresAt: z.iso.datetime(),
  createdAt: z.iso.datetime(),
  isActive: z.boolean(),
});
export type AdminSessionDto = z.infer<typeof adminSessionDtoSchema>;

export const adminScoreTransactionDtoSchema = z.object({
  id: z.uuid(),
  eventParticipantId: z.uuid(),
  participantDisplayName: z.string(),
  sourceType: scoreSourceTypeSchema,
  sourceId: z.uuid(),
  sourceLabel: z.string(),
  idempotencyKey: z.string(),
  points: z.number().int(),
  createdAt: z.iso.datetime(),
});
export type AdminScoreTransactionDto = z.infer<
  typeof adminScoreTransactionDtoSchema
>;

export const adminArtifactClaimDtoSchema = z.object({
  id: z.uuid(),
  eventId: z.uuid(),
  eventParticipantId: z.uuid(),
  participantDisplayName: z.string(),
  itemSpawnId: z.uuid(),
  itemSpawn: z.object({
    mapKey: z.string(),
    itemDefinitionName: z.string(),
  }),
  claimedAt: z.iso.datetime(),
});
export type AdminArtifactClaimDto = z.infer<
  typeof adminArtifactClaimDtoSchema
>;

export const adminBossEncounterConsumedItemDtoSchema = z.object({
  itemDefinitionId: z.uuid(),
  name: z.string(),
  quantity: z.number().int(),
});
export type AdminBossEncounterConsumedItemDto = z.infer<
  typeof adminBossEncounterConsumedItemDtoSchema
>;

export const adminBossEncounterDtoSchema = z.object({
  id: z.uuid(),
  eventParticipantId: z.uuid(),
  participantDisplayName: z.string(),
  bossId: z.uuid(),
  bossName: z.string(),
  status: bossEncounterStatusSchema,
  startedAt: z.iso.datetime(),
  finishedAt: z.iso.datetime().nullable(),
  attemptCount: z.number().int(),
  consumedItems: z.array(adminBossEncounterConsumedItemDtoSchema),
});
export type AdminBossEncounterDto = z.infer<
  typeof adminBossEncounterDtoSchema
>;

export const adminPrizeAwardDtoSchema = z.object({
  id: z.uuid(),
  eventId: z.uuid(),
  eventPrizeId: z.uuid(),
  prizeName: z.string(),
  rank: z.number().int(),
  displayName: z.string(),
  finalScore: z.number().int(),
  winnerRealName: z.string().nullable(),
  status: prizeAwardStatusSchema,
  verifiedAt: z.iso.datetime().nullable(),
  claimedAt: z.iso.datetime().nullable(),
});
export type AdminPrizeAwardDto = z.infer<
  typeof adminPrizeAwardDtoSchema
>;
