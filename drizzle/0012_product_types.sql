CREATE TABLE "product_types" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"category_id" uuid NOT NULL,
	"group_id" uuid,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"intro" text DEFAULT '' NOT NULL,
	"picture" text,
	"position" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "type_id" uuid;--> statement-breakpoint
ALTER TABLE "product_types" ADD CONSTRAINT "product_types_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_types" ADD CONSTRAINT "product_types_group_id_category_groups_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."category_groups"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "product_types_path_uq" ON "product_types" USING btree ("category_id","slug");--> statement-breakpoint
CREATE INDEX "product_types_group_idx" ON "product_types" USING btree ("group_id");--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_type_id_product_types_id_fk" FOREIGN KEY ("type_id") REFERENCES "public"."product_types"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
/* every existing product becomes its own menu item, with the same name and address, so nothing changes on the shop */
INSERT INTO "product_types" ("category_id", "group_id", "slug", "name", "position")
SELECT "category_id", "group_id", "slug", "name", "position" FROM "products"
ON CONFLICT ("category_id", "slug") DO NOTHING;--> statement-breakpoint
UPDATE "products" AS p SET "type_id" = t."id"
FROM "product_types" AS t
WHERE p."type_id" IS NULL AND t."category_id" = p."category_id" AND t."slug" = p."slug";
