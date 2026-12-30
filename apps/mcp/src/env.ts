/** Cloudflare Workers bindings and vars for the Kesai MCP worker (see `wrangler.jsonc`). */
export interface RateLimiter {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

export interface Env {
  SITE_NAME?: string;
  SITE_URL?: string;
  PREVIEW_ORIGIN?: string;
  /** Comma-separated browser origins allowed to call `/mcp` (in addition to `SITE_URL` and self). */
  ALLOWED_ORIGINS?: string;
  /** Plain connection string fallback (local dev / `wrangler secret put DATABASE_URL`). */
  DATABASE_URL?: string;
  /** Cloudflare Hyperdrive binding to Supabase Postgres (preferred when bound). */
  HYPERDRIVE?: { readonly connectionString: string };
  /** Workers Rate Limiting binding, keyed by client IP (authenticated / default traffic). */
  MCP_RATE_LIMITER?: RateLimiter;
  /** Optional tighter Workers Rate Limiting binding for unauthenticated `/mcp` requests. */
  MCP_ANON_RATE_LIMITER?: RateLimiter;
  /** Clerk OAuth 2.1 / OIDC issuer URL (e.g. `https://clerk.kesai.dev`). Enables Bearer auth verification. */
  CLERK_ISSUER?: string;
  /**
   * `/mcp` auth policy when `CLERK_ISSUER` is configured:
   * - `"optional"` (default): read-only tools work with zero sign-in; valid Bearer tokens raise limits and enable server-side audit/session persistence; invalid Bearer tokens still return 401.
   * - `"required"`: every `POST /mcp` requires a valid Bearer token (401 OAuth challenge otherwise).
   */
  MCP_AUTH_MODE?: string;
  /** Clerk Backend API secret key (`wrangler secret put CLERK_SECRET_KEY`), used to verify opaque OAuth tokens. */
  CLERK_SECRET_KEY?: string;
  /** Optional Clerk Backend API base URL override (defaults to `https://api.clerk.com`, used in tests). */
  CLERK_API_URL?: string;
  /** Optional PostHog project API key (`phc_...`, `wrangler secret put POSTHOG_API_KEY`). */
  POSTHOG_API_KEY?: string;
  /** Optional PostHog ingestion host (defaults to `https://eu.i.posthog.com`). */
  POSTHOG_HOST?: string;
  /** Optional immutable deployment identifier (e.g. Git commit SHA) tagged as `$mcp_server_build`. */
  SERVER_BUILD?: string;
}

export interface PostHogConfig {
  apiKey: string;
  host: string;
}

export interface ClerkAuthConfig {
  issuer: string;
  secretKey: string | null;
  apiUrl: string;
}

export interface SiteConfig {
  siteName: string;
  siteUrl: string;
  previewOrigin: string;
}

const DEFAULT_SITE: SiteConfig = {
  siteName: "Kesai",
  siteUrl: "https://kesai.dev",
  previewOrigin: "https://previews.kesai.dev",
};

function cleanUrl(value: string | undefined, fallback: string): string {
  const raw = value?.trim();
  if (!raw) return fallback;
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" && url.protocol !== "http:") return fallback;
    return url.toString().replace(/\/+$/, "");
  } catch {
    return fallback;
  }
}

export function siteConfig(env: Env | undefined): SiteConfig {
  return {
    siteName: env?.SITE_NAME?.trim() || DEFAULT_SITE.siteName,
    siteUrl: cleanUrl(env?.SITE_URL, DEFAULT_SITE.siteUrl),
    previewOrigin: cleanUrl(env?.PREVIEW_ORIGIN, DEFAULT_SITE.previewOrigin),
  };
}

export function connectionString(env: Env | undefined): string | null {
  return env?.HYPERDRIVE?.connectionString || env?.DATABASE_URL?.trim() || null;
}

/**
 * Stable, credential-free namespace for isolate-level read caches.
 * Cloudflare Hyperdrive rotates host/credentials per request in `connectionString`, so keying
 * caches by the raw connection string causes a 0% hit rate in production.
 */
export function dbCacheScope(env: Env | undefined): string {
  if (env?.HYPERDRIVE?.connectionString) {
    const hd = env.HYPERDRIVE as { readonly id?: string; readonly connectionString: string };
    return hd.id ? `hyperdrive:${hd.id}` : "hyperdrive";
  }
  const url = env?.DATABASE_URL?.trim();
  if (!url) return "none";
  try {
    const parsed = new URL(url);
    return `db:${parsed.host}${parsed.pathname}`;
  } catch {
    return "db:custom";
  }
}

export type McpAuthMode = "optional" | "required";

/** Normalized `/mcp` auth policy (`"optional"` by default; `"required"` enforces OAuth on every call). */
export function mcpAuthMode(env: Env | undefined): McpAuthMode {
  return env?.MCP_AUTH_MODE?.trim().toLowerCase() === "required" ? "required" : "optional";
}

/** Returns normalized Clerk OAuth configuration when `CLERK_ISSUER` is configured, else null. */
export function clerkAuthConfig(env: Env | undefined): ClerkAuthConfig | null {
  const rawIssuer = env?.CLERK_ISSUER?.trim();
  if (!rawIssuer) return null;
  try {
    const parsed = new URL(rawIssuer);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    const issuer = parsed.toString().replace(/\/+$/, "");
    const apiUrl = cleanUrl(env?.CLERK_API_URL, "https://api.clerk.com");
    const secretKey = env?.CLERK_SECRET_KEY?.trim() || null;
    return { issuer, secretKey, apiUrl };
  } catch {
    return null;
  }
}

/** Returns PostHog ingestion config when `POSTHOG_API_KEY` is configured, else null. */
export function posthogConfig(env: Env | undefined): PostHogConfig | null {
  const apiKey = env?.POSTHOG_API_KEY?.trim();
  if (!apiKey) return null;
  const host = cleanUrl(env?.POSTHOG_HOST, "https://eu.i.posthog.com");
  return { apiKey, host };
}

const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

export function isLoopbackHost(hostname: string): boolean {
  return LOOPBACK_HOSTS.has(hostname.toLowerCase());
}

function parseHttpOrigin(raw: string): URL | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    if (parsed.origin !== trimmed) return null;
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Validate a browser `Origin` header for `/mcp` per the MCP Streamable HTTP transport spec.
 * Allows configured `ALLOWED_ORIGINS`, `SITE_URL`'s origin, the request's own origin, and
 * loopback origins when the server itself is reached on loopback (local dev).
 */
export function isAllowedOrigin(origin: string, env: Env | undefined, requestUrl: string): boolean {
  const parsed = parseHttpOrigin(origin);
  if (!parsed) return false;

  const allowed = new Set<string>();
  const site = siteConfig(env);
  try {
    allowed.add(new URL(site.siteUrl).origin);
  } catch {
    // siteConfig already guarantees a valid URL; ignore defensively.
  }

  let reqUrl: URL | null = null;
  try {
    reqUrl = new URL(requestUrl);
    if (isLoopbackHost(reqUrl.hostname)) {
      allowed.add(reqUrl.origin);
      if (isLoopbackHost(parsed.hostname)) return true;
    } else {
      allowed.add(`https://${reqUrl.host}`);
    }
  } catch {
    // Ignore malformed request URLs.
  }

  for (const item of env?.ALLOWED_ORIGINS?.split(",") ?? []) {
    const valid = parseHttpOrigin(item);
    if (valid) allowed.add(valid.origin);
  }

  return allowed.has(parsed.origin);
}
