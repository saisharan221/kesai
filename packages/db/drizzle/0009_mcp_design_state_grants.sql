-- Least-privilege grants for ephemeral MCP design state (`app.mcp_design_audits` and `app.mcp_design_sessions`).
-- `app.mcp_design_audits`: immutable snapshots (SELECT, INSERT, DELETE for TTL cleanup — no UPDATE).
-- `app.mcp_design_sessions`: mutable per-session state (SELECT, INSERT, UPDATE, DELETE).
REVOKE ALL ON "app"."mcp_design_audits", "app"."mcp_design_sessions" FROM PUBLIC;--> statement-breakpoint
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    EXECUTE 'REVOKE ALL ON app.mcp_design_audits, app.mcp_design_sessions FROM anon';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    EXECUTE 'REVOKE ALL ON app.mcp_design_audits, app.mcp_design_sessions FROM authenticated';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'kesai_web_rw') THEN
    EXECUTE 'GRANT SELECT, INSERT, DELETE ON app.mcp_design_audits TO kesai_web_rw';
    EXECUTE 'REVOKE UPDATE, TRUNCATE, REFERENCES, TRIGGER ON app.mcp_design_audits FROM kesai_web_rw';
    EXECUTE 'GRANT SELECT, INSERT, UPDATE, DELETE ON app.mcp_design_sessions TO kesai_web_rw';
    EXECUTE 'REVOKE TRUNCATE, REFERENCES, TRIGGER ON app.mcp_design_sessions FROM kesai_web_rw';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'kesai_mcp_ro') THEN
    EXECUTE 'GRANT SELECT, INSERT, DELETE ON app.mcp_design_audits TO kesai_mcp_ro';
    EXECUTE 'REVOKE UPDATE, TRUNCATE, REFERENCES, TRIGGER ON app.mcp_design_audits FROM kesai_mcp_ro';
    EXECUTE 'GRANT SELECT, INSERT, UPDATE, DELETE ON app.mcp_design_sessions TO kesai_mcp_ro';
    EXECUTE 'REVOKE TRUNCATE, REFERENCES, TRIGGER ON app.mcp_design_sessions FROM kesai_mcp_ro';
  END IF;
END
$$;
