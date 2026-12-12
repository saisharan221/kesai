// Server-side reads for the `/admin` MCP ops report: HogQL against the Kesai PostHog project
// (events written by `apps/mcp/src/analytics.ts`) plus `app.mcp_feedback` from Postgres.
import { desc, mcpFeedback } from "@cc/db";
import { withDb } from "./db.server.ts";
import { serverEnv } from "./env.server.ts";
import {
  type ClientRow,
  type ErrorGroup,
  type FeedbackRow,
  fillSeries,
  LATENCY_BUCKETS,
  type LatencyBucket,
  mergeClients,
  normalizeClient,
  type OpsReport,
  type OpsSummary,
  type OpsWindow,
  type RecentError,
  type SeriesPoint,
  type ToolRow,
  WINDOW_SPEC,
} from "./ops.ts";
import { TtlCache } from "./ttl-cache.ts";

type Row = unknown[];

const num = (v: unknown): number => (typeof v === "number" ? v : Number(v ?? 0) || 0);
const numOrNull = (v: unknown): number | null =>
  v === null || v === undefined || Number.isNaN(Number(v)) ? null : Math.round(Number(v));
const str = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v : null);

/** One HogQL request. Throws with PostHog's `detail` so the page can show what went wrong. */
async function hogql(query: string): Promise<Row[]> {
  const env = serverEnv();
  const key = env.POSTHOG_PERSONAL_API_KEY;
  if (!key) throw new Error("POSTHOG_PERSONAL_API_KEY is not set");
  const res = await fetch(
    `${env.POSTHOG_API_HOST.replace(/\/+$/, "")}/api/projects/${env.POSTHOG_PROJECT_ID}/query/`,
    {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({ query: { kind: "HogQLQuery", query }, name: "kesai-admin-ops" }),
      signal: AbortSignal.timeout(15_000),
    },
  );
  const body = (await res.json().catch(() => null)) as { results?: Row[]; detail?: string } | null;
  if (!res.ok) throw new Error(`PostHog ${res.status}: ${body?.detail ?? res.statusText}`);
  return body?.results ?? [];
}

const DURATION = "toFloat(properties.$mcp_duration_ms)";
const IS_ERROR = "properties.$mcp_is_error = true";
const CLIENT = "coalesce(properties.$mcp_client_name, properties.user_agent)";

