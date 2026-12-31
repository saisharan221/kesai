/**
 * Agent-discovery endpoints and Markdown content negotiation for kesai.dev.
 *
 * Pure Web Standards (`Request`/`Response` + `crypto.subtle`) so Cloudflare Workers middleware
 * and unit tests share a single implementation without relying on file-based dot-routes.
 */

import { TELLS, WORKFLOW } from "@cc/core/design-playbook";
import SERVER from "../../../../server.json" with { type: "json" };
import { CHANGELOG, CHANGELOG_TAGS, formatChangelogDate } from "../content/changelog.ts";
import { DOC_PAGES, docMeta, docPage } from "../content/docs.ts";
import MCP_TOOLS from "../content/mcp-tools.json" with { type: "json" };
import { AGENT_INSTRUCTIONS } from "../content/purpose.ts";
import SKILL from "../content/skill.json" with { type: "json" };
import { TOOL_SUMMARIES } from "../content/tool-summaries.ts";
import { buildAgentGuide } from "./agent-guide.ts";
import { docMarkdown, docPath } from "./docs-markdown.ts";
import {
  cacheControlForPath,
  DISCOVERY_LINK_HEADER,
  isAgentPagePath,
  NO_STORE,
  PUBLIC_CACHE_CONTROL,
  prefersMarkdown,
} from "./http-policy.ts";
import type { PageMarkdown } from "./page-markdown.ts";

export interface AgentDiscoverySite {
  siteName: string;
  siteTagline: string;
  siteUrl: string;
  mcpUrl: string;
  /** Clerk OAuth 2.1 / OIDC issuer origin (e.g. `https://clerk.kesai.dev`), when Clerk auth is enabled. */
  clerkIssuer?: string | null;
  githubRepo?: string;
  /** How many product parts can be installed today. */
  parts?: number;
  /** True only when `MCP_AUTH_MODE=required` is explicitly set (defaults to zero-auth optional OAuth). */
  mcpAuthRequired?: boolean;
}

export interface AgentSearchHit {
  id: string;
  kind: string;
  title: string;
  sub: string;
  url: string;
}

export interface AgentDiscoveryOptions {
  site: AgentDiscoverySite;
  /** Optional catalog search callback for `/.well-known/search?q=...`. */
  search?: (query: string) => Promise<AgentSearchHit[]>;
  /** Optional rate-limit check for `/.well-known/search`. Returns true when exceeded. */
  isSearchRateLimited?: (request: Request) => Promise<boolean>;
  /**
   * Optional Markdown for `/blog` and `/blog/<slug>` (the real articles from the CMS). Returns null
   * when there is nothing to serve: `/blog` then falls back to the generic page, and an unknown
   * `/blog/<slug>` answers 404 like its HTML twin.
   */
  blogMarkdown?: (pathname: string) => Promise<string | null>;
  /**
   * Optional Markdown for the pages made of data (comparisons, libraries, components, teardowns):
   * null when there is no such page, undefined when the path isn't one of them.
   */
  pageMarkdown?: (pathname: string) => Promise<PageMarkdown | null | undefined>;
}

const DISCOVERY_CACHE = "public, max-age=300";

const CORS_GET_HEADERS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, HEAD, OPTIONS",
  "access-control-allow-headers": "Accept, Content-Type",
  "access-control-max-age": "86400",
} as const;

/** CORS for `/mcp` on the site origin: MCP clients may send any Streamable HTTP method. */
const CORS_MCP_HEADERS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, HEAD, POST, DELETE, OPTIONS",
  "access-control-allow-headers":
    "Accept, Authorization, Content-Type, Mcp-Session-Id, Mcp-Protocol-Version",
  "access-control-max-age": "86400",
} as const;

const SKILL_PATH = `/.well-known/agent-skills/${SKILL.name}/SKILL.md`;
/** The skill's address before it was the one in the repo: still answers, with the same file. */
const OLD_SKILL_PATH = "/.well-known/agent-skills/kesai-components/SKILL.md";

function normalizeSiteUrl(raw: string): string {
  return raw.replace(/\/+$/, "");
}

function hostOf(siteUrl: string): string {
  try {
    return new URL(siteUrl).hostname;
  } catch {
    return "kesai.dev";
  }
}

export function estimateMarkdownTokens(markdown: string): number {
  const trimmed = markdown.trim();
  if (!trimmed) return 0;
  return Math.max(1, Math.ceil(trimmed.length / 4));
}

/** The skill in the repo (skills/kesai), pointed at this site and its MCP server. */
export function buildKesaiSkillMarkdown(site: AgentDiscoverySite): string {
  return SKILL.markdown
    .replaceAll("https://mcp.kesai.dev/mcp", site.mcpUrl)
    .replaceAll("https://kesai.dev", normalizeSiteUrl(site.siteUrl));
}

