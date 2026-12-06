import { describe, expect, test } from "bun:test";
import { createApp } from "./app.ts";
import type { FeedbackEntry, FeedbackProvider } from "./feedback.ts";
import { fixtureCatalog, TEST_ENV } from "./testing.ts";

const ACCEPT = "application/json, text/event-stream";

function createMemoryFeedback(options: { fail?: boolean } = {}) {
  const entries: FeedbackEntry[] = [];
  const provider: FeedbackProvider = {
    configured: true,
    async record(entry) {
      if (options.fail) throw new Error("DB unavailable");
      entries.push(entry);
      return { id: `fb_${entries.length}`, stored: true };
    },
  };
  return { entries, provider };
}

describe("send_feedback MCP tool", () => {
  test("persists bottleneck feedback with authenticated principal context", async () => {
    const store = createMemoryFeedback();
    const app = createApp({
      catalog: () => fixtureCatalog(),
      feedback: () => store.provider,
      agentTokenLookup: () => async () => ({
        registrationId: "reg_feedback_1",
        claimedByClerkUserId: null,
        scopes: ["mcp:read"],
        revoked: false,
        expiresAt: new Date(Date.now() + 60_000),
      }),
    });

    const res = await app.request(
      "https://mcp.kesai.dev/mcp",
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          accept: ACCEPT,
          authorization: "Bearer ksm_valid_feedback_test_token",
          "user-agent": "cursor-agent/1.4",
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "tools/call",
          params: {
            name: "send_feedback",
            arguments: {
              feedbackType: "weak_output",
              summary: "Dashboard refactor kept the old 4-card KPI row instead of restructuring.",
              details: "The agent only tweaked border colors and left the layout identical.",
              toolName: "get_design_playbook",
              frictionPoints: ["too subtle", "kept sloppy skeleton"],
              suggestedImprovement: "Default to bold structural redesigns.",
              taskCompleted: true,
              sentiment: "negative",
            },
          },
        }),
      },
      { ...TEST_ENV, CLERK_ISSUER: "https://clerk.kesai.dev" },
    );

    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      result: {
        isError?: boolean;
        content: { type: string; text: string }[];
        structuredContent: {
          ok: boolean;
          recorded: boolean;
          feedbackId: string;
          feedbackType: string;
        };
      };
    };
    expect(body.result.isError).toBeUndefined();
    expect(body.result.structuredContent).toEqual({
      ok: true,
      recorded: true,
      feedbackId: "fb_1",
      feedbackType: "weak_output",
    });
    expect(body.result.content[0]?.text).toContain("Feedback recorded");

    expect(store.entries).toHaveLength(1);
    expect(store.entries[0]).toMatchObject({
      feedbackType: "weak_output",
      summary: "Dashboard refactor kept the old 4-card KPI row instead of restructuring.",
      toolName: "get_design_playbook",
      frictionPoints: ["too subtle", "kept sloppy skeleton"],
      suggestedImprovement: "Default to bold structural redesigns.",
      taskCompleted: true,
      sentiment: "negative",
      principalId: "agent:reg_feedback_1",
      clientId: "reg_feedback_1",
      userAgent: "cursor-agent/1.4",
    });
  });

  test("acknowledges gracefully when DB storage fails or is unconfigured", async () => {
    const failing = createMemoryFeedback({ fail: true });
    const app = createApp({
      catalog: () => fixtureCatalog(),
      feedback: () => failing.provider,
    });

    const res = await app.request(
      "https://mcp.kesai.dev/mcp",
      {
        method: "POST",
        headers: { "content-type": "application/json", accept: ACCEPT },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "tools/call",
          params: {
            name: "send_feedback",
            arguments: {
              summary: "Need Vue component comparisons alongside React.",
            },
          },
        }),
      },
      TEST_ENV,
    );

    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      result: { isError?: boolean; structuredContent: { ok: boolean; recorded: boolean } };
    };
    expect(body.result.isError).toBeUndefined();
    expect(body.result.structuredContent).toMatchObject({
      ok: true,
      recorded: false,
      feedbackType: "bottleneck",
    });
  });

  test("rejects overly short summaries and invalid feedback types via Zod validation", async () => {
    const app = createApp({ catalog: () => fixtureCatalog() });
    for (const args of [
      { summary: "hi" },
      { feedbackType: "bogus", summary: "Valid summary text here" },
    ]) {
      const res = await app.request(
        "https://mcp.kesai.dev/mcp",
        {
          method: "POST",
          headers: { "content-type": "application/json", accept: ACCEPT },
          body: JSON.stringify({
            jsonrpc: "2.0",
            id: 1,
            method: "tools/call",
            params: { name: "send_feedback", arguments: args },
          }),
        },
        TEST_ENV,
      );
      const body = (await res.json()) as { result?: { isError?: boolean }; error?: unknown };
      expect(body.result?.isError ?? Boolean(body.error)).toBe(true);
    }
  });
});
