CREATE TYPE "public"."curriculum_status" AS ENUM('generating', 'complete', 'failed');--> statement-breakpoint
CREATE TYPE "public"."lesson_status" AS ENUM('pending', 'generating', 'complete', 'failed');--> statement-breakpoint
ALTER TABLE "curricula" ADD COLUMN "status" "curriculum_status" DEFAULT 'generating' NOT NULL;--> statement-breakpoint
ALTER TABLE "curricula" ADD COLUMN "run_id" text;