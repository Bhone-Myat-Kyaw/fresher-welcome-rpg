import type { Response } from "express";
import type { ApiErrorBody } from "@fresher/contracts";

export type { ApiErrorBody } from "@fresher/contracts";

export const sendSuccess = <TData>(
  res: Response,
  data: TData,
  status = 200,
): void => {
  res.status(status).json({
    ok: true,
    data,
  });
};

export const sendError = (
  res: Response,
  status: number,
  payload: ApiErrorBody,
): void => {
  res.status(status).json({
    ok: false,
    error: payload,
  });
};