async function sha256Hex(text: string): Promise<string> {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

export function buildApiCatalog(site: AgentDiscoverySite) {
  const base = normalizeSiteUrl(site.siteUrl);
  const mcpOrigin = new URL(site.mcpUrl).origin;
  return {
    linkset: [
      {
        anchor: `${base}/api`,
        "service-desc": [
          {
            href: `${base}/openapi.json`,
            type: "application/openapi+json",
            title: `${site.siteName} HTTP API OpenAPI 3.1 specification`,
          },
        ],
        "service-doc": [
          {
            href: `${base}/llms.txt`,
            type: "text/markdown",
            title: `${site.siteName} documentation for agents and developers`,
          },
        ],
        status: [
          {
            href: `${base}/api/health`,
            type: "application/json",
            title: `${site.siteName} Web API health status`,
          },
        ],
      },
      {
        anchor: site.mcpUrl,
        "service-desc": [
          {
            href: `${base}/.well-known/mcp/server-card.json`,
            type: "application/json",
            title: `${site.siteName} MCP Server Card (SEP-1649)`,
          },
        ],
        "service-doc": [
          {
            href: `${base}${SKILL_PATH}`,
            type: "text/markdown",
            title: `${site.siteName} Agent Skill guide`,
          },
        ],
        status: [
          {
            href: `${mcpOrigin}/health`,
            type: "application/json",
            title: `${site.siteName} MCP health status`,
          },
        ],
      },
    ],
  };
}

export function buildOpenApiSpec(site: AgentDiscoverySite) {
  const base = normalizeSiteUrl(site.siteUrl);
  return {
    openapi: "3.1.0",
    info: {
      title: `${site.siteName} API`,
      version: "0.1.0",
      description: `${site.siteTagline} Read-only catalog search, health, and agent discovery endpoints.`,
      license: {
        name: "MIT",
        url: "https://github.com/saisharan221/kesai/blob/main/LICENSE",
      },
    },
    servers: [{ url: base, description: "Production" }],
    paths: {
      "/api/search": {
        get: {
          operationId: "searchCatalog",
          summary: "Search UI component libraries, component types, and measured previews",
          parameters: [
            {
              name: "q",
              in: "query",
              required: true,
              description: "Search query (up to 64 characters).",
              schema: { type: "string", maxLength: 64 },
            },
          ],
          responses: {
            "200": {
              description: "Matching catalog hits",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      q: { type: "string" },
                      results: {
                        type: "array",
                        items: {
                          type: "object",
                          properties: {
                            id: { type: "string" },
                            kind: { type: "string" },
                            title: { type: "string" },
                            sub: { type: "string" },
                            url: { type: "string" },
                          },
                          required: ["id", "kind", "title", "sub", "url"],
                        },
                      },
                    },
                    required: ["q", "results"],
                  },
                },
              },
            },
            "429": { description: "Rate limit exceeded (60 requests per 60s per IP)." },
            "503": { description: "The catalogue can't be read right now." },
          },
        },
      },
      "/api/health": {
        get: {
          operationId: "getHealth",
          summary: "Service health status",
          responses: {
            "200": {
              description: "Health payload",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      ok: { type: "boolean" },
                      dbConfigured: { type: "boolean" },
                      authConfigured: { type: "boolean" },
                      authStatus: { type: "string" },
                      cmsConfigured: { type: "boolean" },
                    },
                    required: ["ok", "dbConfigured"],
                  },
                },
              },
            },
          },
        },
      },
      "/.well-known/search": {
        get: {
          operationId: "searchForAgents",
          summary: "Markdown search endpoint for AI agents",
          parameters: [
            {
              name: "q",
              in: "query",
              required: true,
              description: "Keyword or natural-language component search query.",
              schema: { type: "string", maxLength: 64 },
            },
          ],
          responses: {
            "200": {
              description: "Markdown search results",
              content: {
                "text/markdown": { schema: { type: "string" } },
              },
            },
            "429": { description: "Rate limit exceeded." },
            "503": { description: "The catalogue can't be read right now." },
          },
        },
      },
    },
  };
}

export function buildMcpServerCard(site: AgentDiscoverySite) {
  const base = normalizeSiteUrl(site.siteUrl);
  const issuer = site.clerkIssuer?.replace(/\/+$/, "") || null;
  const mcpOrigin = new URL(site.mcpUrl).origin;
  return {
    $schema: "https://static.modelcontextprotocol.io/schemas/mcp-server-card/v1.json",
    version: "1.0",
    protocolVersion: "2025-11-25",
    serverInfo: {
      name: "kesai",
      title: `${site.siteName} MCP`,
      version: SERVER.version,
    },
    description: SERVER.description,
    websiteUrl: base,
    repository: {
      url: "https://github.com/saisharan221/kesai",
      source: "github",
      subfolder: "apps/mcp",
    },
    transport: {
      type: "streamable-http",
      endpoint: site.mcpUrl,
    },
    endpoint: site.mcpUrl,
    remotes: [{ type: "streamable-http", url: site.mcpUrl }],
    authentication: issuer
      ? {
          required: Boolean(site.mcpAuthRequired),
          ...(site.mcpAuthRequired ? {} : { optional: true }),
          type: "oauth2",
          authorizationServers: [issuer],
          protectedResourceMetadata: `${mcpOrigin}/.well-known/oauth-protected-resource`,
          scopes: ["openid", "profile", "email"],
          documentationUrl: `${base}/auth.md`,
        }
      : { required: false },
    capabilities: {
      tools: { listChanged: false },
      resources: { subscribe: false, listChanged: false },
      prompts: { listChanged: false },
    },
    tools: MCP_TOOLS.map(({ name, title, description }) => ({ name, title, description })),
    toolSummaries: TOOL_SUMMARIES,
    resources: [
      "kesai://types",
      "kesai://compare/{type}",
      "kesai://component/{lib}/{item}",
      "kesai://references/{pattern}",
      "kesai://design/playbook",
      "kesai://design/audit.js",
    ],
    prompts: ["pick_component", "design_ui"],
  };
}

export async function buildAgentSkillsIndex(site: AgentDiscoverySite) {
  const base = normalizeSiteUrl(site.siteUrl);
  const markdown = buildKesaiSkillMarkdown(site);
  const digest = `sha256:${await sha256Hex(markdown)}`;
  return {
    $schema: "https://schemas.agentskills.io/discovery/0.2.0/schema.json",
    skills: [
      {
        name: SKILL.name,
        type: "skill-md",
        description: SKILL.description,
        url: `${base}${SKILL_PATH}`,
        digest,
      },
    ],
  };
}

