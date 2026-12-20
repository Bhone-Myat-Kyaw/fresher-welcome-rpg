import { z } from "zod";

export const eventPrizeFormSchema = z.object({
  rank: z
    .number({ error: "Rank is required" })
    .int("Must be a whole number")
    .min(1, "Min 1")
    .max(1_000, "Max 1000"),
  prizeName: z
    .string()
    .trim()
    .min(1, "Prize name is required")
    .max(120, "Max 120 characters"),
});

export type EventPrizeFormValues = z.infer<typeof eventPrizeFormSchema>;
