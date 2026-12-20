import { Request, Response, NextFunction } from "express";
import { env } from "../config/env.js";
import { sendError } from "./http-response.js";
import { logger } from "./logger.js";
import { getRequestId } from "./request-id.middleware.js";

export const notFoundHandler = (req: Request, res: Response): void => {
  sendError(res, 404, {
    code: "ROUTE_NOT_FOUND",
    message: `Cannot ${req.method} ${req.path}`,
  });
};

const getBodyParserErrorType = (error: unknown): string | undefined => {
  if (typeof error !== "object" || error === null) {
    return undefined;
  }
  const type = (error as { type?: unknown }).type;
  return typeof type === "string" ? type : undefined;
};

export const unexpectedErrorHandler = (
  error: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
): void => {
  const bodyParserErrorType = getBodyParserErrorType(error);

  if (bodyParserErrorType === "entity.parse.failed") {
    sendError(res, 400, {
      code: "VALIDATION_FAILED",
      message: "Invalid JSON request body.",
      details: [{ path: "", message: "Request body must be valid JSON." }],
    });
    return;
  }

  if (bodyParserErrorType === "entity.too.large") {
    sendError(res, 413, {
      code: "PAYLOAD_TOO_LARGE",
      message: "Request body is too large.",
    });
    return;
  }

  logger.error("unhandled_error", {
    requestId: getRequestId(res),
    method: req.method,
    path: req.path,
    error,
  });

  const message =
    env.NODE_ENV === "production"
      ? "An unexpected internal error occurred."
      : error instanceof Error
        ? error.message
        : "Unknown error";

  sendError(res, 500, {
    code: "INTERNAL_SERVER_ERROR",
    message,
  });
};
