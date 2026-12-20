import { z } from "zod";
import {
  adminEventStatsDtoSchema,
  type AdminEventStatsDto,
} from "./admin.js";
import { eventStatusSchema, scoreSourceTypeSchema } from "./enums.js";

export const adminLiveStatsSchema = adminEventStatsDtoSchema.partial();
export type AdminLiveStats = Partial<AdminEventStatsDto>;

export const adminLiveFrameConnectedSchema = z.object({
  type: z.literal("CONNECTED"),
  eventId: z.uuid(),
  stats: adminEventStatsDtoSchema,
  serverTime: z.iso.datetime(),
});
export type AdminLiveFrameConnected = z.infer<
  typeof adminLiveFrameConnectedSchema
>;

export const adminLiveFrameSessionStartedSchema = z.object({
  type: z.literal("SESSION_STARTED"),
  sessionId: z.uuid(),
  eventParticipantId: z.uuid(),
  displayName: z.string(),
  startedAt: z.iso.datetime(),
  stats: adminLiveStatsSchema,
});
export type AdminLiveFrameSessionStarted = z.infer<
  typeof adminLiveFrameSessionStartedSchema
>;

export const adminLiveFrameSessionEndedSchema = z.object({
  type: z.literal("SESSION_ENDED"),
  sessionId: z.uuid(),
  eventParticipantId: z.uuid(),
  displayName: z.string(),
  reason: z.enum(["LOGOUT", "EXPIRED", "FORCED"]),
  endedAt: z.iso.datetime(),
  stats: adminLiveStatsSchema,
});
export type AdminLiveFrameSessionEnded = z.infer<
  typeof adminLiveFrameSessionEndedSchema
>;

export const adminLiveFrameArtifactClaimedSchema = z.object({
  type: z.literal("ARTIFACT_CLAIMED"),
  artifactName: z.string(),
  claimedByName: z.string(),
  claimedAt: z.iso.datetime(),
  remainingArtifacts: z.number().int(),
  stats: adminLiveStatsSchema,
});
export type AdminLiveFrameArtifactClaimed = z.infer<
  typeof adminLiveFrameArtifactClaimedSchema
>;

export const adminLiveFrameScoreUpdatedSchema = z.object({
  type: z.literal("SCORE_UPDATED"),
  eventParticipantId: z.uuid(),
  displayName: z.string(),
  delta: z.number().int(),
  scoreTotal: z.number().int(),
  sourceType: scoreSourceTypeSchema,
  sourceLabel: z.string(),
});
export type AdminLiveFrameScoreUpdated = z.infer<
  typeof adminLiveFrameScoreUpdatedSchema
>;

export const adminLiveFrameEventStatusChangedSchema = z.object({
  type: z.literal("EVENT_STATUS_CHANGED"),
  eventId: z.uuid(),
  status: eventStatusSchema,
  changedAt: z.iso.datetime(),
});
export type AdminLiveFrameEventStatusChanged = z.infer<
  typeof adminLiveFrameEventStatusChangedSchema
>;

export const adminLiveFrameHeartbeatSchema = z.object({
  type: z.literal("HEARTBEAT"),
  serverTime: z.iso.datetime(),
});
export type AdminLiveFrameHeartbeat = z.infer<
  typeof adminLiveFrameHeartbeatSchema
>;

export const adminLiveFrameErrorSchema = z.object({
  type: z.literal("ERROR"),
  code: z.string(),
  message: z.string(),
});
export type AdminLiveFrameError = z.infer<
  typeof adminLiveFrameErrorSchema
>;

export const adminLiveFrameSchema = z.discriminatedUnion("type", [
  adminLiveFrameConnectedSchema,
  adminLiveFrameSessionStartedSchema,
  adminLiveFrameSessionEndedSchema,
  adminLiveFrameArtifactClaimedSchema,
  adminLiveFrameScoreUpdatedSchema,
  adminLiveFrameEventStatusChangedSchema,
  adminLiveFrameHeartbeatSchema,
  adminLiveFrameErrorSchema,
]);

export type AdminLiveFrame =
  | AdminLiveFrameConnected
  | AdminLiveFrameSessionStarted
  | AdminLiveFrameSessionEnded
  | AdminLiveFrameArtifactClaimed
  | AdminLiveFrameScoreUpdated
  | AdminLiveFrameEventStatusChanged
  | AdminLiveFrameHeartbeat
  | AdminLiveFrameError;

export type AdminLiveActivityFrame =
  | AdminLiveFrameSessionStarted
  | AdminLiveFrameSessionEnded
  | AdminLiveFrameArtifactClaimed
  | AdminLiveFrameScoreUpdated
  | AdminLiveFrameEventStatusChanged;