export function buildArdCatalog(site: AgentDiscoverySite) {
  const base = normalizeSiteUrl(site.siteUrl);
  const host = hostOf(base);
  return {
    specVersion: "1.0",
    host: {
      displayName: site.siteName,
      identifier: `did:web:${host}`,
    },
    entries: [
      {
        identifier: `urn:air:${host}:mcp:catalog`,
        displayName: `${site.siteName} MCP Server`,
        type: "application/mcp-server-card+json",
        url: `${base}/.well-known/mcp/server-card.json`,
        representativeQueries: [
          "show me how real products lay out a dashboard before I build one",
          "find a working data table from a real product that I can install",
          "check my page for signs of AI slop",
          "compare React date pickers by bundle size and accessible primitive",
        ],
      },
      {
        identifier: `urn:air:${host}:api:catalog`,
        displayName: `${site.siteName} Catalog HTTP API`,
        type: "application/openapi+json",
        url: `${base}/openapi.json`,
        representativeQueries: [
          "search Kesai UI component libraries and measured previews via HTTP",
          "check Kesai web service health status",
          "query Kesai catalog in Markdown for AI agents",
        ],
      },
      {
        identifier: `urn:air:${host}:skill:${SKILL.name}`,
        displayName: `${site.siteName} Skill`,
        type: "text/markdown",
        url: `${base}${SKILL_PATH}`,
        representativeQueries: [
          "how do I make my coding agent's UI look less AI-generated",
          "how should a coding agent design a dashboard or a settings page",
          "how to connect and use the Kesai MCP server",
        ],
      },
    ],
  };
}

export function buildPoppyManifest(site: AgentDiscoverySite) {
  const base = normalizeSiteUrl(site.siteUrl);
  const domain = hostOf(base).replace(/^www\./, "");
  return {
    protocol_version: "0.1",
    organization: {
      name: site.siteName,
      domain,
    },
    auth: {
      issuer: base,
    },
    apis: [
      {
        type: "mcp",
        url: site.mcpUrl,
        description: SERVER.description,
      },
      {
        type: "openapi",
        url: `${base}/openapi.json`,
        description: "Read-only catalog search, health, and agent discovery HTTP API.",
      },
    ],
    web: {},
  };
}

export function buildOAuthProtectedResource(site: AgentDiscoverySite) {
  const base = normalizeSiteUrl(site.siteUrl);
  const scopes = site.clerkIssuer ? ["mcp:read", "openid", "profile", "email"] : ["mcp:read"];
  return {
    resource: base,
    resource_name: site.siteName,
    authorization_servers: [base],
    scopes_supported: scopes,
    bearer_methods_supported: ["header"],
    resource_documentation: `${base}/auth.md`,
  };
}

export function buildMcpOAuthProtectedResource(site: AgentDiscoverySite) {
  const base = normalizeSiteUrl(site.siteUrl);
  const clerk = site.clerkIssuer?.replace(/\/+$/, "") || null;
  return {
    resource: site.mcpUrl,
    resource_name: `${site.siteName} MCP`,
    authorization_servers: clerk ? [clerk] : [base],
    scopes_supported: clerk ? ["openid", "profile", "email"] : ["mcp:read"],
    bearer_methods_supported: ["header"],
    resource_documentation: `${base}/auth.md`,
  };
}

export function buildOAuthAuthorizationServer(site: AgentDiscoverySite) {
  const base = normalizeSiteUrl(site.siteUrl);
  const domain = hostOf(base).replace(/^www\./, "");
  const clerk = site.clerkIssuer?.replace(/\/+$/, "") || null;
  return {
    issuer: base,
    poppy_domains: [domain],
    protected_resources: [base, site.mcpUrl],
    ...(clerk
      ? {
          authorization_endpoint: `${clerk}/oauth/authorize`,
          userinfo_endpoint: `${clerk}/oauth/userinfo`,
          jwks_uri: `${clerk}/.well-known/jwks.json`,
        }
      : {}),
    token_endpoint: `${base}/oauth/token`,
    revocation_endpoint: `${base}/oauth/revoke`,
    response_types_supported: clerk ? ["code"] : [],
    grant_types_supported: clerk
      ? [
          "urn:ietf:params:oauth:grant-type:jwt-bearer",
          "urn:workos:agent-auth:grant-type:claim",
          "authorization_code",
          "refresh_token",
        ]
      : ["urn:ietf:params:oauth:grant-type:jwt-bearer", "urn:workos:agent-auth:grant-type:claim"],
    token_endpoint_auth_methods_supported: ["none"],
    scopes_supported: clerk ? ["mcp:read", "openid", "profile", "email"] : ["mcp:read"],
    ...(clerk ? { code_challenge_methods_supported: ["S256"] } : {}),
    service_documentation: `${base}/auth.md`,
    agent_auth: {
      skill: `${base}/auth.md`,
      register_uri: `${base}/api/agent/auth`,
      identity_endpoint: `${base}/api/agent/auth`,
      claim_uri: `${base}/api/agent/claim`,
      claim_endpoint: `${base}/api/agent/claim`,
      revocation_uri: `${base}/oauth/revoke`,
      identity_types_supported: ["anonymous"],
      anonymous: {
        credential_types_supported: ["bearer_token"],
      },
    },
  };
}

