-- Text slides are gone: every banner is now a picture. Remove any left before the kind type loses "banner".
DELETE FROM "hero_slides" WHERE "kind" = 'banner';--> statement-breakpoint
ALTER TABLE "hero_slides" ALTER COLUMN "kind" SET DATA TYPE text;--> statement-breakpoint
DROP TYPE "public"."hero_slide_kind";--> statement-breakpoint
CREATE TYPE "public"."hero_slide_kind" AS ENUM('showcase', 'image');--> statement-breakpoint
ALTER TABLE "hero_slides" ALTER COLUMN "kind" SET DATA TYPE "public"."hero_slide_kind" USING "kind"::"public"."hero_slide_kind";--> statement-breakpoint
ALTER TABLE "hero_slides" DROP COLUMN "kicker";--> statement-breakpoint
ALTER TABLE "hero_slides" DROP COLUMN "title";--> statement-breakpoint
ALTER TABLE "hero_slides" DROP COLUMN "body";--> statement-breakpoint
ALTER TABLE "hero_slides" DROP COLUMN "cta";--> statement-breakpoint
ALTER TABLE "hero_slides" DROP COLUMN "accent";--> statement-breakpoint
ALTER TABLE "hero_slides" DROP COLUMN "art";--> statement-breakpoint
ALTER TABLE "hero_slides" DROP COLUMN "color";--> statement-breakpoint
DROP TYPE "public"."hero_accent";