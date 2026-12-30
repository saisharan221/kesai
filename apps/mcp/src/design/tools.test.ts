// The design tools over the real Worker app + MCP Streamable HTTP transport.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PLAYBOOK_VERSION } from "@cc/core/design-playbook";
import { createApp, DESIGN_AUDITS_PATH } from "../app.ts";
import type { Env } from "../env.ts";
import { createMemorySites, type MemorySitesData, type SitesProvider } from "../sites.ts";
import { fakeFetch, fixtureCatalog, TEST_ENV } from "../testing.ts";
import { AUDIT_PATH, AUDIT_SCRIPT, AUDIT_VERSION } from "./audit.ts";
import { RUNNER_PATH } from "./runner-script.ts";
import { createMemoryDesignState, type DesignStateProvider } from "./state.ts";

const ACCEPT = "application/json, text/event-stream";
const fixture = (name: string) =>
  readFileSync(join(import.meta.dir, "fixtures", "audits", `${name}.json`), "utf8");

// One approved find_references screen with measured specs, as published from tools/sites.
const SITES: MemorySitesData = {
  sites: [
    {
      slug: "grafana",
      captureMethod: "self-hosted",
      name: "Grafana",
      url: "https://grafana.example",
      category: "observability",
      summary: "Fixture.",
      ossAlternativeTo: null,
      builtWith: [],
      position: 10,
    },
  ],
  screens: [
    {
      id: "grafana/dashboard",
      siteSlug: "grafana",
      slug: "dashboard",
      title: "Dashboard",
      imageLight: "sites/grafana/dashboard-light.webp",
      imageDark: null,
      sourceUrl: "https://grafana.example/d",
      capturedAt: "2026-12-01T00:00:00.000Z",
      reference: {
        status: "approved",
        patterns: ["dashboard"],
        mode: "platform",
        density: "dense",
        themes: ["dark"],
        why: ["Panels share one grid and one header height, so the eye scans across rows."],
        specs: {
          typeSizes: [12, 14, 16],
          fonts: ["Inter"],
          spacing: [4, 8, 16],
          radius: [2],
          accentCount: 1,
          method: {
            typeSizes: "dom",
            fonts: "dom",
            spacing: "dom",
            radius: "dom",
            accentCount: "dom",
          },
        },
      },
    },
  ],
  parts: [],
};

function setup() {
  const app = createApp({
    catalog: () => fixtureCatalog(),
    sites: () => createMemorySites(SITES),
    fetch: fakeFetch().fetch,
  });
  let id = 1;
  // biome-ignore lint/suspicious/noExplicitAny: JSON-RPC payloads are untyped in tests.
  const rpc = async (method: string, params?: unknown): Promise<any> => {
    const res = await app.request(
      "https://mcp.kesai.dev/mcp",
      {
        method: "POST",
        headers: { "content-type": "application/json", accept: ACCEPT },
        body: JSON.stringify({ jsonrpc: "2.0", id: id++, method, params }),
      },
      TEST_ENV,
    );
    expect(res.status).toBe(200);
    return res.json();
  };
  const call = async (name: string, args: Record<string, unknown> = {}) => {
    const body = await rpc("tools/call", { name, arguments: args });
    expect(body.error).toBeUndefined();
    return body.result as {
      isError?: boolean;
      content: { type: string; text: string }[];
      // biome-ignore lint/suspicious/noExplicitAny: structured tool output.
      structuredContent?: any;
    };
  };
  return { app, rpc, call };
}

