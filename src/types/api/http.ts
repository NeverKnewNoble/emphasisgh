import type { Viewer } from "./session";

/* Who may call a route (see handle() in app/api/_lib/http.ts) */
export type Level = "public" | "user" | "staff" | "owner";

/* What a handler receives: viewer is non-null for every level except "public". */
export type ViewerFor<L extends Level> = L extends "public" ? Viewer | null : Viewer;
