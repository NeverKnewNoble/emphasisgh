CREATE TABLE "ready_sections" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"group" text NOT NULL,
	"picture" text,
	"position" integer DEFAULT 0 NOT NULL,
	"visible" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ready_sections_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "ready_items" ADD COLUMN "section_id" uuid;--> statement-breakpoint
ALTER TABLE "ready_items" ADD COLUMN "colors" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
CREATE INDEX "ready_sections_position_idx" ON "ready_sections" USING btree ("position");--> statement-breakpoint
ALTER TABLE "ready_items" ADD CONSTRAINT "ready_items_section_id_ready_sections_id_fk" FOREIGN KEY ("section_id") REFERENCES "public"."ready_sections"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
INSERT INTO "ready_sections" ("slug", "name", "group", "position") VALUES
  ('t-shirts', 'T-shirts', 'Clothing', 0),
  ('polo-shirts', 'Polo shirts', 'Clothing', 1),
  ('hoodies-sweatshirts', 'Hoodies & sweatshirts', 'Clothing', 2),
  ('jackets', 'Jackets', 'Clothing', 3),
  ('caps', 'Caps', 'Hats & headwear', 4),
  ('beanies', 'Beanies', 'Hats & headwear', 5),
  ('tote-bags', 'Tote bags', 'Bags', 6),
  ('backpacks', 'Backpacks', 'Bags', 7),
  ('mugs', 'Mugs', 'Drinkware', 8),
  ('bottles', 'Bottles', 'Drinkware', 9)
ON CONFLICT ("slug") DO NOTHING;--> statement-breakpoint
/* existing items join the tile whose name matches their old filter tag (e.g. "Mugs"), or its singular */
UPDATE "ready_items" AS i SET "section_id" = s."id"
FROM "ready_sections" AS s
WHERE i."section_id" IS NULL AND i."tag" IS NOT NULL
  AND (lower(trim(i."tag")) = lower(s."name") OR lower(trim(i."tag")) || 's' = lower(s."name") OR lower(trim(i."tag")) = rtrim(lower(s."name"), 's'));
