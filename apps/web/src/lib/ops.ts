// Shapes and pure helpers for the `/admin` MCP ops report. The PostHog and Postgres reads live in
// `ops.server.ts`; this file is safe to import from components and tests.

export const OPS_WINDOWS = ["24h", "7d", "30d"] as const;
export type OpsWindow = (typeof OPS_WINDOWS)[number];

export const WINDOW_SPEC: Record<
  OpsWindow,
  { interval: string; bucket: string; bucketMs: number; buckets: number; label: string }
> = {
  "24h": {
    interval: "24 HOUR",
    bucket: "1 HOUR",
    bucketMs: 3_600_000,
    buckets: 24,
    label: "24 hours",
  },
  "7d": { interval: "7 DAY", bucket: "6 HOUR", bucketMs: 21_600_000, buckets: 28, label: "7 days" },
  "30d": {
    interval: "30 DAY",
    bucket: "1 DAY",
    bucketMs: 86_400_000,
    buckets: 30,
    label: "30 days",
  },
};

export function isOpsWindow(value: unknown): value is OpsWindow {
  return typeof value === "string" && (OPS_WINDOWS as readonly string[]).includes(value);
}

export interface OpsSummary {
  calls: number;
  prevCalls: number;
  errors: number;
  prevErrors: number;
  users: number;
  prevUsers: number;
  sessions: number;
  p50: number | null;
  p95: number | null;
  p99: number | null;
  validationErrors: number;
  authChallenges: number;
  authFailed: number;
  uploadTokenFailed: number;
  rateLimited: number;
  feedback: number;
  missingCapability: number;
}

export interface SeriesPoint {
  t: number;
  calls: number;
  errors: number;
}

export interface ToolRow {
  tool: string;
  calls: number;
  errors: number;
  users: number;
  p50: number | null;
  p95: number | null;
}

export interface ClientRow {
  client: string;
  calls: number;
  users: number;
  errors: number;
}

export interface LatencyBucket {
  label: string;
  count: number;
}

export interface ErrorGroup {
  tool: string;
  kind: string;
  message: string;
  count: number;
  lastSeen: string;
}

export interface RecentError {
  at: string;
  event: string;
  tool: string | null;
  client: string;
  kind: string;
  message: string;
}

export interface FeedbackRow {
  id: string;
  at: string;
  type: string;
  summary: string;
  details: string | null;
  tool: string | null;
  sentiment: string | null;
  taskCompleted: boolean | null;
  frictionPoints: string[];
  suggestion: string | null;
}

export interface OpsReport {
  window: OpsWindow;
  generatedAt: string;
  /** False when no PostHog key is configured; the page explains how to add one. */
  posthogConfigured: boolean;
  posthogError: string | null;
  summary: OpsSummary | null;
  series: SeriesPoint[];
  tools: ToolRow[];
  clients: ClientRow[];
  latency: LatencyBucket[];
  errorGroups: ErrorGroup[];
  recentErrors: RecentError[];
  feedback: { source: "postgres" | "posthog" | "none"; rows: FeedbackRow[] };
}

/** Upper bounds: `<250ms` means 100–250ms. */
export const LATENCY_BUCKETS = ["<100ms", "<250ms", "<500ms", "<1s", "<2s", "<5s", "5s+"] as const;

const CLIENT_RULES: readonly [RegExp, string][] = [
  [/kesai-devbox|kesai-verify/i, "Kesai internal"],
  [/antigravity/i, "Antigravity"],
  [/claude-code|claude code/i, "Claude Code"],
  [/anthropic\/claudeai|claude-ai|claude\.ai/i, "Claude.ai"],
  [/claude/i, "Claude Desktop"],
  [/cursor/i, "Cursor"],
  [/kiro/i, "Kiro"],
  [/opencode/i, "OpenCode"],
  [/codex/i, "Codex"],
  [/openbot/i, "OpenBot"],
  [/windsurf|codeium/i, "Windsurf"],
  [/vscode|visual studio code|copilot/i, "VS Code"],
  [/gemini/i, "Gemini CLI"],
  [/zed/i, "Zed"],
];

/** Fold raw MCP client names / user agents (`antigravity-client (via mcp-remote 0.18.1)`) into one label. */
export function normalizeClient(raw: string | null | undefined): string {
  const value = raw?.trim();
  if (!value) return "Unknown";
  for (const [pattern, label] of CLIENT_RULES) {
    if (pattern.test(value)) return label;
  }
  return value.length > 28 ? `${value.slice(0, 27)}…` : value;
}

/** Merge raw client rows that normalize to the same label. `users` is summed (an upper bound). */
export function mergeClients(
  rows: readonly { raw: string | null; calls: number; users: number; errors: number }[],
): ClientRow[] {
  const merged = new Map<string, ClientRow>();
  for (const row of rows) {
    const client = normalizeClient(row.raw);
    const prev = merged.get(client) ?? { client, calls: 0, users: 0, errors: 0 };
    prev.calls += row.calls;
    prev.users += row.users;
    prev.errors += row.errors;
    merged.set(client, prev);
  }
  return [...merged.values()].sort((a, b) => b.calls - a.calls);
}

/** Every bucket from `start` to `end`, so quiet hours show as zero rather than vanishing. */
export function fillSeries(
  points: readonly SeriesPoint[],
  bucketMs: number,
  end: number,
  count: number,
): SeriesPoint[] {
  const byBucket = new Map(points.map((p) => [Math.floor(p.t / bucketMs) * bucketMs, p]));
  const last = Math.floor(end / bucketMs) * bucketMs;
  const out: SeriesPoint[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const t = last - i * bucketMs;
    const hit = byBucket.get(t);
    out.push({ t, calls: hit?.calls ?? 0, errors: hit?.errors ?? 0 });
  }
  return out;
}

/** Percent change, or null when there is no previous period to compare against. */
export function delta(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return ((current - previous) / previous) * 100;
}

export function rate(part: number, whole: number): number {
  return whole > 0 ? (part / whole) * 100 : 0;
}

/** One row per distinct error (one agent retrying the same bad call), newest first. */
export function collapseRuns(
  errors: readonly RecentError[],
): (RecentError & { repeats: number })[] {
  const byKey = new Map<string, RecentError & { repeats: number }>();
  for (const e of errors) {
    const key = [e.event, e.tool, e.kind, e.client, e.message].join("\u0000");
    const hit = byKey.get(key);
    if (hit) hit.repeats += 1;
    else byKey.set(key, { ...e, repeats: 1 });
  }
  return [...byKey.values()];
}
