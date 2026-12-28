import { boolean, integer, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { createdAt } from "./columns";
import { uploadKind } from "./enums";
import { users } from "./users";

/* Every file put in object storage: design files from shoppers, pictures from staff */
export const uploads = pgTable("uploads", {
  id: uuid("id").primaryKey().defaultRandom(),
  kind: uploadKind("kind").notNull(),
  /* object key in the bucket, e.g. "designs/2026/12/abc123-logo.pdf" */
  storageKey: text("storage_key").notNull().unique(),
  url: text("url").notNull(),
  filename: text("filename").notNull(),
  mimeType: text("mime_type").notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  /* who uploaded it; empty for guests */
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  /* false until the browser confirms the upload finished */
  confirmed: boolean("confirmed").default(false).notNull(),
  createdAt: createdAt(),
});
