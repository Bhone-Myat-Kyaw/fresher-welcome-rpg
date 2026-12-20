import { z } from "zod";

const rawEnvSchema = z.object({

  VITE_API_URL: z
    .string()
    .trim()
    .refine((value) => value.length === 0 || z.url().safeParse(value).success, {
      message:
        "VITE_API_URL must be an absolute URL or empty for same-origin requests.",
    })
    .optional(),
  VITE_EVENT_ID: z.uuid().optional(),
  VITE_BOSS_GATE_X: z.coerce.number().finite().optional(),
  VITE_BOSS_GATE_Y: z.coerce.number().finite().optional(),
});

const parsed = rawEnvSchema.safeParse(import.meta.env);

if (!parsed.success) {
  const issues = parsed.error.issues
    .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
    .join("; ");
  throw new Error(`Invalid web environment configuration: ${issues}`);
}


export const env = parsed.data;

export function requireEventId(): string {
  if (!env.VITE_EVENT_ID) {
    throw new Error(
      "VITE_EVENT_ID is not configured. Add it to apps/web/.env (see apps/web/.env.example).",
    );
  }
  return env.VITE_EVENT_ID;
}

export function requireBossGatePosition(): { x: number; y: number } {
  if (env.VITE_BOSS_GATE_X == null || env.VITE_BOSS_GATE_Y == null) {
    throw new Error(
      "VITE_BOSS_GATE_X and VITE_BOSS_GATE_Y must be configured in apps/web/.env (see apps/web/.env.example).",
    );
  }
  return { x: env.VITE_BOSS_GATE_X, y: env.VITE_BOSS_GATE_Y };
}
