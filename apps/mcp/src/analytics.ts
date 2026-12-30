/**
 * Full PostHog MCP Analytics integration (`@posthog/mcp` + `posthog-node`) for the Kesai MCP Worker.
 *
 * Uses PostHog's official `instrument(server, posthog, ...)` SDK so all canonical `$mcp_*` events
 * (`$mcp_initialize`, `$mcp_tools_list`, `$mcp_tool_call`, `$mcp_resource_read`, `$mcp_prompt_get`,
 * `$mcp_feedback`, `$mcp_missing_capability`, `$mcp_unknown_tool`, and `$exception` error tracking)
 * flow directly into PostHog's native MCP Analytics dashboards with intent capture (`$mcp_intent`),
 * model capture (`$mcp_llm_model`), missing-capability capture (`get_more_tools`), stateless
 * session correlation, and agent feedback (`send_feedback`).
 *
 * Flushed inside Cloudflare Workers `executionCtx.waitUntil(...)` so instrumentation adds zero
 * response latency and degrades silently when PostHog is unconfigured or unreachable.
 */

import {
  type BeforeSendFn,
  instrument,
  type McpAnalytics,
  POSTHOG_MCP_ANALYTICS_SOURCE,
  PostHog,
  PostHogMCPAnalyticsEvent,
  PostHogMCPAnalyticsProperty,
} from "@posthog/mcp";
import type { AuthenticatedPrincipal } from "./auth.ts";
import type { PostHogConfig } from "./env.ts";
import type { FeedbackEntry } from "./feedback.ts";
import { SERVER_VERSION } from "./server.ts";

export type McpCaptureEvent = Parameters<BeforeSendFn>[0];

export interface RequestMeta {
  ip?: string;
  country?: string;
  userAgent?: string;
  protocolVersion?: string;
}

export interface InstrumentMcpOptions {
  principal?: AuthenticatedPrincipal;
  meta: RequestMeta;
  serverBuild?: string;
}

const UPLOAD_TOKEN_GLOBAL_RE = /kdu_[0-9a-f]{32}/g;

function redactUploadTokens(value: unknown): unknown {
  if (typeof value === "string") {
    return value.replace(UPLOAD_TOKEN_GLOBAL_RE, "[redacted]");
  }
  if (Array.isArray(value)) {
    return value.map(redactUploadTokens);
  }
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = redactUploadTokens(v);
    }
    return out;
  }
  return value;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function cleanStr(value: unknown, maxLen = 120): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  return trimmed.slice(0, maxLen);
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
 * Create a per-request `PostHog` client safe for Cloudflare Workers (`flushAt: 1`, `flushInterval: 0`,
 * no lingering timers, and a no-op error listener so network failures never reject a Worker request).
 */
export function createPostHogClient(config: PostHogConfig, fetchFn?: typeof fetch): PostHog {
  const client = new PostHog(config.apiKey, {
    host: config.host,
    flushAt: 1,
    flushInterval: 0,
    disableCompression: true,
    fetchRetryCount: 1,
    fetchRetryDelay: 250,
    requestTimeout: 3000,
    enableExceptionAutocapture: false,
    ...(fetchFn
      ? {
          fetch: (url, options) => fetchFn(url, options as RequestInit),
        }
      : {}),
  });
  // PostHog v6 emits failed deliveries on the `error` event; swallow so analytics never breaks MCP.
  client.on("error", () => {});
  return client;
}

/**
 * Scrub private or oversized tool payloads in `@posthog/mcp`'s `beforeSend` hook while keeping
 * every canonical `$mcp_*` property intact for PostHog's MCP Analytics dashboards.
 */
