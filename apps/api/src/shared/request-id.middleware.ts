import { randomUUID } from "node:crypto";
import type { NextFunction, Request, Response } from "express";

export const REQUEST_ID_HEADER = "X-Request-Id";

const REQUEST_ID_PATTERN = /^[A-Za-z0-9._-]{1,128}$/;

export const getRequestId = (res: Response): string | undefined => {
  const requestId: unknown = res.locals.requestId;
  return typeof requestId === "string" ? requestId : undefined;
};

export const requestIdMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  const incoming = req.get(REQUEST_ID_HEADER);
  const requestId =
    incoming !== undefined && REQUEST_ID_PATTERN.test(incoming)
      ? incoming
      : randomUUID();

  res.locals.requestId = requestId;
  res.setHeader(REQUEST_ID_HEADER, requestId);
  next();
};
