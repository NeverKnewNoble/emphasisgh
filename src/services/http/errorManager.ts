import type { ErrorListener as Listener } from "@/types/services";
import { ApiError } from "./ApiError";


class ErrorManager {
  private listeners = new Set<Listener>();

  /* Use in every service catch: `throw errorManager.handle(err, "CartService.addLine")` */
  handle(err: unknown, context: string): ApiError {
    const error = ApiError.from(err, context);
    if (error.code === "ABORTED") return error; // a cancelled request isn't a failure
    this.report(error);
    for (const listen of this.listeners) {
      try {
        listen(error);
      } catch {
        /* a broken listener must not hide the original error */
      }
    }
    return error;
  }

  /* subscribe from a client provider; returns the unsubscribe function */
  onError(listener: Listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /* the text to show a person, for any thrown value */
  message(err: unknown): string {
    return ApiError.from(err).message;
  }

  private report(error: ApiError) {
    if (process.env.NODE_ENV !== "production") {
      console.warn(`[api] ${error.context ?? "?"} → ${error.code} (${error.status}): ${error.message}`, error.fields, error.cause ?? "");
    }
    /* production: send INTERNAL / BAD_RESPONSE / NETWORK to monitoring here */
  }
}

export const errorManager = new ErrorManager();
