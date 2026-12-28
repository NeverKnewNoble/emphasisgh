/* Types for the browser API client (src/services/http). */
import type { ErrorCode } from "@/types/api/errors";
import type { ApiError } from "@/services/http/ApiError";

export type QueryValue = string | number | boolean | null | undefined | (string | number)[];
export type Query = Record<string, QueryValue>;

export interface RequestOptions {
  query?: Query;
  body?: unknown;
  signal?: AbortSignal;
  headers?: HeadersInit;
}

export interface Page {
  limit: number;
  offset: number;
  total: number;
}
export interface Paged<T> {
  data: T[];
  page: Page;
}

/* the server's codes, plus failures that happen before or after the route answers */
export type ApiErrorCode = ErrorCode | "NETWORK" | "ABORTED" | "BAD_RESPONSE" | "UPLOAD";

/* errorManager.onError subscriber */
export type ErrorListener = (error: ApiError) => void;
