/* Errors a route can throw; http.ts turns them into the JSON error shape (docs/02, section 1). */
export type ErrorCode =
  | "VALIDATION"
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "UNPROCESSABLE"
  | "RATE_LIMITED"
  | "PAYMENT_PROVIDER"
  | "INTERNAL";
