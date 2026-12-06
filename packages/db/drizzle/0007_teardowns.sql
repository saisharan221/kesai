-- Teardowns phase 0: installable kits and their verification per part, DESIGN.md per site, the
-- legacy flag (public captures without source/states/a11y, hidden by default) and the app route
-- of self-hosted screens. Additive and guarded; 0002_sites_grants covers new columns.
ALTER TABLE "app"."sites" ADD COLUMN IF NOT EXISTS "design_md" text;--> statement-breakpoint
ALTER TABLE "app"."sites" ADD COLUMN IF NOT EXISTS "legacy" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "app"."site_screens" ADD COLUMN IF NOT EXISTS "route" text;--> statement-breakpoint
ALTER TABLE "app"."site_parts" ADD COLUMN IF NOT EXISTS "kit" jsonb;--> statement-breakpoint
ALTER TABLE "app"."site_parts" ADD COLUMN IF NOT EXISTS "verification" jsonb;--> statement-breakpoint
ALTER TABLE "app"."site_parts" ADD COLUMN IF NOT EXISTS "legacy" boolean DEFAULT true NOT NULL;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "site_parts_legacy_idx" ON "app"."site_parts" USING btree ("legacy","status");