export function buildAuthMarkdown(site: AgentDiscoverySite): string {
  const base = normalizeSiteUrl(site.siteUrl);
  const clerk = site.clerkIssuer?.replace(/\/+$/, "") || null;
  const mcpOrigin = new URL(site.mcpUrl).origin;
  return [
    `# ${site.siteName} auth.md`,
    "",
    `You are an agent or developer connecting to ${site.siteName} (${base}) and the hosted ${site.siteName} MCP server (\`${site.mcpUrl}\`).`,
    "",
    "## Access Model",
    "",
    `- **Public web catalog (${base}):** Free to browse and search with no account required.`,
    site.mcpAuthRequired
      ? `- **Remote MCP server (${site.mcpUrl}):** Supports **autonomous agent sign-up** via Auth.md (\`POST ${base}/api/agent/auth\`, scope \`mcp:read\`) as well as interactive **OAuth 2.1** sign-in for human IDE clients.`
      : `- **Remote MCP server (${site.mcpUrl}):** Works immediately with **zero sign-in required** for all read-only tools and inline \`check_design\` audits (30 req/min per IP). Optional **autonomous agent sign-up** via Auth.md (\`POST ${base}/api/agent/auth\`, scope \`mcp:read\`) or interactive **OAuth 2.1** sign-in raises rate limits to 120 req/min and unlocks hosted \`POST ${mcpOrigin}/design/audits\` uploads and server-side \`sessionId\` persistence.`,
    "",
    "## Step 1 — Discover",
    "",
    `- **Protected Resource Metadata (Web):** \`${base}/.well-known/oauth-protected-resource\``,
    `- **Protected Resource Metadata (MCP):** \`${mcpOrigin}/.well-known/oauth-protected-resource\``,
    `- **Authorization Server Metadata (Auth.md + Poppy):** \`${base}/.well-known/oauth-authorization-server\``,
    `- **Personal Agent Protocol (Poppy):** \`${base}/.well-known/poppy.json\``,
    ...(clerk
      ? [
          `- **Interactive OAuth 2.1 / OIDC Issuer (Clerk):** \`${clerk}/.well-known/oauth-authorization-server\``,
        ]
      : []),
    "",
    "## Step 2 — Autonomous Agent Registration (`anonymous`)",
    "",
    "Headless and autonomous agents without a browser can register directly and receive a revocable Bearer token (`ksm_...`) scoped to `mcp:read` (24-hour TTL, refreshable via `identity_assertion`).",
    "",
    "```http",
    `POST ${base}/api/agent/auth`,
    "Content-Type: application/json",
    "",
    '{ "type": "anonymous", "agent_name": "my-agent" }',
    "```",
    "",
    "Response (`200 OK`, `Cache-Control: no-store`):",
    "",
    "- `registration_id`: public identifier (`reg_...`)",
    `- \`access_token\`: immediate Bearer token (\`ksm_...\`) usable on \`POST ${site.mcpUrl}\``,
    `- \`identity_assertion\`: service-issued assertion (\`ksa_...\`) for refreshing access tokens at \`POST ${base}/oauth/token\``,
    "- `claim_url` + `claim_token` (`ksc_...`): optional human claim ceremony to bind this registration to a Kesai account",
    "",
    "## Step 3 — Exchange / Refresh an Assertion (RFC 7523)",
    "",
    "```http",
    `POST ${base}/oauth/token`,
    "Content-Type: application/x-www-form-urlencoded",
    "",
    `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=<ksa_...>&resource=${encodeURIComponent(site.mcpUrl)}`,
    "```",
    "",
    "## Step 4 — Optional Human Claim Ceremony",
    "",
    "To transfer ownership of an anonymous agent registration to a human Kesai user (upgrading token lifetime from 24 hours to 7 days and assertion lifetime to 30 days):",
    "",
    `1. Initiate a claim attempt: \`POST ${base}/api/agent/claim\` with \`{"claim_token": "<ksc_...>"}\`.`,
    "2. Surface the returned `claim_attempt.verification_uri` and 6-digit `claim_attempt.user_code` to the user. The user signs in on Kesai and enters the code.",
    `3. Poll \`POST ${base}/oauth/token\` with \`grant_type=urn:workos:agent-auth:grant-type:claim&claim_token=<ksc_...>\` every \`interval\` seconds. Expect \`authorization_pending\` until confirmed, then a post-claim \`access_token\` and rotated \`identity_assertion\` (pre-claim tokens are revoked).`,
    "",
    "## Step 5 — Call the MCP Server",
    "",
    `- Send \`Authorization: Bearer <access_token>\` on \`POST ${site.mcpUrl}\` with \`Accept: application/json, text/event-stream\`.`,
    `- Both autonomous agent tokens (\`ksm_...\`) and interactive Clerk OAuth 2.1 tokens are accepted.`,
    "",
    "## Step 6 — Revoke Credentials (RFC 7009)",
    "",
    "Never log, commit, or share access tokens or assertions. Revoke a single access token (`ksm_...`) or an entire registration (`ksa_...`) at:",
    "",
    "```http",
    `POST ${base}/oauth/revoke`,
    "Content-Type: application/x-www-form-urlencoded",
    "",
    "token=<ksm_... or ksa_...>",
    "```",
    "",
    ...(clerk
      ? [
          "## Interactive IDE / MCP Clients (Optional Clerk OAuth 2.1)",
          "",
          site.mcpAuthRequired
            ? `MCP clients with browser OAuth support (Claude Code, Cursor, VS Code, Codex) automatically discover \`${mcpOrigin}/.well-known/oauth-protected-resource\`, open Clerk sign-in/sign-up with PKCE (\`S256\`), and attach the resulting Bearer token:`
            : `MCP clients (Claude Code, Cursor, VS Code, Codex) connect immediately without signing in. When you want higher rate limits (120 req/min) or hosted audit uploads, clients with OAuth 2.1 support can authenticate via \`${mcpOrigin}/.well-known/oauth-protected-resource\` using PKCE (\`S256\`):`,
          "",
          "```bash",
          `claude mcp add --transport http -s user kesai ${site.mcpUrl}`,
          "```",
          "",
          "Restart Claude Code after adding the server so newly registered tools appear in your session.",
          "",
        ]
      : []),
    "## Local DOM Audit Runner (`kesai-audit/13`, Playbook v3.12)",
    "",
    "Run the local DOM audit runner without sending source code or screenshots off your machine. Zero-auth sessions pass the runner's compact JSON strings inline to `check_design`; signed-in sessions can also upload compact metrics to receive a short `auditId`.",
    "",
    "- **Zero-auth inline mode (default, no sign-in required):** Run `run.mjs <url> --theme both --json` (without `--upload`) and pass the resulting JSON strings inline as `audits` to `check_design`.",
    `- **Signed-in OAuth MCP uploads (\`kdu_...\`):** When authenticated, \`get_design_playbook\` automatically mints and returns a scoped ephemeral upload token (\`kdu_...\`, 8-hour TTL, valid **only** for \`POST ${mcpOrigin}/design/audits\`, never accepted by \`POST ${site.mcpUrl}\`) so OAuth MCP clients can upload audits without exporting credentials.`,
    "- **Headless / CLI auth (`KESAI_TOKEN` / `ksm_...`):** Autonomous agents and scripts can also authenticate hosted uploads via `KESAI_TOKEN=<ksm_...>` (or `--token <ksm_...>`).",
    "- **Automatic browser fallback:** `run.mjs` and `@kesai/audit` automatically fall back to cached Playwright Chromium builds or installed system Chrome, Chromium, or Edge channels (`--browser-path` / `--channel` optional) when the pinned Chromium revision is not installed.",
    "",
    "```bash",
    "# Zero-auth default — run locally and pass the compact JSON strings inline to check_design({ audits })",
    `curl -fsSL ${mcpOrigin}/design/run.mjs | node - <url> --theme both --json`,
    "",
    "# Signed-in OAuth MCP clients — pass the scoped 8h kdu_... upload token from get_design_playbook",
    `curl -fsSL ${mcpOrigin}/design/run.mjs | node - <url> --theme both --upload --token <kdu_...>`,
    "",
    "# Headless CLI / agents with KESAI_TOKEN (ksm_...)",
    "npx @kesai/audit http://localhost:3000 --upload",
    `curl -fsSL ${mcpOrigin}/design/run.mjs | node - <url> --upload`,
    "```",
    "",
    'Pass inline `audits` (zero-auth) or the returned `auditId` (signed-in) to `check_design` (Playbook v3.12 / `kesai-audit/13` supports multi-language `primaryAction` arrays like `["Rent a GPU", "Hyr en GPU"]`, the `visual-appeal` website visual-richness & canvas/motion check, and brand-kit `specs.shape` with `controlRadii` / `containerRadii` / `radii`). Signed-in Round 1 calls also return a `sessionId` for multi-round progression tracking.',
    "",
    "## Data & Privacy",
    "",
    "- **Stays on your machine:** Source code, screenshots, assets, and full local DOM/HTML never leave your machine. Both `npx @kesai/audit` and the streamed `run.mjs` runner execute locally against your browser or dev server.",
    `- **Reaches \`${mcpOrigin}\`:** Compact audit JSON from \`audit.js\` sent via \`check_design\` or \`POST ${mcpOrigin}/design/audits\` — layout/style metrics, sanitized page origin + pathname (URL query strings and fragments are stripped before upload), document title, visible headings, button labels, and short text excerpts flagged by checks — plus any console error strings or design brief/specs/decisions you submit to \`check_design\` (or \`--check\`), and any optional text sent via \`send_feedback\`.`,
    "- **24-hour automatic expiry, scoped upload tokens & telemetry allowlist:** Uploaded audits (`auditId`) and multi-round `check_design` sessions (`sessionId`) expire automatically after 24 hours. Scoped `kdu_...` upload tokens expire after 8 hours, are stored only as SHA-256 hashes (`utok_<32hex>`), are rejected on `/mcp`, and are excluded from telemetry. PostHog MCP analytics allowlists only non-sensitive metadata (`pattern`, `mode`, `aggressiveness`, counts) and never records audit payloads, upload tokens, console text, URLs, or IDs.",
    "",
  ].join("\n");
}

