import { ERROR_CODES, type ErrorCode } from "@/shared/types/errors";

export class ApiError extends Error {
  readonly code: ErrorCode;
  readonly status: number;
  readonly details: Record<string, unknown>;

  constructor(params: {
    code: ErrorCode;
    message: string;
    status: number;
    details?: Record<string, unknown>;
  }) {
    super(params.message);
    this.name = "ApiError";
    this.code = params.code;
    this.status = params.status;
    this.details = params.details ?? {};
  }

  is<K extends keyof typeof ERROR_CODES>(code: K): boolean {
    return this.code === ERROR_CODES[code];
  }
}
