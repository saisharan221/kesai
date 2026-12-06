-- Agent feedback and bottleneck reports submitted via the Kesai MCP `send_feedback` tool.
CREATE TABLE IF NOT EXISTS "app"."mcp_feedback" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "feedback_type" text NOT NULL,
  "summary" text NOT NULL,
  "details" text,
  "tool_name" text,
  "friction_points" text[] DEFAULT '{}'::text[] NOT NULL,
  "suggested_improvement" text,
  "task_completed" boolean,
  "sentiment" text,
  "principal_id" text,
  "client_id" text,
  "user_agent" text,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "mcp_feedback_type_created_idx"
  ON "app"."mcp_feedback" USING btree ("feedback_type", "created_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "mcp_feedback_created_idx"
  ON "app"."mcp_feedback" USING btree ("created_at");
