/* The database client's types */
import type { makeDb } from "@/db";

export type DB = ReturnType<typeof makeDb>;

/* A transaction, or the db itself: query functions accept either */
export type Tx = Parameters<Parameters<DB["transaction"]>[0]>[0] | DB;