const GROUPS: Record<(typeof TELLS)[number]["group"], string> = {
  text: "Text and copy",
  marks: "Marks and decoration",
  structure: "Structure and layout",
  effects: "Effects",
  template: "Templates",
  "type-colour": "Type and colour",
  motion: "Motion",
};

/** Every sign of AI slop, as /design/tells shows them. */
function tellsMarkdown(): string[] {
  const groups = [...new Set(TELLS.map((t) => t.group))];
  return [
    `# ${TELLS.length} signs of AI slop`,
    "",
    "What each looks like, why it gives a page away, the fix, and when it is fine.",
    ...groups.flatMap((group) => [
      "",
      `## ${GROUPS[group]}`,
      ...TELLS.filter((t) => t.group === group).flatMap((t) => [
        "",
        `### ${t.name}`,
        "",
        `- Looks like: ${t.looks}`,
        `- Why: ${t.why}`,
        `- Instead: ${t.instead}`,
        ...(t.unless ? [`- Fine when: ${t.unless}`] : []),
      ]),
    ]),
  ];
}

/** The docs page at `/docs/<slug>`, or undefined when there is none (the quickstart is `/docs`). */
function docOn(path: string) {
  const slug = path.startsWith("/docs/") ? path.slice("/docs/".length) : "";
  return slug === "quickstart" ? undefined : docPage(slug);
}

/** A page's text with the header every Markdown answer has: its title, address and the search API. */
function withHeader(path: string, site: AgentDiscoverySite, title: string, body: string): string {
  const base = normalizeSiteUrl(site.siteUrl);
  return [
    "---",
    `title: "${title.replace(/[\\"]/g, "\\$&")}"`,
    `url: "${base}${path}"`,
    "agent:",
    `  instructions: "${AGENT_INSTRUCTIONS.replace(/[\\"]/g, "\\$&")}"`,
    `  endpoint: "${base}/.well-known/search?q={query}"`,
    '  method: "GET"',
    '  documentation: "https://developers.cloudflare.com/ai-search/how-to/search-for-agents/"',
    "---",
    "",
    body,
    "",
  ].join("\n");
}