function queries(window: OpsWindow) {
  const { interval, bucket } = WINDOW_SPEC[window];
  const cur = `timestamp > now() - interval ${interval}`;
  const tool = "event = '$mcp_tool_call'";
  return {
    summary: `select
      countIf(${tool} and ${cur}), countIf(${tool} and not ${cur}),
      countIf(${tool} and ${IS_ERROR} and ${cur}), countIf(${tool} and ${IS_ERROR} and not ${cur}),
      uniqIf(distinct_id, ${tool} and ${cur}), uniqIf(distinct_id, ${tool} and not ${cur}),
      countIf(event = '$mcp_initialize' and ${cur}),
      quantileIf(0.5)(${DURATION}, ${tool} and ${cur}),
      quantileIf(0.95)(${DURATION}, ${tool} and ${cur}),
      quantileIf(0.99)(${DURATION}, ${tool} and ${cur}),
      countIf(${tool} and ${cur} and toString(properties.$mcp_error_message) like '%-32602%'),
      countIf(event = 'mcp_auth_challenge' and ${cur}),
      countIf(event = 'mcp_auth_failed' and ${cur}),
      countIf(event = 'mcp_auth_failed' and properties.token_kind = 'upload_token' and ${cur}),
      countIf(event = 'mcp_rate_limited' and ${cur}),
      countIf(event = '$mcp_feedback' and ${cur}),
      countIf(event = '$mcp_missing_capability' and ${cur})
    from events
    where timestamp > now() - interval ${interval} - interval ${interval}
      and event in ('$mcp_tool_call', '$mcp_initialize', 'mcp_auth_challenge', 'mcp_auth_failed',
                    'mcp_rate_limited', '$mcp_feedback', '$mcp_missing_capability')`,
    series: `select toUnixTimestamp(toStartOfInterval(timestamp, interval ${bucket})) * 1000 as b,
      count(), countIf(${IS_ERROR})
    from events where ${tool} and ${cur} group by b order by b`,
    tools: `select properties.$mcp_tool_name as t, count() as c, countIf(${IS_ERROR}),
      uniq(distinct_id), quantile(0.5)(${DURATION}), quantile(0.95)(${DURATION})
    from events where ${tool} and ${cur} group by t order by c desc limit 25`,
    clients: `select ${CLIENT} as k, count(), uniq(distinct_id), countIf(${IS_ERROR})
    from events where ${tool} and ${cur} group by k order by 2 desc limit 60`,
    latency: `select multiIf(d < 100, 0, d < 250, 1, d < 500, 2, d < 1000, 3, d < 2000, 4, d < 5000, 5, 6)
      as bucket, count()
    from (select ${DURATION} as d from events where ${tool} and ${cur} and d is not null)
    group by bucket order by bucket`,
    errorGroups: `select coalesce(properties.$mcp_tool_name, '—') as t,
      coalesce(toString(properties.$mcp_error_type), 'error') as k,
      substring(replaceRegexpAll(toString(properties.$mcp_error_message), '\\\\s+', ' '), 1, 140) as m,
      count() as c, max(timestamp)
    from events where ${tool} and ${IS_ERROR} and ${cur} group by t, k, m order by c desc limit 12`,
    recent: `select timestamp, event, properties.$mcp_tool_name, ${CLIENT},
      coalesce(toString(properties.$mcp_error_type), toString(properties.reason)),
      coalesce(toString(properties.$mcp_error_message),
        concat(coalesce(toString(properties.token_kind), ''), ' ', coalesce(toString(properties.detail), '')))
    from events
    where ${cur} and ((${tool} and ${IS_ERROR}) or event in ('mcp_auth_failed', 'mcp_rate_limited'))
    order by timestamp desc limit 30`,
    feedback: `select uuid, timestamp, properties.$mcp_feedback_type, properties.$mcp_feedback_summary,
      properties.$mcp_feedback_details, properties.$mcp_feedback_tool, properties.$mcp_feedback_sentiment,
      properties.$mcp_feedback_task_completed, properties.$mcp_feedback_suggested_improvement
    from events where event = '$mcp_feedback' and ${cur} order by timestamp desc limit 20`,
  };
}

function toSummary(row: Row | undefined): OpsSummary | null {
  if (!row) return null;
  return {
    calls: num(row[0]),
    prevCalls: num(row[1]),
    errors: num(row[2]),
    prevErrors: num(row[3]),
    users: num(row[4]),
    prevUsers: num(row[5]),
    sessions: num(row[6]),
    p50: numOrNull(row[7]),
    p95: numOrNull(row[8]),
    p99: numOrNull(row[9]),
    validationErrors: num(row[10]),
    authChallenges: num(row[11]),
    authFailed: num(row[12]),
    uploadTokenFailed: num(row[13]),
    rateLimited: num(row[14]),
    feedback: num(row[15]),
    missingCapability: num(row[16]),
  };
}

async function feedbackFromDb(): Promise<FeedbackRow[] | null> {
  try {
    const rows = await withDb((db) =>
      db.select().from(mcpFeedback).orderBy(desc(mcpFeedback.createdAt)).limit(20),
    );
    if (!rows) return null;
    return rows.map((r) => ({
      id: r.id,
      at: r.createdAt.toISOString(),
      type: r.feedbackType,
      summary: r.summary,
      details: r.details,
      tool: r.toolName,
      sentiment: r.sentiment,
      taskCompleted: r.taskCompleted,
      frictionPoints: r.frictionPoints,
      suggestion: r.suggestedImprovement,
    }));
  } catch (error) {
    console.error("[admin] mcp_feedback read failed", error);
    return null;
  }
}

