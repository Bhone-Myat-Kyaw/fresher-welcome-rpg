import { z } from "zod";

export const itemDefinitionFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(100, "Max 100 characters"),
  itemType: z.enum(["NORMAL", "ARTIFACT"]),
  iconKey: z
    .string()
    .trim()
    .min(1, "Icon key is required")
    .max(100, "Max 100 characters"),
  description: z
    .string()
    .trim()
    .min(1, "Description is required")
    .max(2000, "Max 2000 characters"),
  points: z
    .number({ error: "Points is required" })
    .int("Must be a whole number")
    .min(0, "Min 0")
    .max(100_000, "Max 100000"),
});

export type ItemDefinitionFormValues = z.infer<typeof itemDefinitionFormSchema>;
