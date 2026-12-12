-- Least-privilege grants for `app.email_broadcasts` (the /admin broadcast send log).
-- `kesai_web_rw` writes and reads the log; `kesai_mcp_ro` never touches it.
REVOKE ALL ON "app"."email_broadcasts" FROM PUBLIC;--> statement-breakpoint
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    EXECUTE 'REVOKE ALL ON app.email_broadcasts FROM anon';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    EXECUTE 'REVOKE ALL ON app.email_broadcasts FROM authenticated';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'kesai_web_rw') THEN
    EXECUTE 'GRANT SELECT, INSERT, UPDATE ON app.email_broadcasts TO kesai_web_rw';
    EXECUTE 'REVOKE DELETE, TRUNCATE, REFERENCES, TRIGGER ON app.email_broadcasts FROM kesai_web_rw';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'kesai_mcp_ro') THEN
    EXECUTE 'REVOKE ALL ON app.email_broadcasts FROM kesai_mcp_ro';
  END IF;
END
$$;
