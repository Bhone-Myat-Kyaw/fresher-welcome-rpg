import { z } from "zod";

export const worldEventStreamParamsSchema = z.object({
  eventId: z.uuid(),
});

export const worldConnectedSseEventSchema = z.object({
  eventId: z.uuid(),
});
export type WorldConnectedSseEvent = z.infer<
  typeof worldConnectedSseEventSchema
>;

export const artifactClaimedSseEventSchema = z.object({
  type: z.literal("ARTIFACT_CLAIMED"),
  eventId: z.uuid(),
  itemSpawnId: z.uuid().optional(),
  artifactName: z.string(),
  claimedByName: z.string(),
  remainingArtifacts: z.number().int(),
  claimedAt: z.iso.datetime(),
});
export type ArtifactClaimedSseEvent = z.infer<
  typeof artifactClaimedSseEventSchema
>;
