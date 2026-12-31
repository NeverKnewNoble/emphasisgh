import "server-only";
import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import type { Tx } from "@/types/db";
import { readySections } from "@/db/schema";

/* Storefront reads of the Shop page tiles (ready_sections). The admin's reads and writes are in ready-sections.ts. */

/* every visible section, in shop order */
export const listVisibleReadySections = (tx: Tx = db) =>
  tx.query.readySections.findMany({ where: eq(readySections.visible, true), orderBy: asc(readySections.position) });

/* one visible section by its web address, or undefined (hidden sections are not shown) */
export const findVisibleReadySection = (slug: string, tx: Tx = db) =>
  tx.query.readySections.findFirst({ where: and(eq(readySections.slug, slug), eq(readySections.visible, true)) });
