import { z } from "zod";
import type { ValidationIssue } from "@fresher/contracts";
import { Result, ok, err } from "./result.js";

export type { ValidationIssue } from "@fresher/contracts";

export type ValidationFailure = {
  readonly type: "VALIDATION_FAILED";
  readonly issues: ReadonlyArray<ValidationIssue>;
};

export const validateSchema = <TSchema extends z.ZodType>(
  schema: TSchema,
  input: unknown,
): Result<z.infer<TSchema>, ValidationFailure> => {
  const parsed = schema.safeParse(input);

  if (!parsed.success) {
    return err({
      type: "VALIDATION_FAILED",
      issues: parsed.error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      })),
    });
  }

  return ok(parsed.data);
};
