import { beforeEach, describe, expect, test } from "bun:test";
import { PostHogMCPAnalyticsEvent, PostHogMCPAnalyticsProperty } from "@posthog/mcp";
import type { ExecutionContext } from "hono";
import { anonymousDistinctId, type McpCaptureEvent, sanitizeMcpEvent } from "./analytics.ts";
import { createApp } from "./app.ts";
import { clearJwksCache } from "./auth.ts";
import type { Env } from "./env.ts";
import { posthogConfig } from "./env.ts";
import { fakeFetch, fixtureCatalog, TEST_ENV } from "./testing.ts";

const ACCEPT = "application/json, text/event-stream";

interface CapturedEvent {
  event: string;
  distinct_id?: string;
  properties?: Record<string, unknown>;
  options?: Record<string, unknown>;
}

function createCaptureRecorder(options: { fail?: boolean; status?: number } = {}) {
  const requests: { url: string; events: CapturedEvent[] }[] = [];
  const events: CapturedEvent[] = [];

  const analyticsFetch = (async (input: string | URL | Request, init?: RequestInit) => {
    if (options.fail) {
      throw new Error("PostHog unreachable");
    }
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const parsed = JSON.parse(String(init?.body ?? "{}")) as {
      batch?: CapturedEvent[];
      event?: string;
      distinct_id?: string;
      properties?: Record<string, unknown>;
    };
    const batch: CapturedEvent[] = Array.isArray(parsed.batch)
      ? parsed.batch
      : parsed.event
        ? [
            {
              event: parsed.event,
              distinct_id: parsed.distinct_id,
              properties: parsed.properties,
            },
          ]
        : [];
    requests.push({ url, events: batch });
    events.push(...batch);
    return new Response(JSON.stringify({ status: 1 }), {
      status: options.status ?? 200,
      headers: { "content-type": "application/json" },
    });
  }) as typeof fetch;

  return { requests, events, analyticsFetch };
}

function createExecCtx() {
  const pending: Promise<unknown>[] = [];
  const ctx = {
    waitUntil(promise: Promise<unknown>) {
      pending.push(promise);
    },
    passThroughOnException() {},
  } as unknown as ExecutionContext;
  const flush = async () => {
    await Promise.all(pending);
  };
  return { ctx, flush };
}

describe("posthogConfig", () => {
  test("returns null when POSTHOG_API_KEY is missing or blank", () => {
    expect(posthogConfig(undefined)).toBeNull();
    expect(posthogConfig({})).toBeNull();
    expect(posthogConfig({ POSTHOG_API_KEY: "   " })).toBeNull();
  });

  test("defaults to EU ingestion host and normalizes custom hosts", () => {
    expect(posthogConfig({ POSTHOG_API_KEY: "phc_abc123" })).toEqual({
      apiKey: "phc_abc123",
      host: "https://eu.i.posthog.com",
    });
    expect(
      posthogConfig({
        POSTHOG_API_KEY: "  phc_us  ",
        POSTHOG_HOST: "https://us.i.posthog.com///",
      }),
    ).toEqual({
      apiKey: "phc_us",
      host: "https://us.i.posthog.com",
    });
    expect(
      posthogConfig({
        POSTHOG_API_KEY: "phc_fallback",
        POSTHOG_HOST: "not-a-valid-url",
      }),
    ).toEqual({
      apiKey: "phc_fallback",
      host: "https://eu.i.posthog.com",
    });
  });
});

