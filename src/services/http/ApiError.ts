import type { ErrorCode } from "@/types/api/errors";
import type { ApiErrorCode } from "@/types/services";


export class ApiError extends Error {
  constructor(
    readonly code: ApiErrorCode,
    message: string,
    /* HTTP status; 0 when the request never got an answer */
    readonly status: number,
    /* per-field messages from a 400/409/422, e.g. { phone: "Enter a phone number" } */
    readonly fields: Record<string, string> = {},
    /* where it was raised, e.g. "CartService.addLine" (set by errorManager) */
    public context?: string,
    readonly cause?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }

  is(...codes: ApiErrorCode[]) {
    return codes.includes(this.code);
  }

  /* the message for one form field, if the server flagged it */
  field(name: string): string | undefined {
    return this.fields[name];
  }

  get hasFieldErrors() {
    return Object.keys(this.fields).length > 0;
  }

  /* 401: send the user to sign in */
  get needsSignIn() {
    return this.code === "UNAUTHENTICATED";
  }

  /* worth offering a "Try again" button */
  get retryable() {
    return this.is("NETWORK", "RATE_LIMITED", "PAYMENT_PROVIDER", "INTERNAL");
  }

  /* reads a non-2xx Response that carries { error: { code, message, fields } } */
  static async fromResponse(res: Response): Promise<ApiError> {
    try {
      const json = (await res.json()) as { error?: { code?: ErrorCode; message?: string; fields?: Record<string, string> } };
      if (json?.error?.code) {
        return new ApiError(json.error.code, json.error.message ?? "Something went wrong.", res.status, json.error.fields ?? {});
      }
    } catch {
      /* not JSON (proxy page, 405 from Next, …) */
    }
    return new ApiError(
      res.status >= 500 ? "INTERNAL" : "BAD_RESPONSE",
      res.status === 405 ? "That action isn't available." : "Something went wrong. Please try again.",
      res.status,
    );
  }

  /* anything thrown → ApiError (already one: returned as is) */
  static from(err: unknown, context?: string): ApiError {
    if (err instanceof ApiError) {
      err.context ??= context;
      return err;
    }
    if (err instanceof DOMException && err.name === "AbortError") {
      return new ApiError("ABORTED", "The request was cancelled.", 0, {}, context, err);
    }
    if (err instanceof TypeError) {
      /* fetch() rejects with TypeError when the network is down or the request was blocked */
      return new ApiError("NETWORK", "Check your internet connection and try again.", 0, {}, context, err);
    }
    return new ApiError("INTERNAL", "Something went wrong. Please try again.", 0, {}, context, err);
  }
}

export const isApiError = (err: unknown): err is ApiError => err instanceof ApiError;