function feedbackFromPostHog(rows: Row[]): FeedbackRow[] {
  return rows.map((r) => ({
    id: String(r[0]),
    at: String(r[1]),
    type: str(r[2]) ?? "other",
    summary: str(r[3]) ?? "",
    details: str(r[4]),
    tool: str(r[5]),
    sentiment: str(r[6]),
    taskCompleted: typeof r[7] === "boolean" ? r[7] : null,
    frictionPoints: [],
    suggestion: str(r[8]),
  }));
}

async function buildReport(window: OpsWindow): Promise<OpsReport> {
  const spec = WINDOW_SPEC[window];
  const now = Date.now();
  const configured = Boolean(serverEnv().POSTHOG_PERSONAL_API_KEY);
  const dbFeedback = feedbackFromDb();
  const empty: OpsReport = {
    window,
    generatedAt: new Date(now).toISOString(),
    posthogConfigured: configured,
    posthogError: null,
    summary: null,
    series: [],
    tools: [],
    clients: [],
    latency: [],
    errorGroups: [],
    recentErrors: [],
    feedback: { source: "none", rows: [] },
  };
  const pgRows = await dbFeedback;
  if (pgRows) empty.feedback = { source: "postgres", rows: pgRows };
  if (!configured) return empty;

  const q = queries(window);
  try {
    const [summary, series, tools, clients, latency, groups, recent, feedback] = await Promise.all([
      hogql(q.summary),
      hogql(q.series),
      hogql(q.tools),
      hogql(q.clients),
      hogql(q.latency),
      hogql(q.errorGroups),
      hogql(q.recent),
      pgRows ? Promise.resolve<Row[]>([]) : hogql(q.feedback),
    ]);
    const points: SeriesPoint[] = series.map((r) => ({
      t: num(r[0]),
      calls: num(r[1]),
      errors: num(r[2]),
    }));
    const byBucket = new Map(latency.map((r) => [num(r[0]), num(r[1])]));
    return {
      ...empty,
      summary: toSummary(summary[0]),
      series: fillSeries(points, spec.bucketMs, now, spec.buckets),
      tools: tools.map(
        (r): ToolRow => ({
          tool: str(r[0]) ?? "(unknown)",
          calls: num(r[1]),
          errors: num(r[2]),
          users: num(r[3]),
          p50: numOrNull(r[4]),
          p95: numOrNull(r[5]),
        }),
      ),
      clients: mergeClients(
        clients.map((r) => ({
          raw: str(r[0]),
          calls: num(r[1]),
          users: num(r[2]),
          errors: num(r[3]),
        })),
      ) satisfies ClientRow[],
      latency: LATENCY_BUCKETS.map(
        (label, i): LatencyBucket => ({ label, count: byBucket.get(i) ?? 0 }),
      ),
      errorGroups: groups.map(
        (r): ErrorGroup => ({
          tool: String(r[0]),
          kind: String(r[1]),
          message: String(r[2]),
          count: num(r[3]),
          lastSeen: String(r[4]),
        }),
      ),
      recentErrors: recent.map(
        (r): RecentError => ({
          at: String(r[0]),
          event: String(r[1]),
          tool: str(r[2]),
          client: normalizeClient(str(r[3])),
          kind: str(r[4]) ?? "error",
          message: (str(r[5]) ?? "").trim().slice(0, 240),
        }),
      ),
      feedback: pgRows
        ? { source: "postgres", rows: pgRows }
        : { source: "posthog", rows: feedbackFromPostHog(feedback) },
    };
  } catch (error) {
    console.error("[admin] PostHog query failed", error);
    return {
      ...empty,
      posthogError: error instanceof Error ? error.message : "PostHog query failed",
    };
  }
}

// Five minutes per window: fresh enough for ops, and well inside PostHog's query rate limits.
const cache = new TtlCache<OpsReport>({
  ttlMs: 5 * 60_000,
  maxEntries: 8,
  shouldCache: (report) => report.posthogConfigured && !report.posthogError,
});

export function getOpsReport(window: OpsWindow, fresh = false): Promise<OpsReport> {
  if (fresh) cache.clear();
  return cache.getOrLoad(window, () => buildReport(window));
}
