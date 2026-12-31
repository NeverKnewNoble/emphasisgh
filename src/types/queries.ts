import type { QueryKey } from "@tanstack/react-query";
import type { ReactNode } from "react";

/* TanStack Query setup (docs/04-ui-data-plan.md) */
export interface QueryProviderProps {
  children: ReactNode;
}

/* one query a Server Component hands to the browser cache through hydrate() */
export interface HydratedQuery {
  queryKey: QueryKey;
  data: unknown;
}

/* what an admin collection contract needs from its service (list + get by id) */
export interface AdminCollectionSource<T> {
  list(): Promise<T[]>;
  get(id: string): Promise<T>;
}

/* what useCollectionWrites needs from an admin collection service (training has no reorder) */
export interface AdminCollectionWriter<T, Input> {
  create(input: Input): Promise<T>;
  update(id: string, patch: Partial<Input>): Promise<T>;
  remove(id: string): Promise<void>;
  reorder?(ids: string[]): Promise<void>;
}

/* the cache keys of one admin collection contract (src/queries/admin.ts) */
export interface AdminCollectionKeys {
  list: QueryKey;
  detail: (id: string) => QueryKey;
}

/* variables of a collection update: the row and the fields that change */
export interface CollectionPatch<Input> {
  id: string;
  patch: Partial<Input>;
}

/* useUpload(kind): one file at a time, with progress and cancel */
export interface UseUploadResult {
  upload: (file: File) => Promise<import("@/types/services").UploadedFile>;
  cancel: () => void;
  reset: () => void;
  progress: number;
  isUploading: boolean;
  error: import("@/services").ApiError | null;
}

/* src/hooks/usePendingPictures: pictures chosen in an admin form, uploaded when it is saved */
export interface UsePendingPicturesResult {
  /* a data: URL (chosen, not saved yet) is uploaded and its Blob address returned; anything else comes back as it is */
  upload: (value: string | undefined, name?: string) => Promise<string | undefined>;
  /* several in order, e.g. ready-made photos */
  uploadAll: (values: string[], name?: string) => Promise<string[]>;
  progress: number;
  isUploading: boolean;
}

/* ---------- session and sign-in (src/hooks/useSession, useSignIn, useSignOut) ---------- */

/* useSession(): user is null when signed out (and while the first check is still pending) */
export interface UseSessionResult {
  user: import("@/types/services").PublicUser | null;
  isPending: boolean;
}

/* what useSignIn().signIn takes: the customer sign-in or the sign-up form */
export type SignInRequest =
  | { mode: "login"; input: import("@/types/services").SignInInput }
  | { mode: "sign-up"; input: import("@/types/services").SignUpInput };

/* where useSignOut() sends the person afterwards */
export type SignOutArea = "shop" | "admin";

/* A device cart line plus the fields the API needs to price it again.
   Lines saved before these fields existed are rebuilt from the line id (utils/deviceMerge). */
export type DeviceCartLine = import("@/types/cart").CartLine & {
  kind?: "product" | "ready";
  selection?: Record<string, string>;
  sizeId?: string;
  colorId?: string;
  fileIds?: string[];
};