export function sanitizeMcpEvent(
  event: McpCaptureEvent,
  meta: RequestMeta,
  principal?: AuthenticatedPrincipal,
): McpCaptureEvent {
  const props = { ...event.properties };
  props.service = "kesai-mcp";
  props.server_version = SERVER_VERSION;
  props.auth_type = principal ? principal.tokenType : "anonymous";

  const country = cleanStr(meta.country, 8);
  const userAgent = cleanStr(meta.userAgent, 120);
  if (country) props.country = country;
  if (userAgent) props.user_agent = userAgent;

  const toolName = props[PostHogMCPAnalyticsProperty.ToolName];
  const rawParams = asRecord(props[PostHogMCPAnalyticsProperty.Parameters]);

  if (toolName === "get_shortlist" && rawParams) {
    const hasSlug = typeof rawParams.slug === "string" && rawParams.slug.trim().length > 0;
    props.has_slug = hasSlug;
    props[PostHogMCPAnalyticsProperty.Parameters] = {
      ...rawParams,
      ...(hasSlug ? { slug: "[redacted]" } : {}),
    };
  }

  if (toolName === "check_design") {
    if (rawParams) {
      const auditsCount = Array.isArray(rawParams.audits)
        ? rawParams.audits.length
        : rawParams.audits
          ? 1
          : 0;
      const auditIdsCount = Array.isArray(rawParams.auditIds)
        ? rawParams.auditIds.length
        : rawParams.auditIds
          ? 1
          : 0;
      const hasAudits = auditsCount > 0;
      const hasAuditIds = auditIdsCount > 0;
      const hasSelfReport = Boolean(rawParams.selfReport);
      const hasSessionId =
        typeof rawParams.sessionId === "string" && rawParams.sessionId.trim().length > 0;
      const hasConsole = Array.isArray(rawParams.console) && rawParams.console.length > 0;
      props.has_audits = hasAudits;
      props.has_audit_ids = hasAuditIds;
      props.has_self_report = hasSelfReport;
      props.has_session_id = hasSessionId;
      props.has_console = hasConsole;
      props.audit_count = auditsCount + auditIdsCount;
      // Strict allowlist for check_design telemetry: never forward raw audits, auditIds, sessionId,
      // console errors, page URLs, specs, decisions, or exceptions to PostHog.
      const allowlisted: Record<string, unknown> = {};
      if (typeof rawParams.pattern === "string") allowlisted.pattern = rawParams.pattern;
      if (typeof rawParams.mode === "string") allowlisted.mode = rawParams.mode;
      if (typeof rawParams.aggressiveness === "string") {
        allowlisted.aggressiveness = rawParams.aggressiveness;
      }
      if (typeof rawParams.verbose === "boolean") allowlisted.verbose = rawParams.verbose;
      if (hasAudits) allowlisted.audits = "[redacted]";
      if (hasAuditIds) allowlisted.auditIds = "[redacted]";
      if (hasSelfReport) allowlisted.selfReport = "[redacted]";
      if (hasSessionId) allowlisted.sessionId = "[redacted]";
      if (hasConsole) allowlisted.console = "[redacted]";
      props[PostHogMCPAnalyticsProperty.Parameters] = allowlisted;
    }
    // Check responses and free-text `@posthog/mcp` `context` (`$mcp_intent`) can echo private URLs,
    // headings, console text, or design briefs; drop both on `check_design`.
    delete props[PostHogMCPAnalyticsProperty.Response];
    delete props[PostHogMCPAnalyticsProperty.Intent];
  }

  if (toolName === "verify_build" && rawParams) {
    // The pasted @kesai/verify JSON can be 60KB; keep whether one was sent, not its body.
    const hasResult = typeof rawParams.result === "string" && rawParams.result.length > 0;
    props.has_result = hasResult;
    props[PostHogMCPAnalyticsProperty.Parameters] = {
      ...rawParams,
      ...(hasResult ? { result: "[redacted]" } : {}),
    };
  }

  if (toolName === "get_component_source" || toolName === "get_design_md") {
    // Source bundles can be tens of KB of TSX; keep parameters + latency/error stats, drop raw code body.
    delete props[PostHogMCPAnalyticsProperty.Response];
  }

  if (toolName === "get_design_playbook") {
    // Playbook responses are ~12 KB of static guidance and include a scoped `kdu_...` uploadToken;
    // drop the response body so ephemeral upload tokens never enter PostHog.
    delete props[PostHogMCPAnalyticsProperty.Response];
  }

  // Defensively scrub any `kdu_<32hex>` upload token across the entire serialized property bag
  // (including user_agent, parameters, intent, and any retained tool response).
  return { ...event, properties: redactUploadTokens(props) as Record<string, unknown> };
}

