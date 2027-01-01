ALTER TYPE "public"."upload_kind" ADD VALUE 'product_video';--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "video_url" text;