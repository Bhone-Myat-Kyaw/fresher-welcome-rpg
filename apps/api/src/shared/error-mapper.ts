import type { Response } from "express";
import type { ErrorCode } from "@fresher/contracts";
import { sendError } from "./http-response.js";

export type ErrorResponseSpec = {
  readonly status: number;
  readonly message: string;
  readonly code?: ErrorCode;
  readonly details?: unknown;
};

export type ErrorMapperTable<TError extends { readonly type: string }> = {
  readonly [K in TError["type"]]: (
    error: Extract<TError, { readonly type: K }>,
  ) => ErrorResponseSpec;
};

export const createErrorHandler =
  <TError extends { readonly type: string }>(
    table: ErrorMapperTable<TError>,
  ) =>
  (res: Response, error: TError): void => {
    const map = (
      table as unknown as Readonly<
        Record<string, (e: TError) => ErrorResponseSpec>
      >
    )[error.type];
    if (!map) {
      throw new Error(`Unhandled error type: ${error.type}`);
    }
    const { status, message, code, details } = map(error);
    const payload = {
      code: code ?? error.type,
      message,
    };
    sendError(
      res,
      status,
      details === undefined ? payload : { ...payload, details },
    );
  };
