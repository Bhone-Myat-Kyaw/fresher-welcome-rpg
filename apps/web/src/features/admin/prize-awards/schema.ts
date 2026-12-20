import { z } from "zod";

export const prizeAwardVerifySchema = z.object({
  winnerRealName: z
    .string()
    .trim()
    .min(1, "Winner real name is required")
    .max(120, "Max 120 characters"),
});

export type PrizeAwardVerifyFormValues = z.infer<typeof prizeAwardVerifySchema>;