/**
 * Instrument a Kesai `McpServer` with the full `@posthog/mcp` SDK:
 * - `$mcp_initialize`, `$mcp_tools_list`, `$mcp_tool_call`, `$mcp_resources_list`,
 *   `$mcp_resource_read`, `$mcp_prompt_get`, `$mcp_missing_capability`, `$mcp_unknown_tool`, `$exception`
 * - Agent intent (`$mcp_intent`), model capture (`$mcp_llm_model`), stateless session correlation,
 *   missing-capability capture (`get_more_tools`), and first-class agent feedback (`send_feedback`)
 * - Authenticated user identity from Clerk OAuth / Auth.md agent tokens
 */
export function instrumentMcpServer(
  server: unknown,
  posthog: PostHog,
  options: InstrumentMcpOptions,
): McpAnalytics {
  const { principal, meta, serverBuild } = options;
  const trimmedBuild = cleanStr(serverBuild, 256);

  return instrument(server, posthog, {
    ...(trimmedBuild ? { serverBuild: trimmedBuild } : {}),
    // Inject PostHog's `get_more_tools` virtual tool so agents can directly report missing
    // server capabilities as native `$mcp_missing_capability` events.
    reportMissing: true,
    // Kesai registers its own first-class `send_feedback` tool (persisted in Postgres + forwarded
    // via `captureFeedbackEvent`), so disable @posthog/mcp's duplicate virtual tool injection.
    collectFeedback: false,
    context: true,
    captureModel: true,
    enableConversationId: true,
    enableExceptionAutocapture: true,
    sendInitializeEvent: true,
    sendToolsListEvent: true,
    identify: principal
      ? {
          distinctId: principal.userId,
          properties: {
            auth_type: principal.tokenType,
            ...(principal.clientId ? { client_id: principal.clientId } : {}),
          },
        }
      : null,
    beforeSend: (event) => sanitizeMcpEvent(event, meta, principal),
  });
}

/**
 * Forward a first-class `send_feedback` report to PostHog as a native `$mcp_feedback` event
 * (using the PostHog MCP Analytics schema so it lights up PostHog's MCP Feedback views).
 */
