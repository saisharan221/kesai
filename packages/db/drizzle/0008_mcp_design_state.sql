CREATE TABLE IF NOT EXISTS "app"."mcp_design_audits" (
	"id" text PRIMARY KEY NOT NULL,
	"principal_id" text,
	"payload" text NOT NULL,
	"viewport" text,
	"theme" text,
	"url" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "app"."mcp_design_sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"principal_id" text,
	"state" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "mcp_design_audits_expires_idx" ON "app"."mcp_design_audits" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "mcp_design_audits_principal_idx" ON "app"."mcp_design_audits" USING btree ("principal_id","created_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "mcp_design_sessions_expires_idx" ON "app"."mcp_design_sessions" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "mcp_design_sessions_principal_idx" ON "app"."mcp_design_sessions" USING btree ("principal_id","updated_at");