// Kesai MCP on Cloudflare Workers (app factory; index.ts is the Worker entry): a stateless Streamable HTTP endpoint at `/mcp`.
// Every POST builds a fresh McpServer + transport, answers in JSON (no SSE) and closes both, so
// no state is ever shared between requests or isolates.
import type { RecentLooksStore } from "@cc/core/landing-craft";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { Hono, type MiddlewareHandler } from "hono";
import { bodyLimit } from "hono/body-limit";
import { cors } from "hono/cors";
import {
  anonymousDistinctId,
  captureEdgeEvent,
  captureFeedbackEvent,
  createPostHogClient,
  flushAndCloseAnalytics,
  instrumentMcpServer,
  type RequestMeta,
} from "./analytics.ts";
import {
  type AgentTokenLookup,
  type AuthenticatedPrincipal,
  type AuthVerificationResult,
  buildAuthorizationServerFallback,
  buildProtectedResourceMetadata,
  buildWwwAuthenticateHeader,
  createDbAgentTokenLookup,
  extractBearerToken,
  isAgentBearerToken,
  isUploadBearerToken,
  protectedResourceMetadataUrl,
  verifyAgentBearerToken,
  verifyClerkBearerToken,
} from "./auth.ts";
import { type CatalogProvider, createDbCatalog } from "./data.ts";
import { AUDIT_PATH } from "./design/audit.ts";
import { RUNNER_PATH, runnerScriptResponse } from "./design/runner-script.ts";
import {
  createDbDesignState,
  DesignStateError,
  type DesignStateProvider,
  MAX_AUDITS_PER_UPLOAD,
  safeErrorTag,
} from "./design/state.ts";
import { auditScriptResponse } from "./design/tools.ts";
import {
  clerkAuthConfig,
  connectionString,
  type Env,
  isAllowedOrigin,
  isLoopbackHost,
  mcpAuthMode,
  posthogConfig,
  siteConfig,
} from "./env.ts";
import { createDbFeedback, type FeedbackProvider } from "./feedback.ts";
import {
  createMcpServer,
  PROMPT_NAMES,
  RESOURCE_URIS,
  SERVER_VERSION,
  TOOL_NAMES,
} from "./server.ts";
import { createDbSites, type SitesProvider } from "./sites.ts";

export interface AppOptions {
  /** Catalog factory (defaults to Postgres via Hyperdrive / DATABASE_URL). */
  catalog?: (env: Env) => CatalogProvider;
  /** Site teardown factory (defaults to Postgres, like the catalog). */
  sites?: (env: Env) => SitesProvider;
  /** Feedback sink factory (defaults to Postgres `app.mcp_feedback`). */
  feedback?: (env: Env) => FeedbackProvider;
  /** Ephemeral design audit & session state factory (defaults to Postgres). */
  designState?: (env: Env) => DesignStateProvider;
  /** Recent landing looks for start_build's rotation (tests inject a fresh memory store). */
  recentLooks?: RecentLooksStore;
  /** `fetch` used for source bundles on the preview origin (tests). */
  fetch?: typeof fetch;
  /** `fetch` used for Clerk JWKS / OAuth verification calls (tests). */
  authFetch?: typeof fetch;
  /** `fetch` used for PostHog analytics capture calls (tests). */
  analyticsFetch?: typeof fetch;
  /** Lookup for Kesai Auth.md autonomous agent tokens (`ksm_...`). Defaults to Postgres. */
  agentTokenLookup?: (env: Env) => AgentTokenLookup | null;
}

export const MCP_PATH = "/mcp";
export const DESIGN_AUDITS_PATH = "/design/audits";
const MAX_BODY_BYTES = 256 * 1024;

const jsonRpcError = (code: number, message: string) => ({
  jsonrpc: "2.0" as const,
  error: { code, message },
  id: null,
});

function isJsonContentType(contentType: string | undefined): boolean {
  if (!contentType) return false;
  const mediaType = contentType.split(";", 1)[0]?.trim().toLowerCase();
  return mediaType === "application/json";
}

/** Public `/mcp` URL for setup snippets: always https except on localhost. */
export function publicEndpoint(requestUrl: string): string {
  const url = new URL(MCP_PATH, requestUrl);
  if (!isLoopbackHost(url.hostname)) url.protocol = "https:";
  return url.toString();
}

