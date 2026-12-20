import type { NextFunction, Request, Response } from "express";
import type { z } from "zod";
import { sendError } from "./http-response.js";
import { validateSchema } from "./validate.js";

export type ValidatedData<
  TBody extends z.ZodType | undefined = undefined,
  TQuery extends z.ZodType | undefined = undefined,
  TParams extends z.ZodType | undefined = undefined,
> = {
  body: TBody extends z.ZodType ? z.infer<TBody> : unknown;
  query: TQuery extends z.ZodType ? z.infer<TQuery> : unknown;
  params: TParams extends z.ZodType ? z.infer<TParams> : unknown;
};

export const validateRequest = <
  TBody extends z.ZodType | undefined = undefined,
  TQuery extends z.ZodType | undefined = undefined,
  TParams extends z.ZodType | undefined = undefined,
>(schemas: {
  body?: TBody;
  query?: TQuery;
  params?: TParams;
}) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const validated: Record<string, unknown> = {};

    if (schemas.params) {
      const result = validateSchema(schemas.params, req.params);
      if (!result.ok) {
        sendError(res, 400, {
          code: "VALIDATION_FAILED",
          message: "Invalid route parameters.",
          details: result.error.issues,
        });
        return;
      }
      validated.params = result.data;
    }

    if (schemas.query) {
      const result = validateSchema(schemas.query, req.query);
      if (!result.ok) {
        sendError(res, 400, {
          code: "VALIDATION_FAILED",
          message: "Invalid query parameters.",
          details: result.error.issues,
        });
        return;
      }
      validated.query = result.data;
    }

    if (schemas.body) {
      const result = validateSchema(schemas.body, req.body);
      if (!result.ok) {
        sendError(res, 400, {
          code: "VALIDATION_FAILED",
          message: "Invalid request payload.",
          details: result.error.issues,
        });
        return;
      }
      validated.body = result.data;
    }

    res.locals.validated = validated;
    next();
  };
};
