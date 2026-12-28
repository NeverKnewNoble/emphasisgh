import { loadEnvConfig } from "@next/env";
import { defineConfig } from "drizzle-kit";

// read .env.local the same way Next does
loadEnvConfig(process.cwd());

/* Migrations need Neon's direct (unpooled) connection; the app uses the pooled one */
const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL ?? "";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema/index.ts",
  out: "./drizzle",
  dbCredentials: { url },
  strict: true,
  verbose: true,
});
