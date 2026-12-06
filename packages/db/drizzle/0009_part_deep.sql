-- Deep capture per part: measured values, keyboard recordings (storage keys) and the
-- screen-reader transcript. Additive and guarded; 0002_sites_grants covers new columns.
ALTER TABLE "app"."site_parts" ADD COLUMN IF NOT EXISTS "deep" jsonb;
