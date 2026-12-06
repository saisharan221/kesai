-- Teardowns: a one-sentence plain-language summary per part (what it is, where it sits).
-- Additive and guarded; 0002_sites_grants covers new columns.
ALTER TABLE "app"."site_parts" ADD COLUMN IF NOT EXISTS "summary" text;
