import { isApiError } from "@/services";

/* True when a failed request is worth simply sending again (no connection, rate limit, a fault on our side).
   Wrong passwords, bad fields and expired links are not: the person has to change something first.
   Same rule as ApiError.retryable, for code that holds an unknown error. */
export function canRetry(error: unknown): boolean {
  return isApiError(error) && error.retryable;
}
