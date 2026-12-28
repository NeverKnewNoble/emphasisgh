/* Loads .env.local / .env the way Next.js does, for scripts run outside Next (the seed).
   Imported first in seed.ts, before anything that reads DATABASE_URL. */
import { loadEnvConfig } from "@next/env";

loadEnvConfig(process.cwd());
