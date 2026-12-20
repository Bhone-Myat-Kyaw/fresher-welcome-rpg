import { z } from "zod";

export const claimArtifactBodySchema = z.object({
  sessionId: z.uuid(),
  itemSpawnId: z.uuid(),
});
export type ClaimArtifactBody = z.infer<typeof claimArtifactBodySchema>;

export const artifactSpawnDtoSchema = z.object({
  itemSpawnId: z.uuid(),
  mapKey: z.string(),
  name: z.string(),
  description: z.string(),
  points: z.number().int(),
  isClaimed: z.boolean(),
  claimedByName: z.string().nullable(),
  claimedAt: z.iso.datetime().nullable(),
});
export type ArtifactSpawnDto = z.infer<typeof artifactSpawnDtoSchema>;

export const eventArtifactsResponseSchema = z.object({
  totalArtifacts: z.number().int(),
  remainingArtifacts: z.number().int(),
  artifacts: z.array(artifactSpawnDtoSchema),
});
export type EventArtifactsResponse = z.infer<
  typeof eventArtifactsResponseSchema
>;

export const claimArtifactResponseSchema = z.object({
  claimId: z.uuid(),
  itemSpawnId: z.uuid(),
  artifact: z.object({
    id: z.uuid(),
    name: z.string(),
    description: z.string(),
    iconKey: z.string(),
    pointsAwarded: z.number().int(),
  }),
  claimedByName: z.string(),
  remainingArtifacts: z.number().int(),
  scoreTotal: z.number().int(),
  claimedAt: z.iso.datetime(),
});
export type ClaimArtifactResponse = z.infer<
  typeof claimArtifactResponseSchema
>;
