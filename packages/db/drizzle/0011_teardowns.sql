-- Kesai Teardowns (sites v2), one migration: source-traced parts (source, states, a11y,
-- graded matches with noMatch, review, gate), site licence/repo/version/seed, kits and their
-- verification, DESIGN.md, the legacy flag, screen routes, part summary and deep capture.
-- Additive and guarded (IF NOT EXISTS), so databases that ran the earlier branch-only
-- migrations 0006_sites_v2..0009_part_deep apply it as a no-op. 0002_sites_grants covers new
-- columns.
ALTER TABLE "app"."sites" ADD COLUMN IF NOT EXISTS "licence" text;--> statement-breakpoint
ALTER TABLE "app"."sites" ADD COLUMN IF NOT EXISTS "repo" text;--> statement-breakpoint
ALTER TABLE "app"."sites" ADD COLUMN IF NOT EXISTS "version" jsonb;--> statement-breakpoint
ALTER TABLE "app"."sites" ADD COLUMN IF NOT EXISTS "seed" jsonb;--> statement-breakpoint
ALTER TABLE "app"."sites" ADD COLUMN IF NOT EXISTS "gate" jsonb;--> statement-breakpoint
ALTER TABLE "app"."site_parts" ADD COLUMN IF NOT EXISTS "source" jsonb;--> statement-breakpoint
ALTER TABLE "app"."site_parts" ADD COLUMN IF NOT EXISTS "states" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "app"."site_parts" ADD COLUMN IF NOT EXISTS "a11y" jsonb;--> statement-breakpoint
ALTER TABLE "app"."site_parts" ADD COLUMN IF NOT EXISTS "no_match" jsonb;--> statement-breakpoint
ALTER TABLE "app"."site_parts" ADD COLUMN IF NOT EXISTS "review" jsonb;--> statement-breakpoint
ALTER TABLE "app"."site_parts" ADD COLUMN IF NOT EXISTS "gate" jsonb;
ALTER TABLE "app"."sites" ADD COLUMN IF NOT EXISTS "design_md" text;--> statement-breakpoint
ALTER TABLE "app"."sites" ADD COLUMN IF NOT EXISTS "legacy" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "app"."site_screens" ADD COLUMN IF NOT EXISTS "route" text;--> statement-breakpoint
ALTER TABLE "app"."site_parts" ADD COLUMN IF NOT EXISTS "kit" jsonb;--> statement-breakpoint
ALTER TABLE "app"."site_parts" ADD COLUMN IF NOT EXISTS "verification" jsonb;--> statement-breakpoint
ALTER TABLE "app"."site_parts" ADD COLUMN IF NOT EXISTS "legacy" boolean DEFAULT true NOT NULL;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "site_parts_legacy_idx" ON "app"."site_parts" USING btree ("legacy","status");
ALTER TABLE "app"."site_parts" ADD COLUMN IF NOT EXISTS "summary" text;
ALTER TABLE "app"."site_parts" ADD COLUMN IF NOT EXISTS "deep" jsonb;