/** Pages with nothing of their own to say in Markdown: they answer with the guide for agents. */
const GUIDE_PAGES = new Set([
  "/",
  "/about",
  "/about/methodology",
  "/submit",
  // These three have their own text when the catalogue can be read (page-markdown.ts).
  "/compare",
  "/components",
  "/libraries",
]);

/** A page's Markdown from what is known without the catalogue; null when there is no such page. */
export function buildMarkdownForPage(pathname: string, site: AgentDiscoverySite): string | null {
  const base = normalizeSiteUrl(site.siteUrl);
  const path = pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
  const canonical = path === "/" ? `${base}/` : `${base}${path}`;
  const slugAfter = (prefix: string) => decodeURIComponent(path.slice(prefix.length));

  const page = (title: string, ...body: string[]) => withHeader(path, site, title, body.join("\n"));

  if (path.startsWith("/compare/")) {
    const type = slugAfter("/compare/");
    return page(
      `Compare ${type} components | ${site.siteName}`,
      `# Compare ${type} components`,
      "",
      `The same component type, \`${type}\`, live from many open-source libraries side by side, each with its gzipped size, the primitive it is built on, its licence and its install command.`,
      "",
      `- Page: ${canonical}`,
      `- The same data over MCP: call \`compare_components\` with \`{ "type": "${type}" }\` on \`${site.mcpUrl}\``,
      `- Related components: \`${base}/.well-known/search?q=${encodeURIComponent(type)}\``,
    );
  }

  if (path.startsWith("/libraries/")) {
    const slug = slugAfter("/libraries/");
    return page(
      `${slug} | ${site.siteName}`,
      `# ${slug}`,
      "",
      `The licence, GitHub stars and measured components of \`${slug}\`.`,
      "",
      `- Page: ${canonical}`,
      `- The same data over MCP: call \`get_library\` with \`{ "slug": "${slug}" }\` on \`${site.mcpUrl}\``,
    );
  }

  if (path === "/blog" || path.startsWith("/blog/")) {
    return page(
      `Blog | ${site.siteName}`,
      `# ${site.siteName} Blog`,
      "",
      "Guides to open-source UI: which components to pick, what they cost and how accessible they are.",
      "",
      `- Blog: ${base}/blog`,
      `- RSS feed: ${base}/blog/rss.xml`,
    );
  }

  if (path.startsWith("/c/")) {
    const id = slugAfter("/c/");
    return page(
      `${id} | ${site.siteName}`,
      `# ${id}`,
      "",
      `A live preview of \`${id}\`, with its size, dependencies, licence and credited source.`,
      "",
      `- Page: ${canonical}`,
      `- Its source over MCP: call \`get_component_source\` with \`{ "id": "${id}" }\` on \`${site.mcpUrl}\``,
    );
  }

  if (path === "/sites" || path.startsWith("/sites/")) {
    const what = slugAfter("/sites").replace(/^\/(patterns\/)?/, "");
    return page(
      `${what ? `${what} teardown` : "Teardowns"} | ${site.siteName}`,
      `# ${what ? `${what} teardown` : "Teardowns"}`,
      "",
      "Real products taken apart into working parts, each with its licence and an install command.",
      "",
      `- Page: ${canonical}`,
      `- Over MCP: call \`find_teardown\` with what you are looking for, or \`get_site\` for the list of products, on \`${site.mcpUrl}\``,
    );
  }

  if (path === "/design/tells") {
    return page(`${TELLS.length} signs of AI slop | ${site.siteName}`, ...tellsMarkdown());
  }

  if (path === "/changelog") {
    return page(
      `Changelog | ${site.siteName}`,
      "# Changelog",
      ...CHANGELOG.flatMap((entry) => [
        "",
        `## ${entry.title}`,
        "",
        `${formatChangelogDate(entry.date)}, ${CHANGELOG_TAGS[entry.tag]}`,
        "",
        entry.summary,
        "",
        entry.details,
      ]),
    );
  }

  const doc = path === "/docs" ? docPage("quickstart") : docOn(path);
  if (doc) {
    const ctx = { mcpUrl: site.mcpUrl, siteUrl: base, parts: site.parts ?? 0 };
    return page(
      path === "/docs" ? `${site.siteName} MCP docs` : docMeta(doc).title,
      docMarkdown(doc, ctx),
      ...(path === "/docs"
        ? [
            "",
            "## All pages",
            "",
            ...DOC_PAGES.map((p) => `- [${p.title}](${base}${docPath(p)}): ${p.summary}`),
            `- [All of them in one file](${base}/docs.md)`,
          ]
        : []),
    );
  }

  if (path === "/skill") {
    return page(
      `Skill | ${site.siteName}`,
      `The Kesai skill, as an agent reads it. Add it with \`npx skills add ${site.githubRepo ?? "saisharan221/kesai"}\`.`,
      "",
      buildKesaiSkillMarkdown(site)
        .replace(/^---\n[\s\S]*?\n---\n+/, "")
        .trimEnd(),
    );
  }

  if (path === "/design") {
    return page(
      `How it works | ${site.siteName}`,
      "# How it works",
      "",
      `The page follows one run, from its prompt to the finished dashboard: ${canonical}`,
      "",
      "The steps, as `get_design_playbook` gives them to an agent:",
      "",
      ...WORKFLOW.map((step, i) => `${i + 1}. ${step.title}: ${step.output}`),
      "",
      `Set it up: ${base}/llms.txt`,
    );
  }

  if (!GUIDE_PAGES.has(path) && !path.startsWith("/components/")) return null;
  return page(
    `${site.siteName}: ${site.siteTagline}`,
    buildAgentGuide({ ...site, parts: site.parts ?? 0 }).trimEnd(),
  );
}

