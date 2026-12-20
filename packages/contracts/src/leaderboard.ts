import { z } from "zod";

export const leaderboardQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
export type LeaderboardQuery = z.infer<typeof leaderboardQuerySchema>;

export const leaderboardEntryDtoSchema = z.object({
  rank: z.number().int(),
  participantId: z.uuid(),
  displayName: z.string(),
  characterPreset: z.string(),
  scoreTotal: z.number().int(),
});
export type LeaderboardEntryDto = z.infer<typeof leaderboardEntryDtoSchema>;

export const leaderboardResponseSchema = z.object({
  eventId: z.uuid(),
  activePlayerCount: z.number().int(),
  entries: z.array(leaderboardEntryDtoSchema),
});
export type LeaderboardResponse = z.infer<typeof leaderboardResponseSchema>;
