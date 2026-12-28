/* Errors a route can throw; http.ts turns them into the JSON error shape (docs/02, section 1). */
import type { ErrorCode } from "@/types/api/errors";

const STATUS: Record<ErrorCode, number> = {
  VALIDATION: 400,
  UNAUTHENTICATED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE: 422,
  RATE_LIMITED: 429,
  PAYMENT_PROVIDER: 502,
  INTERNAL: 500,
};

export class ApiError extends Error {
  readonly status: number;
  constructor(
    readonly code: ErrorCode,
    message: string,
    readonly fields?: Record<string, string>,
  ) {
    super(message);
    this.status = STATUS[code];
  }
}

export const notFound = (what = "That item") => new ApiError("NOT_FOUND", `${what} was not found.`);
export const conflict = (message: string, fields?: Record<string, string>) => new ApiError("CONFLICT", message, fields);
export const unprocessable = (message: string, fields?: Record<string, string>) =>
  new ApiError("UNPROCESSABLE", message, fields);
