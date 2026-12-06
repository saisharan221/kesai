-- Sites v2: source-traced teardowns. Site licence (SPDX), repo and pinned version; per-part source,
-- captured states, accessibility checks, an honest no-match reason and the reviewer's checklist.
-- Graded matches live in the existing `matches` jsonb. Additive and guarded, so it is safe to
-- re-run; the table grants from 0002_sites_grants cover new columns.
ALTER TABLE "app"."sites" ADD COLUMN IF NOT EXISTS "licence" text;--> statement-breakpoint
ALTER TABLE "app"."sites" ADD COLUMN IF NOT EXISTS "repo" text;--> statement-breakpoint
ALTER TABLE "app"."sites" ADD COLUMN IF NOT EXISTS "version" jsonb;--> statement-breakpoint
ALTER TABLE "app"."site_parts" ADD COLUMN IF NOT EXISTS "source" jsonb;--> statement-breakpoint
ALTER TABLE "app"."site_parts" ADD COLUMN IF NOT EXISTS "states" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "app"."site_parts" ADD COLUMN IF NOT EXISTS "a11y" jsonb;--> statement-breakpoint
ALTER TABLE "app"."site_parts" ADD COLUMN IF NOT EXISTS "no_match" jsonb;--> statement-breakpoint
ALTER TABLE "app"."site_parts" ADD COLUMN IF NOT EXISTS "review" jsonb;
