import cors, { type CorsOptions } from "cors";
import { REQUEST_ID_HEADER } from "./request-id.middleware.js";

export const RATE_LIMIT_EXPOSED_HEADERS = [
  "Retry-After",
  "RateLimit-Limit",
  "RateLimit-Remaining",
  "RateLimit-Reset",
] as const;

export const createCorsOptions = (
  allowedOrigins: readonly string[],
): CorsOptions => {
  const allowlist = new Set(allowedOrigins);

  return {
    origin: (origin, callback) => {


      if (origin === undefined || allowlist.has(origin)) {
        callback(null, true);
        return;
      }
      callback(null, false);
    },
    credentials: true,
    exposedHeaders: [REQUEST_ID_HEADER, ...RATE_LIMIT_EXPOSED_HEADERS],
  };
};

export const createCorsMiddleware = (allowedOrigins: readonly string[]) =>
  cors(createCorsOptions(allowedOrigins));
