import "server-only";
import { unstable_rethrow } from "next/navigation";
import { connection, NextResponse, type NextRequest } from "next/server";
import { z, ZodError, type ZodType } from "zod";
import { ApiError } from "./errors";
import type { Level, ViewerFor } from "@/types/api/http";
import { getViewer } from "./session";

/*
  Wraps a route handler (docs/02, section 1):
  - checks Origin on writes (CSRF), unless { skipOrigin: true } (Paystack webhook)
  - public routes that never look at the caller pass { skipViewer: true } to save the session lookup
  - loads the viewer and enforces the auth level
  - returns { data } for plain values, passes Response objects through
  - turns thrown errors into { error: { code, message, fields } }
  With cacheComponents on, Next tries to prerender GET handlers at build time. connection()
  keeps every API route at request time (the "use cache" readers still cache the data), and
  unstable_rethrow lets Next's own signals (prerender bail-outs, redirect, notFound) through.
*/
export function handle<Ctx = unknown, L extends Level = Level>(
  level: L,
  fn: (req: NextRequest, ctx: Ctx, viewer: ViewerFor<L>) => Promise<unknown>,
  opts: { skipOrigin?: boolean; skipViewer?: L extends "public" ? boolean : never } = {},
) {
  return async (req: NextRequest, ctx: Ctx): Promise<Response> => {
    await connection();
    try {
      if (!opts.skipOrigin && req.method !== "GET" && req.method !== "HEAD") assertSameOrigin(req);
      const viewer =
        level !== "public" ? await getViewer() : opts.skipViewer ? null : await getViewer().catch(() => null);
      if (level !== "public" && !viewer) throw new ApiError("UNAUTHENTICATED", "Please sign in.");
      if ((level === "staff" || level === "owner") && viewer?.role === "customer")
        throw new ApiError("FORBIDDEN", "Staff only.");
      if (level === "owner" && viewer?.role !== "owner") throw new ApiError("FORBIDDEN", "Only the owner can do this.");
      const out = await fn(req, ctx, viewer as ViewerFor<L>);
      return out instanceof Response ? out : NextResponse.json({ data: out ?? null });
    } catch (err) {
      unstable_rethrow(err);
      return errorResponse(err);
    }
  };
}

/* Parses the JSON body with a zod schema; throws ZodError -> 400 VALIDATION. */
export async function body<T>(req: NextRequest, schema: ZodType<T>): Promise<T> {
  return schema.parse(await req.json().catch(() => ({})));
}

/* Parses the search params with a zod schema (use z.coerce for numbers). */
export const query = <T>(req: NextRequest, schema: ZodType<T>): T =>
  schema.parse(Object.fromEntries(req.nextUrl.searchParams));

/* limit / offset for list routes; pair with paged(). */
export const pageQuery = z.object({
  limit: z.coerce.number().int().min(1).max(200).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});

/* { data, page } response for paged lists. */
export const paged = <T>(data: T[], page: { limit: number; offset: number; total: number }) =>
  NextResponse.json({ data, page });

export const created = (data: unknown) => NextResponse.json({ data }, { status: 201 });
export const noContent = () => new Response(null, { status: 204 });

export function clientIp(req: NextRequest) {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
}

/*
  Fixed-window, in-memory rate limit (per server instance). Good enough for one
  region; swap for a table or Upstash if it needs to hold across instances.
*/
const windows = new Map<string, { count: number; resetAt: number }>();
export function rateLimit(key: string, max: number, windowMs: number) {
  const now = Date.now();
  const w = windows.get(key);
  if (!w || w.resetAt <= now) {
    windows.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }
  if (++w.count > max) throw new ApiError("RATE_LIMITED", "Too many attempts. Please wait a little and try again.");
}

function errorResponse(err: unknown) {
  if (err instanceof ZodError) {
    const fields = Object.fromEntries(err.issues.map((i) => [i.path.join(".") || "_", i.message]));
    return NextResponse.json(
      { error: { code: "VALIDATION", message: "Check the highlighted fields.", fields } },
      { status: 400 },
    );
  }
  if (err instanceof ApiError) {
    return NextResponse.json(
      { error: { code: err.code, message: err.message, ...(err.fields && { fields: err.fields }) } },
      { status: err.status },
    );
  }
  /* unique violation from Postgres -> 409 */
  if (typeof err === "object" && err && "code" in err && (err as { code: unknown }).code === "23505") {
    return NextResponse.json({ error: { code: "CONFLICT", message: "That already exists." } }, { status: 409 });
  }
  const id = crypto.randomUUID();
  console.error(`[api ${id}]`, err);
  return NextResponse.json(
    { error: { code: "INTERNAL", message: `Something went wrong. Please try again. (ref ${id.slice(0, 8)})` } },
    { status: 500 },
  );
}

function assertSameOrigin(req: NextRequest) {
  const origin = req.headers.get("origin");
  let host: string | undefined;
  try {
    host = origin ? new URL(origin).host : undefined;
  } catch {}
  if (!host || host !== (req.headers.get("x-forwarded-host") ?? req.nextUrl.host))
    throw new ApiError("FORBIDDEN", "Bad origin.");
}