/** What is missing at an address, and where the ones that exist are listed. */
function missingMarkdown(path: string, base: string): string {
  const section = path.split("/")[1] ?? "";
  const [what, where] = {
    blog: ["article", "/blog"],
    c: ["component", "/components"],
    compare: ["comparison", "/compare"],
    components: ["component type", "/components"],
    docs: ["docs page", "/docs"],
    libraries: ["library", "/libraries"],
    sections: ["section", "/sections"],
    sites: ["teardown", "/sites"],
  }[section] ?? ["page", "/llms.txt"];
  return `# Not found\n\nThere is no ${what} at ${base}${path}. All of them are listed at ${base}${where}\n`;
}

/** False for an address with a broken escape (`/c/%E0%A4%A`): it names nothing. */
function isDecodable(path: string): boolean {
  try {
    return Boolean(decodeURIComponent(path));
  } catch {
    return false;
  }
}

/** The Markdown answer for a public page: 404 when there is no such page. */
async function markdownResponse(
  method: string,
  path: string,
  options: AgentDiscoveryOptions,
): Promise<Response> {
  const { site } = options;
  let cache = cacheControlForPath(path) ?? PUBLIC_CACHE_CONTROL;
  let found: string | null = null;
  if (isDecodable(path)) {
    const isBlog = path === "/blog" || path.startsWith("/blog/");
    const article = isBlog && options.blogMarkdown ? await options.blogMarkdown(path) : undefined;
    const data = await options.pageMarkdown?.(path).catch((error: unknown) => {
      // The catalogue can't be read: say where the data is, and don't keep that answer.
      console.error(`[markdown] ${path} failed`, error);
      cache = NO_STORE;
      return undefined;
    });
    if (article) found = article;
    else if (data) found = withHeader(path, site, `${data.title} | ${site.siteName}`, data.body);
    else if (data === undefined && (article === undefined || path === "/blog"))
      found = buildMarkdownForPage(path, site);
  }
  const markdown = found ?? missingMarkdown(path, normalizeSiteUrl(site.siteUrl));
  return new Response(method === "HEAD" ? null : markdown, {
    status: found === null ? 404 : 200,
    headers: {
      "content-type": "text/markdown; charset=utf-8",
      "x-markdown-tokens": String(estimateMarkdownTokens(markdown)),
      vary: "Accept",
      link: DISCOVERY_LINK_HEADER,
      "cache-control": cache,
    },
  });
}

function respondBody(
  method: string,
  body: string,
  contentType: string,
  extraHeaders: Record<string, string> = {},
): Response {
  const headers = new Headers({
    "content-type": contentType,
    "cache-control": DISCOVERY_CACHE,
    ...CORS_GET_HEADERS,
    ...extraHeaders,
  });
  return new Response(method === "HEAD" ? null : body, { status: 200, headers });
}

function retryLater(status: number, why: string): Response {
  return new Response(`${why} Retry in 60 seconds.\n`, {
    status,
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "retry-after": "60",
      "cache-control": NO_STORE,
      ...CORS_GET_HEADERS,
    },
  });
}

function optionsResponse(): Response {
  return new Response(null, { status: 204, headers: { ...CORS_GET_HEADERS } });
}

function methodNotAllowed(): Response {
  return new Response(JSON.stringify({ error: "Method not allowed" }), {
    status: 405,
    headers: {
      "content-type": "application/json; charset=utf-8",
      allow: "GET, HEAD, OPTIONS",
      ...CORS_GET_HEADERS,
    },
  });
}

/**
 * `kesai.dev/mcp` is not the MCP endpoint (that is `site.mcpUrl`, e.g. `https://mcp.kesai.dev/mcp`),
 * but people type it and paste it into clients. Browsers land on the setup section of the home page;
 * everything else gets a 307, which keeps the method and body, so a POSTing MCP client that follows
 * redirects still reaches the real endpoint.
 */
function mcpPathResponse(
  request: Request,
  method: string,
  site: AgentDiscoverySite,
): Response | null {
  // Never redirect to ourselves (an MCP_URL pointing back at this path would loop).
  try {
    const target = new URL(site.mcpUrl);
    const here = new URL(request.url);
    if (target.origin === here.origin && target.pathname.replace(/\/+$/, "") === "/mcp") {
      return null;
    }
  } catch {
    return null;
  }
  if (method === "OPTIONS") {
    return new Response(null, { status: 204, headers: { ...CORS_MCP_HEADERS } });
  }
  const wantsHtml = request.headers.get("accept")?.toLowerCase().includes("text/html") ?? false;
  if ((method === "GET" || method === "HEAD") && wantsHtml) {
    return new Response(null, {
      status: 302,
      headers: {
        location: `${normalizeSiteUrl(site.siteUrl)}/#mcp`,
        "cache-control": DISCOVERY_CACHE,
        vary: "Accept",
      },
    });
  }
  const body = JSON.stringify({
    redirect: site.mcpUrl,
    message: `${site.siteName} MCP endpoint is hosted at ${site.mcpUrl}`,
  });
  return new Response(method === "HEAD" ? null : body, {
    status: 307,
    headers: {
      location: site.mcpUrl,
      "content-type": "application/json; charset=utf-8",
      "cache-control": DISCOVERY_CACHE,
      vary: "Accept",
      ...CORS_MCP_HEADERS,
    },
  });
}

