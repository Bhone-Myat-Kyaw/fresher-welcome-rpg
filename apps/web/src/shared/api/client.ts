import { z } from "zod";
import {
  ERROR_CODES,
  apiErrorBodySchema,
  type ApiErrorBody,
} from "@fresher/contracts";
import { ApiError } from "./ApiError";
import { env } from "@/shared/env";

const API_BASE_URL = env.VITE_API_URL ?? "";





export function apiUrl(path: string): string {
  const base =
    API_BASE_URL ||
    (typeof window !== "undefined"
      ? window.location.origin
      : "http://localhost");

  return new URL(path, base).toString();
}

export type { ApiErrorBody };

export type QueryParams = Record<
  string,
  string | number | boolean | undefined | null
>;

export type RequestOptions<S extends z.ZodType> = {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
  query?: QueryParams;
  signal?: AbortSignal;
  schema: S;
};

const envelopeSchema = z.union([
  z.object({
    ok: z.literal(true),
    data: z.unknown(),
  }),
  z.object({
    ok: z.literal(false),
    error: apiErrorBodySchema,
  }),
]);

const NON_SESSION_401_CODES: ReadonlySet<string> = new Set([
  ERROR_CODES.INVALID_RECOVERY_TOKEN,
  ERROR_CODES.UNAUTHENTICATED,
  ERROR_CODES.INVALID_CREDENTIALS,
]);

let sessionExpiredHandler: ((error: ApiError) => void) | null = null;

export function isSessionExpiredError(error: unknown): error is ApiError {
  if (!(error instanceof ApiError)) return false;
  if (
    error.code === ERROR_CODES.SESSION_EXPIRED ||
    error.code === ERROR_CODES.SESSION_NOT_FOUND
  ) {
    return true;
  }
  return error.status === 401 && !NON_SESSION_401_CODES.has(error.code);
}

export function setSessionExpiredHandler(
  handler: ((error: ApiError) => void) | null,
): () => void {
  sessionExpiredHandler = handler;
  return () => {
    if (sessionExpiredHandler === handler) {
      sessionExpiredHandler = null;
    }
  };
}

export function getApiErrorMessage(error: unknown, fallback: string): string {
  return error instanceof ApiError ? error.message : fallback;
}

export async function apiFetch<S extends z.ZodType>(
  path: string,
  opts: RequestOptions<S>,
): Promise<z.infer<S>> {
  const { method = "GET", body, query, signal, schema } = opts;

  const url = new URL(apiUrl(path));
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === null || value === "") continue;
      url.searchParams.set(key, String(value));
    }
  }

  let response: Response;
  try {
    response = await fetch(url.toString(), {
      method,
      credentials: "include",
      headers:
        body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (cause) {
    if (cause instanceof DOMException && cause.name === "AbortError") {
      throw cause;
    }
    throw new ApiError({
      code: ERROR_CODES.NETWORK_ERROR,
      message: "Could not reach the server.",
      status: 0,
      details: { cause: String(cause) },
    });
  }

  const raw = await response.text();
  if (!raw) {
    throw new ApiError({
      code: ERROR_CODES.INTERNAL_ERROR,
      message: `Empty response from ${method} ${path}`,
      status: response.status,
    });
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(raw);
  } catch {
    throw new ApiError({
      code: ERROR_CODES.INTERNAL_ERROR,
      message: "Server returned malformed JSON.",
      status: response.status,
      details: { raw: raw.slice(0, 200) },
    });
  }

  const envelope = envelopeSchema.safeParse(parsedJson);
  if (!envelope.success) {
    throw new ApiError({
      code: ERROR_CODES.INTERNAL_ERROR,
      message: "Server returned an invalid response envelope.",
      status: response.status,
      details: { issues: envelope.error.issues },
    });
  }

  if (!envelope.data.ok) {
    const apiError = new ApiError({
      code: envelope.data.error.code,
      message: envelope.data.error.message,
      status: response.status,
      details: envelope.data.error.details as
        | Record<string, unknown>
        | undefined,
    });

    if (isSessionExpiredError(apiError)) {
      sessionExpiredHandler?.(apiError);
    }

    throw apiError;
  }

  const parsedData = schema.safeParse(envelope.data.data);
  if (!parsedData.success) {
    throw new ApiError({
      code: ERROR_CODES.INTERNAL_ERROR,
      message: `Server returned an invalid response for ${path}.`,
      status: response.status,
      details: { issues: parsedData.error.issues },
    });
  }

  return parsedData.data;
}
