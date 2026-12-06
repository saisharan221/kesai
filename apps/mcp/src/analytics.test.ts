import { beforeEach, describe, expect, test } from "bun:test";
import type { ExecutionContext } from "hono";
import {
  anonymousDistinctId,
  extractToolArgProperties,
  type McpCapturePayload,
} from "./analytics.ts";
import { createApp } from "./app.ts";
import { clearJwksCache } from "./auth.ts";
import type { Env } from "./env.ts";
import { posthogConfig } from "./env.ts";
import { fakeFetch, fixtureCatalog, TEST_ENV } from "./testing.ts";

const ACCEPT = "application/json, text/event-stream";

function createCaptureRecorder(options: { fail?: boolean; status?: number } = {}) {
  const requests: { url: string; body: McpCapturePayload }[] = [];
  const analyticsFetch = (async (input: string | URL | Request, init?: RequestInit) => {
    if (options.fail) {
      throw new Error("PostHog unreachable");
    }
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const body = JSON.parse(String(init?.body ?? "{}")) as McpCapturePayload;
    requests.push({ url, body });
    return new Response(JSON.stringify({ status: 1 }), {
      status: options.status ?? 200,
      headers: { "content-type": "application/json" },
    });
  }) as typeof fetch;
  return { requests, analyticsFetch };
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

  test("extractToolArgProperties only keeps allowlisted non-PII fields", () => {
    expect(
      extractToolArgProperties("compare_components", {
        type: "dialog",
        adapter: "registry",
        licenceClass: "osi",
        secretExtra: "should-be-dropped",
      }),
    ).toEqual({
      component_type: "dialog",
      adapter: "registry",
      licence_class: "osi",
    });

    expect(
      extractToolArgProperties("get_shortlist", {
        slug: "private-customer-roadmap-2026",
      }),
    ).toEqual({
      has_slug: true,
    });

    expect(
      extractToolArgProperties("check_design", {
        pattern: "dashboard",
        mode: "dark",
        audits: { fullDomTree: "<div>secret app DOM</div>" },
        selfReport: { notes: "internal company metrics" },
      }),
    ).toEqual({
      pattern: "dashboard",
      mode: "dark",
      has_audits: true,
      has_self_report: true,
    });
  });
});

