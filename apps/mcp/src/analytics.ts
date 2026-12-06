/**
 * Lightweight, zero-dependency PostHog analytics for the Kesai MCP Worker.
 *
 * Uses PostHog's HTTP `/capture/` endpoint via Web Standards `fetch` and `waitUntil` so
 * instrumentation adds zero latency to MCP responses and degrades silently when PostHog is
 * unconfigured or unreachable. Never captures tokens, raw IPs, or raw user DOM/page payloads.
 */

import type { AuthenticatedPrincipal } from "./auth.ts";
import type { PostHogConfig } from "./env.ts";
import { SERVER_VERSION } from "./server.ts";

const CAPTURE_TIMEOUT_MS = 3000;

export interface McpCapturePayload {
  api_key: string;
  event: string;
  distinct_id: string;
  properties: Record<string, unknown>;
  timestamp: string;
}

export interface RequestMeta {
  ip?: string;
  country?: string;
  userAgent?: string;
  protocolVersion?: string;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function cleanStr(value: unknown, maxLen = 100): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  return trimmed.slice(0, maxLen);
}

function cleanNum(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function cleanBool(value: unknown): boolean | undefined {
  return typeof value === "boolean" ? value : undefined;
}

/** Hash an IP into an anonymous, non-reversible distinct_id (never sends raw IPs to PostHog). */
export async function anonymousDistinctId(ip: string | undefined): Promise<string> {
  if (!ip?.trim()) return "anon:unknown";
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(`kesai-mcp-anon:${ip.trim()}`),
  );
  const hex = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
  return `anon:${hex.slice(0, 16)}`;
}

/**
 * Extract safe, allowlisted, non-PII argument summaries for known Kesai MCP tools.
 * Never logs large user payloads (like `check_design` DOM audits or private shortlist slugs).
 */
export function extractToolArgProperties(
  toolName: string,
  rawArgs: unknown,
): Record<string, unknown> {
  const args = asRecord(rawArgs);
  if (!args) return {};

  switch (toolName) {
    case "compare_components":
      return {
        component_type: cleanStr(args.type, 64),
        adapter: cleanStr(args.adapter, 32),
        licence_class: cleanStr(args.licenceClass, 32),
      };
    case "search_components":
      return {
        query: cleanStr(args.query, 80),
        component_type: cleanStr(args.type, 64),
        licence_class: cleanStr(args.licenceClass, 32),
        max_size_kb: cleanNum(args.maxSizeKb),
      };
    case "get_component_source":
      return {
        component_id: cleanStr(args.id, 120),
        format: cleanStr(args.format, 24),
      };
    case "list_libraries":
      return {
        framework: cleanStr(args.framework, 40),
        featured_only: cleanBool(args.featuredOnly),
        has_previews: cleanBool(args.hasPreviews),
      };
    case "get_library":
      return {
        library_slug: cleanStr(args.slug, 100),
      };
    case "get_shortlist":
      return {
        has_slug: Boolean(cleanStr(args.slug, 120)),
      };
    case "get_site":
      return {
        site_slug: cleanStr(args.slug, 100) ?? "list",
      };
    case "find_components_like":
      return {
        query: cleanStr(args.query, 80),
        component_type: cleanStr(args.type, 64),
        site_slug: cleanStr(args.site, 100),
      };
    case "find_references":
      return {
        pattern: cleanStr(args.pattern, 64),
        mode: cleanStr(args.mode, 32),
        density: cleanStr(args.density, 32),
      };
    case "get_design_playbook":
      return {
        pattern: cleanStr(args.pattern, 64),
        mode: cleanStr(args.mode, 32),
        section: cleanStr(args.section, 64),
      };
    case "check_design":
      return {
        pattern: cleanStr(args.pattern, 64),
        mode: cleanStr(args.mode, 32),
        has_audits: Boolean(args.audits),
        has_self_report: Boolean(args.selfReport),
      };
    default:
      return {};
  }
}

function compactObject(obj: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[k] = v;
  }
  return out;
}

