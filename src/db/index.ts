/* The database client. Not marked server-only so the seed script (run with tsx) can use it;
   the query functions in ./queries are server-only, and nothing in a client component imports this. */
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";
import type { DB } from "@/types/db";

const MISSING = "DATABASE_URL is not set. Copy .env.example to .env.local and fill it in.";
const url = process.env.DATABASE_URL;

// One pool per server instance; reuse it across hot reloads in dev
const globalForDb = globalThis as unknown as { pg?: ReturnType<typeof postgres> };
/* prepare: false because Neon's pooled endpoint (PgBouncer) doesn't keep prepared statements.
   postgres.js connects on the first query, so creating the client here opens nothing. */
const client = url ? (globalForDb.pg ?? postgres(url, { max: 10, prepare: false, ssl: "require" })) : undefined;
if (client && process.env.NODE_ENV !== "production") globalForDb.pg = client;

/* exported for the DB type in @/types/db */
export const makeDb = (c: ReturnType<typeof postgres>) => drizzle(c, { schema });

/* Without DATABASE_URL (e.g. `next build` on a machine with no .env.local) importing is fine;
   the error is thrown the first time a query actually runs. */
export const db: DB = client
  ? makeDb(client)
  : new Proxy({} as DB, {
      get() {
        throw new Error(MISSING);
      },
    });

/* close the pool, for scripts */
export const closeDb = () => client?.end();
