ALTER TABLE "products" ADD COLUMN "custom_size" jsonb;
--> statement-breakpoint
-- Custom sizes for the size-based products. TODO: placeholder rates, confirm with the client (editable in the admin).
UPDATE "products" SET "custom_size" = '{"unit":"ft","rate":18,"minW":2,"minH":1,"maxW":30,"maxH":8}'::jsonb WHERE "custom_size" IS NULL AND "slug" IN ('vinyl-banners', 'backdrop-banners', 'mesh-banners') AND "category_id" = (SELECT "id" FROM "categories" WHERE "slug" = 'large-format');
--> statement-breakpoint
UPDATE "products" SET "custom_size" = '{"unit":"ft","rate":60,"minW":3,"minH":2,"maxW":16,"maxH":6}'::jsonb WHERE "custom_size" IS NULL AND "slug" IN ('shop-signs') AND "category_id" = (SELECT "id" FROM "categories" WHERE "slug" = 'large-format');
--> statement-breakpoint
UPDATE "products" SET "custom_size" = '{"unit":"ft","rate":30,"minW":1.5,"minH":1,"maxW":8,"maxH":4}'::jsonb WHERE "custom_size" IS NULL AND "slug" IN ('foam-boards') AND "category_id" = (SELECT "id" FROM "categories" WHERE "slug" = 'large-format');
--> statement-breakpoint
UPDATE "products" SET "custom_size" = '{"unit":"ft","rate":25,"minW":1.5,"minH":1,"maxW":8,"maxH":4}'::jsonb WHERE "custom_size" IS NULL AND "slug" IN ('window-graphics') AND "category_id" = (SELECT "id" FROM "categories" WHERE "slug" = 'large-format');
--> statement-breakpoint
UPDATE "products" SET "custom_size" = '{"unit":"cm","rate":0.016,"minW":42,"minH":29.7,"maxW":150,"maxH":100}'::jsonb WHERE "custom_size" IS NULL AND "slug" IN ('a3-posters') AND "category_id" = (SELECT "id" FROM "categories" WHERE "slug" = 'large-format');
--> statement-breakpoint
UPDATE "products" SET "custom_size" = '{"unit":"cm","rate":0.016,"minW":59.4,"minH":42,"maxW":150,"maxH":100}'::jsonb WHERE "custom_size" IS NULL AND "slug" IN ('a2-posters') AND "category_id" = (SELECT "id" FROM "categories" WHERE "slug" = 'large-format');
--> statement-breakpoint
UPDATE "products" SET "custom_size" = '{"unit":"cm","rate":0.016,"minW":84.1,"minH":59.4,"maxW":150,"maxH":100}'::jsonb WHERE "custom_size" IS NULL AND "slug" IN ('a1-posters') AND "category_id" = (SELECT "id" FROM "categories" WHERE "slug" = 'large-format');
--> statement-breakpoint
UPDATE "products" SET "custom_size" = '{"unit":"cm","rate":0.011,"minW":4,"minH":4,"maxW":30,"maxH":30}'::jsonb WHERE "custom_size" IS NULL AND "slug" IN ('single', 'die-cut', 'round-stickers', 'roll-labels', 'product-labels', 'bottle-labels') AND "category_id" = (SELECT "id" FROM "categories" WHERE "slug" = 'stickers');
--> statement-breakpoint
UPDATE "products" SET "custom_size" = '{"unit":"cm","rate":0.006,"minW":29.7,"minH":21,"maxW":42,"maxH":29.7}'::jsonb WHERE "custom_size" IS NULL AND "slug" IN ('a4-flyers') AND "category_id" = (SELECT "id" FROM "categories" WHERE "slug" = 'digital-printing');
--> statement-breakpoint
UPDATE "products" SET "custom_size" = '{"unit":"cm","rate":0.006,"minW":21,"minH":14.8,"maxW":42,"maxH":29.7}'::jsonb WHERE "custom_size" IS NULL AND "slug" IN ('a5-flyers') AND "category_id" = (SELECT "id" FROM "categories" WHERE "slug" = 'digital-printing');
--> statement-breakpoint
UPDATE "products" SET "custom_size" = '{"unit":"cm","rate":0.006,"minW":14.8,"minH":10.5,"maxW":42,"maxH":29.7}'::jsonb WHERE "custom_size" IS NULL AND "slug" IN ('a6-flyers') AND "category_id" = (SELECT "id" FROM "categories" WHERE "slug" = 'digital-printing');