const REGISTRY_DESCRIPTION =
  "Search, compare, and fetch measured open-source UI components with source and credit.";

/** Registry `server.json` document. Description stays within the schema's 100-character limit. */
export function buildServerCard(env: Env, requestUrl: string) {
  const site = siteConfig(env);
  const endpoint = publicEndpoint(requestUrl);
  const auth = clerkAuthConfig(env);
  const authRequired = Boolean(auth && mcpAuthMode(env) === "required");
  return {
    $schema: "https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json",
    name: "dev.kesai/mcp",
    title: "Kesai MCP",
    version: SERVER_VERSION,
    description: REGISTRY_DESCRIPTION,
    websiteUrl: site.siteUrl,
    repository: {
      url: "https://github.com/saisharan221/kesai",
      source: "github",
      subfolder: "apps/mcp",
    },
    remotes: [{ type: "streamable-http" as const, url: endpoint }],
    authentication: auth
      ? {
          required: authRequired,
          ...(authRequired ? {} : { optional: true }),
          type: "oauth2" as const,
          authorizationServers: [auth.issuer],
          protectedResourceMetadata: protectedResourceMetadataUrl(requestUrl),
        }
      : { required: false },
    capabilities: { tools: true, resources: true, prompts: true },
    tools: TOOL_NAMES,
    resources: RESOURCE_URIS,
    prompts: PROMPT_NAMES,
  };
}

function isProductionHttps(requestUrl: string): boolean {
  try {
    const url = new URL(requestUrl);
    return (
      url.protocol === "https:" &&
      (url.hostname === "kesai.dev" || url.hostname.endsWith(".kesai.dev"))
    );
  } catch {
    return false;
  }
}

function classifyAuthFailureDetail(description: string): string {
  const d = description.toLowerCase();
  if (d.includes("only valid for post /design/audits")) return "wrong_endpoint";
  if (d.includes("design session id") || d.includes("audit id")) return "wrong_token_type";
  if (d.includes("invalid or expired")) return "invalid_or_expired";
  if (d.includes("expired")) return "expired";
  if (d.includes("revoked")) return "invalid_or_revoked";
  if (d.includes("inactive")) return "inactive";
  if (d.includes("issuer mismatch")) return "issuer_mismatch";
  if (d.includes("audience mismatch")) return "audience_mismatch";
  if (d.includes("signature")) return "invalid_signature";
  if (d.includes("signing key")) return "signing_key_error";
  if (d.includes("unreachable") || d.includes("unavailable")) return "verifier_unavailable";
  if (d.includes("malformed") || d.includes("unsupported")) return "malformed";
  return "invalid";
}

function readRequestMeta(header: (name: string) => string | undefined): RequestMeta {
  return {
    ip: header("cf-connecting-ip"),
    country: header("cf-ipcountry"),
    userAgent: header("user-agent"),
    protocolVersion: header("mcp-protocol-version"),
  };
}

function scheduleBackground(
  c: { readonly executionCtx: { waitUntil(promise: Promise<unknown>): void } },
  work: Promise<unknown>,
) {
  try {
    c.executionCtx.waitUntil(work);
  } catch {
    // Unit tests run Hono without a Cloudflare Workers ExecutionContext.
    void work;
  }
}

