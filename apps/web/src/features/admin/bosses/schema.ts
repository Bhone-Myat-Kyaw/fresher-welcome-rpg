import { z } from "zod";

export const bossFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(100, "Max 100 characters"),
  minimumScore: z
    .number({ error: "Minimum score is required" })
    .int("Must be a whole number")
    .min(0, "Min 0")
    .max(1_000_000, "Max 1000000"),
  minimumArtifactCount: z
    .number({ error: "Minimum artifact count is required" })
    .int("Must be a whole number")
    .min(0, "Min 0")
    .max(1_000, "Max 1000"),
  rewardPoints: z
    .number({ error: "Reward points is required" })
    .int("Must be a whole number")
    .min(0, "Min 0")
    .max(1_000_000, "Max 1000000"),
});

export type BossFormValues = z.infer<typeof bossFormSchema>;
