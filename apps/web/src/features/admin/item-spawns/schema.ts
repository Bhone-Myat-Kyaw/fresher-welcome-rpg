import { z } from "zod";

export const spawnFormSchema = z.object({
  itemDefinitionId: z.string().min(1, "Select an item definition"),
  mapKey: z
    .string()
    .trim()
    .min(1, "Map is required")
    .max(100, "Max 100 characters"),
  x: z
    .number({ error: "X is required" })
    .int("Must be a whole number")
    .min(0, "Min 0")
    .max(100_000, "Max 100000"),
  y: z
    .number({ error: "Y is required" })
    .int("Must be a whole number")
    .min(0, "Min 0")
    .max(100_000, "Max 100000"),
  hint: z.string().max(200, "Max 200 characters"),
});

export type SpawnFormValues = z.infer<typeof spawnFormSchema>;
