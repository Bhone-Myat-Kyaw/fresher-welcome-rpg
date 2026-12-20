import { z } from "zod";
import { characterPresetSchema } from "./enums.js";

export const joinEventBodySchema = z.object({
  eventId: z.uuid(),
  displayName: z.string().trim().min(1).max(30),
  admissionId: z.string().trim().min(1).max(50).optional(),
  characterPreset: characterPresetSchema.default("student_a"),
});
export type JoinEventBody = z.infer<typeof joinEventBodySchema>;
export type JoinEventBodyInput = z.input<typeof joinEventBodySchema>;

export const resumeSessionBodySchema = z.object({
  participantId: z.uuid(),
  recoveryToken: z.string().min(16),
});
export type ResumeSessionBody = z.infer<typeof resumeSessionBodySchema>;

export const sessionIdParamsSchema = z.object({
  sessionId: z.uuid(),
});
export type SessionIdParams = z.infer<typeof sessionIdParamsSchema>;

export const participantDtoSchema = z.object({
  id: z.uuid(),
  eventId: z.uuid(),
  displayName: z.string(),
  admissionId: z.string().nullable(),
  characterPreset: z.string(),
  scoreTotal: z.number().int(),
});
export type ParticipantDto = z.infer<typeof participantDtoSchema>;

export const sessionDtoSchema = z.object({
  id: z.uuid(),
  lastSeenAt: z.iso.datetime(),
  expiresAt: z.iso.datetime(),
  heartbeatIntervalMs: z.number().int(),
});
export type SessionDto = z.infer<typeof sessionDtoSchema>;

export const joinSessionResponseSchema = z.object({
  participant: participantDtoSchema,
  session: sessionDtoSchema,
  recoveryToken: z.string(),
});
export type JoinSessionResponse = z.infer<typeof joinSessionResponseSchema>;

export const resumeSessionResponseSchema = z.object({
  participant: participantDtoSchema,
  session: sessionDtoSchema,
});
export type ResumeSessionResponse = z.infer<
  typeof resumeSessionResponseSchema
>;

export const heartbeatResponseSchema = z.object({
  sessionId: z.uuid(),
  expiresAt: z.iso.datetime(),
});
export type HeartbeatResponse = z.infer<typeof heartbeatResponseSchema>;

export const endSessionResponseSchema = z.object({
  ended: z.literal(true),
});
export type EndSessionResponse = z.infer<typeof endSessionResponseSchema>;
