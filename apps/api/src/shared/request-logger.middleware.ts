import type { NextFunction, Request, Response } from "express";
import type { Logger } from "./logger.js";
import { getRequestId } from "./request-id.middleware.js";

export type RequestLoggerDeps = {
  logger: Logger;
  now?: (() => number) | undefined;
};

export const createRequestLoggerMiddleware = ({
  logger,
  now = () => Date.now(),
}: RequestLoggerDeps) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const startedAt = now();

    res.on("finish", () => {
      const context = {
        requestId: getRequestId(res),
        method: req.method,
        path: req.path,
        status: res.statusCode,
        durationMs: now() - startedAt,
      };

      if (res.statusCode >= 500) {
        logger.error("http_request", context);
      } else if (res.statusCode >= 400) {
        logger.warn("http_request", context);
      } else {
        logger.info("http_request", context);
      }
    });

    next();
  };
};