function formatSearchMarkdown(
  query: string,
  hits: AgentSearchHit[],
  site: AgentDiscoverySite,
): string {
  const base = normalizeSiteUrl(site.siteUrl);
  const safeQuery = query.replace(/[\r\n"]/g, " ").trim();
  const lines = [`# Search results for: "${safeQuery}"`, ""];
  if (!safeQuery) {
    lines.push(
      `Pass a query parameter \`?q=<term>\` to search ${site.siteName} components and libraries (for example \`${base}/.well-known/search?q=dialog\`).`,
      "",
    );
    return lines.join("\n");
  }
  if (hits.length === 0) {
    lines.push(
      `No direct catalog matches found for "${safeQuery}".`,
      "",
      `- Browse all comparisons: ${base}/compare`,
      `- Browse all libraries: ${base}/libraries`,
      `- Full MCP catalog: ${site.mcpUrl}`,
      "",
    );
    return lines.join("\n");
  }
  for (const hit of hits) {
    const href = hit.url.startsWith("http") ? hit.url : `${base}${hit.url}`;
    lines.push(`- **[${hit.title}](${href})** (\`${hit.kind}\`): ${hit.sub}`);
  }
  lines.push("");
  return lines.join("\n");
}

/**
 * Handle agent-discovery endpoints (`/.well-known/*`, `/openapi.json`) and
 * `Accept: text/markdown` negotiation on public HTML routes.
 * Returns `null` when the request should continue to TanStack Start.
 */
export async function handleAgentDiscovery(
  request: Request,
  pathname: string,
  options: AgentDiscoveryOptions,
): Promise<Response | null> {
  const path = pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
  const method = request.method.toUpperCase();
  const { site } = options;

  if (path === "/mcp") return mcpPathResponse(request, method, site);

  if (
    path === "/.well-known/api-catalog" ||
    path === "/openapi.json" ||
    path === "/.well-known/mcp/server-card.json" ||
    path === "/.well-known/agent-skills/index.json" ||
    path === SKILL_PATH ||
    path === OLD_SKILL_PATH ||
    path === "/.well-known/ai-catalog.json" ||
    path === "/.well-known/poppy.json" ||
    path === "/.well-known/oauth-protected-resource" ||
    path === "/.well-known/oauth-protected-resource/mcp" ||
    path === "/.well-known/oauth-authorization-server" ||
    path === "/.well-known/openid-configuration" ||
    path === "/auth.md" ||
    path === "/.well-known/search"
  ) {
    if (method === "OPTIONS") return optionsResponse();
    if (method !== "GET" && method !== "HEAD") return methodNotAllowed();

    if (path === "/.well-known/api-catalog") {
      return respondBody(
        method,
        JSON.stringify(buildApiCatalog(site), null, 2),
        'application/linkset+json; profile="https://www.rfc-editor.org/info/rfc9727"',
      );
    }
    if (path === "/openapi.json") {
      return respondBody(
        method,
        JSON.stringify(buildOpenApiSpec(site), null, 2),
        "application/openapi+json; charset=utf-8",
      );
    }
    if (path === "/.well-known/mcp/server-card.json") {
      return respondBody(
        method,
        JSON.stringify(buildMcpServerCard(site), null, 2),
        "application/json; charset=utf-8",
      );
    }
    if (path === "/.well-known/agent-skills/index.json") {
      const index = await buildAgentSkillsIndex(site);
      return respondBody(method, JSON.stringify(index, null, 2), "application/json; charset=utf-8");
    }
    if (path === SKILL_PATH || path === OLD_SKILL_PATH) {
      const markdown = buildKesaiSkillMarkdown(site);
      return respondBody(method, markdown, "text/markdown; charset=utf-8", {
        "x-markdown-tokens": String(estimateMarkdownTokens(markdown)),
      });
    }
    if (path === "/.well-known/ai-catalog.json") {
      return respondBody(
        method,
        JSON.stringify(buildArdCatalog(site), null, 2),
        "application/json; charset=utf-8",
      );
    }
    if (path === "/.well-known/poppy.json") {
      return respondBody(
        method,
        JSON.stringify(buildPoppyManifest(site), null, 2),
        "application/json; charset=utf-8",
      );
    }
    if (path === "/.well-known/oauth-protected-resource") {
      const prm = buildOAuthProtectedResource(site);
      return respondBody(method, JSON.stringify(prm, null, 2), "application/json; charset=utf-8");
    }
    if (path === "/.well-known/oauth-protected-resource/mcp") {
      const prm = buildMcpOAuthProtectedResource(site);
      return respondBody(method, JSON.stringify(prm, null, 2), "application/json; charset=utf-8");
    }
    if (
      path === "/.well-known/oauth-authorization-server" ||
      path === "/.well-known/openid-configuration"
    ) {
      const asMeta = buildOAuthAuthorizationServer(site);
      return respondBody(
        method,
        JSON.stringify(asMeta, null, 2),
        "application/json; charset=utf-8",
      );
    }
    if (path === "/auth.md") {
      const markdown = buildAuthMarkdown(site);
      return respondBody(method, markdown, "text/markdown; charset=utf-8", {
        "x-markdown-tokens": String(estimateMarkdownTokens(markdown)),
      });
    }
    if (path === "/.well-known/search") {
      if (options.isSearchRateLimited && (await options.isSearchRateLimited(request))) {
        return retryLater(429, "Rate limit exceeded.");
      }
      const q = (new URL(request.url).searchParams.get("q") ?? "").trim().slice(0, 64);
      const hits = q && options.search ? await options.search(q).catch(() => null) : [];
      if (!hits) return retryLater(503, "Search can't be read right now.");
      const markdown = formatSearchMarkdown(q, hits, site);
      return respondBody(method, markdown, "text/markdown; charset=utf-8", {
        "accept-query": "q",
        "x-markdown-tokens": String(estimateMarkdownTokens(markdown)),
        "cache-control": q ? "public, max-age=60, s-maxage=300" : NO_STORE,
      });
    }
  }

  // Markdown content negotiation on public HTML pages (`Accept: text/markdown`).
  if (
    (method === "GET" || method === "HEAD") &&
    isAgentPagePath(path) &&
    prefersMarkdown(request.headers.get("accept"))
  ) {
    return markdownResponse(method, path, options);
  }

  return null;
}