describe("MCP PostHog integration", () => {
  beforeEach(() => {
    clearJwksCache();
  });

  test("captures initialize, tools/call, resources/read, prompts/get, discovery and skips notifications", async () => {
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

    // 1. initialize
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

    // 2. notifications/initialized (must be skipped)
    const notifRes = await send({ jsonrpc: "2.0", method: "notifications/initialized" });
    expect(notifRes.status).toBe(202);

    // 3. tools/list
    const listRes = await send({ jsonrpc: "2.0", id: 2, method: "tools/list" });
    expect(listRes.status).toBe(200);

    // 4. tools/call success
    const callRes = await send({
      jsonrpc: "2.0",
      id: 3,
      method: "tools/call",
      params: { name: "compare_components", arguments: { type: "dialog" } },
    });
    expect(callRes.status).toBe(200);

    // 5. tools/call tool error
    const errCallRes = await send({
      jsonrpc: "2.0",
      id: 4,
      method: "tools/call",
      params: { name: "compare_components", arguments: { type: "hoverboard" } },
    });
    expect(errCallRes.status).toBe(200);

    // 6. resources/read
    const resRead = await send({
      jsonrpc: "2.0",
      id: 5,
      method: "resources/read",
      params: { uri: "kesai://types" },
    });
    expect(resRead.status).toBe(200);

    // 7. prompts/get
    const promptRes = await send({
      jsonrpc: "2.0",
      id: 6,
      method: "prompts/get",
      params: { name: "pick_component", arguments: { componentType: "dialog" } },
    });
    expect(promptRes.status).toBe(200);

    expect(recorder.requests.map((r) => r.body.event)).toEqual([
      "mcp_initialize",
      "mcp_discovery_called",
      "mcp_tool_called",
      "mcp_tool_called",
      "mcp_resource_read",
      "mcp_prompt_used",
    ]);

    for (const req of recorder.requests) {
      expect(req.url).toBe("https://eu.i.posthog.com/capture/");
      expect(req.body.api_key).toBe("phc_test_key");
      expect(req.body.distinct_id).toMatch(/^anon:[0-9a-f]{16}$/);
      expect(req.body.distinct_id).not.toContain("203.0.113.10");
      expect(req.body.properties.$process_person_profile).toBe(false);
    }

    expect(recorder.requests[0]?.body.properties).toMatchObject({
      service: "kesai-mcp",
      mcp_method: "initialize",
      client_name: "claude-code",
      client_version: "2.1.0",
      requested_protocol_version: "2025-06-18",
      country: "DE",
      user_agent: "claude-code/2.1.0",
      is_error: false,
    });

    expect(recorder.requests[2]?.body.properties).toMatchObject({
      tool_name: "compare_components",
      component_type: "dialog",
      is_error: false,
      http_status: 200,
    });
    expect(typeof recorder.requests[2]?.body.properties.duration_ms).toBe("number");

    expect(recorder.requests[3]?.body.properties).toMatchObject({
      tool_name: "compare_components",
      component_type: "hoverboard",
      is_error: true,
    });

    expect(recorder.requests[4]?.body.properties).toMatchObject({
      resource_uri: "kesai://types",
      is_error: false,
    });

    expect(recorder.requests[5]?.body.properties).toMatchObject({
      prompt_name: "pick_component",
      is_error: false,
    });
  });

  test("identifies authenticated agent tokens with person profile enabled and tracks auth failures", async () => {
    const recorder = createCaptureRecorder();
    const app = createApp({
      catalog: () => fixtureCatalog(),
      analyticsFetch: recorder.analyticsFetch,
      agentTokenLookup: () => async () => ({
        registrationId: "reg_01xyz",
        claimedByClerkUserId: null,
        scopes: ["mcp:read"],
        revoked: false,
        expiresAt: new Date(Date.now() + 60_000),
      }),
    });
    const env: Env = {
      ...TEST_ENV,
      CLERK_ISSUER: "https://clerk.kesai.dev",
      POSTHOG_API_KEY: "phc_auth_key",
    };

    // Missing token -> 401 + mcp_auth_failed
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
      expect(res.status).toBe(401);
    }

    // Valid ksm_ agent token -> 200 + distinct_id = agent_01xyz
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

    expect(recorder.requests).toHaveLength(2);
    expect(recorder.requests[0]?.body.event).toBe("mcp_auth_failed");
    expect(recorder.requests[0]?.body.properties).toMatchObject({
      http_status: 401,
      reason: "missing_token",
      token_kind: "none",
      $process_person_profile: false,
    });

    expect(recorder.requests[1]?.body.event).toBe("mcp_tool_called");
    expect(recorder.requests[1]?.body.distinct_id).toBe("agent:reg_01xyz");
    expect(recorder.requests[1]?.body.properties).toMatchObject({
      $process_person_profile: true,
      auth_type: "agent_token",
      client_id: "reg_01xyz",
      tool_name: "search_components",
      query: "dialog",
      is_error: false,
    });
    expect(JSON.stringify(recorder.requests)).not.toContain("ksm_valid_secret_token_value");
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
    expect(recorder.requests).toHaveLength(1);
    expect(recorder.requests[0]?.body.event).toBe("mcp_rate_limited");
    expect(recorder.requests[0]?.body.properties).toMatchObject({
      http_status: 429,
      $process_person_profile: false,
    });
  });

  test("degrades silently when PostHog is unreachable or unconfigured", async () => {
    // 1. PostHog throws network error -> MCP call still succeeds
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

    // 2. Unconfigured -> zero calls to analyticsFetch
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
    expect(unconfigured.requests).toHaveLength(0);
  });
});
