-- Least-privilege grants for `app.mcp_feedback`.
-- `kesai_mcp_ro` receives INSERT-only (append-only feedback sink, no reads/updates/deletes).
-- `kesai_web_rw` receives SELECT + INSERT for review/admin visibility.
REVOKE ALL ON "app"."mcp_feedback" FROM PUBLIC;--> statement-breakpoint
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    EXECUTE 'REVOKE ALL ON app.mcp_feedback FROM anon';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    EXECUTE 'REVOKE ALL ON app.mcp_feedback FROM authenticated';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'kesai_web_rw') THEN
    EXECUTE 'GRANT SELECT, INSERT ON app.mcp_feedback TO kesai_web_rw';
    EXECUTE 'REVOKE UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON app.mcp_feedback FROM kesai_web_rw';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'kesai_mcp_ro') THEN
    EXECUTE 'GRANT INSERT ON app.mcp_feedback TO kesai_mcp_ro';
    EXECUTE 'REVOKE SELECT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON app.mcp_feedback FROM kesai_mcp_ro';
  END IF;
END
$$;
