import { z } from "zod";

export const eventFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Name is required")
      .max(120, "Max 120 characters"),
    startsAt: z.string().min(1, "Start time is required"),
    endsAt: z.string().min(1, "End time is required"),
  })
  .refine(
    (data) =>
      new Date(data.endsAt).getTime() > new Date(data.startsAt).getTime(),
    {
      message: "End must be after start",
      path: ["endsAt"],
    },
  );

export type EventFormValues = z.infer<typeof eventFormSchema>;