describe("design tools on MCP", () => {
  test("connect-time instructions send agents to the playbook", async () => {
    const { rpc } = setup();
    const init = await rpc("initialize", {
      protocolVersion: "2025-06-18",
      capabilities: {},
      clientInfo: { name: "t", version: "1" },
    });
    expect(init.result.instructions).toContain("call get_design_playbook");
    expect(init.result.instructions).toContain("check_design");
    // One coherent line for UI work: find_references is named once, inside the playbook route.
    expect(init.result.instructions.match(/find_references/g)).toHaveLength(1);
  });

  test("get_design_playbook returns the workflow, pattern and the audit URL for this host", async () => {
    const { call } = setup();
    const r = await call("get_design_playbook", { pattern: "dashboard" });
    expect(r.isError).toBeFalsy();
    const text = r.content[0]?.text ?? "";
    expect(text).toContain("## Pattern: dashboard");
    expect(text).toContain("## Quick start");
    expect(text.indexOf("## Quick start")).toBeLessThan(text.indexOf("## Principles"));
    expect(text).toContain('check_design({ auditIds, pattern: "dashboard" })');
    expect(text).toContain('find_references({ pattern: "dashboard"');
    expect(text).toContain(`https://mcp.kesai.dev${AUDIT_PATH}`);
    expect(r.structuredContent).toMatchObject({
      version: PLAYBOOK_VERSION,
      pattern: "dashboard",
      mode: "platform",
      aggressiveness: "bold",
      auditVersion: AUDIT_VERSION,
    });
    // Clients like Claude Code prefer structuredContent over content[0].text; playbook must be in both.
    expect(r.structuredContent.playbook).toBe(text);
    expect(r.structuredContent.playbook).toContain("## Workflow");
    const overhaul = await call("get_design_playbook", {
      pattern: "dashboard",
      aggressiveness: "overhaul",
    });
    expect(overhaul.structuredContent.aggressiveness).toBe("overhaul");
    expect(overhaul.content[0]?.text).toContain("## Refactor aggressiveness: Overhaul");
    expect(overhaul.structuredContent.playbook).toContain("## Refactor aggressiveness: Overhaul");
    const audit = await call("get_design_playbook", { section: "audit" });
    expect(audit.content[0]?.text).toContain(AUDIT_SCRIPT.slice(0, 40));
  });

  test("get_design_playbook rejects unknown patterns", async () => {
    const { rpc } = setup();
    const body = await rpc("tools/call", {
      name: "get_design_playbook",
      arguments: { pattern: "kanban" },
    });
    expect(body.result?.isError ?? !!body.error).toBe(true);
  });

  test("get_design_playbook and check_design resolve find_references patterns and aliases", async () => {
    const { call, rpc } = setup();
    const pbAnalytics = await call("get_design_playbook", { pattern: "analytics" });
    expect(pbAnalytics.isError).toBeFalsy();
    expect(pbAnalytics.structuredContent.pattern).toBe("dashboard");

    const pbForm = await call("get_design_playbook", { pattern: "form" });
    expect(pbForm.isError).toBeFalsy();
    expect(pbForm.structuredContent.pattern).toBe("onboarding");

    const checkAlias = await call("check_design", {
      audits: [fixture("strong-table.desktop")],
      pattern: "data-table",
    });
    expect(checkAlias.isError).toBeFalsy();

    const checkAnalytics = await call("check_design", {
      audits: [fixture("strong-table.desktop")],
      pattern: "analytics",
    });
    expect(checkAnalytics.isError).toBeFalsy();

    const checkUnknown = await rpc("tools/call", {
      name: "check_design",
      arguments: { audits: [fixture("strong-table.desktop")], pattern: "kanban" },
    });
    expect(checkUnknown.result?.isError ?? !!checkUnknown.error).toBe(true);
  });

  test("check_design scores real audits and returns CI-ready JSON", async () => {
    const { call } = setup();
    const r = await call("check_design", {
      audits: [fixture("slop-dashboard.desktop"), fixture("slop-dashboard.phone")],
      pattern: "dashboard",
      references: ["Linear inbox"],
    });
    expect(r.content[0]?.text).toStartWith("**FIX**");
    const data = r.structuredContent;
    expect(data.verdict).toBe("fix");
    expect(data.summary.exitCode).toBe(1);
    expect(data.findings.map((f: { id: string }) => f.id)).toContain("dashboard-template");
    expect(JSON.parse(r.content[1]?.text ?? "{}").verdict).toBe("fix");
  });

  test("check_design stays within the server's 64-element input cap for a full submission", async () => {
    const { call } = setup();
    const r = await call("check_design", {
      audits: ["desktop", "tablet", "phone"].map(() => fixture("strong-table.desktop")),
      pattern: "table",
      mode: "platform",
      dials: { density: "dense", expression: "quiet", theme: "light", shape: "soft" },
      specs: {
        typeSizes: [13, 14, 20],
        spacing: [4, 8, 12, 16, 24, 32],
        radius: [6, 8],
        accentCount: 1,
        fontFamilies: ["Inter Tight"],
        density: "dense",
      },
      primaryAction: "New invoice",
      references: ["Stripe invoices", "Linear issues"],
      states: ["empty", "no-results", "loading", "error", "long", "selected"],
      decisions: ["a → b → c", "d → e → f", "g → h → i"],
    });
    expect(r.isError).toBeFalsy();
    expect(r.structuredContent.verdict).toBeDefined();
  });

  test("check_design compares the page with a named reference's measured specs", async () => {
    const { call } = setup();
    const r = await call("check_design", {
      audits: [fixture("strong-table.desktop")],
      pattern: "table",
      references: ["grafana/dashboard", "linear/issues"],
    });
    const findings = r.structuredContent.findings as {
      id: string;
      measured: string;
      lookAt?: string;
    }[];
    const spec = findings.find((f) => f.id === "spec-type");
    expect(spec?.measured).toContain("spec 12/14/16px");
    expect(spec?.measured).toContain("(vs Grafana Dashboard)");
    expect(spec?.lookAt).toContain(
      "Grafana Dashboard: type 12/14/16px (https://kesai.test/sites/grafana)",
    );
    expect(findings.find((f) => f.id === "spec-radius")?.lookAt).toContain("radius 2px");
    // A reference is a comparison, not a contract: no fails from its specs, and never its font.
    expect(
      findings
        .filter((f) => f.id.startsWith("spec-"))
        .every((f) => (f as { status?: string }).status !== "fail"),
    ).toBe(true);
    expect(findings.find((f) => f.id === "spec-fonts")).toBeUndefined();
    expect(r.structuredContent.missing.join(" ")).toContain(
      "Not find_references results: linear/issues",
    );
  });

  test("committed specs win over the reference's, and `fonts` is accepted", async () => {
    const { call } = setup();
    const r = await call("check_design", {
      audits: [fixture("strong-table.desktop")],
      references: ["grafana/dashboard"],
      specs: { typeSizes: [13, 14, 20], fonts: ["Inter Tight"], radius: [6, 8] },
      verbose: true,
    });
    const by = Object.fromEntries(
      (r.structuredContent.findings as { id: string; status: string; measured: string }[]).map(
        (f) => [f.id, f],
      ),
    );
    expect(by["spec-type"]?.measured).not.toContain("vs Grafana");
    expect(by["spec-fonts"]?.status).toBe("pass");
  });

  test("GET /design/audit.js serves the script cross-origin", async () => {
    const { app } = setup();
    const res = await app.request(`https://mcp.kesai.dev${AUDIT_PATH}`, {}, TEST_ENV);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("javascript");
    expect(res.headers.get("access-control-allow-origin")).toBe("*");
    expect(await res.text()).toBe(AUDIT_SCRIPT);
  });

  test("GET /design/run.mjs serves the hosted CLI runner cross-origin", async () => {
    const { app } = setup();
    const res = await app.request(`https://mcp.kesai.dev${RUNNER_PATH}`, {}, TEST_ENV);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("javascript");
    expect(res.headers.get("access-control-allow-origin")).toBe("*");
    const body = await res.text();
    expect(body).toContain("https://mcp.kesai.dev");
    expect(body).toContain("/design/audits");
  });

  test("POST /design/audits uploads audits and check_design reuses auditIds + sessionId across rounds", async () => {
    const designState = createMemoryDesignState();
    const app = createApp({
      catalog: () => fixtureCatalog(),
      sites: () => createMemorySites(SITES),
      designState: () => designState,
      fetch: fakeFetch().fetch,
    });
    let id = 1;
    // biome-ignore lint/suspicious/noExplicitAny: JSON-RPC payloads are untyped in tests.
    const call = async (name: string, args: Record<string, unknown>): Promise<any> => {
      const res = await app.request(
        "https://mcp.kesai.dev/mcp",
        {
          method: "POST",
          headers: { "content-type": "application/json", accept: ACCEPT },
          body: JSON.stringify({
            jsonrpc: "2.0",
            id: id++,
            method: "tools/call",
            params: { name, arguments: args },
          }),
        },
        TEST_ENV,
      );
      expect(res.status).toBe(200);
      const body = (await res.json()) as { result: unknown };
      return body.result;
    };

    // 1. Upload audits via POST /design/audits
    const uploadRes = await app.request(
      `https://mcp.kesai.dev${DESIGN_AUDITS_PATH}`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ audits: [fixture("strong-table.desktop")] }),
      },
      TEST_ENV,
    );
    expect(uploadRes.status).toBe(201);
    const uploaded = (await uploadRes.json()) as {
      auditIds: string[];
      audits: { id: string; viewport: string | null }[];
      expiresAt: string;
    };
    expect(uploaded.auditIds).toHaveLength(1);
    expect(uploaded.auditIds[0]).toMatch(/^aud_[0-9a-f]{24}$/);

    // 2. Round 1: pass auditIds + full brief/specs; server mints and returns a sessionId
    const round1 = await call("check_design", {
      auditIds: uploaded.auditIds,
      pattern: "table",
      mode: "platform",
      dials: { density: "dense", expression: "quiet", theme: "light", shape: "soft" },
      specs: {
        character: { decision: "Sticky summary footer anchors totals without floating cards." },
        shape: {
          style: "middle",
          controlRadii: [6],
          containerRadii: [8],
          from: "grafana/dashboard",
          reason: "Slightly tighter control radius inside calm container panels.",
        },
        composition: [
          { decision: "Filter bar sits inline above table columns", from: "grafana/dashboard" },
          { decision: "Row actions appear on hover at row end", from: "grafana/dashboard" },
        ],
        typeSizes: [13, 14, 20],
        fontFamilies: ["Inter Tight"],
      },
      references: ["grafana/dashboard"],
      states: ["empty", "no-results", "loading", "error", "long", "selected"],
      decisions: [
        "Inline filter bar → removes toolbar stack → more rows above fold",
        "Tabular numerals → aligns amounts vertically → faster scan",
        "Quiet chrome → drops card boxes → higher data ink ratio",
      ],
    });
    expect(round1.isError).toBeFalsy();
    const sessionId = round1.structuredContent.sessionId as string;
    expect(sessionId).toMatch(/^ds_[0-9a-f]{24}$/);
    expect(round1.content[0].text).toContain(sessionId);

    // 3. Round 2: pass ONLY { sessionId, auditIds } — pattern, specs, references, states & decisions carry forward!
    const round2 = await call("check_design", {
      sessionId,
      auditIds: uploaded.auditIds,
    });
    expect(round2.isError).toBeFalsy();
    expect(round2.structuredContent.sessionId).toBe(sessionId);
    const missingText = (round2.structuredContent.missing as string[]).join(" ");
    expect(missingText).not.toContain("References:");
    expect(missingText).not.toContain("Character:");
    expect(missingText).not.toContain("Shape:");
    expect(missingText).not.toContain("Composition:");
    expect(missingText).not.toContain("Decisions:");
    expect(missingText).not.toContain("States not reported");
  });

  test("POST /design/audits enforces validation, CORS origin, 503 when unconfigured, and principal auth isolation", async () => {
    // Unconfigured storage -> 503
    const unconfiguredApp = createApp({
      catalog: () => fixtureCatalog(),
      sites: () => createMemorySites(SITES),
      fetch: fakeFetch().fetch,
    });
    const res503 = await unconfiguredApp.request(
      `https://mcp.kesai.dev${DESIGN_AUDITS_PATH}`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ audits: [fixture("strong-table.desktop")] }),
      },
      TEST_ENV,
    );
    expect(res503.status).toBe(503);

    // Disallowed browser origin -> 403
    const res403 = await unconfiguredApp.request(
      `https://mcp.kesai.dev${DESIGN_AUDITS_PATH}`,
      {
        method: "POST",
        headers: { "content-type": "application/json", origin: "https://evil.example" },
        body: JSON.stringify({ audits: [fixture("strong-table.desktop")] }),
      },
      TEST_ENV,
    );
    expect(res403.status).toBe(403);

    // Auth-gated + principal isolation between agent tokens
    const designState = createMemoryDesignState();
    const authedEnv = { ...TEST_ENV, CLERK_ISSUER: "https://clerk.kesai.test" };
    const tokens = new Map<string, string>([
      ["ksm_token_user_a_0000000000000000", "user_a"],
      ["ksm_token_user_b_0000000000000000", "user_b"],
    ]);
    const sha256Hex = async (s: string) => {
      const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
      return Array.from(new Uint8Array(buf))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
    };
    const byHash = new Map<string, string>();
    for (const [tok, uid] of tokens) byHash.set(await sha256Hex(tok), uid);

    const authedApp = createApp({
      catalog: () => fixtureCatalog(),
      sites: () => createMemorySites(SITES),
      designState: () => designState,
      agentTokenLookup: () => async (hash: string) => {
        const uid = byHash.get(hash);
        if (!uid) return null;
        return {
          registrationId: `reg_${uid}`,
          claimedByClerkUserId: uid,
          scopes: ["mcp:read"],
          expiresAt: new Date(Date.now() + 60_000),
          revoked: false,
        };
      },
      fetch: fakeFetch().fetch,
    });

    // Missing Bearer token -> 401
    const res401 = await authedApp.request(
      `https://mcp.kesai.dev${DESIGN_AUDITS_PATH}`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ audits: [fixture("strong-table.desktop")] }),
      },
      authedEnv,
    );
    expect(res401.status).toBe(401);

    // User A uploads an audit
    const uploadA = await authedApp.request(
      `https://mcp.kesai.dev${DESIGN_AUDITS_PATH}`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: "Bearer ksm_token_user_a_0000000000000000",
        },
        body: JSON.stringify({ audits: [fixture("strong-table.desktop")] }),
      },
      authedEnv,
    );
    expect(uploadA.status).toBe(201);
    const { auditIds } = (await uploadA.json()) as { auditIds: string[] };

    // User B tries to read User A's auditId via check_design -> treated as missing (not leaked!)
    const callB = await authedApp.request(
      "https://mcp.kesai.dev/mcp",
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          accept: ACCEPT,
          authorization: "Bearer ksm_token_user_b_0000000000000000",
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "tools/call",
          params: { name: "check_design", arguments: { auditIds } },
        }),
      },
      authedEnv,
    );
    expect(callB.status).toBe(200);
    const bodyB = (await callB.json()) as { result: { structuredContent: { missing: string[] } } };
    expect(bodyB.result.structuredContent.missing.join(" ")).toContain("auditIds not found");
  });

  test("redacts DB write failures from logs, validates combined audit limit, and advertises non-readonly annotations", async () => {
    const sentinel = "SENTINEL_PRIVATE_PAYLOAD_999";
    const failingState = {
      configured: true,
      putAudits: async () => {
        const err = Object.assign(
          new Error(`Failed query: insert into app.mcp_design_audits params: ["${sentinel}"]`),
          { code: "23505" },
        );
        throw err;
      },
      getAudits: async () => {
        throw Object.assign(new Error(`DB error echoing ${sentinel}`), { code: "08006" });
      },
      getSession: async () => null,
      upsertSession: async () => {
        throw Object.assign(new Error(`Failed query with decision ${sentinel}`), { code: "57014" });
      },
      mintUploadToken: async () => {
        throw Object.assign(new Error(`Failed query minting upload token ${sentinel}`), {
          code: "57014",
        });
      },
      verifyUploadToken: async () => null,
    };

    const app = createApp({
      catalog: () => fixtureCatalog(),
      sites: () => createMemorySites(SITES),
      designState: () => failingState,
      fetch: fakeFetch().fetch,
    });

    const logged: string[] = [];
    const origError = console.error;
    console.error = (...args: unknown[]) => {
      logged.push(args.map((a) => String(a)).join(" "));
    };
    try {
      // 1. Forced DB write failure on POST /design/audits returns 500 and never logs sentinel
      const res500 = await app.request(
        `https://mcp.kesai.dev${DESIGN_AUDITS_PATH}`,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ audits: [fixture("strong-table.desktop")] }),
        },
        TEST_ENV,
      );
      expect(res500.status).toBe(500);

      // 2. Forced DB write failure on check_design session/audit lookup never logs sentinel
      const checkFailRes = await app.request(
        "https://mcp.kesai.dev/mcp",
        {
          method: "POST",
          headers: { "content-type": "application/json", accept: ACCEPT },
          body: JSON.stringify({
            jsonrpc: "2.0",
            id: 1,
            method: "tools/call",
            params: {
              name: "check_design",
              arguments: {
                auditIds: ["aud_0123456789abcdef01234567"],
                pattern: "dashboard",
                decisions: [`${sentinel} → mechanism → outcome`],
              },
            },
          }),
        },
        TEST_ENV,
      );
      expect(checkFailRes.status).toBe(200);
    } finally {
      console.error = origError;
    }

    expect(logged.length).toBeGreaterThanOrEqual(2);
    expect(logged.join("\n")).not.toContain(sentinel);
    expect(logged.join("\n")).toContain("pg:23505");
    expect(logged.join("\n")).toContain("pg:57014");

    // 3. Combined auditIds + audits > 18 returns explicit tool error (never silently drops viewports),
    // while multi-screen/multi-state batches of 7..18 auditIds are accepted.
    const tooManyRes = await app.request(
      "https://mcp.kesai.dev/mcp",
      {
        method: "POST",
        headers: { "content-type": "application/json", accept: ACCEPT },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 2,
          method: "tools/call",
          params: {
            name: "check_design",
            arguments: {
              auditIds: Array.from(
                { length: 16 },
                (_, i) => `aud_${String(i + 1).padStart(24, "0")}`,
              ),
              audits: [
                fixture("strong-table.desktop"),
                fixture("strong-table.desktop"),
                fixture("strong-table.desktop"),
              ],
            },
          },
        }),
      },
      TEST_ENV,
    );
    expect(tooManyRes.status).toBe(200);
    const tooManyBody = (await tooManyRes.json()) as {
      result: { isError?: boolean; content: { text: string }[] };
    };
    expect(tooManyBody.result.isError).toBe(true);
    expect(tooManyBody.result.content[0]?.text).toContain("exceeding the limit of 18");

    // 3b. 8 uploaded auditIds (e.g. 2 screens / states) pass validation and score cleanly.
    const memState = createMemoryDesignState();
    const batch1 = await memState.putAudits(
      Array.from({ length: 6 }, () => fixture("strong-table.desktop")),
    );
    const batch2 = await memState.putAudits(
      Array.from({ length: 2 }, () => fixture("strong-table.desktop")),
    );
    const multiApp = createApp({
      catalog: () => fixtureCatalog(),
      sites: () => createMemorySites(SITES),
      designState: () => memState,
    });
    const multiRes = await multiApp.request(
      "https://mcp.kesai.dev/mcp",
      {
        method: "POST",
        headers: { "content-type": "application/json", accept: ACCEPT },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 99,
          method: "tools/call",
          params: {
            name: "check_design",
            arguments: {
              auditIds: [...batch1.auditIds, ...batch2.auditIds],
              pattern: "table",
            },
          },
        }),
      },
      TEST_ENV,
    );
    expect(multiRes.status).toBe(200);
    const multiBody = (await multiRes.json()) as { result: { isError?: boolean } };
    expect(multiBody.result.isError).toBeFalsy();

    // 4. check_design advertises non-read-only, non-idempotent annotations because it mutates sessions
    const listRes = await app.request(
      "https://mcp.kesai.dev/mcp",
      {
        method: "POST",
        headers: { "content-type": "application/json", accept: ACCEPT },
        body: JSON.stringify({ jsonrpc: "2.0", id: 3, method: "tools/list" }),
      },
      TEST_ENV,
    );
    const listBody = (await listRes.json()) as {
      result: {
        tools: {
          name: string;
          annotations?: { readOnlyHint?: boolean; idempotentHint?: boolean };
        }[];
      };
    };
    const checkTool = listBody.result.tools.find((t) => t.name === "check_design");
    expect(checkTool?.annotations?.readOnlyHint).toBe(false);
    expect(checkTool?.annotations?.idempotentHint).toBe(false);
  });

  test("design_ui prompt and resources", async () => {
    const { rpc } = setup();
    const p = await rpc("prompts/get", {
      name: "design_ui",
      arguments: { brief: "billing dashboard for a support team", pattern: "dashboard" },
    });
    const text = p.result.messages[0].content.text as string;
    expect(text).toContain('get_design_playbook({"pattern":"dashboard"})');
    expect(text).toContain("check_design");
    const list = await rpc("resources/list");
    const uris = list.result.resources.map((r: { uri: string }) => r.uri);
    expect(uris).toContain("kesai://design/playbook");
    const res = await rpc("resources/read", { uri: "kesai://design/audit.js" });
    expect(res.result.contents[0].text).toBe(AUDIT_SCRIPT);
  });

  test("get_design_playbook supports pattern-filtered section:patterns and mints uploadToken only for authenticated callers", async () => {
    const baseState = createMemoryDesignState();
    const authEnv = { ...TEST_ENV, CLERK_ISSUER: "https://clerk.kesai.dev" };
    const app = createApp({
      catalog: () => fixtureCatalog(),
      sites: () => createMemorySites(SITES),
      designState: () => baseState,
      fetch: fakeFetch().fetch,
      agentTokenLookup: () => async () => ({
        registrationId: "reg_wave3",
        claimedByClerkUserId: "user_wave3_owner",
        scopes: ["openid", "profile", "email"],
        expiresAt: new Date(Date.now() + 3_600_000),
        revoked: false,
      }),
    });
    let id = 1;
    const call = async (
      name: string,
      args: Record<string, unknown>,
      opts?: { auth?: boolean },
      // biome-ignore lint/suspicious/noExplicitAny: JSON-RPC payloads are untyped in tests.
    ): Promise<any> => {
      const headers: Record<string, string> = {
        "content-type": "application/json",
        accept: ACCEPT,
      };
      if (opts?.auth) headers.authorization = "Bearer ksm_wave3_authenticated_agent_token";
      const res = await app.request(
        "https://mcp.kesai.dev/mcp",
        {
          method: "POST",
          headers,
          body: JSON.stringify({
            jsonrpc: "2.0",
            id: id++,
            method: "tools/call",
            params: { name, arguments: args },
          }),
        },
        opts?.auth ? authEnv : TEST_ENV,
      );
      expect(res.status).toBe(200);
      return ((await res.json()) as { result: unknown }).result;
    };

    // 1. section: "patterns" with pattern: "pricing" returns pricing immediately
    const pat = await call("get_design_playbook", { pattern: "pricing", section: "patterns" });
    const patLines = (pat.content[0].text as string).split("\n").filter(Boolean);
    expect(patLines[1]).toBe("## Pattern: pricing");
    expect(pat.structuredContent.uploadToken).toBeUndefined();

    // 2. Unauthenticated callers (no principal) do not mint upload tokens
    const anonStart = await call("get_design_playbook", { pattern: "landing", section: "start" });
    expect(anonStart.structuredContent.uploadToken).toBeUndefined();

    // 3. Authenticated caller gets a scoped kdu_ upload token and can upload -> check_design end-to-end
    const start = await call(
      "get_design_playbook",
      { pattern: "landing", section: "start" },
      { auth: true },
    );
    const token = start.structuredContent.uploadToken as string;
    expect(token).toMatch(/^kdu_[0-9a-f]{32}$/);
    expect(typeof start.structuredContent.uploadTokenExpiresAt).toBe("string");
    expect(start.content[0].text).toContain(`--upload --token ${token}`);

    const uploadRes = await app.request(
      `https://mcp.kesai.dev${DESIGN_AUDITS_PATH}`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ audits: [fixture("strong-landing.desktop")] }),
      },
      authEnv,
    );
    expect(uploadRes.status).toBe(201);
    const { auditIds } = (await uploadRes.json()) as { auditIds: string[] };
    expect(auditIds).toHaveLength(1);

    // 3b. Cross-origin browser preflight + in-page fetch with scoped kdu_ upload token succeeds,
    // while cross-origin POST with non-kdu_ bearer or no bearer stays 403.
    const auditedOrigin = "https://swedish-landing.example";
    const preflightRes = await app.request(
      `https://mcp.kesai.dev${DESIGN_AUDITS_PATH}`,
      {
        method: "OPTIONS",
        headers: {
          origin: auditedOrigin,
          "access-control-request-method": "POST",
          "access-control-request-headers": "authorization, content-type",
        },
      },
      authEnv,
    );
    expect(preflightRes.status).toBe(204);
    expect(preflightRes.headers.get("access-control-allow-origin")).toBe(auditedOrigin);
    expect(preflightRes.headers.get("access-control-allow-headers")?.toLowerCase()).toContain(
      "authorization",
    );

    const corsUploadRes = await app.request(
      `https://mcp.kesai.dev${DESIGN_AUDITS_PATH}`,
      {
        method: "POST",
        headers: {
          origin: auditedOrigin,
          "content-type": "application/json",
          authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ audits: [fixture("strong-landing.desktop")] }),
      },
      authEnv,
    );
    expect(corsUploadRes.status).toBe(201);
    expect(corsUploadRes.headers.get("access-control-allow-origin")).toBe(auditedOrigin);
    expect(corsUploadRes.headers.get("vary")).toContain("Origin");

    const blockedKsmCors = await app.request(
      `https://mcp.kesai.dev${DESIGN_AUDITS_PATH}`,
      {
        method: "POST",
        headers: {
          origin: auditedOrigin,
          "content-type": "application/json",
          authorization: "Bearer ksm_not_allowed_cross_origin_0000",
        },
        body: JSON.stringify({ audits: [fixture("strong-landing.desktop")] }),
      },
      authEnv,
    );
    expect(blockedKsmCors.status).toBe(403);

    const checked = await call(
      "check_design",
      { auditIds, mode: "website", pattern: "landing" },
      { auth: true },
    );
    expect(checked.isError).toBeFalsy();
    expect(checked.structuredContent.confidence).toBe("measured");

    // 4. Authenticated check_design with no audits also returns a fresh uploadToken
    const noAudits = await call("check_design", { pattern: "landing" }, { auth: true });
    expect(noAudits.structuredContent.uploadToken).toMatch(/^kdu_[0-9a-f]{32}$/);
    expect(noAudits.content[0].text).toContain(
      `--upload --token ${noAudits.structuredContent.uploadToken}`,
    );

    // 5. check_design accepts multi-language primaryAction array and carries it across sessionId
    const svAudit = JSON.stringify({
      ...JSON.parse(fixture("strong-landing.desktop")),
      fold: {
        ...JSON.parse(fixture("strong-landing.desktop")).fold,
        buttons: ["Hyr en GPU"],
      },
    });
    const i18n1 = await call("check_design", {
      audits: [svAudit],
      mode: "website",
      primaryAction: ["Rent a GPU", "Hyr en GPU"],
      verbose: true,
    });
    expect(i18n1.isError).toBeFalsy();
    const pa1 = (i18n1.structuredContent.findings as { id: string; status: string }[]).find(
      (f) => f.id === "primary-action",
    );
    expect(pa1?.status).toBe("pass");
    const sid = i18n1.structuredContent.sessionId as string;
    const i18n2 = await call("check_design", {
      sessionId: sid,
      audits: [svAudit],
      verbose: true,
    });
    const pa2 = (i18n2.structuredContent.findings as { id: string; status: string }[]).find(
      (f) => f.id === "primary-action",
    );
    expect(pa2?.status).toBe("pass");

    // 6. approvedBy and specs.protectedBrand persist across sessionId rounds
    const waveB1 = await call("check_design", {
      audits: [fixture("strong-landing.desktop")],
      mode: "website",
      aggressiveness: "overhaul",
      approvedBy: "user",
      specs: {
        protectedBrand: { palette: ["#d97706", "#0d9488"], imagery: "Hero photo" },
      },
    });
    expect(waveB1.isError).toBeFalsy();
    expect((waveB1.structuredContent.notes as string[] | undefined)?.join(" ") ?? "").not.toContain(
      "Direction checkpoint",
    );
    const waveB2 = await call("check_design", {
      sessionId: waveB1.structuredContent.sessionId as string,
      audits: [fixture("strong-landing.desktop")],
    });
    expect(waveB2.isError).toBeFalsy();
    expect((waveB2.structuredContent.notes as string[] | undefined)?.join(" ") ?? "").not.toContain(
      "Direction checkpoint",
    );

    // 7. check_design accepts `states` as an object map (e.g. { monthly: true, yearly: "n/a", phone: "checked", skipped: false })
    const statesObjRes = await call("check_design", {
      audits: [fixture("strong-landing.desktop")],
      pattern: "pricing",
      states: {
        monthly: true,
        yearly: "n/a - no yearly billing",
        phone: "verified at 390px",
        dark: false,
      },
    });
    expect(statesObjRes.isError).toBeFalsy();
    expect((statesObjRes.structuredContent.missing as string[]).join(" ")).not.toContain(
      "States not reported",
    );

    // And an object map with `false` leaves that required state missing
    const statesFalseRes = await call("check_design", {
      audits: [fixture("strong-landing.desktop")],
      pattern: "pricing",
      states: {
        monthly: true,
        yearly: false,
        phone: true,
      },
    });
    expect(statesFalseRes.isError).toBeFalsy();
    expect((statesFalseRes.structuredContent.missing as string[]).join(" ")).toContain(
      "States not reported as checked: yearly.",
    );

    // 8. Multi-screen session accumulates auditedScreens across check_design calls
    const screen1 = JSON.stringify({
      ...JSON.parse(fixture("strong-table.desktop")),
      url: "https://app.test/settings/profile",
      title: "Profile Settings",
    });
    const screen2 = JSON.stringify({
      ...JSON.parse(fixture("strong-table.desktop")),
      url: "https://app.test/settings/billing",
      title: "Billing Settings",
    });
    const multi1 = await call("check_design", {
      audits: [screen1],
      screens: ["/settings/profile", "/settings/billing"],
    });
    expect((multi1.structuredContent.missing as string[]).join(" ")).toContain(
      "Changed screens without an audit: /settings/billing.",
    );
    const multi2 = await call("check_design", {
      sessionId: multi1.structuredContent.sessionId as string,
      audits: [screen2],
    });
    expect((multi2.structuredContent.missing as string[]).join(" ")).not.toContain(
      "Changed screens without an audit",
    );

    // 9. Pill radii (e.g. 999 / 9999 from Tailwind rounded-full) are accepted in specs radius arrays
    const pillRadiiRes = await call("check_design", {
      audits: [fixture("strong-radius-round.desktop")],
      specs: {
        radius: [9999, 16, 12],
        shape: {
          style: "round",
          radii: [9999, 16, 12],
          controlRadii: [9999],
          containerRadii: [16, 12],
          from: "linear/home",
          reason: "Pill actions paired with soft 12-16px cards across the app.",
        },
        protectedBrand: {
          radius: [9999, 16],
          reason: "Brand uses pill CTA buttons.",
        },
      },
    });
    expect(pillRadiiRes.isError).toBeFalsy();

    // 10. dials.shape accepts "middle" (alias for "soft"), specs.shape.style accepts "soft" (alias for "middle"), and states accepts up to 24 entries
    const aliasAndStatesRes = await call("check_design", {
      audits: [fixture("strong-table.desktop")],
      pattern: "table",
      dials: { density: "dense", expression: "quiet", theme: "light", shape: "middle" },
      specs: {
        shape: {
          style: "soft",
          from: "linear/issues",
          reason: "Crisp 6-8px cards paired with dense data rows.",
        },
      },
      states: {
        empty: true,
        "no-results": true,
        loading: true,
        error: true,
        long: true,
        selected: true,
        hover: true,
        focus: true,
        phone: true,
        tablet: true,
        dark: "n/a - light only",
        "reduced-motion": true,
      },
    });
    expect(aliasAndStatesRes.isError).toBeFalsy();
    expect((aliasAndStatesRes.structuredContent.missing as string[]).join(" ")).not.toContain(
      "States not reported",
    );

    const statesArrRes = await call("check_design", {
      audits: [fixture("strong-table.desktop")],
      pattern: "table",
      states: [
        "empty",
        "no-results",
        "loading",
        "error",
        "long",
        "selected",
        "hover",
        "focus",
        "phone",
        "tablet",
      ],
    });
    expect(statesArrRes.isError).toBeFalsy();

    // 11. Radius arrays accept up to 8 tokens (matching typeSizes/spacing) across specs.radius, shape.*, and protectedBrand.radius
    const sixRadiiRes = await call("check_design", {
      audits: [fixture("strong-radius-round.desktop")],
      specs: {
        radius: [0, 4, 8, 12, 16, 24],
        shape: {
          style: "round",
          radii: [0, 4, 8, 12, 16, 24],
          controlRadii: [4, 8, 10, 12, 9999],
          containerRadii: [8, 12, 16, 20, 24],
          from: "brand/tokens",
          reason: "Full 5-6 step radius scale covering nested cards, modals, and pill actions.",
        },
        protectedBrand: {
          radius: [4, 8, 12, 16, 24],
          reason: "Preserve multi-step radius token scale.",
        },
      },
    });
    expect(sixRadiiRes.isError).toBeFalsy();

    // 12. specs.protectedBrand accepts string palette and string/number radius (coerced to arrays)
    const strBrandRes = await call("check_design", {
      audits: [fixture("strong-radius-round.desktop")],
      mode: "website",
      specs: {
        radius: [8],
        protectedBrand: {
          palette: "#0f172a, #f97316, #fafafa",
          radius: "12px / 16px / 9999px",
          reason: "Keep brand palette and rounded pill surfaces.",
        },
      },
    });
    expect(strBrandRes.isError).toBeFalsy();

    const scalarBrandRes = await call("check_design", {
      audits: [fixture("strong-radius-round.desktop")],
      mode: "website",
      specs: {
        protectedBrand: {
          palette: "warm cream #faf8f5 with forest green #1b4332 accents",
          radius: 12,
        },
      },
    });
    expect(scalarBrandRes.isError).toBeFalsy();
  });

  test("check_design runs independent DB reads (getAudits + listReferences, upsertSession + mintUploadToken) in parallel", async () => {
    const events: string[] = [];
    const baseState = createMemoryDesignState();
    const stored = await baseState.putAudits([fixture("strong-table.desktop")], "user_perf");
    const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

    const instrumentedState: DesignStateProvider = {
      ...baseState,
      async getAudits(ids, principalId) {
        events.push("getAudits:start");
        await delay(30);
        const res = await baseState.getAudits(ids, principalId);
        events.push("getAudits:end");
        return res;
      },
      async upsertSession(id, patch, principalId) {
        events.push("upsertSession:start");
        await delay(30);
        const res = await baseState.upsertSession(id, patch, principalId);
        events.push("upsertSession:end");
        return res;
      },
      async mintUploadToken(principalId) {
        events.push("mintUploadToken:start");
        await delay(30);
        const res = await baseState.mintUploadToken(principalId);
        events.push("mintUploadToken:end");
        return res;
      },
    };
    const baseSites = createMemorySites(SITES);
    const instrumentedSites: SitesProvider = {
      ...baseSites,
      async listReferences() {
        events.push("listReferences:start");
        await delay(30);
        const res = await baseSites.listReferences();
        events.push("listReferences:end");
        return res;
      },
    };

    const app = createApp({
      catalog: () => fixtureCatalog(),
      sites: () => instrumentedSites,
      designState: () => instrumentedState,
      agentTokenLookup: () => async () => ({
        registrationId: "reg_perf",
        claimedByClerkUserId: "user_perf",
        scopes: ["mcp:read"],
        revoked: false,
        expiresAt: new Date(Date.now() + 60_000),
      }),
    });
    const authedEnv: Env = { ...TEST_ENV, CLERK_ISSUER: "https://clerk.kesai.dev" };
    let id = 1;
    const call = async (args: Record<string, unknown>) => {
      const res = await app.request(
        "/mcp",
        {
          method: "POST",
          headers: {
            "content-type": "application/json",
            accept: ACCEPT,
            authorization: "Bearer ksm_perf_test_token_1234567890",
          },
          body: JSON.stringify({
            jsonrpc: "2.0",
            id: id++,
            method: "tools/call",
            params: { name: "check_design", arguments: args },
          }),
        },
        authedEnv,
      );
      expect(res.status).toBe(200);
      return ((await res.json()) as { result: { isError?: boolean } }).result;
    };

    // 1. With auditIds + references: listReferences starts BEFORE getAudits finishes
    const r1 = await call({
      auditIds: stored.auditIds,
      pattern: "table",
      references: ["grafana/dashboard"],
    });
    expect(r1.isError).toBeFalsy();
    expect(events.indexOf("listReferences:start")).toBeGreaterThan(-1);
    expect(events.indexOf("listReferences:start")).toBeLessThan(events.indexOf("getAudits:end"));

    // 2. With no audits + pattern: mintUploadToken starts BEFORE upsertSession finishes
    events.length = 0;
    const r2 = await call({
      pattern: "table",
      references: ["grafana/dashboard"],
    });
    expect(r2.isError).toBeFalsy();
    expect(events.indexOf("mintUploadToken:start")).toBeGreaterThan(-1);
    expect(events.indexOf("mintUploadToken:start")).toBeLessThan(
      events.indexOf("upsertSession:end"),
    );

    // 3. Object-form exceptions, 3-digit hex accent (#rgb), and fresh uploadToken on non-pass rounds with audits
    const r3 = await call({
      audits: [fixture("slop-dashboard.desktop")],
      pattern: "dashboard",
      specs: {
        character: {
          decision: "Orange live status indicator anchors the top bar.",
          accent: "#f60",
        },
      },
      exceptions: [
        { check: "dashboard-template", reason: "Intentional ops overview layout for NOC display" },
      ],
    });
    expect(r3.isError).toBeFalsy();
    const r3Sc = (r3 as { structuredContent?: Record<string, unknown> }).structuredContent;
    expect(r3Sc?.verdict).not.toBe("pass");
    expect(r3Sc?.uploadToken).toMatch(/^kdu_[0-9a-f]{32}$/);
    const findings3 = (r3Sc?.findings ?? []) as {
      id: string;
      status: string;
      exception?: string;
    }[];
    const excepted = findings3.find((f) => f.id === "dashboard-template");
    expect(excepted?.status).toBe("pass");
    expect(excepted?.exception).toBe("Intentional ops overview layout for NOC display");
  });

  test("check_design resolves curated landing section slugs (bare and site/slug) without unknownRefs", async () => {
    const { call } = setup();
    const res = await call("check_design", {
      audits: [fixture("strong-landing.desktop"), fixture("strong-landing.phone")],
      pattern: "landing",
      mode: "website",
      references: [
        "astryx-theme-reel-hero",
        "astryx/astryx-theme-reel-hero",
        "ghostty-terminal-hero",
      ],
      specs: {
        character: {
          decision: "Crisp dark hero with one warm accent on the primary CTA.",
          accent: "#e11d48",
        },
        shape: { style: "soft", controlRadii: [8], containerRadii: [12] },
        composition: [
          {
            decision: "Interactive product frame leads above the fold beside the headline.",
            from: "astryx-theme-reel-hero",
          },
          {
            decision: "Centered terminal frame sits below the single primary action.",
            from: "ghostty-terminal-hero",
          },
        ],
      },
      decisions: [
        "Hero scale → large display heading → instant value prop",
        "Product stage → real interactive frame → visitors see the tool",
        "Single accent → reserved for primary CTA → clear scan path",
      ],
    });
    expect(res.isError).toBeFalsy();
    const missing = (res.structuredContent?.missing ?? []) as string[];
    expect(missing.some((m) => /astryx|ghostty|unknown reference/i.test(m))).toBe(false);
    // Explicitly test resolveReferences directly too (both bare slug and site/slug)
    const { resolveReferences } = await import("./tools.ts");
    const direct = await resolveReferences(
      createMemorySites(SITES),
      ["astryx-theme-reel-hero", "astryx/astryx-theme-reel-hero", "ghostty-terminal-hero"],
      "https://kesai.dev",
      "landing",
    );
    expect(direct.unknown).toEqual([]);
    expect(direct.resolved.map((r) => r.id)).toEqual([
      "sections/astryx-theme-reel-hero",
      "sections/ghostty-terminal-hero",
    ]);
  });

  test("get_design_playbook supports section:ux and check_design resolves curated product screen slugs", async () => {
    const { call } = setup();
    const uxPlaybook = await call("get_design_playbook", { pattern: "chat", section: "ux" });
    expect(uxPlaybook.isError).toBeFalsy();
    const uxText = uxPlaybook.content?.[0]?.text ?? "";
    expect(uxText).toContain("## UX interaction rules (chat + global)");
    expect(uxText).toContain("Sticky auto-scroll");
    expect(uxText).toContain("Optimistic updates with undo");

    const { resolveReferences } = await import("./tools.ts");
    const direct = await resolveReferences(
      createMemorySites(SITES),
      [
        "assistant-ui-tool-call-thread",
        "assistant-ui/assistant-ui-tool-call-thread",
        "https://kesai.dev/screens/shadcn-command-menu-docs",
      ],
      "https://kesai.dev",
      "chat",
    );
    expect(direct.unknown).toEqual([]);
    expect(direct.resolved.map((r) => r.id)).toEqual([
      "screens/assistant-ui-tool-call-thread",
      "screens/shadcn-command-menu-docs",
    ]);
    expect(direct.exactPatternCount).toBeGreaterThanOrEqual(7);

    // Onboarding alias counts curated onboarding screens instead of reporting 0
    const onboardingCheck = await resolveReferences(
      createMemorySites(SITES),
      ["actual-start-options"],
      "https://kesai.dev",
      "onboarding",
    );
    expect(onboardingCheck.unknown).toEqual([]);
    expect(onboardingCheck.exactPatternCount).toBeGreaterThanOrEqual(5);
  });
});
