import type { NextFunction, Request, RequestHandler, Response } from "express";
import { sendError } from "./http-response.js";
import type { Logger } from "./logger.js";
import { getRequestId } from "./request-id.middleware.js";

export type RateLimiterOptions = {

  name: string;
  windowMs: number;

  limit: number;
  now?: (() => number) | undefined;

  maxEntries?: number | undefined;
  logger?: Logger | undefined;
};

type RateLimitBucket = {
  count: number;
  resetAt: number;
};

export const createRateLimiter = ({
  name,
  windowMs,
  limit,
  now = () => Date.now(),
  maxEntries = 10_000,
  logger,
}: RateLimiterOptions): RequestHandler => {
  const buckets = new Map<string, RateLimitBucket>();

  const pruneExpired = (currentTime: number): void => {
    for (const [key, bucket] of buckets) {
      if (bucket.resetAt <= currentTime) {
        buckets.delete(key);
      }
    }
  };

  return (req: Request, res: Response, next: NextFunction): void => {
    const currentTime = now();
    const key = req.ip ?? req.socket.remoteAddress ?? "unknown";

    let bucket = buckets.get(key);
    if (bucket === undefined || bucket.resetAt <= currentTime) {
      if (buckets.size >= maxEntries) {
        pruneExpired(currentTime);
      }
      if (buckets.size >= maxEntries && !buckets.has(key)) {
        const oldestKey = buckets.keys().next().value;
        if (oldestKey !== undefined) {
          buckets.delete(oldestKey);
        }
      }
      bucket = { count: 0, resetAt: currentTime + windowMs };
      buckets.set(key, bucket);
    }

    bucket.count += 1;

    const remaining = Math.max(0, limit - bucket.count);
    const resetSeconds = Math.max(
      1,
      Math.ceil((bucket.resetAt - currentTime) / 1000),
    );

    res.setHeader("RateLimit-Limit", String(limit));
    res.setHeader("RateLimit-Remaining", String(remaining));
    res.setHeader("RateLimit-Reset", String(resetSeconds));

    if (bucket.count > limit) {
      res.setHeader("Retry-After", String(resetSeconds));
      logger?.warn("rate_limit_exceeded", {
        requestId: getRequestId(res),
        limiter: name,
        method: req.method,
        path: req.path,
      });
      sendError(res, 429, {
        code: "RATE_LIMITED",
        message: "Too many requests. Please try again later.",
        details: { retryAfterSeconds: resetSeconds },
      });
      return;
    }

    next();
  };
};
