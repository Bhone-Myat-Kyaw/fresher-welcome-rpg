import { z } from "zod";

export const healthResponseSchema = z.object({
  status: z.string(),
  database: z.string(),
  environment: z.string(),
  timestamp: z.iso.datetime(),
});
export type HealthResponse = z.infer<typeof healthResponseSchema>;

export const healthLiveResponseSchema = z.object({
  status: z.string(),
  environment: z.string(),
  timestamp: z.iso.datetime(),
});
export type HealthLiveResponse = z.infer<typeof healthLiveResponseSchema>;
