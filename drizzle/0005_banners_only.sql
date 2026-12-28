-- The shirt showcase slide is gone: the hero shows only uploaded banners.
DELETE FROM "hero_slides" WHERE "kind" = 'showcase';--> statement-breakpoint
ALTER TABLE "hero_slides" ALTER COLUMN "kind" SET DATA TYPE text;--> statement-breakpoint
DROP TYPE "public"."hero_slide_kind";--> statement-breakpoint
CREATE TYPE "public"."hero_slide_kind" AS ENUM('image');--> statement-breakpoint
ALTER TABLE "hero_slides" ALTER COLUMN "kind" SET DATA TYPE "public"."hero_slide_kind" USING "kind"::"public"."hero_slide_kind";