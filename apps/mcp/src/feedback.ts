/**
 * First-class `send_feedback` MCP tool so coding agents can report bottlenecks, missing
 * capabilities, weak UI outputs, or tool friction directly to Kesai.
 *
 * Persists reports to Postgres (`app.mcp_feedback`, INSERT-only via `kesai_mcp_ro`) when a
 * database connection is configured, and optionally forwards structured feedback to PostHog
 * (`$mcp_feedback`) via `onFeedback`. Never throws or blocks an agent on storage failure.
 */

import { mcpFeedback, withDbClient } from "@cc/db";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { safeErrorTag } from "./design/state.ts";
import { connectionString, type Env } from "./env.ts";

export const FEEDBACK_TOOL_NAMES = ["send_feedback"] as const;

export const FEEDBACK_TYPES = [
  "bottleneck",
  "missing_capability",
  "weak_output",
  "tool_issue",
  "praise",
  "other",
] as const;
export type FeedbackType = (typeof FEEDBACK_TYPES)[number];

export const FEEDBACK_SENTIMENTS = ["negative", "neutral", "positive"] as const;
export type FeedbackSentiment = (typeof FEEDBACK_SENTIMENTS)[number];

export interface FeedbackEntry {
  feedbackType: FeedbackType;
  summary: string;
  details?: string;
  toolName?: string;
  frictionPoints: string[];
  suggestedImprovement?: string;
  taskCompleted?: boolean;
  sentiment?: FeedbackSentiment;
  principalId?: string;
  clientId?: string;
  userAgent?: string;
}

export interface FeedbackResult {
  id: string | null;
  stored: boolean;
}

export interface FeedbackProvider {
  readonly configured: boolean;
  record(entry: FeedbackEntry): Promise<FeedbackResult>;
}

export function emptyFeedback(): FeedbackProvider {
  return {
    configured: false,
    record: async () => ({ id: null, stored: false }),
  };
}

export function createDbFeedback(env: Env): FeedbackProvider {
  const conn = connectionString(env);
  if (!conn) return emptyFeedback();
  return {
    configured: true,
    async record(entry: FeedbackEntry): Promise<FeedbackResult> {
      const id = crypto.randomUUID();
      await withDbClient(
        conn,
        async (db) => {
          await db.insert(mcpFeedback).values({
            id,
            feedbackType: entry.feedbackType,
            summary: entry.summary,
            details: entry.details ?? null,
            toolName: entry.toolName ?? null,
            frictionPoints: entry.frictionPoints,
            suggestedImprovement: entry.suggestedImprovement ?? null,
            taskCompleted: entry.taskCompleted ?? null,
            sentiment: entry.sentiment ?? null,
            principalId: entry.principalId ?? null,
            clientId: entry.clientId ?? null,
            userAgent: entry.userAgent ?? null,
          });
        },
        { max: 1 },
      );
      return { id, stored: true };
    },
  };
}

export interface RegisterFeedbackDeps {
  feedback?: FeedbackProvider;
  authConfigured?: boolean;
  principalId?: string;
  clientId?: string;
  userAgent?: string;
  onFeedback?: (entry: FeedbackEntry, result: FeedbackResult) => void | Promise<void>;
}

export function registerFeedbackTools(server: McpServer, deps: RegisterFeedbackDeps = {}): void {
  const provider = deps.feedback ?? emptyFeedback();

  server.registerTool(
    "send_feedback",
    {
      title: "Send feedback to Kesai",
      description:
        "Report bottlenecks, missing capabilities, weak UI refactoring results, or tool issues directly to the Kesai team. Call this whenever a Kesai tool slows you down, lacks a component/reference you needed, gives unclear guidance, or produces changes that feel too subtle.",
      inputSchema: {
        feedbackType: z
          .enum(FEEDBACK_TYPES)
          .default("bottleneck")
          .describe(
            "Category: `bottleneck` (workflow friction or slow step), `missing_capability` (tool/component/reference you needed), `weak_output` (changes too subtle or low impact), `tool_issue` (bug/error/confusing output), `praise`, or `other`.",
          ),
        summary: z
          .string()
          .trim()
          .min(5)
          .max(500)
          .describe("One concise sentence describing the bottleneck or feedback."),
        details: z
          .string()
          .trim()
          .max(4000)
          .optional()
          .describe("Concrete context: what you tried, what got in the way, or what was missing."),
        toolName: z
          .string()
          .trim()
          .max(80)
          .optional()
          .describe("Which Kesai MCP tool you were using when you hit the issue, if applicable."),
        frictionPoints: z
          .array(z.string().trim().min(1).max(120))
          .max(6)
          .optional()
          .describe("Up to 6 short tags or phrases naming specific friction points."),
        suggestedImprovement: z
          .string()
          .trim()
          .max(1000)
          .optional()
          .describe("What would have made this work smoothly or produce a stronger result."),
        taskCompleted: z
          .boolean()
          .optional()
          .describe("Whether you still completed the user's task despite the bottleneck."),
        sentiment: z
          .enum(FEEDBACK_SENTIMENTS)
          .optional()
          .describe("Overall experience sentiment: `negative`, `neutral`, or `positive`."),
      },
      annotations: {
        title: "Send feedback to Kesai",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: false,
      },
    },
    async (args) => {
      const entry: FeedbackEntry = {
        feedbackType: args.feedbackType,
        summary: args.summary,
        details: args.details,
        toolName: args.toolName,
        frictionPoints: args.frictionPoints ?? [],
        suggestedImprovement: args.suggestedImprovement,
        taskCompleted: args.taskCompleted,
        sentiment: args.sentiment,
        principalId: deps.principalId,
        clientId: deps.clientId,
        userAgent: deps.userAgent?.slice(0, 120),
      };

      let saved: FeedbackResult = { id: null, stored: false };
      const allowDbWrite = !deps.authConfigured || Boolean(deps.principalId?.trim());
      if (allowDbWrite) {
        try {
          saved = await provider.record(entry);
        } catch (err) {
          console.error("[mcp] feedback persistence failed", safeErrorTag(err));
        }
      }

      if (deps.onFeedback) {
        try {
          await deps.onFeedback(entry, saved);
        } catch {
          // Never fail feedback acknowledgement if analytics dispatch fails.
        }
      }

      const payload = {
        ok: true,
        recorded: saved.stored,
        feedbackId: saved.id,
        feedbackType: entry.feedbackType,
      };
      const text = saved.stored
        ? `Feedback recorded (${entry.feedbackType}, id ${saved.id}). Thanks — this goes straight to the Kesai team.`
        : `Feedback received (${entry.feedbackType}). Thanks — this goes straight to the Kesai team.`;
      return {
        content: [
          { type: "text", text },
          { type: "text", text: JSON.stringify(payload) },
        ],
        structuredContent: payload,
      };
    },
  );
}
