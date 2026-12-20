import dotenv from "dotenv";
import { z } from "zod";
import { logger } from "../shared/logger.js";

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  PORT: z.coerce.number().int().positive().default(4000),

  TRUST_PROXY: z.coerce.number().int().min(0).default(0),

  CORS_ORIGIN: z.string().default("http://localhost:5173"),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  DIRECT_URL: z.string().min(1, "DIRECT_URL is required"),
  ADMIN_PASSWORD: z.string().min(1, "ADMIN_PASSWORD is required"),
  COOKIE_SECRET: z.string().min(1, "COOKIE_SECRET is required"),
  ADMIN_EMAIL: z.string().min(1, "ADMIN_EMAIL is required"),
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
  RATE_LIMIT_SESSION_WINDOW_MS: z.coerce
    .number()
    .int()
    .positive()
    .default(60_000),
  RATE_LIMIT_SESSION_MAX: z.coerce.number().int().positive().default(60),
  RATE_LIMIT_ADMIN_LOGIN_WINDOW_MS: z.coerce
    .number()
    .int()
    .positive()
    .default(15 * 60_000),
  RATE_LIMIT_ADMIN_LOGIN_MAX: z.coerce.number().int().positive().default(10),
  SHUTDOWN_TIMEOUT_MS: z.coerce.number().int().positive().default(10_000),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  logger.error("invalid_environment_variables", {
    fields: parsed.error.flatten().fieldErrors,
  });

  process.exit(1);
}

const corsOrigins = parsed.data.CORS_ORIGIN.split(",")
  .map((origin) => origin.trim())
  .filter((origin) => origin.length > 0);

if (
  corsOrigins.length === 0 ||
  corsOrigins.includes("*") ||
  corsOrigins.some((origin) => {
    try {
      return new URL(origin).origin !== origin;
    } catch {
      return true;
    }
  })
) {
  logger.error("invalid_environment_variables", {
    fields: {
      CORS_ORIGIN: [
        "CORS_ORIGIN must be a comma-separated list of origins (scheme://host[:port]) and cannot contain '*'.",
      ],
    },
  });

  process.exit(1);
}

export const env = {
  ...parsed.data,
  CORS_ORIGINS: corsOrigins,
};