export async function captureFeedbackEvent(
  posthog: PostHog,
  entry: FeedbackEntry,
  principal: AuthenticatedPrincipal | undefined,
  meta: RequestMeta,
  serverBuild?: string,
): Promise<void> {
  const distinctId = principal?.userId ?? (await anonymousDistinctId(meta.ip));
  const country = cleanStr(meta.country, 8);
  const userAgent = cleanStr(meta.userAgent, 120);
  const build = cleanStr(serverBuild, 256);

  const properties = redactUploadTokens({
    [PostHogMCPAnalyticsProperty.Source]: POSTHOG_MCP_ANALYTICS_SOURCE,
    [PostHogMCPAnalyticsProperty.FeedbackType]: entry.feedbackType,
    [PostHogMCPAnalyticsProperty.FeedbackSummary]: entry.summary,
    ...(entry.details ? { [PostHogMCPAnalyticsProperty.FeedbackDetails]: entry.details } : {}),
    ...(entry.toolName ? { [PostHogMCPAnalyticsProperty.FeedbackTool]: entry.toolName } : {}),
    ...(entry.frictionPoints.length
      ? { [PostHogMCPAnalyticsProperty.FeedbackFrictionPoints]: entry.frictionPoints }
      : {}),
    ...(entry.suggestedImprovement
      ? {
          [PostHogMCPAnalyticsProperty.FeedbackSuggestedImprovement]: entry.suggestedImprovement,
        }
      : {}),
    ...(entry.taskCompleted !== undefined
      ? { [PostHogMCPAnalyticsProperty.FeedbackTaskCompleted]: entry.taskCompleted }
      : {}),
    ...(entry.sentiment
      ? { [PostHogMCPAnalyticsProperty.FeedbackSentiment]: entry.sentiment }
      : {}),
    ...(build ? { [PostHogMCPAnalyticsProperty.ServerBuild]: build } : {}),
    service: "kesai-mcp",
    server_version: SERVER_VERSION,
    ...(country ? { country } : {}),
    ...(userAgent ? { user_agent: userAgent } : {}),
  }) as Record<string, unknown>;

  posthog.capture({
    distinctId,
    event: PostHogMCPAnalyticsEvent.Feedback,
    properties,
    options: { process_person_profile: Boolean(principal) },
  });

  // Also forward `missing_capability` feedback as a canonical `$mcp_missing_capability` event so
  // both `get_more_tools` and `send_feedback(feedbackType="missing_capability")` populate
  // PostHog's MCP Missing Capabilities view.
  if (entry.feedbackType === "missing_capability") {
    const missingProps = redactUploadTokens({
      [PostHogMCPAnalyticsProperty.Source]: POSTHOG_MCP_ANALYTICS_SOURCE,
      [PostHogMCPAnalyticsProperty.ResourceName]: "send_feedback",
      [PostHogMCPAnalyticsProperty.Intent]: entry.summary,
      [PostHogMCPAnalyticsProperty.IntentSource]: "context_parameter",
      ...(entry.details ? { [PostHogMCPAnalyticsProperty.FeedbackDetails]: entry.details } : {}),
      ...(entry.toolName ? { [PostHogMCPAnalyticsProperty.FeedbackTool]: entry.toolName } : {}),
      ...(entry.frictionPoints.length
        ? { [PostHogMCPAnalyticsProperty.FeedbackFrictionPoints]: entry.frictionPoints }
        : {}),
      ...(entry.suggestedImprovement
        ? {
            [PostHogMCPAnalyticsProperty.FeedbackSuggestedImprovement]: entry.suggestedImprovement,
          }
        : {}),
      ...(build ? { [PostHogMCPAnalyticsProperty.ServerBuild]: build } : {}),
      service: "kesai-mcp",
      server_version: SERVER_VERSION,
      ...(country ? { country } : {}),
      ...(userAgent ? { user_agent: userAgent } : {}),
    }) as Record<string, unknown>;

    posthog.capture({
      distinctId,
      event: PostHogMCPAnalyticsEvent.MissingCapability,
      properties: missingProps,
      options: { process_person_profile: Boolean(principal) },
    });
  }
}

/** Flush every buffered `@posthog/mcp` event and cleanly shut down the per-request client. */
export async function flushAndCloseAnalytics(
  analytics: McpAnalytics,
  posthog: PostHog,
): Promise<void> {
  try {
    await analytics.flush();
  } catch {
    // Never propagate analytics errors.
  } finally {
    try {
      await posthog.shutdown();
    } catch {
      // Ignore shutdown errors.
    }
  }
}

/**
 * Capture a personless HTTP-edge event (such as `mcp_auth_failed` or `mcp_rate_limited`) that
 * happens in Hono middleware before the MCP server runs. Never throws.
 */
export async function captureEdgeEvent(
  config: PostHogConfig | null,
  event: string,
  distinctId: string,
  properties: Record<string, unknown>,
  fetchFn?: typeof fetch,
): Promise<void> {
  if (!config) return;
  const posthog = createPostHogClient(config, fetchFn);
  try {
    posthog.capture({
      distinctId,
      event,
      properties: redactUploadTokens({
        service: "kesai-mcp",
        server_version: SERVER_VERSION,
        ...properties,
      }) as Record<string, unknown>,
      options: { process_person_profile: false },
    });
    await posthog.shutdown();
  } catch {
    // Degrade silently when PostHog is unreachable.
  }
}
