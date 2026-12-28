import type { TAGS } from "@/app/api/_lib/cache";

/* Cache tags for public reads ("use cache" + cacheTag) */
export type Tag = (typeof TAGS)[keyof typeof TAGS];