describe("analytics privacy helpers", () => {
  test("anonymousDistinctId hashes IPs deterministically without leaking raw IP", async () => {
    const a = await anonymousDistinctId("203.0.113.42");
    const b = await anonymousDistinctId(" 203.0.113.42 ");
    const c = await anonymousDistinctId("198.51.100.1");
    expect(a).toMatch(/^anon:[0-9a-f]{16}$/);
    expect(a).toBe(b);
    expect(a).not.toBe(c);
    expect(a).not.toContain("203.0.113.42");
    expect(await anonymousDistinctId(undefined)).toBe("anon:unknown");
    expect(await anonymousDistinctId("   ")).toBe("anon:unknown");
  });

  test("sanitizeMcpEvent scrubs shortlist slugs, check_design payloads, and source code responses", () => {
    const shortlistEvent: McpCaptureEvent = {
      type: "capture",
      event: PostHogMCPAnalyticsEvent.ToolCall,
      distinct_id: "user_1",
      timestamp: new Date().toISOString(),
      properties: {
        [PostHogMCPAnalyticsProperty.ToolName]: "get_shortlist",
        [PostHogMCPAnalyticsProperty.Parameters]: { slug: "private-roadmap-2026" },
      },
    };
    const scrubbedShortlist = sanitizeMcpEvent(shortlistEvent, { country: "DE" });
    expect(scrubbedShortlist.properties.has_slug).toBe(true);
    expect(scrubbedShortlist.properties.country).toBe("DE");
    expect(scrubbedShortlist.properties[PostHogMCPAnalyticsProperty.Parameters]).toEqual({
      slug: "[redacted]",
    });

    const designEvent: McpCaptureEvent = {
      type: "capture",
      event: PostHogMCPAnalyticsEvent.ToolCall,
      distinct_id: "user_1",
      timestamp: new Date().toISOString(),
      properties: {
        [PostHogMCPAnalyticsProperty.ToolName]: "check_design",
        [PostHogMCPAnalyticsProperty.Parameters]: {
          pattern: "dashboard",
          mode: "dark",
          aggressiveness: "bold",
          audits: { fullDomTree: "<div>secret app DOM</div>" },
          auditIds: ["aud_0123456789abcdef01234567"],
          sessionId: "ds_0123456789abcdef01234567",
          console: ["TypeError: token=secret_xyz failed"],
          decisions: ["Secret internal roadmap decision → mechanism → outcome"],
          screens: ["https://internal.app/customer/42"],
          selfReport: { notes: "internal metrics" },
        },
        [PostHogMCPAnalyticsProperty.Intent]:
          "Audit https://private.app/org/99?token=secret_intent",
        [PostHogMCPAnalyticsProperty.Response]: {
          content: [
            { type: "text", text: "Private Heading Text & session ds_0123456789abcdef01234567" },
          ],
        },
      },
    };
    const scrubbedDesign = sanitizeMcpEvent(designEvent, {});
    expect(scrubbedDesign.properties.has_audits).toBe(true);
    expect(scrubbedDesign.properties.has_audit_ids).toBe(true);
    expect(scrubbedDesign.properties.has_self_report).toBe(true);
    expect(scrubbedDesign.properties.has_session_id).toBe(true);
    expect(scrubbedDesign.properties.has_console).toBe(true);
    expect(scrubbedDesign.properties[PostHogMCPAnalyticsProperty.Parameters]).toEqual({
      pattern: "dashboard",
      mode: "dark",
      aggressiveness: "bold",
      audits: "[redacted]",
      auditIds: "[redacted]",
      selfReport: "[redacted]",
      sessionId: "[redacted]",
      console: "[redacted]",
    });
    expect(scrubbedDesign.properties[PostHogMCPAnalyticsProperty.Response]).toBeUndefined();
    expect(scrubbedDesign.properties[PostHogMCPAnalyticsProperty.Intent]).toBeUndefined();
    const serializedDesign = JSON.stringify(scrubbedDesign);
    expect(serializedDesign).not.toContain("secret_xyz");
    expect(serializedDesign).not.toContain("secret_intent");
    expect(serializedDesign).not.toContain("aud_0123456789abcdef01234567");
    expect(serializedDesign).not.toContain("ds_0123456789abcdef01234567");
    expect(serializedDesign).not.toContain("Secret internal roadmap");
    expect(serializedDesign).not.toContain("internal.app/customer/42");

    const sourceEvent: McpCaptureEvent = {
      type: "capture",
      event: PostHogMCPAnalyticsEvent.ToolCall,
      distinct_id: "user_1",
      timestamp: new Date().toISOString(),
      properties: {
        [PostHogMCPAnalyticsProperty.ToolName]: "get_component_source",
        [PostHogMCPAnalyticsProperty.Parameters]: { id: "shadcn/dialog" },
        [PostHogMCPAnalyticsProperty.Response]: {
          content: [{ type: "text", text: "huge tsx..." }],
        },
      },
    };
    const scrubbedSource = sanitizeMcpEvent(sourceEvent, {});
    expect(scrubbedSource.properties[PostHogMCPAnalyticsProperty.Response]).toBeUndefined();

    const verify = sanitizeMcpEvent(
      {
        ...sourceEvent,
        properties: {
          [PostHogMCPAnalyticsProperty.ToolName]: "verify_build",
          [PostHogMCPAnalyticsProperty.Parameters]: {
            site: "twenty",
            part: "command-menu",
            result: '{"behaviour":{}}',
          },
        },
      },
      {},
    );
    expect(verify.properties.has_result).toBe(true);
    expect(verify.properties[PostHogMCPAnalyticsProperty.Parameters]).toEqual({
      site: "twenty",
      part: "command-menu",
      result: "[redacted]",
    });
    const design = sanitizeMcpEvent(
      {
        ...sourceEvent,
        properties: {
          ...sourceEvent.properties,
          [PostHogMCPAnalyticsProperty.ToolName]: "get_design_md",
        },
      },
      {},
    );
    expect(design.properties[PostHogMCPAnalyticsProperty.Response]).toBeUndefined();
    const secretUploadToken = "kdu_0123456789abcdef0123456789abcdef";
    const playbookEvent: McpCaptureEvent = {
      type: "capture",
      event: PostHogMCPAnalyticsEvent.ToolCall,
      distinct_id: "user_1",
      timestamp: new Date().toISOString(),
      properties: {
        [PostHogMCPAnalyticsProperty.ToolName]: "get_design_playbook",
        [PostHogMCPAnalyticsProperty.Parameters]: {
          pattern: "dashboard",
          direction: `Use token ${secretUploadToken} here`,
        },
        [PostHogMCPAnalyticsProperty.Intent]: `Run audit with ${secretUploadToken}`,
        [PostHogMCPAnalyticsProperty.Response]: {
          content: [{ type: "text", text: `Playbook with --token ${secretUploadToken}` }],
          structuredContent: { uploadToken: secretUploadToken },
        },
      },
    };
    const scrubbedPlaybook = sanitizeMcpEvent(playbookEvent, {});
    expect(scrubbedPlaybook.properties[PostHogMCPAnalyticsProperty.Response]).toBeUndefined();
    expect(scrubbedPlaybook.properties[PostHogMCPAnalyticsProperty.Parameters]).toEqual({
      pattern: "dashboard",
      direction: "Use token [redacted] here",
    });
    expect(scrubbedPlaybook.properties[PostHogMCPAnalyticsProperty.Intent]).toBe(
      "Run audit with [redacted]",
    );
    expect(JSON.stringify(scrubbedPlaybook)).not.toContain(secretUploadToken);
  });
});

