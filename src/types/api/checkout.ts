import type { PricedLine } from "./pricing";

/* A line that priced cleanly (POST /api/checkout) */
export type Priced = Extract<PricedLine, { ok: true }>;
