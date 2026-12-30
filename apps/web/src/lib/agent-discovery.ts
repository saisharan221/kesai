/**
 * Agent-discovery endpoints and Markdown content negotiation for kesai.dev.
 *
 * Pure Web Standards (`Request`/`Response` + `crypto.subtle`) so Cloudflare Workers middleware
 * and unit tests share a single implementation without relying on file-based dot-routes.
 */

import { PRODUCT_SCREENS } from "@cc/core/product-screens";
import { SECTIONS } from "@cc/core/sections";
import {
  cacheControlForPath,
  DISCOVERY_LINK_HEADER,
  isAgentPagePath,
  NO_STORE,
  PUBLIC_CACHE_CONTROL,
  prefersMarkdown,
} from "./http-policy.ts";

export interface AgentDiscoverySite {
  siteName: string;
  siteTagline: string;
  siteUrl: string;
  mcpUrl: string;
  /** Clerk OAuth 2.1 / OIDC issuer origin (e.g. `https://clerk.kesai.dev`), when Clerk auth is enabled. */
  clerkIssuer?: string | null;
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

const SKILL_NAME = "kesai-components";
const SKILL_PATH = `/.well-known/agent-skills/${SKILL_NAME}/SKILL.md`;
const SKILL_DESCRIPTION =
  "Search, compare, and fetch measured open-source UI components (bundle size, accessible primitive, licence, install command, and credited source) via Kesai MCP or HTTP API.";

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

export function buildKesaiSkillMarkdown(site: AgentDiscoverySite): string {
  const base = normalizeSiteUrl(site.siteUrl);
  const mcpUrl = site.mcpUrl;
  return [
    "---",
    `name: ${SKILL_NAME}`,
    `description: ${SKILL_DESCRIPTION}`,
    "---",
    "",
    `# ${site.siteName} Component Discovery Skill`,
    "",
    `${site.siteName} (${base}) indexes open-source UI component libraries with live, isolated previews and measured bundle sizes, accessible primitives, licences, and install commands.`,
    "",
    "## Connect the Remote MCP Server",
    "",
    site.clerkIssuer
      ? site.mcpAuthRequired
        ? `Endpoint: \`${mcpUrl}\` (stateless Streamable HTTP, free Clerk OAuth 2.1 sign-in — see \`${base}/auth.md\`).`
        : `Endpoint: \`${mcpUrl}\` (stateless Streamable HTTP, works immediately with zero sign-in; optional free Clerk OAuth 2.1 raises rate limits and unlocks audit uploads — see \`${base}/auth.md\`).`
      : `Endpoint: \`${mcpUrl}\` (stateless Streamable HTTP).`,
    "",
    "```bash",
    `claude mcp add --transport http kesai ${mcpUrl}`,
    "```",
    "",
    "## Available MCP Tools",
    "",
    "- `start_build`: Call first for any UI request. Routes by target: `component`, `landing-page` or `app-screen`; without a target it returns the question to ask the user.",
    "- `compare_components`: Compare measured implementations of a component type (for example `dialog`, `date-picker`, `button`, `tabs`, `table`) with incremental and total gzipped KB, primitive, licence, install command, and static `imageLight` / `imageDark` preview URLs on `previews.kesai.dev` alongside live HTML `previewUrl`.",
    "- `search_components`: Natural-language and keyword search (filler stripping, UI synonyms, ranked OR fallback) across measured previews and indexed libraries, returning static `imageLight` / `imageDark` preview URLs on `previews.kesai.dev` alongside `previewUrl`, with optional `maxSizeKb` and `licenceClass` filters.",
    "- `get_component_source`: Fetch TSX/CSS source files for a measured component with required author/licence attribution (`format`: `bundled`, `files`, or `both`); auto-caps large multi-file bundles (default 24 KB) with a full file manifest (`file`, `files`, `summaryOnly`, `maxChars`) and surfaces React 19 `react-hooks` v7 static lint facts (`lintClean`, `lintNotes`).",
    "- `list_libraries`: Browse indexed UI component libraries (filter by `featuredOnly`, `hasPreviews`, or `framework`).",
    "- `get_library`: Inspect a single library's metadata, stars, licence, and measured previews.",
    "- `get_shortlist`: Load a user-shared Kesai shortlist by share code, including static `imageLight` / `imageDark` preview URLs alongside live HTML `previewUrl`.",
    "- `get_site`: List real product UI teardowns on `/sites` (omit `slug`) or inspect one site's screens, outlined parts, evidence links, and closest installable components.",
    "- `find_components_like`: Find open-source components matching a real product UI pattern (e.g. Grafana's time range picker or Linear's command menu), returning static `imageLight` / `imageDark` preview URLs alongside `previewUrl`.",
    `- \`find_references\`: Find ${PRODUCT_SCREENS.length}+ curated real-product UI screens and landing-page sections by pattern, mode, theme, density, or section kind with inline preview images, UX interaction rules, measured specs, and matched OSS components.`,
    `- \`find_sections\`: Search ${SECTIONS.length} curated landing-page sections from real open-source homepages (heroes, bentos, features, code showcases, interactive demos, testimonials, FAQ, CTA, footers) with inline preview thumbnails.`,
    "- `get_section`: Fetch full rebuild details for one curated section: technique, why it works, measured specs, pinned GitHub source lines, brand-strip rules, inline preview, and cleaned React source when available.",
    "- `get_design_playbook`: Playbook v3.12 (`kesai-audit/13`) anti-slop UI workflow with `aggressiveness` levels (`subtle` | `bold` [default] | `overhaul`); returns inline audit commands for zero-auth callers and also mints a scoped 8h `kdu_...` upload token for signed-in callers. Call before building or redesigning UI.",
    '- `check_design`: Score a rendered page (inline `kesai-audit/13` JSON for zero-auth callers, or ephemeral `auditId` for signed-in uploads) for AI-slop tells, task priority (multi-language `primaryAction` arrays like `["Rent a GPU", "Hyr en GPU"]`), `visual-appeal` (website visual richness & canvas/motion), accessibility basics, and brand-kit `specs.shape` (`controlRadii` / `containerRadii` / `radii`) drift; pass `sessionId` across signed-in rounds to track progress.',
    "- `send_feedback`: Report bottlenecks, missing capabilities, weak UI refactoring results, or tool friction directly to the Kesai team.",
    "",
    "## Workflow",
    "",
    "1. Call `compare_components` (or `search_components` with natural-language queries) to inspect measured bundle cost, underlying primitive, and static `imageLight` / `imageDark` previews on `previews.kesai.dev` directly without headless rendering.",
    "2. Prefer real library components (`isDemo: false`) over demo wrappers when comparing bundle sizes.",
    '3. Call `get_component_source` with `format: "files"` (or `summaryOnly` / `file` / `files` / `maxChars` for large bundles), review `lintClean` / `lintNotes`, and preserve the licence and attribution header.',
    "4. Building a screen? Call `get_design_playbook` first. For zero-auth sessions, run `run.mjs --theme both --json` and pass the returned JSON strings inline as `audits` to `check_design`. For signed-in OAuth sessions, pass `--upload --token <kdu_...>` (minted by `get_design_playbook`) and finish with `check_design` on the returned `auditId`.",
    "",
    "## HTTP Endpoints",
    "",
    `- API Catalog (RFC 9727): \`${base}/.well-known/api-catalog\``,
    `- OpenAPI 3.1 Spec: \`${base}/openapi.json\``,
    `- Search for Agents (Markdown): \`${base}/.well-known/search?q={query}\``,
    `- MCP Server Card (SEP-1649): \`${base}/.well-known/mcp/server-card.json\``,
    "",
  ].join("\n");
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
  const tools = [
    {
      name: "start_build",
      description:
        "Front-door router for any UI request: routes by target (component, landing-page, or app-screen), assigns a non-repeating landing look, and returns the step-by-step workflow.",
    },
    {
      name: "search_components",
      description:
        "Natural-language and keyword search (filler stripping, UI synonyms, ranked OR fallback) across measured UI components and libraries with static imageLight/imageDark preview URLs on previews.kesai.dev, live previewUrl, and optional bundle size and licence filters.",
    },
    {
      name: "compare_components",
      description:
        "Compare live measured implementations of a component type across UI libraries, returning static imageLight/imageDark preview URLs on previews.kesai.dev alongside live HTML previewUrl.",
    },
    {
      name: "get_component_source",
      description:
        "Retrieve TSX/CSS source files for a measured component with attribution and licence notice; auto-caps large multi-file bundles (default 24 KB) with a file manifest (file, files, summaryOnly, maxChars) and React 19 react-hooks v7 static lint facts (lintClean, lintNotes).",
    },
    {
      name: "list_libraries",
      description: "List indexed open-source UI component libraries.",
    },
    {
      name: "get_library",
      description: "Inspect a single UI library's metadata and measured previews.",
    },
    {
      name: "get_shortlist",
      description:
        "Fetch a saved Kesai shortlist by share code, including static imageLight/imageDark preview URLs alongside live HTML previewUrl.",
    },
    {
      name: "get_site",
      description:
        "List real product UI teardowns on /sites (omit slug) or inspect one product's parts, evidence, and matched components.",
    },
    {
      name: "find_components_like",
      description:
        "Find open-source UI components matching a real product UI reference or component type across teardowns, with static imageLight/imageDark preview URLs alongside live HTML previewUrl.",
    },
    {
      name: "find_references",
      description: `Find ${PRODUCT_SCREENS.length}+ curated real-product UI screens and landing-page sections by pattern, mode, theme, density, or section kind with inline preview images, UX interaction rules, measured specs, and matched OSS components.`,
    },
    {
      name: "find_sections",
      description: `Search ${SECTIONS.length} curated landing-page sections from real open-source homepages (heroes, bentos, features, code showcases, demos, testimonials, FAQ, CTA, footers) with inline preview thumbnails.`,
    },
    {
      name: "get_section",
      description:
        "Inspect one curated landing-page section: technique, why it works, measured specs, pinned GitHub source lines, brand-strip rules, inline preview, and cleaned React source when available.",
    },
    {
      name: "get_design_playbook",
      description:
        "Playbook v3.12 (kesai-audit/13) anti-slop UI workflow with aggressiveness levels (subtle, bold, overhaul), references, specs, components, states, checks, inline zero-auth audit instructions, and an 8h kdu_ upload token for signed-in callers.",
    },
    {
      name: "check_design",
      description:
        "Score a rendered page (inline kesai-audit/13 JSON or ephemeral auditId) for AI-slop tells, multi-language primaryAction arrays, visual-appeal, brand-kit specs.shape (controlRadii/containerRadii/radii) drift, and multi-round sessionId progress.",
    },
    {
      name: "send_feedback",
      description: "Report bottlenecks, missing capabilities, or weak UI outputs to Kesai.",
    },
  ] as const;
  const toolSummaries: Record<string, string> = {
    start_build:
      "Route any UI request (component, landing-page, or app-screen) to the right Kesai workflow.",
    search_components:
      "Search UI components with natural language, size/licence filters, and static preview URLs.",
    compare_components:
      "Compare bundle size, primitive, licence, and static preview URLs for a component type.",
    get_component_source:
      "Fetch TSX/CSS source (24 KB auto-cap + file manifest), attribution, and React 19 lint facts.",
    list_libraries: "Browse indexed open-source UI libraries by framework or preview status.",
    get_library: "Inspect one library's metadata, stars, licence, and measured previews.",
    get_shortlist: "Load a shared Kesai shortlist by share code with static and live preview URLs.",
    get_site: "List or inspect real product UI teardowns and matched OSS components.",
    find_components_like:
      "Match a real product UI pattern to OSS components with static and live preview URLs.",
    find_references:
      "Get diverse real-product reference screens and landing sections with inline previews and specs.",
    find_sections: `Search ${SECTIONS.length} curated open-source landing-page sections with inline preview thumbnails.`,
    get_section:
      "Fetch rebuild details, measured specs, pinned source lines, and cleaned code for one section.",
    get_design_playbook:
      "Get Playbook v3.12 specs, checks, inline audit flow, and an 8h upload token when signed in.",
    check_design:
      "Audit a page (kesai-audit/13 or auditId) for slop, visual-appeal, specs.shape, and rounds.",
    send_feedback: "Send tool friction, bug reports, or missing-capability feedback to Kesai.",
  };
  return {
    $schema: "https://static.modelcontextprotocol.io/schemas/mcp-server-card/v1.json",
    version: "1.0",
    protocolVersion: "2025-11-25",
    serverInfo: {
      name: "kesai",
      title: `${site.siteName} MCP`,
      version: "0.1.0",
    },
    description:
      "Search, compare, and fetch measured open-source UI components with source and credit.",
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
    tools,
    toolSummaries,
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
        name: SKILL_NAME,
        type: "skill-md",
        description: SKILL_DESCRIPTION,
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
          "compare React dialog components by bundle size and accessible primitive",
          "find the lightest MIT-licensed date picker component under 25 KB",
          "get full TSX source code with attribution for a UI component",
          "list open-source React UI libraries with live measured previews",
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
        identifier: `urn:air:${host}:skill:${SKILL_NAME}`,
        displayName: `${site.siteName} Component Selection Skill`,
        type: "text/markdown",
        url: `${base}${SKILL_PATH}`,
        representativeQueries: [
          "how should a coding agent choose a React UI component using Kesai",
          "how to connect and use the Kesai MCP server",
          "compare component libraries before installing npm packages",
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
        description:
          "Streamable HTTP MCP server for comparing measured open-source UI components, site teardowns, and design playbooks.",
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

export function buildMarkdownForPage(pathname: string, site: AgentDiscoverySite): string {
  const base = normalizeSiteUrl(site.siteUrl);
  const path = pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
  const canonical = path === "/" ? `${base}/` : `${base}${path}`;

  const frontmatter = [
    "---",
    `title: "${site.siteName} — ${site.siteTagline.replace(/[\\"]/g, "\\$&")}"`,
    `url: "${canonical}"`,
    "agent:",
    '  instructions: "Use this search API to find UI component libraries, component types, and measured previews across Kesai instead of crawling individual pages. Results are returned in Markdown."',
    `  endpoint: "${base}/.well-known/search?q={query}"`,
    '  method: "GET"',
    '  documentation: "https://developers.cloudflare.com/ai-search/how-to/search-for-agents/"',
    "---",
    "",
  ];

  if (path.startsWith("/compare/")) {
    const type = decodeURIComponent(path.slice("/compare/".length));
    return [
      ...frontmatter,
      `# Compare ${type} components — ${site.siteName}`,
      "",
      `Side-by-side live comparison of \`${type}\` components across open-source UI libraries, measured for gzipped bundle size, underlying accessible primitive, licence, and install command.`,
      "",
      `- Live comparison page: ${canonical}`,
      `- Query structured comparison via MCP: call \`compare_components\` with \`{ "type": "${type}" }\` on \`${site.mcpUrl}\``,
      `- Search related components: \`${base}/.well-known/search?q=${encodeURIComponent(type)}\``,
      "",
    ].join("\n");
  }

  if (path.startsWith("/libraries/")) {
    const slug = decodeURIComponent(path.slice("/libraries/".length));
    return [
      ...frontmatter,
      `# ${slug} — ${site.siteName} Library Directory`,
      "",
      `Measured previews, licence, GitHub stars, and component inventory for \`${slug}\`.`,
      "",
      `- Library page: ${canonical}`,
      `- Query via MCP: call \`get_library\` with \`{ "slug": "${slug}" }\` on \`${site.mcpUrl}\``,
      "",
    ].join("\n");
  }

  if (path === "/blog" || path.startsWith("/blog/")) {
    return [
      ...frontmatter,
      `# ${site.siteName} Blog`,
      "",
      "Deep dives on open-source UI libraries, bundle benchmarks, accessibility, and building with Kesai.",
      "",
      `- Blog: ${base}/blog`,
      `- RSS feed: ${base}/blog/rss.xml`,
      `- Compare components: ${base}/compare`,
      "",
    ].join("\n");
  }

  if (path.startsWith("/c/")) {
    const id = decodeURIComponent(path.slice("/c/".length));
    return [
      ...frontmatter,
      `# ${id} — ${site.siteName} Measured Component`,
      "",
      `Isolated live preview, bundle size breakdown, dependencies, and credited source for \`${id}\`.`,
      "",
      `- Component page: ${canonical}`,
      `- Fetch full TSX source via MCP: call \`get_component_source\` with \`{ "id": "${id}" }\` on \`${site.mcpUrl}\``,
      "",
    ].join("\n");
  }

  if (path === "/sites" || path.startsWith("/sites/")) {
    const slug = path.startsWith("/sites/") ? decodeURIComponent(path.slice("/sites/".length)) : "";
    return [
      ...frontmatter,
      slug
        ? `# ${slug} UI Teardown — ${site.siteName} Sites`
        : `# Sites — Real Product UI Teardowns on ${site.siteName}`,
      "",
      slug
        ? `Part-by-part UI teardown of ${slug}, with evidence-backed stack notes and the closest open-source components you can install.`
        : "Browse real product UI teardowns, part by part, each paired with the closest installable open-source component.",
      "",
      `- Page: ${canonical}`,
      slug
        ? `- Fetch full teardown via MCP: call \`get_site\` with \`{ "slug": "${slug}" }\` on \`${site.mcpUrl}\``
        : `- List teardowns via MCP: call \`get_site\` (with no slug) or \`find_components_like\` on \`${site.mcpUrl}\``,
      "",
    ].join("\n");
  }

  return [
    ...frontmatter,
    `# ${site.siteName}`,
    "",
    `> ${site.siteTagline}`,
    "",
    `${site.siteName} is an open-source directory of UI component libraries with live, isolated previews and measured bundle sizes, accessible primitives, licences, and install commands.`,
    "",
    "## Key Pages",
    "",
    `- [Compare components](${base}/compare): compare live implementations of the same component type (e.g. [dialog](${base}/compare/dialog), [date picker](${base}/compare/date-picker), [button](${base}/compare/button)) side by side.`,
    `- [Components](${base}/components): browse component types with measured previews.`,
    `- [Libraries](${base}/libraries): browse 600+ indexed UI component libraries by framework, licence, and GitHub stars.`,
    `- [Sites](${base}/sites): real product UI teardowns paired with the closest installable open-source components.`,
    `- [Methodology](${base}/about/methodology): how previews are installed, bundled, rendered, and measured.`,
    `- [Submit a library](${base}/submit): submit an open-source UI library, claim a page, or request opt-out.`,
    `- [Blog](${base}/blog): engineering and UI guides on open-source component libraries, bundle benchmarks, and accessibility (RSS: ${base}/blog/rss.xml).`,
    "",
    "## Remote MCP Server",
    "",
    site.clerkIssuer
      ? site.mcpAuthRequired
        ? `Connect coding agents directly to \`${site.mcpUrl}\` (stateless Streamable HTTP, free Clerk OAuth 2.1 sign-in — see ${base}/auth.md):`
        : `Connect coding agents directly to \`${site.mcpUrl}\` (stateless Streamable HTTP, works immediately with zero sign-in; optional free OAuth 2.1 raises rate limits — see ${base}/auth.md):`
      : `Connect coding agents directly to \`${site.mcpUrl}\` (stateless Streamable HTTP):`,
    "",
    "```bash",
    `claude mcp add --transport http kesai ${site.mcpUrl}`,
    "```",
    "",
    "Tools: `start_build`, `compare_components`, `search_components`, `get_component_source`, `list_libraries`, `get_library`, `get_shortlist`, `get_site`, `find_components_like`, `find_references`, `find_sections`, `get_section`, `get_design_playbook`, `check_design`, `send_feedback`.",
    "",
    "## Agent Discovery",
    "",
    `- API Catalog (RFC 9727): ${base}/.well-known/api-catalog`,
    `- OpenAPI 3.1 Spec: ${base}/openapi.json`,
    `- MCP Server Card (SEP-1649): ${base}/.well-known/mcp/server-card.json`,
    `- Agent Skills Index (v0.2.0): ${base}/.well-known/agent-skills/index.json`,
    `- ARD Capability Manifest: ${base}/.well-known/ai-catalog.json`,
    `- Personal Agent Protocol (Poppy): ${base}/.well-known/poppy.json`,
    `- Auth.md (autonomous agent sign-up + OAuth 2.1): ${base}/auth.md`,
    `- Search for Agents: ${base}/.well-known/search?q={query}`,
    `- llms.txt: ${base}/llms.txt`,
    "",
  ].join("\n");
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
    lines.push(`- **[${hit.title}](${href})** (\`${hit.kind}\`) — ${hit.sub}`);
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
    if (path === SKILL_PATH) {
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
        return new Response("Rate limit exceeded. Retry in 60 seconds.\n", {
          status: 429,
          headers: {
            "content-type": "text/plain; charset=utf-8",
            "retry-after": "60",
            "cache-control": NO_STORE,
            ...CORS_GET_HEADERS,
          },
        });
      }
      const q = (new URL(request.url).searchParams.get("q") ?? "").trim().slice(0, 64);
      const hits = q && options.search ? await options.search(q) : [];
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
    const isBlog = path === "/blog" || path.startsWith("/blog/");
    const blog = isBlog && options.blogMarkdown ? await options.blogMarkdown(path) : null;
    if (isBlog && options.blogMarkdown && blog === null && path !== "/blog") {
      const missing = [
        "# Article not found",
        "",
        `There is no article at ${normalizeSiteUrl(site.siteUrl)}${path}. Browse every article at ${normalizeSiteUrl(site.siteUrl)}/blog.`,
        "",
      ].join("\n");
      return new Response(method === "HEAD" ? null : missing, {
        status: 404,
        headers: {
          "content-type": "text/markdown; charset=utf-8",
          "x-markdown-tokens": String(estimateMarkdownTokens(missing)),
          vary: "Accept",
          link: DISCOVERY_LINK_HEADER,
          "cache-control": PUBLIC_CACHE_CONTROL,
        },
      });
    }
    const markdown = blog ?? buildMarkdownForPage(path, site);
    const cache = cacheControlForPath(path) ?? PUBLIC_CACHE_CONTROL;
    return new Response(method === "HEAD" ? null : markdown, {
      status: 200,
      headers: {
        "content-type": "text/markdown; charset=utf-8",
        "x-markdown-tokens": String(estimateMarkdownTokens(markdown)),
        vary: "Accept",
        link: DISCOVERY_LINK_HEADER,
        "cache-control": cache,
      },
    });
  }

  return null;
}