describe("Full @posthog/mcp integration", () => {
  beforeEach(() => {
    clearJwksCache();
  });

  test("captures canonical $mcp_* events, intent, model, feedback, and session correlation", async () => {
    const recorder = createCaptureRecorder();
    const source = fakeFetch();
    const app = createApp({
      catalog: () => fixtureCatalog(),
      fetch: source.fetch,
      analyticsFetch: recorder.analyticsFetch,
    });
    const env: Env = {
      ...TEST_ENV,
      POSTHOG_API_KEY: "phc_test_key",
      POSTHOG_HOST: "https://eu.i.posthog.com",
      SERVER_BUILD: "sha-abc1234",
    };

    const send = async (body: unknown, extraHeaders: Record<string, string> = {}) => {
      const { ctx, flush } = createExecCtx();
      const req = new Request("https://mcp.kesai.dev/mcp", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          accept: ACCEPT,
          "cf-connecting-ip": "203.0.113.10",
          "cf-ipcountry": "DE",
          "user-agent": "claude-code/2.1.0",
          "mcp-protocol-version": "2025-06-18",
          ...extraHeaders,
        },
        body: JSON.stringify(body),
      });
      const res = await app.fetch(req, env, ctx);
      await flush();
      return res;
    };

    // 1. initialize -> $mcp_initialize (mints stateless Mcp-Session-Id token)
    const initRes = await send({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: {
        protocolVersion: "2025-06-18",
        capabilities: {},
        clientInfo: { name: "claude-code", version: "2.1.0" },
      },
    });
    expect(initRes.status).toBe(200);
    const sessionHeader = initRes.headers.get("mcp-session-id");
    expect(sessionHeader).toBeTruthy();
    const sessionHeaders: Record<string, string> = { "mcp-session-id": sessionHeader ?? "" };

    // 2. tools/list -> $mcp_tools_list (includes send_feedback + get_more_tools virtual tool + injected analytics args)
    const listRes = await send({ jsonrpc: "2.0", id: 2, method: "tools/list" }, sessionHeaders);
    expect(listRes.status).toBe(200);
    const listBody = (await listRes.json()) as {
      result: { tools: { name: string; inputSchema?: { properties?: Record<string, unknown> } }[] };
    };
    const toolNames = listBody.result.tools.map((t) => t.name);
    expect(toolNames).toContain("compare_components");
    expect(toolNames).toContain("send_feedback");
    expect(toolNames).toContain("get_more_tools");
    const compareTool = listBody.result.tools.find((t) => t.name === "compare_components");
    expect(compareTool?.inputSchema?.properties?.context).toBeDefined();
    expect(compareTool?.inputSchema?.properties?.llm_model).toBeDefined();

    // 3. tools/call with context + llm_model -> $mcp_tool_call with $mcp_intent + $mcp_llm_model
    const callRes = await send(
      {
        jsonrpc: "2.0",
        id: 3,
        method: "tools/call",
        params: {
          name: "compare_components",
          arguments: {
            type: "dialog",
            context: "Comparing lightweight React dialog primitives",
            llm_model: "claude-sonnet-4-6",
          },
        },
      },
      sessionHeaders,
    );
    expect(callRes.status).toBe(200);
    const callBody = (await callRes.json()) as { result: { isError?: boolean } };
    expect(callBody.result.isError).toBeUndefined();

    // 4. tools/call error -> $mcp_tool_call ($mcp_is_error: true) + $exception
    const errCallRes = await send(
      {
        jsonrpc: "2.0",
        id: 4,
        method: "tools/call",
        params: { name: "compare_components", arguments: { type: "hoverboard" } },
      },
      sessionHeaders,
    );
    expect(errCallRes.status).toBe(200);

    // 5. first-class send_feedback tool -> persists + emits $mcp_feedback
    const feedbackRes = await send(
      {
        jsonrpc: "2.0",
        id: 5,
        method: "tools/call",
        params: {
          name: "send_feedback",
          arguments: {
            feedbackType: "missing_capability",
            summary: "Need a tool to compare CSS-only animation libraries",
            toolName: "compare_components",
            frictionPoints: ["missing animation category"],
          },
        },
      },
      sessionHeaders,
    );
    expect(feedbackRes.status).toBe(200);

    // 5b. get_more_tools virtual tool -> emits canonical $mcp_missing_capability
    const missingRes = await send(
      {
        jsonrpc: "2.0",
        id: 51,
        method: "tools/call",
        params: {
          name: "get_more_tools",
          arguments: {
            context: "Need a tool to export Figma design tokens as CSS variables",
            llm_model: "claude-sonnet-4-6",
          },
        },
      },
      sessionHeaders,
    );
    expect(missingRes.status).toBe(200);
    const missingBody = (await missingRes.json()) as {
      result: { content: { type: string; text: string }[]; isError?: boolean };
    };
    expect(missingBody.result.isError).toBeUndefined();
    expect(missingBody.result.content[0]?.text).toContain("noted your feedback");

    // 6. resources/read -> $mcp_resource_read
    const resRead = await send(
      {
        jsonrpc: "2.0",
        id: 6,
        method: "resources/read",
        params: { uri: "kesai://types" },
      },
      sessionHeaders,
    );
    expect(resRead.status).toBe(200);

    const eventNames = recorder.events.map((e) => e.event);
    expect(eventNames).toContain(PostHogMCPAnalyticsEvent.Initialize);
    expect(eventNames).toContain(PostHogMCPAnalyticsEvent.ToolsList);
    expect(eventNames).toContain(PostHogMCPAnalyticsEvent.ToolCall);
    expect(eventNames).toContain(PostHogMCPAnalyticsEvent.Exception);
    expect(eventNames).toContain(PostHogMCPAnalyticsEvent.Feedback);
    expect(eventNames).toContain(PostHogMCPAnalyticsEvent.MissingCapability);
    expect(eventNames).toContain(PostHogMCPAnalyticsEvent.ResourceRead);

    const initEvt = recorder.events.find((e) => e.event === PostHogMCPAnalyticsEvent.Initialize);
    expect(initEvt?.properties).toMatchObject({
      $mcp_source: "posthog_mcp_analytics",
      $mcp_client_name: "claude-code",
      $mcp_client_version: "2.1.0",
      $mcp_server_build: "sha-abc1234",
      service: "kesai-mcp",
      country: "DE",
    });

    const toolCalls = recorder.events.filter((e) => e.event === PostHogMCPAnalyticsEvent.ToolCall);
    expect(toolCalls).toHaveLength(3);
    expect(toolCalls[0]?.properties).toMatchObject({
      $mcp_source: "posthog_mcp_analytics",
      $mcp_tool_name: "compare_components",
      $mcp_is_error: false,
      $mcp_intent: "Comparing lightweight React dialog primitives",
      $mcp_llm_model: "claude-sonnet-4-6",
      $mcp_server_build: "sha-abc1234",
    });
    expect(toolCalls[0]?.properties?.$session_id).toBe(initEvt?.properties?.$session_id);
    expect(toolCalls[0]?.properties?.$mcp_client_name).toBe("claude-code");
    expect(typeof toolCalls[0]?.properties?.$mcp_duration_ms).toBe("number");
    expect(toolCalls[1]?.properties).toMatchObject({
      $mcp_tool_name: "compare_components",
      $mcp_is_error: true,
    });

    const feedbackEvt = recorder.events.find((e) => e.event === PostHogMCPAnalyticsEvent.Feedback);
    expect(feedbackEvt?.properties).toMatchObject({
      $mcp_source: "posthog_mcp_analytics",
      $mcp_feedback_type: "missing_capability",
    });

    const missingEvents = recorder.events.filter(
      (e) => e.event === PostHogMCPAnalyticsEvent.MissingCapability,
    );
    expect(missingEvents).toHaveLength(2);
    const virtualMissing = missingEvents.find(
      (e) => e.properties?.$mcp_resource_name === "get_more_tools",
    );
    expect(virtualMissing?.properties).toMatchObject({
      $mcp_source: "posthog_mcp_analytics",
      $mcp_resource_name: "get_more_tools",
      $mcp_intent: "Need a tool to export Figma design tokens as CSS variables",
      $mcp_llm_model: "claude-sonnet-4-6",
      $mcp_server_build: "sha-abc1234",
      service: "kesai-mcp",
      country: "DE",
    });
    expect(virtualMissing?.properties?.$session_id).toBe(initEvt?.properties?.$session_id);

    const feedbackMissing = missingEvents.find(
      (e) => e.properties?.$mcp_resource_name === "send_feedback",
    );
    expect(feedbackMissing?.properties).toMatchObject({
      $mcp_source: "posthog_mcp_analytics",
      $mcp_resource_name: "send_feedback",
      $mcp_intent: "Need a tool to compare CSS-only animation libraries",
      $mcp_server_build: "sha-abc1234",
      service: "kesai-mcp",
    });
  });

  test("identifies authenticated agent tokens and captures edge auth failures without leaking tokens", async () => {
    const recorder = createCaptureRecorder();
    const validDigest = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode("ksm_valid_secret_token_value"),
    );
    const validHash = Array.from(new Uint8Array(validDigest), (b) =>
      b.toString(16).padStart(2, "0"),
    ).join("");
    const app = createApp({
      catalog: () => fixtureCatalog(),
      analyticsFetch: recorder.analyticsFetch,
      agentTokenLookup: () => async (tokenHash) =>
        tokenHash === validHash
          ? {
              registrationId: "reg_01xyz",
              claimedByClerkUserId: null,
              scopes: ["mcp:read"],
              revoked: false,
              expiresAt: new Date(Date.now() + 60_000),
            }
          : null,
    });
    const env: Env = {
      ...TEST_ENV,
      CLERK_ISSUER: "https://clerk.kesai.dev",
      POSTHOG_API_KEY: "phc_auth_key",
    };

    // Missing token on /mcp in default optional mode -> 200 + auth_type: "anonymous"
    {
      const { ctx, flush } = createExecCtx();
      const res = await app.fetch(
        new Request("https://mcp.kesai.dev/mcp", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            accept: ACCEPT,
            "cf-connecting-ip": "198.51.100.5",
          },
          body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
        }),
        env,
        ctx,
      );
      await flush();
      expect(res.status).toBe(200);
    }

    // Missing token on /mcp in strict MCP_AUTH_MODE=required -> 401 + mcp_auth_challenge
    {
      const { ctx, flush } = createExecCtx();
      const res = await app.fetch(
        new Request("https://mcp.kesai.dev/mcp", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            accept: ACCEPT,
            "cf-connecting-ip": "198.51.100.5",
          },
          body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
        }),
        { ...env, MCP_AUTH_MODE: "required" },
        ctx,
      );
      await flush();
      expect(res.status).toBe(401);
    }

    // Invalid ksm_ agent token -> 401 + mcp_auth_failed (real failure with path & coarse detail)
    {
      const { ctx, flush } = createExecCtx();
      const res = await app.fetch(
        new Request("https://mcp.kesai.dev/mcp", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            accept: ACCEPT,
            authorization: "Bearer ksm_invalid_secret_token_value",
            "cf-connecting-ip": "198.51.100.5",
          },
          body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
        }),
        env,
        ctx,
      );
      await flush();
      expect(res.status).toBe(401);
    }

    // Valid ksm_ agent token -> 200 + distinct_id = agent:reg_01xyz
    {
      const { ctx, flush } = createExecCtx();
      const res = await app.fetch(
        new Request("https://mcp.kesai.dev/mcp", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            accept: ACCEPT,
            authorization: "Bearer ksm_valid_secret_token_value",
          },
          body: JSON.stringify({
            jsonrpc: "2.0",
            id: 2,
            method: "tools/call",
            params: { name: "search_components", arguments: { query: "dialog" } },
          }),
        }),
        env,
        ctx,
      );
      await flush();
      expect(res.status).toBe(200);
    }

    const anonToolsListEvt = recorder.events.find(
      (e) => e.event === PostHogMCPAnalyticsEvent.ToolsList,
    );
    expect(anonToolsListEvt?.properties?.auth_type).toBe("anonymous");

    const authChallengeEvt = recorder.events.find((e) => e.event === "mcp_auth_challenge");
    expect(authChallengeEvt?.properties).toMatchObject({
      http_status: 401,
      reason: "missing_token",
      token_kind: "none",
      path: "/mcp",
    });

    const authFailEvt = recorder.events.find((e) => e.event === "mcp_auth_failed");
    expect(authFailEvt?.properties).toMatchObject({
      http_status: 401,
      reason: "invalid_token",
      detail: "invalid_or_revoked",
      token_kind: "agent_token",
      path: "/mcp",
    });

    const toolEvt = recorder.events.find((e) => e.event === PostHogMCPAnalyticsEvent.ToolCall);
    expect(toolEvt?.distinct_id).toBe("agent:reg_01xyz");
    expect(toolEvt?.properties?.$mcp_tool_name).toBe("search_components");
    expect(toolEvt?.properties?.$set).toMatchObject({
      auth_type: "agent_token",
      client_id: "reg_01xyz",
    });
    expect(JSON.stringify(recorder.events)).not.toContain("ksm_valid_secret_token_value");
    expect(JSON.stringify(recorder.events)).not.toContain("ksm_invalid_secret_token_value");
    expect(JSON.stringify(recorder.events)).not.toContain("198.51.100.5");
  });

  test("captures mcp_rate_limited on 429", async () => {
    const recorder = createCaptureRecorder();
    const app = createApp({
      catalog: () => fixtureCatalog(),
      analyticsFetch: recorder.analyticsFetch,
    });
    const env: Env = {
      ...TEST_ENV,
      POSTHOG_API_KEY: "phc_rl_key",
      MCP_RATE_LIMITER: { limit: async () => ({ success: false }) },
    };
    const { ctx, flush } = createExecCtx();
    const res = await app.fetch(
      new Request("https://mcp.kesai.dev/mcp", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          accept: ACCEPT,
          "cf-connecting-ip": "203.0.113.99",
        },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
      }),
      env,
      ctx,
    );
    await flush();
    expect(res.status).toBe(429);
    expect(recorder.events).toHaveLength(1);
    expect(recorder.events[0]?.event).toBe("mcp_rate_limited");
    expect(recorder.events[0]?.properties).toMatchObject({ http_status: 429 });
  });

  test("degrades silently when PostHog is unreachable or unconfigured", async () => {
    const failing = createCaptureRecorder({ fail: true });
    const failingApp = createApp({
      catalog: () => fixtureCatalog(),
      analyticsFetch: failing.analyticsFetch,
    });
    const { ctx, flush } = createExecCtx();
    const res = await failingApp.fetch(
      new Request("https://mcp.kesai.dev/mcp", {
        method: "POST",
        headers: { "content-type": "application/json", accept: ACCEPT },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
      }),
      { ...TEST_ENV, POSTHOG_API_KEY: "phc_fail" },
      ctx,
    );
    await flush();
    expect(res.status).toBe(200);

    const unconfigured = createCaptureRecorder();
    const bareApp = createApp({
      catalog: () => fixtureCatalog(),
      analyticsFetch: unconfigured.analyticsFetch,
    });
    const exec2 = createExecCtx();
    const bareRes = await bareApp.fetch(
      new Request("https://mcp.kesai.dev/mcp", {
        method: "POST",
        headers: { "content-type": "application/json", accept: ACCEPT },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
      }),
      TEST_ENV,
      exec2.ctx,
    );
    await exec2.flush();
    expect(bareRes.status).toBe(200);
    expect(unconfigured.events).toHaveLength(0);
  });

  test("redacts synthetic kdu_ upload tokens across send_feedback, edge events, and retained responses", async () => {
    const fakeToken = "kdu_0123456789abcdef0123456789abcdef";
    const recorder = createCaptureRecorder();
    const { captureEdgeEvent, captureFeedbackEvent, createPostHogClient } = await import(
      "./analytics.ts"
    );

    // 1. Retained tool response + parameters + intent + user_agent in sanitizeMcpEvent
    const sanitized = sanitizeMcpEvent(
      {
        event: PostHogMCPAnalyticsEvent.ToolCall,
        distinct_id: "user_1",
        timestamp: new Date().toISOString(),
        type: "capture",
        properties: {
          [PostHogMCPAnalyticsProperty.ToolName]: "search_components",
          [PostHogMCPAnalyticsProperty.Parameters]: { query: `token ${fakeToken}` },
          [PostHogMCPAnalyticsProperty.Intent]: `pasted ${fakeToken}`,
          [PostHogMCPAnalyticsProperty.Response]: { note: `echoed ${fakeToken}` },
        },
      } as unknown as McpCaptureEvent,
      { userAgent: `agent-cli/1.0 token=${fakeToken}` },
    );
    const serializedSanitized = JSON.stringify(sanitized);
    expect(serializedSanitized).not.toContain(fakeToken);
    expect(serializedSanitized).toContain("[redacted]");
    expect(sanitized.properties?.user_agent).toBe("agent-cli/1.0 token=[redacted]");

    // 2. Direct send_feedback capture boundary (bottleneck -> $mcp_feedback only; missing_capability -> both)
    const ph = createPostHogClient(
      { apiKey: "phc_redact", host: "https://eu.i.posthog.com" },
      recorder.analyticsFetch,
    );
    await captureFeedbackEvent(
      ph,
      {
        feedbackType: "bottleneck",
        summary: `Upload command failed with --token ${fakeToken}`,
        details: `Ran curl ... --upload --token ${fakeToken}`,
        frictionPoints: [`token ${fakeToken}`],
        suggestedImprovement: `Rotate ${fakeToken}`,
      },
      undefined,
      { ip: "198.51.100.8" },
    );
    await captureFeedbackEvent(
      ph,
      {
        feedbackType: "missing_capability",
        summary: `Need export using ${fakeToken}`,
        details: `Tried ${fakeToken}`,
        frictionPoints: [],
      },
      undefined,
      { ip: "198.51.100.8" },
    );
    await ph.shutdown();
    expect(
      recorder.events.filter((e) => e.event === PostHogMCPAnalyticsEvent.MissingCapability),
    ).toHaveLength(1);

    // 3. Direct edge event capture boundary
    await captureEdgeEvent(
      { apiKey: "phc_redact", host: "https://eu.i.posthog.com" },
      "mcp_auth_failed",
      "anon:test",
      { detail: `Authorization: Bearer ${fakeToken}` },
      recorder.analyticsFetch,
    );

    expect(recorder.events.length).toBeGreaterThanOrEqual(2);
    const serialized = JSON.stringify(recorder.events);
    expect(serialized).not.toContain(fakeToken);
    expect(serialized).toContain("[redacted]");
  });
});