export function createApp(options: AppOptions = {}) {
  const makeCatalog = options.catalog ?? createDbCatalog;
  const makeSites = options.sites ?? createDbSites;
  const makeFeedback = options.feedback ?? createDbFeedback;
  const makeDesignState = options.designState ?? createDbDesignState;
  const makeAgentTokenLookup = options.agentTokenLookup ?? createDbAgentTokenLookup;
  const analyticsFetch = options.analyticsFetch;
  const app = new Hono<{ Bindings: Env; Variables: { principal?: AuthenticatedPrincipal } }>();

  // Security headers on every response, including errors. HSTS only on the public HTTPS host
  // so `wrangler dev` on http://localhost is not pinned.
  app.use("*", async (c, next) => {
    await next();
    if (isProductionHttps(c.req.url)) {
      c.header("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
    }
    c.header("X-Content-Type-Options", "nosniff");
    c.header("Referrer-Policy", "no-referrer");
    c.header("X-Frame-Options", "DENY");
    c.header("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'");
  });

  // Public discovery and health endpoints may be fetched from any origin.
  const publicCors = cors({
    origin: "*",
    allowMethods: ["GET", "OPTIONS"],
    maxAge: 86400,
  });
  app.use("/", publicCors);
  app.use("/health", publicCors);
  app.use("/server.json", publicCors);
  app.use("/.well-known/mcp/server-card.json", publicCors);
  app.use("/.well-known/oauth-protected-resource", publicCors);
  app.use("/.well-known/oauth-protected-resource/*", publicCors);
  app.use("/.well-known/oauth-authorization-server", publicCors);
  app.use(RUNNER_PATH, publicCors);

  // Per MCP Streamable HTTP transport spec: validate `Origin` before CORS preflight or routing,
  // returning HTTP 403 for any present, disallowed browser origin while allowing native clients
  // that omit `Origin`.
  app.use(MCP_PATH, async (c, next) => {
    const origin = c.req.header("origin");
    if (origin !== undefined && !isAllowedOrigin(origin, c.env, c.req.url)) {
      return c.json(jsonRpcError(-32000, "Forbidden: Origin not allowed."), 403, {
        Vary: "Origin",
      });
    }
    return next();
  });
  app.use(
    MCP_PATH,
    cors({
      origin: (origin, c) => (origin && isAllowedOrigin(origin, c.env, c.req.url) ? origin : ""),
      allowMethods: ["POST", "OPTIONS"],
      allowHeaders: [
        "Authorization",
        "Content-Type",
        "Accept",
        "Mcp-Session-Id",
        "Mcp-Protocol-Version",
      ],
      exposeHeaders: ["Mcp-Session-Id", "WWW-Authenticate"],
      maxAge: 86400,
    }),
  );

  // `/design/audits`: allow cross-origin browser uploads when authenticated with a scoped,
  // short-lived `kdu_` upload token (and its CORS preflight), while still rejecting unauthenticated
  // or non-`kdu_` cross-origin browser requests with 403.
  const isAllowedAuditCors = (
    origin: string | undefined,
    method: string,
    authHeader: string | undefined,
    env: Env,
    reqUrl: string,
  ): boolean => {
    if (origin === undefined || isAllowedOrigin(origin, env, reqUrl)) return true;
    if (method === "OPTIONS") return true;
    const token = extractBearerToken(authHeader);
    return Boolean(token && isUploadBearerToken(token));
  };
  app.use(DESIGN_AUDITS_PATH, async (c, next) => {
    if (
      !isAllowedAuditCors(
        c.req.header("origin"),
        c.req.method,
        c.req.header("authorization"),
        c.env,
        c.req.url,
      )
    ) {
      return c.json({ error: "Forbidden: Origin not allowed." }, 403, { Vary: "Origin" });
    }
    return next();
  });
  app.use(
    DESIGN_AUDITS_PATH,
    cors({
      origin: (origin, c) =>
        origin &&
        isAllowedAuditCors(origin, c.req.method, c.req.header("authorization"), c.env, c.req.url)
          ? origin
          : "",
      allowMethods: ["POST", "OPTIONS"],
      allowHeaders: ["Authorization", "Content-Type", "Accept"],
      exposeHeaders: ["WWW-Authenticate"],
      maxAge: 86400,
    }),
  );

  app.get("/", (c) => {
    const site = siteConfig(c.env);
    const endpoint = publicEndpoint(c.req.url);
    const auth = clerkAuthConfig(c.env);
    const authRequired = Boolean(auth && mcpAuthMode(c.env) === "required");
    return c.json(
      {
        name: "Kesai MCP",
        version: SERVER_VERSION,
        description:
          "Remote MCP server for Kesai: search, compare and fetch measured open-source UI components (size, primitives, licence, install command, source with credit).",
        endpoint: MCP_PATH,
        url: endpoint,
        transport: "streamable-http (stateless, JSON responses)",
        authentication: auth
          ? {
              required: authRequired,
              ...(authRequired ? {} : { optional: true }),
              type: "oauth2",
              authorizationServer: auth.issuer,
              protectedResourceMetadata: protectedResourceMetadataUrl(c.req.url),
              docs: `${site.siteUrl}/auth.md`,
            }
          : { required: false },
        siteUrl: site.siteUrl,
        setup: {
          claudeCode: `claude mcp add --transport http kesai ${endpoint}`,
          json: { mcpServers: { kesai: { type: "http", url: endpoint } } },
        },
        tools: TOOL_NAMES,
        resources: RESOURCE_URIS,
        prompts: PROMPT_NAMES,
      },
      200,
      { "cache-control": "public, max-age=300" },
    );
  });

  app.get("/server.json", (c) =>
    c.json(buildServerCard(c.env, c.req.url), 200, { "cache-control": "public, max-age=300" }),
  );
  app.get("/.well-known/mcp/server-card.json", (c) =>
    c.json(buildServerCard(c.env, c.req.url), 200, { "cache-control": "public, max-age=300" }),
  );

  const serveProtectedResource = (c: {
    env: Env;
    req: { url: string };
    json: (body: unknown, status: 200 | 404, headers?: Record<string, string>) => Response;
  }) => {
    const auth = clerkAuthConfig(c.env);
    if (!auth) {
      return c.json({ error: "OAuth authentication is not enabled on this instance." }, 404);
    }
    const site = siteConfig(c.env);
    return c.json(
      buildProtectedResourceMetadata(publicEndpoint(c.req.url), auth.issuer, site.siteUrl),
      200,
      { "cache-control": "public, max-age=300" },
    );
  };
  app.get("/.well-known/oauth-protected-resource", (c) => serveProtectedResource(c));
  app.get("/.well-known/oauth-protected-resource/mcp", (c) => serveProtectedResource(c));

  app.get("/.well-known/oauth-authorization-server", async (c) => {
    const auth = clerkAuthConfig(c.env);
    if (!auth) {
      return c.json({ error: "OAuth authentication is not enabled on this instance." }, 404);
    }
    const fetchFn = options.authFetch ?? globalThis.fetch;
    try {
      const upstream = await fetchFn(`${auth.issuer}/.well-known/oauth-authorization-server`, {
        headers: { accept: "application/json" },
      });
      if (upstream.ok) {
        const body = await upstream.json();
        return c.json(body, 200, { "cache-control": "public, max-age=300" });
      }
    } catch {
      // Fall back to static Clerk OAuth 2.1 metadata if upstream fetch fails.
    }
    return c.json(buildAuthorizationServerFallback(auth.issuer), 200, {
      "cache-control": "public, max-age=300",
    });
  });

  app.get(AUDIT_PATH, () => auditScriptResponse());
  app.get(RUNNER_PATH, (c) => runnerScriptResponse(new URL(publicEndpoint(c.req.url)).origin));

  app.get("/health", (c) => {
    const auth = clerkAuthConfig(c.env);
    const authRequired = Boolean(auth && mcpAuthMode(c.env) === "required");
    return c.json(
      {
        ok: true,
        service: "kesai-mcp",
        dbConfigured: connectionString(c.env) !== null,
        authRequired,
        analyticsConfigured: posthogConfig(c.env) !== null,
      },
      200,
      { "cache-control": "no-store" },
    );
  });

  type AppEnv = { Bindings: Env; Variables: { principal?: AuthenticatedPrincipal } };
  // Shared IP rate limit and Bearer auth middleware for `/mcp` (JSON-RPC) and `/design/audits` (REST).
  const rateLimitMiddleware =
    (isRpc: boolean): MiddlewareHandler<AppEnv> =>
    async (c, next) => {
      const hasBearer = extractBearerToken(c.req.header("authorization")) !== null;
      const isAnonRpc = isRpc && !hasBearer && mcpAuthMode(c.env) === "optional";
      const limiter =
        isAnonRpc && c.env?.MCP_ANON_RATE_LIMITER
          ? c.env.MCP_ANON_RATE_LIMITER
          : c.env?.MCP_RATE_LIMITER;
      if (limiter) {
        const key = c.req.header("cf-connecting-ip") ?? "unknown";
        let success = true;
        try {
          ({ success } = await limiter.limit({ key }));
        } catch (err) {
          // Fail open on rate-limiter binding errors rather than turning a blip into a 500.
          console.warn("[mcp] rate limiter error (failing open)", safeErrorTag(err));
        }
        if (!success) {
          const ph = posthogConfig(c.env);
          if (ph) {
            const meta = readRequestMeta((name) => c.req.header(name));
            scheduleBackground(
              c,
              anonymousDistinctId(meta.ip).then((distinctId) =>
                captureEdgeEvent(
                  ph,
                  "mcp_rate_limited",
                  distinctId,
                  {
                    http_status: 429,
                    auth_type: hasBearer ? "bearer" : "anonymous",
                    country: meta.country,
                    user_agent: meta.userAgent?.slice(0, 120),
                  },
                  analyticsFetch,
                ),
              ),
            );
          }
          const msg =
            isAnonRpc && clerkAuthConfig(c.env)
              ? "Anonymous rate limit exceeded. Sign in via OAuth 2.1 for higher limits, or retry in 60 seconds."
              : "Rate limit exceeded. Retry in 60 seconds.";
          return c.json(isRpc ? jsonRpcError(-32000, msg) : { error: msg }, 429, {
            "Retry-After": "60",
          });
        }
      }
      return next();
    };

  const bearerAuthMiddleware =
    (isRpc: boolean): MiddlewareHandler<AppEnv> =>
    async (c, next) => {
      const auth = clerkAuthConfig(c.env);
      const rawAuthHeader = c.req.header("authorization");
      const hasAuthHeader = Boolean(rawAuthHeader?.trim());
      const token = extractBearerToken(rawAuthHeader);
      // Enforce upload-token scope unconditionally on `/mcp`, even when Clerk OAuth is unconfigured.
      if (isRpc && token && isUploadBearerToken(token)) {
        const description =
          "Upload tokens (kdu_...) are only valid for POST /design/audits, not /mcp.";
        return c.json(jsonRpcError(-32001, `Unauthorized: ${description}`), 401, {
          "WWW-Authenticate": buildWwwAuthenticateHeader(c.req.url, "invalid_token", description),
          "Cache-Control": "no-store",
        });
      }
      if (!auth) return next();
      const ph = posthogConfig(c.env);
      const authPath = isRpc ? MCP_PATH : DESIGN_AUDITS_PATH;
      if (!token) {
        // Reject any present, malformed Authorization header (e.g. "Bearer", "Bearer a b", "Basic ...")
        // with 401 instead of silently downgrading to anonymous access.
        if (hasAuthHeader) {
          const description =
            "Malformed Authorization header. Expected 'Authorization: Bearer <token>'.";
          if (ph) {
            const meta = readRequestMeta((name) => c.req.header(name));
            scheduleBackground(
              c,
              anonymousDistinctId(meta.ip).then((distinctId) =>
                captureEdgeEvent(
                  ph,
                  "mcp_auth_failed",
                  distinctId,
                  {
                    http_status: 401,
                    reason: "invalid_token",
                    detail: "malformed",
                    token_kind: "malformed_header",
                    path: authPath,
                    country: meta.country,
                    user_agent: meta.userAgent?.slice(0, 120),
                  },
                  analyticsFetch,
                ),
              ),
            );
          }
          const msg = `Unauthorized: ${description}`;
          return c.json(isRpc ? jsonRpcError(-32001, msg) : { error: msg }, 401, {
            "WWW-Authenticate": buildWwwAuthenticateHeader(c.req.url, "invalid_token", description),
            "Cache-Control": "no-store",
          });
        }
        // Zero-auth read-only MCP: allow unauthenticated POST /mcp when MCP_AUTH_MODE !== "required".
        // POST /design/audits always requires authentication, and any supplied Bearer token on /mcp
        // is still strictly verified below.
        if (isRpc && mcpAuthMode(c.env) === "optional") {
          return next();
        }
        if (ph) {
          const meta = readRequestMeta((name) => c.req.header(name));
          // Unauthenticated POST /mcp is the standard RFC 9728 OAuth 2.1 discovery challenge
          // sent by clients before sign-in; emit `mcp_auth_challenge` so `mcp_auth_failed`
          // tracks only real auth failures.
          const eventName = isRpc ? "mcp_auth_challenge" : "mcp_auth_failed";
          scheduleBackground(
            c,
            anonymousDistinctId(meta.ip).then((distinctId) =>
              captureEdgeEvent(
                ph,
                eventName,
                distinctId,
                {
                  http_status: 401,
                  reason: "missing_token",
                  ...(isRpc ? {} : { detail: "missing_token" }),
                  token_kind: "none",
                  path: authPath,
                  country: meta.country,
                  user_agent: meta.userAgent?.slice(0, 120),
                },
                analyticsFetch,
              ),
            ),
          );
        }
        const msg = "Unauthorized: Sign in to Kesai via OAuth 2.1 (Bearer token required).";
        return c.json(isRpc ? jsonRpcError(-32001, msg) : { error: msg }, 401, {
          "WWW-Authenticate": buildWwwAuthenticateHeader(c.req.url),
          "Cache-Control": "no-store",
        });
      }
      const site = siteConfig(c.env);
      const tokenKind = token.startsWith("ds_")
        ? "design_session_id"
        : token.startsWith("aud_")
          ? "audit_id"
          : token.startsWith("kdu_")
            ? "upload_token"
            : isAgentBearerToken(token)
              ? "agent_token"
              : token.split(".").length === 3
                ? "jwt"
                : "opaque";
      let verified: AuthVerificationResult;
      if (token.startsWith("ds_")) {
        verified = {
          ok: false,
          error: "invalid_token",
          description:
            "That looks like a design session ID (ds_...), not an auth token. Pass the kdu_ upload token from get_design_playbook (or a ksm_ / OAuth token).",
        };
      } else if (token.startsWith("aud_")) {
        verified = {
          ok: false,
          error: "invalid_token",
          description:
            "That looks like an audit ID (aud_...), not an auth token. Pass the kdu_ upload token from get_design_playbook (or a ksm_ / OAuth token).",
        };
      } else if (token.startsWith("kdu_") && !isUploadBearerToken(token)) {
        verified = {
          ok: false,
          error: "invalid_token",
          description:
            "Malformed upload token (expected kdu_ followed by 32 hex chars). Call get_design_playbook to mint a fresh upload token.",
        };
      } else if (isUploadBearerToken(token)) {
        if (isRpc) {
          verified = {
            ok: false,
            error: "invalid_token",
            description:
              "Upload tokens (kdu_...) are only valid for POST /design/audits, not /mcp.",
          };
        } else {
          const designState = makeDesignState(c.env);
          if (!designState.configured) {
            verified = {
              ok: false,
              error: "service_unavailable",
              description: "Upload token verification is unavailable on this instance.",
            };
          } else {
            try {
              const uploadToken = await designState.verifyUploadToken(token);
              if (!uploadToken?.principalId) {
                verified = {
                  ok: false,
                  error: "invalid_token",
                  description:
                    "Invalid or expired upload token. Call get_design_playbook to mint a fresh upload token.",
                };
              } else {
                verified = {
                  ok: true,
                  principal: {
                    userId: uploadToken.principalId,
                    scopes: ["design:audits:write"],
                    tokenType: "upload_token",
                  },
                };
              }
            } catch (err) {
              console.error("[mcp] upload token verification failed", safeErrorTag(err));
              verified = {
                ok: false,
                error: "service_unavailable",
                description: "Upload token verification unreachable.",
              };
            }
          }
        }
      } else if (isAgentBearerToken(token)) {
        verified = await verifyAgentBearerToken(token, makeAgentTokenLookup(c.env));
      } else {
        verified = await verifyClerkBearerToken(
          token,
          auth,
          publicEndpoint(c.req.url),
          site.siteUrl,
          options.authFetch ?? globalThis.fetch,
        );
      }
      if (!verified.ok) {
        const isUnavailable = verified.error === "service_unavailable";
        if (ph) {
          const meta = readRequestMeta((name) => c.req.header(name));
          scheduleBackground(
            c,
            anonymousDistinctId(meta.ip).then((distinctId) =>
              captureEdgeEvent(
                ph,
                "mcp_auth_failed",
                distinctId,
                {
                  http_status: isUnavailable ? 503 : 401,
                  reason: verified.error,
                  detail: classifyAuthFailureDetail(verified.description),
                  token_kind: tokenKind,
                  path: authPath,
                  country: meta.country,
                  user_agent: meta.userAgent?.slice(0, 120),
                },
                analyticsFetch,
              ),
            ),
          );
        }
        if (isUnavailable) {
          const msg = `Service Unavailable: ${verified.description}`;
          return c.json(isRpc ? jsonRpcError(-32000, msg) : { error: msg }, 503, {
            "Retry-After": "10",
            "Cache-Control": "no-store",
          });
        }
        const msg = `Unauthorized: ${verified.description}`;
        return c.json(isRpc ? jsonRpcError(-32001, msg) : { error: msg }, 401, {
          "WWW-Authenticate": buildWwwAuthenticateHeader(
            c.req.url,
            verified.error,
            verified.description,
          ),
          "Cache-Control": "no-store",
        });
      }
      c.set("principal", verified.principal);
      return next();
    };

  app.post(
    DESIGN_AUDITS_PATH,
    rateLimitMiddleware(false),
    bearerAuthMiddleware(false),
    bodyLimit({
      maxSize: MAX_BODY_BYTES,
      onError: (c) => c.json({ error: "Request body too large." }, 413),
    }),
    async (c) => {
      if (!isJsonContentType(c.req.header("content-type"))) {
        return c.json(
          { error: "Unsupported Media Type: Content-Type must be application/json" },
          415,
        );
      }
      let parsedBody: unknown;
      try {
        parsedBody = JSON.parse(await c.req.text());
      } catch {
        return c.json({ error: "Invalid JSON body." }, 400);
      }
      if (!parsedBody || typeof parsedBody !== "object" || Array.isArray(parsedBody)) {
        return c.json({ error: "Expected a JSON object with an `audits` array." }, 400);
      }
      const body = parsedBody as { audits?: unknown; audit?: unknown };
      let rawAudits: string[];
      if (Array.isArray(body.audits)) {
        if (!body.audits.every((item): item is string => typeof item === "string")) {
          return c.json({ error: "`audits` must be an array of audit JSON strings." }, 400);
        }
        rawAudits = body.audits;
      } else if (typeof body.audit === "string") {
        rawAudits = [body.audit];
      } else {
        return c.json(
          { error: "Expected `{ audits: string[] }` (1–6 audit JSON strings from audit.js)." },
          400,
        );
      }
      if (rawAudits.length === 0 || rawAudits.length > MAX_AUDITS_PER_UPLOAD) {
        return c.json(
          { error: `Provide between 1 and ${MAX_AUDITS_PER_UPLOAD} audits per upload.` },
          400,
        );
      }

      const designState = makeDesignState(c.env);
      if (!designState.configured) {
        return c.json(
          {
            error:
              "Audit storage is not configured on this instance. Pass `audits` inline to check_design.",
          },
          503,
          { "Cache-Control": "no-store" },
        );
      }

      const principal = c.get("principal");
      try {
        const stored = await designState.putAudits(rawAudits, principal?.userId);
        return c.json(stored, 201, { "Cache-Control": "no-store" });
      } catch (err) {
        if (err instanceof DesignStateError) {
          const status = err.code === "UNCONFIGURED" ? 503 : err.code === "NOT_FOUND" ? 404 : 400;
          return c.json({ error: err.message, code: err.code }, status, {
            "Cache-Control": "no-store",
          });
        }
        // Log only a sanitized error tag (never raw Drizzle errors with bound parameters).
        console.error("[mcp] design audit upload failed", safeErrorTag(err));
        return c.json({ error: "Internal server error." }, 500, { "Cache-Control": "no-store" });
      }
    },
  );

  app.all(DESIGN_AUDITS_PATH, (c) =>
    c.json({ error: "Method not allowed." }, 405, { Allow: "POST, OPTIONS" }),
  );

  app.on(["GET", "DELETE"], MCP_PATH, (c) =>
    // Stateless server: no standalone SSE stream (GET) and no sessions to terminate (DELETE).
    c.json(
      jsonRpcError(-32000, "Method not allowed: this stateless server only accepts POST."),
      405,
      {
        Allow: "POST, OPTIONS",
      },
    ),
  );

  app.post(
    MCP_PATH,
    // Check IP rate limit BEFORE auth verification or reading any request body.
    rateLimitMiddleware(true),
    // Enforce Clerk OAuth 2.1 / Bearer token auth when CLERK_ISSUER is configured.
    bearerAuthMiddleware(true),
    bodyLimit({
      maxSize: MAX_BODY_BYTES,
      onError: (c) => c.json(jsonRpcError(-32600, "Request body too large."), 413),
    }),
    async (c) => {
      const acceptHeader = c.req.header("accept");
      if (
        !acceptHeader?.includes("application/json") ||
        !acceptHeader.includes("text/event-stream")
      ) {
        return c.json(
          jsonRpcError(
            -32000,
            "Not Acceptable: Client must accept both application/json and text/event-stream",
          ),
          406,
        );
      }
      if (!isJsonContentType(c.req.header("content-type"))) {
        return c.json(
          jsonRpcError(-32000, "Unsupported Media Type: Content-Type must be application/json"),
          415,
        );
      }

      // Parse the size-limited JSON body once and reject JSON-RPC batch arrays (Streamable HTTP
      // 2025-11-25 specifies one message per POST, so one rate-limit unit bounds one call).
      let parsedBody: unknown;
      try {
        parsedBody = JSON.parse(await c.req.text());
      } catch {
        return c.json(jsonRpcError(-32700, "Parse error: Invalid JSON"), 400);
      }
      if (Array.isArray(parsedBody)) {
        return c.json(
          jsonRpcError(-32600, "Invalid Request: JSON-RPC batching is not supported."),
          400,
        );
      }

      const principal = c.get("principal");
      const meta = readRequestMeta((name) => c.req.header(name));
      const ph = posthogConfig(c.env);
      const posthog = ph ? createPostHogClient(ph, analyticsFetch) : null;
      const endpoint = publicEndpoint(c.req.url);
      const server = createMcpServer({
        catalog: makeCatalog(c.env),
        sites: makeSites(c.env),
        feedback: makeFeedback(c.env),
        designState: makeDesignState(c.env),
        recentLooks: options.recentLooks,
        authConfigured: clerkAuthConfig(c.env) !== null,
        principalId: principal?.userId,
        clientId: principal?.clientId,
        userAgent: meta.userAgent,
        onFeedback: posthog
          ? (entry) => captureFeedbackEvent(posthog, entry, principal, meta, c.env?.SERVER_BUILD)
          : undefined,
        site: siteConfig(c.env),
        auditUrl: new URL(AUDIT_PATH, endpoint).toString(),
        runnerUrl: new URL(RUNNER_PATH, endpoint).toString(),
        uploadUrl: new URL(DESIGN_AUDITS_PATH, endpoint).toString(),
        fetch: options.fetch,
      });
      const analytics = posthog
        ? instrumentMcpServer(server, posthog, {
            principal,
            meta,
            serverBuild: c.env?.SERVER_BUILD,
          })
        : null;
      const transport = new WebStandardStreamableHTTPServerTransport({
        sessionIdGenerator: undefined,
        enableJsonResponse: true,
      });
      try {
        await server.connect(transport);
        const response = await transport.handleRequest(c.req.raw, { parsedBody });
        if (analytics && posthog) {
          scheduleBackground(c, flushAndCloseAnalytics(analytics, posthog));
        }
        return response;
      } catch (err) {
        if (analytics && posthog) {
          scheduleBackground(c, flushAndCloseAnalytics(analytics, posthog));
        }
        throw err;
      } finally {
        // JSON mode resolves only once every response is ready, so closing here is safe.
        await server.close();
      }
    },
  );

  app.all(MCP_PATH, (c) =>
    c.json(jsonRpcError(-32000, "Method not allowed."), 405, { Allow: "POST, OPTIONS" }),
  );

  app.notFound((c) => c.json({ error: "Not found", endpoint: MCP_PATH }, 404));
  app.onError((error, c) => {
    console.error("[mcp] unhandled error", safeErrorTag(error));
    return c.json(jsonRpcError(-32603, "Internal server error."), 500);
  });

  return app;
}