export interface RpcEventInput {
  requestBody: unknown;
  responseBody?: unknown;
  httpStatus: number;
  durationMs: number;
  principal?: AuthenticatedPrincipal;
  meta: RequestMeta;
}

/**
 * Map a completed MCP JSON-RPC exchange into a PostHog event name and property set.
 * Returns `null` for low-signal JSON-RPC notifications (e.g. `notifications/initialized`).
 */
export async function buildRpcAnalyticsEvent(
  input: RpcEventInput,
): Promise<{ event: string; distinctId: string; properties: Record<string, unknown> } | null> {
  const req = asRecord(input.requestBody);
  const method = cleanStr(req?.method, 80);
  if (!method || method.startsWith("notifications/")) return null;

  const params = asRecord(req?.params);
  const res = asRecord(input.responseBody);
  const rpcError = asRecord(res?.error);
  const rpcResult = asRecord(res?.result);
  const isToolError = rpcResult?.isError === true;
  const isError = input.httpStatus >= 400 || Boolean(rpcError) || isToolError;

  const distinctId = input.principal?.userId ?? (await anonymousDistinctId(input.meta.ip));
  const baseProps: Record<string, unknown> = {
    $lib: "kesai-mcp-worker",
    $process_person_profile: Boolean(input.principal),
    service: "kesai-mcp",
    server_version: SERVER_VERSION,
    mcp_method: method,
    http_status: input.httpStatus,
    duration_ms: Math.max(0, Math.round(input.durationMs)),
    is_error: isError,
    error_code: cleanNum(rpcError?.code),
    error_message: cleanStr(rpcError?.message, 120),
    auth_type: input.principal?.tokenType ?? "none",
    client_id: input.principal?.clientId,
    protocol_version: cleanStr(input.meta.protocolVersion, 32),
    user_agent: cleanStr(input.meta.userAgent, 120),
    country: cleanStr(input.meta.country, 8),
  };

  if (method === "initialize") {
    const clientInfo = asRecord(params?.clientInfo);
    return {
      event: "mcp_initialize",
      distinctId,
      properties: compactObject({
        ...baseProps,
        client_name: cleanStr(clientInfo?.name, 80),
        client_version: cleanStr(clientInfo?.version, 40),
        requested_protocol_version: cleanStr(params?.protocolVersion, 32),
      }),
    };
  }

  if (method === "tools/call") {
    const toolName = cleanStr(params?.name, 80) ?? "unknown";
    const argProps = extractToolArgProperties(toolName, params?.arguments);
    return {
      event: "mcp_tool_called",
      distinctId,
      properties: compactObject({
        ...baseProps,
        tool_name: toolName,
        ...argProps,
      }),
    };
  }

  if (method === "resources/read") {
    return {
      event: "mcp_resource_read",
      distinctId,
      properties: compactObject({
        ...baseProps,
        resource_uri: cleanStr(params?.uri, 160),
      }),
    };
  }

  if (method === "prompts/get") {
    return {
      event: "mcp_prompt_used",
      distinctId,
      properties: compactObject({
        ...baseProps,
        prompt_name: cleanStr(params?.name, 80),
      }),
    };
  }

  if (
    method === "tools/list" ||
    method === "resources/list" ||
    method === "resources/templates/list" ||
    method === "prompts/list"
  ) {
    return {
      event: "mcp_discovery_called",
      distinctId,
      properties: compactObject(baseProps),
    };
  }

  return {
    event: "mcp_request",
    distinctId,
    properties: compactObject(baseProps),
  };
}

/** Send one PostHog capture event via HTTP with a short timeout; never throws. */
export async function capturePostHogEvent(
  config: PostHogConfig | null,
  event: string,
  distinctId: string,
  properties: Record<string, unknown>,
  fetchFn: typeof fetch = globalThis.fetch,
): Promise<boolean> {
  if (!config) return false;
  const payload: McpCapturePayload = {
    api_key: config.apiKey,
    event,
    distinct_id: distinctId,
    properties: compactObject(properties),
    timestamp: new Date().toISOString(),
  };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CAPTURE_TIMEOUT_MS);
  try {
    const res = await fetchFn(`${config.host}/capture/`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    return res.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}
