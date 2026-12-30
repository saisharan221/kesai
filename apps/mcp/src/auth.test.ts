import { beforeEach, describe, expect, test } from "bun:test";
import { createApp } from "./app.ts";
import { clearJwksCache } from "./auth.ts";
import type { Env } from "./env.ts";
import { fakeFetch, fixtureCatalog, TEST_ENV } from "./testing.ts";

const ISSUER = "https://clerk.kesai.dev";
const ACCEPT = "application/json, text/event-stream";

function base64Url(input: Uint8Array | string): string {
  const bytes = typeof input === "string" ? new TextEncoder().encode(input) : input;
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function createRsaTestKey(kid = "test-kid-1") {
  const pair = await crypto.subtle.generateKey(
    {
      name: "RSASSA-PKCS1-v1_5",
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: "SHA-256",
    },
    true,
    ["sign", "verify"],
  );
  const publicJwk = (await crypto.subtle.exportKey("jwk", pair.publicKey)) as JsonWebKey & {
    kid?: string;
    alg?: string;
    use?: string;
  };
  publicJwk.kid = kid;
  publicJwk.alg = "RS256";
  publicJwk.use = "sig";

  const signJwt = async (
    payload: Record<string, unknown>,
    headerOverrides: Record<string, unknown> = {},
  ) => {
    const header = { alg: "RS256", typ: "JWT", kid, ...headerOverrides };
    const encodedHeader = base64Url(JSON.stringify(header));
    const encodedPayload = base64Url(JSON.stringify(payload));
    const signingInput = new TextEncoder().encode(`${encodedHeader}.${encodedPayload}`);
    const sig = new Uint8Array(
      await crypto.subtle.sign("RSASSA-PKCS1-v1_5", pair.privateKey, signingInput),
    );
    return `${encodedHeader}.${encodedPayload}.${base64Url(sig)}`;
  };

  return { publicJwk, signJwt };
}

describe("MCP Clerk OAuth 2.1 authentication", () => {
  beforeEach(() => {
    clearJwksCache();
  });

  test("serves RFC 9728 protected resource metadata and RFC 8414 auth server metadata", async () => {
    const env: Env = { ...TEST_ENV, CLERK_ISSUER: ISSUER };
    const authFetch = (async (input: string | URL | Request) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      if (url === `${ISSUER}/.well-known/oauth-authorization-server`) {
        return Response.json({
          issuer: ISSUER,
          authorization_endpoint: `${ISSUER}/oauth/authorize`,
          token_endpoint: `${ISSUER}/oauth/token`,
          jwks_uri: `${ISSUER}/.well-known/jwks.json`,
          response_types_supported: ["code"],
          grant_types_supported: ["authorization_code", "refresh_token"],
        });
      }
      return new Response("not found", { status: 404 });
    }) as typeof fetch;

    const app = createApp({ catalog: () => fixtureCatalog(), authFetch });

    for (const path of [
      "/.well-known/oauth-protected-resource",
      "/.well-known/oauth-protected-resource/mcp",
    ]) {
      const res = await app.request(`https://mcp.kesai.dev${path}`, {}, env);
      expect(res.status).toBe(200);
      expect(res.headers.get("access-control-allow-origin")).toBe("*");
      const body = (await res.json()) as {
        resource: string;
        authorization_servers: string[];
        scopes_supported: string[];
        bearer_methods_supported: string[];
      };
      expect(body.resource).toBe("https://mcp.kesai.dev/mcp");
      expect(body.authorization_servers).toEqual([ISSUER]);
      expect(body.scopes_supported).toEqual(["openid", "profile", "email"]);
      expect(body.bearer_methods_supported).toContain("header");
    }

    const asRes = await app.request(
      "https://mcp.kesai.dev/.well-known/oauth-authorization-server",
      {},
      env,
    );
    expect(asRes.status).toBe(200);
    const asBody = (await asRes.json()) as { issuer: string; jwks_uri: string };
    expect(asBody.issuer).toBe(ISSUER);
    expect(asBody.jwks_uri).toBe(`${ISSUER}/.well-known/jwks.json`);
  });

  test("allows zero-auth read-only POST /mcp by default, while MCP_AUTH_MODE=required enforces 401 OAuth challenge", async () => {
    const optionalEnv: Env = { ...TEST_ENV, CLERK_ISSUER: ISSUER };
    const requiredEnv: Env = { ...TEST_ENV, CLERK_ISSUER: ISSUER, MCP_AUTH_MODE: "required" };
    const app = createApp({ catalog: () => fixtureCatalog() });

    // Default optional mode: zero-auth POST /mcp succeeds for read-only tools/list and tool calls.
    const anonList = await app.request(
      "https://mcp.kesai.dev/mcp",
      {
        method: "POST",
        headers: { "content-type": "application/json", accept: ACCEPT },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
      },
      optionalEnv,
    );
    expect(anonList.status).toBe(200);

    const anonSections = await app.request(
      "https://mcp.kesai.dev/mcp",
      {
        method: "POST",
        headers: { "content-type": "application/json", accept: ACCEPT },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 2,
          method: "tools/call",
          params: {
            name: "find_sections",
            arguments: { kind: "hero", limit: 2, includeImages: false },
          },
        }),
      },
      optionalEnv,
    );
    expect(anonSections.status).toBe(200);
    const anonSectionsBody = (await anonSections.json()) as {
      result?: { structuredContent?: { sections?: unknown[] } };
    };
    expect(anonSectionsBody.result?.structuredContent?.sections?.length).toBe(2);

    // Discovery metadata advertises optional OAuth in default mode and required OAuth in strict mode.
    const optionalCard = (await (
      await app.request("https://mcp.kesai.dev/server.json", {}, optionalEnv)
    ).json()) as { authentication: Record<string, unknown> };
    expect(optionalCard.authentication).toMatchObject({
      required: false,
      optional: true,
      type: "oauth2",
      authorizationServers: [ISSUER],
    });
    const optionalHealth = (await (
      await app.request("https://mcp.kesai.dev/health", {}, optionalEnv)
    ).json()) as { authRequired: boolean };
    expect(optionalHealth.authRequired).toBe(false);

    const requiredCard = (await (
      await app.request("https://mcp.kesai.dev/server.json", {}, requiredEnv)
    ).json()) as { authentication: Record<string, unknown> };
    expect(requiredCard.authentication).toMatchObject({
      required: true,
      type: "oauth2",
      authorizationServers: [ISSUER],
    });
    const requiredHealth = (await (
      await app.request("https://mcp.kesai.dev/health", {}, requiredEnv)
    ).json()) as { authRequired: boolean };
    expect(requiredHealth.authRequired).toBe(true);

    // Strict killswitch mode: unauthenticated POST /mcp returns 401 + WWW-Authenticate.
    const res = await app.request(
      "https://mcp.kesai.dev/mcp",
      {
        method: "POST",
        headers: { "content-type": "application/json", accept: ACCEPT },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
      },
      requiredEnv,
    );
    expect(res.status).toBe(401);
    expect(res.headers.get("cache-control")).toBe("no-store");
    const wwwAuth = res.headers.get("www-authenticate") ?? "";
    expect(wwwAuth).toContain("Bearer");
    expect(wwwAuth).toContain(
      'resource_metadata="https://mcp.kesai.dev/.well-known/oauth-protected-resource"',
    );
  });

  test("zero-auth /mcp blocks anonymous DB writes, preserves POST /design/audits 401, and enforces tighter anonymous rate limits", async () => {
    let feedbackWrites = 0;
    let stateReads = 0;
    let stateWrites = 0;
    let anonLimitCalls = 0;
    let authLimitCalls = 0;
    let feedbackCallbackCalls = 0;

    const app = createApp({
      catalog: () => fixtureCatalog(),
      designState: () => ({
        configured: true,
        putAudits: async () => {
          stateWrites += 1;
          throw new Error("should not write anonymously");
        },
        getAudits: async () => {
          stateReads += 1;
          return { audits: new Map(), missing: [] };
        },
        getSession: async () => {
          stateReads += 1;
          return null;
        },
        upsertSession: async () => {
          stateWrites += 1;
          throw new Error("should not write anonymously");
        },
        mintUploadToken: async () => {
          stateWrites += 1;
          throw new Error("should not mint upload token anonymously");
        },
        verifyUploadToken: async () => null,
      }),
      feedback: () => ({
        configured: true,
        record: async () => {
          feedbackWrites += 1;
          return { id: "fb_1", stored: true };
        },
      }),
      agentTokenLookup: () => async () => ({
        registrationId: "reg_rate_limit",
        claimedByClerkUserId: null,
        scopes: ["mcp:read"],
        revoked: false,
        expiresAt: new Date(Date.now() + 60_000),
      }),
      analyticsFetch: (async (_input: string | URL | Request) => {
        feedbackCallbackCalls += 1;
        return new Response(JSON.stringify({ status: 1 }), { status: 200 });
      }) as typeof fetch,
    });

    const env: Env = {
      ...TEST_ENV,
      CLERK_ISSUER: ISSUER,
      MCP_RATE_LIMITER: {
        limit: async () => {
          authLimitCalls += 1;
          return { success: true };
        },
      },
      MCP_ANON_RATE_LIMITER: {
        limit: async () => {
          anonLimitCalls += 1;
          return { success: anonLimitCalls <= 3 };
        },
      },
    };

    // 1. POST /design/audits still rejects unauthenticated uploads with 401.
    const auditUpload = await app.request(
      "https://mcp.kesai.dev/design/audits",
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ audits: ["{}"] }),
      },
      env,
    );
    expect(auditUpload.status).toBe(401);

    // 2. Anonymous check_design runs statelessly without touching designState DB and explains OAuth for auditIds/sessionId.
    const anonCheck = await app.request(
      "https://mcp.kesai.dev/mcp",
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          accept: ACCEPT,
          "cf-connecting-ip": "203.0.113.10",
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "tools/call",
          params: {
            name: "check_design",
            arguments: {
              pattern: "landing",
              auditIds: ["aud_0123456789abcdef01234567"],
              sessionId: "ds_0123456789abcdef01234567",
            },
          },
        }),
      },
      env,
    );
    expect(anonCheck.status).toBe(200);
    const checkBody = (await anonCheck.json()) as {
      result?: { structuredContent?: { missing?: string[]; uploadToken?: string } };
    };
    expect(checkBody.result?.structuredContent?.uploadToken).toBeUndefined();
    expect(checkBody.result?.structuredContent?.missing?.some((m) => m.includes("OAuth 2.1"))).toBe(
      true,
    );
    expect(stateReads).toBe(0);
    expect(stateWrites).toBe(0);

    // 3. Anonymous send_feedback skips Postgres insert while returning ok: true.
    const anonFeedback = await app.request(
      "https://mcp.kesai.dev/mcp",
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          accept: ACCEPT,
          "cf-connecting-ip": "203.0.113.10",
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 2,
          method: "tools/call",
          params: {
            name: "send_feedback",
            arguments: { feedbackType: "praise", summary: "Zero-auth tools work smoothly." },
          },
        }),
      },
      env,
    );
    expect(anonFeedback.status).toBe(200);
    const fbBody = (await anonFeedback.json()) as {
      result?: { structuredContent?: { ok?: boolean; recorded?: boolean } };
    };
    expect(fbBody.result?.structuredContent).toMatchObject({ ok: true, recorded: false });
    expect(feedbackWrites).toBe(0);

    // 4. Anonymous get_design_playbook works without minting upload tokens and directs callers to inline `audits` (not `--upload`).
    const anonPlaybook = await app.request(
      "https://mcp.kesai.dev/mcp",
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          accept: ACCEPT,
          "cf-connecting-ip": "203.0.113.10",
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 3,
          method: "tools/call",
          params: { name: "get_design_playbook", arguments: { pattern: "landing" } },
        }),
      },
      env,
    );
    expect(anonPlaybook.status).toBe(200);
    const pbBody = (await anonPlaybook.json()) as {
      result?: { structuredContent?: { uploadToken?: string; playbook?: string } };
    };
    expect(pbBody.result?.structuredContent?.uploadToken).toBeUndefined();
    const pbText = pbBody.result?.structuredContent?.playbook ?? "";
    expect(pbText).toContain("--theme both --json");
    expect(pbText).toContain('check_design({ audits, pattern: "landing" })');
    expect(pbText).not.toContain("--theme both --upload");
    expect(stateWrites).toBe(0);

    // 5. 4th anonymous request hits MCP_ANON_RATE_LIMITER with an OAuth upgrade hint.
    const rateLimited = await app.request(
      "https://mcp.kesai.dev/mcp",
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          accept: ACCEPT,
          "cf-connecting-ip": "203.0.113.10",
        },
        body: JSON.stringify({ jsonrpc: "2.0", id: 4, method: "tools/list" }),
      },
      env,
    );
    expect(rateLimited.status).toBe(429);
    const rlBody = (await rateLimited.json()) as { error?: { message?: string } };
    expect(rlBody.error?.message).toContain("OAuth 2.1");
    expect(anonLimitCalls).toBe(4);

    // 6. Authenticated request on the same IP uses MCP_RATE_LIMITER (higher tier) instead of MCP_ANON_RATE_LIMITER.
    const authedReq = await app.request(
      "https://mcp.kesai.dev/mcp",
      {
        method: "POST",
        headers: {
          authorization: "Bearer ksm_valid_rate_limit_agent_token_1234",
          "content-type": "application/json",
          accept: ACCEPT,
          "cf-connecting-ip": "203.0.113.10",
        },
        body: JSON.stringify({ jsonrpc: "2.0", id: 5, method: "tools/list" }),
      },
      env,
    );
    expect(authedReq.status).toBe(200);
    expect(authLimitCalls).toBeGreaterThanOrEqual(1);
    expect(feedbackCallbackCalls).toBeGreaterThanOrEqual(0);

    // 7. Malformed Authorization headers must return 401 (never silently downgrade to anonymous).
    const noLimitEnv: Env = { ...TEST_ENV, CLERK_ISSUER: ISSUER };
    for (const badAuth of ["Bearer", "Bearer token with spaces", "Basic dXNlcjpwYXNz"]) {
      const badRes = await app.request(
        "https://mcp.kesai.dev/mcp",
        {
          method: "POST",
          headers: {
            authorization: badAuth,
            "content-type": "application/json",
            accept: ACCEPT,
          },
          body: JSON.stringify({ jsonrpc: "2.0", id: 33, method: "tools/list" }),
        },
        noLimitEnv,
      );
      expect(badRes.status).toBe(401);
      expect(badRes.headers.get("www-authenticate")).toContain("invalid_token");
    }
  });

  test("accepts valid RS256 Clerk JWT and rejects tampered, expired, wrong-iss, wrong-aud, and alg:none tokens", async () => {
    const { publicJwk, signJwt } = await createRsaTestKey();
    const env: Env = { ...TEST_ENV, CLERK_ISSUER: ISSUER };
    const authFetch = (async (input: string | URL | Request) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      if (url === `${ISSUER}/.well-known/jwks.json`) {
        return Response.json({ keys: [publicJwk] });
      }
      return new Response("not found", { status: 404 });
    }) as typeof fetch;

    const app = createApp({
      catalog: () => fixtureCatalog(),
      fetch: fakeFetch().fetch,
      authFetch,
    });
    const now = Math.floor(Date.now() / 1000);

    const postWithToken = (token: string) =>
      app.request(
        "https://mcp.kesai.dev/mcp",
        {
          method: "POST",
          headers: {
            authorization: `Bearer ${token}`,
            "content-type": "application/json",
            accept: ACCEPT,
          },
          body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
        },
        env,
      );

    const validJwt = await signJwt({
      iss: ISSUER,
      sub: "user_123",
      aud: "https://mcp.kesai.dev/mcp",
      exp: now + 300,
      iat: now,
    });
    const okRes = await postWithToken(validJwt);
    expect(okRes.status).toBe(200);
    const okBody = (await okRes.json()) as { result: { tools: unknown[] } };
    expect(okBody.result.tools.length).toBeGreaterThanOrEqual(6);

    // Tampered payload
    const [h, , s] = validJwt.split(".");
    const tampered = `${h}.${base64Url(JSON.stringify({ iss: ISSUER, sub: "user_evil", exp: now + 300 }))}.${s}`;
    expect((await postWithToken(tampered)).status).toBe(401);

    // Expired token
    const expired = await signJwt({ iss: ISSUER, sub: "user_123", exp: now - 60 });
    expect((await postWithToken(expired)).status).toBe(401);

    // Wrong issuer
    const wrongIss = await signJwt({
      iss: "https://evil.example.com",
      sub: "user_123",
      exp: now + 300,
    });
    expect((await postWithToken(wrongIss)).status).toBe(401);

    // Wrong audience
    const wrongAud = await signJwt({
      iss: ISSUER,
      sub: "user_123",
      aud: "https://other.example.com",
      exp: now + 300,
    });
    expect((await postWithToken(wrongAud)).status).toBe(401);

    // alg: none attack
    const algNone = `${base64Url(JSON.stringify({ alg: "none", typ: "JWT" }))}.${base64Url(JSON.stringify({ iss: ISSUER, sub: "user_123", exp: now + 300 }))}.sig`;
    expect((await postWithToken(algNone)).status).toBe(401);
  });

  test("verifies opaque Clerk OAuth 2.1 access tokens via Backend API", async () => {
    const env: Env = {
      ...TEST_ENV,
      CLERK_ISSUER: ISSUER,
      CLERK_SECRET_KEY: "sk_test_dummy",
      CLERK_API_URL: "https://api.clerk.test",
    };
    const authFetch = (async (input: string | URL | Request, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      if (url === "https://api.clerk.test/v1/oauth_applications/access_tokens/verify") {
        const headers = new Headers(init?.headers);
        expect(headers.get("authorization")).toBe("Bearer sk_test_dummy");
        const parsed = JSON.parse(String(init?.body ?? "{}")) as { secret?: string };
        if (parsed.secret === "oat_valid_token") {
          return Response.json({
            active: true,
            subject: "user_oauth_42",
            client_id: "client_123",
            scopes: ["openid", "profile", "email"],
            expiration: Math.floor(Date.now() / 1000) + 600,
          });
        }
        if (parsed.secret === "oat_inactive_token") {
          return Response.json({ active: false, subject: "user_oauth_42" });
        }
        return Response.json(
          { errors: [{ code: "oauth_access_token_not_found" }] },
          { status: 404 },
        );
      }
      return new Response("not found", { status: 404 });
    }) as typeof fetch;

    const app = createApp({ catalog: () => fixtureCatalog(), authFetch });

    const callWith = (token: string) =>
      app.request(
        "https://mcp.kesai.dev/mcp",
        {
          method: "POST",
          headers: {
            authorization: `Bearer ${token}`,
            "content-type": "application/json",
            accept: ACCEPT,
          },
          body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
        },
        env,
      );

    expect((await callWith("oat_valid_token")).status).toBe(200);
    expect((await callWith("oat_inactive_token")).status).toBe(401);
    expect((await callWith("oat_unknown_token")).status).toBe(401);
  });

  test("accepts valid Auth.md agent tokens (ksm_*), caches lookup, and rejects revoked/expired tokens", async () => {
    const env: Env = { ...TEST_ENV, CLERK_ISSUER: ISSUER };
    const validToken = "ksm_valid_autonomous_agent_token_1234567890";
    const revokedToken = "ksm_revoked_autonomous_agent_token_1234567890";
    const expiredToken = "ksm_expired_autonomous_agent_token_1234567890";

    const hash = async (raw: string) => {
      const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw));
      return Array.from(new Uint8Array(d), (b) => b.toString(16).padStart(2, "0")).join("");
    };
    const [validHash, revokedHash, expiredHash] = await Promise.all([
      hash(validToken),
      hash(revokedToken),
      hash(expiredToken),
    ]);

    let lookupCount = 0;
    const app = createApp({
      catalog: () => fixtureCatalog(),
      agentTokenLookup: () => async (tokenHash) => {
        lookupCount += 1;
        if (tokenHash === validHash) {
          return {
            registrationId: "reg_agent_1",
            claimedByClerkUserId: null,
            scopes: ["mcp:read"],
            expiresAt: new Date(Date.now() + 3600_000),
            revoked: false,
          };
        }
        if (tokenHash === revokedHash) {
          return {
            registrationId: "reg_agent_2",
            claimedByClerkUserId: null,
            scopes: ["mcp:read"],
            expiresAt: new Date(Date.now() + 3600_000),
            revoked: true,
          };
        }
        if (tokenHash === expiredHash) {
          return {
            registrationId: "reg_agent_3",
            claimedByClerkUserId: null,
            scopes: ["mcp:read"],
            expiresAt: new Date(Date.now() - 1000),
            revoked: false,
          };
        }
        return null;
      },
    });

    const callWith = (token: string) =>
      app.request(
        "https://mcp.kesai.dev/mcp",
        {
          method: "POST",
          headers: {
            authorization: `Bearer ${token}`,
            "content-type": "application/json",
            accept: ACCEPT,
          },
          body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
        },
        env,
      );

    expect((await callWith(validToken)).status).toBe(200);
    // Second call hits the 60s in-isolate cache (no extra DB/Hyperdrive query).
    expect((await callWith(validToken)).status).toBe(200);
    expect(lookupCount).toBe(1);

    expect((await callWith(revokedToken)).status).toBe(401);
    expect((await callWith(expiredToken)).status).toBe(401);
    expect((await callWith("ksm_unknown_token_1234567890")).status).toBe(401);
  });

  test("returns 503 with Retry-After (not 401) when Clerk or DB verification is unreachable", async () => {
    const { signJwt } = await createRsaTestKey();
    const env: Env = {
      ...TEST_ENV,
      CLERK_ISSUER: ISSUER,
      CLERK_SECRET_KEY: "sk_test_dummy",
      CLERK_API_URL: "https://api.clerk.test",
    };

    // 1. Clerk JWKS / Backend API outage (503 / network error)
    const failingFetch = (async (input: string | URL | Request) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      if (url.includes("/.well-known/jwks.json")) {
        return new Response("upstream down", { status: 502 });
      }
      return new Response("service unavailable", { status: 503 });
    }) as typeof fetch;

    const app = createApp({
      catalog: () => fixtureCatalog(),
      authFetch: failingFetch,
      agentTokenLookup: () => async () => {
        throw new Error("Hyperdrive connection timeout");
      },
      designState: () => ({
        configured: true,
        putAudits: async () => {
          throw new Error("unused");
        },
        getAudits: async () => ({ audits: new Map(), missing: [] }),
        getSession: async () => null,
        upsertSession: async () => {
          throw new Error("unused");
        },
        mintUploadToken: async () => {
          throw new Error("unused");
        },
        verifyUploadToken: async () => {
          throw new Error("DB unreachable");
        },
      }),
    });

    const now = Math.floor(Date.now() / 1000);
    const jwt = await signJwt({ iss: ISSUER, sub: "user_123", exp: now + 300 });

    const callMcp = (token: string) =>
      app.request(
        "https://mcp.kesai.dev/mcp",
        {
          method: "POST",
          headers: {
            authorization: `Bearer ${token}`,
            "content-type": "application/json",
            accept: ACCEPT,
          },
          body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
        },
        env,
      );

    for (const token of [jwt, "oat_opaque_token", "ksm_valid_autonomous_agent_token_1234567890"]) {
      const res = await callMcp(token);
      expect(res.status).toBe(503);
      expect(res.headers.get("retry-after")).toBe("10");
      expect(res.headers.get("www-authenticate")).toBeNull();
    }

    // Upload token DB outage on POST /design/audits also returns 503, not 401.
    const uploadRes = await app.request(
      "https://mcp.kesai.dev/design/audits",
      {
        method: "POST",
        headers: {
          authorization: "Bearer kdu_0123456789abcdef0123456789abcdef",
          "content-type": "application/json",
        },
        body: JSON.stringify({ audits: ["{}"] }),
      },
      env,
    );
    expect(uploadRes.status).toBe(503);
    expect(uploadRes.headers.get("retry-after")).toBe("10");
    expect(uploadRes.headers.get("www-authenticate")).toBeNull();

    // Truncated/malformed 200 JSON from Clerk Backend API and /oauth/userinfo must also return 503, not 500.
    const truncatedFetch = (async (_input: string | URL | Request) =>
      new Response('{"active":true', {
        status: 200,
        headers: { "content-type": "application/json" },
      })) as typeof fetch;

    const appWithSecret = createApp({ catalog: () => fixtureCatalog(), authFetch: truncatedFetch });
    const backendTruncated = await appWithSecret.request(
      "https://mcp.kesai.dev/mcp",
      {
        method: "POST",
        headers: {
          authorization: "Bearer oat_truncated_backend",
          "content-type": "application/json",
          accept: ACCEPT,
        },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
      },
      env,
    );
    expect(backendTruncated.status).toBe(503);
    expect(backendTruncated.headers.get("retry-after")).toBe("10");

    const envNoSecret: Env = { ...TEST_ENV, CLERK_ISSUER: ISSUER };
    const userinfoTruncated = await appWithSecret.request(
      "https://mcp.kesai.dev/mcp",
      {
        method: "POST",
        headers: {
          authorization: "Bearer oat_truncated_userinfo",
          "content-type": "application/json",
          accept: ACCEPT,
        },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
      },
      envNoSecret,
    );
    expect(userinfoTruncated.status).toBe(503);
    expect(userinfoTruncated.headers.get("retry-after")).toBe("10");
  });

  test("fails open on rate limiter binding errors instead of returning 500", async () => {
    const env: Env = {
      ...TEST_ENV,
      MCP_RATE_LIMITER: {
        limit: async () => {
          throw new Error("rate limit binding unavailable");
        },
      },
    };
    const app = createApp({ catalog: () => fixtureCatalog() });
    const res = await app.request(
      "https://mcp.kesai.dev/mcp",
      {
        method: "POST",
        headers: { "content-type": "application/json", accept: ACCEPT },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
      },
      env,
    );
    expect(res.status).toBe(200);
  });
});
