import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { defaultShouldDehydrateQuery, QueryClient, type DehydratedState } from "@tanstack/react-query";
import type { Tag } from "@/types/api/cache";
import type { HydratedQuery } from "@/types/queries";

/*
  Prerender-safe replacement for TanStack's dehydrate() (from the Next.js TanStack Query guide).
  With cacheComponents, dehydrate() reads Date.now() during prerender and fails.
  The timestamp is cached under the same tags as the data, so it only moves when an
  admin write calls invalidate() on those tags.
*/
async function hydratedAt(tags: Tag[]) {
  "use cache";
  cacheTag(...tags);
  cacheLife("max");
  return Date.now();
}

export async function hydrate(queries: HydratedQuery[], tags: Tag[]): Promise<DehydratedState> {
  const updatedAt = await hydratedAt(tags);
  const client = new QueryClient();
  for (const q of queries) client.setQueryData(q.queryKey, q.data, { updatedAt });

  return {
    mutations: [],
    queries: client
      .getQueryCache()
      .getAll()
      .filter((q) => defaultShouldDehydrateQuery(q))
      .map((q) => ({
        dehydratedAt: updatedAt,
        queryHash: q.queryHash,
        queryKey: q.queryKey,
        state: q.state,
        ...(q.meta ? { meta: q.meta } : {}),
      })),
  };
}
