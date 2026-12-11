import { Badge, button, card, cn, SegmentedControl } from "@cc/ui";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";
import {
  BarList,
  CallsChart,
  fmt,
  fmtInt,
  Histogram,
  Legend,
  ms,
  ShareBar,
} from "../../components/admin/charts.tsx";
import { fetchOpsReport } from "../../lib/admin.functions.ts";
import {
  collapseRuns,
  delta,
  isOpsWindow,
  OPS_WINDOWS,
  type OpsReport,
  type OpsWindow,
  rate,
  WINDOW_SPEC,
} from "../../lib/ops.ts";

export const Route = createFileRoute("/admin/")({
  validateSearch: (search: Record<string, unknown>): { window?: OpsWindow } =>
    isOpsWindow(search.window) && search.window !== "7d" ? { window: search.window } : {},
  loaderDeps: ({ search }) => ({ window: search.window ?? "7d" }),
  loader: ({ deps }) => fetchOpsReport({ data: { window: deps.window } }),
  staleTime: 60_000,
  component: OpsPage,
});

const ago = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
function relative(iso: string): string {
  const seconds = (new Date(iso).getTime() - Date.now()) / 1000;
  const abs = Math.abs(seconds);
  if (abs < 60) return ago.format(Math.round(seconds), "second");
  if (abs < 3600) return ago.format(Math.round(seconds / 60), "minute");
  if (abs < 86_400) return ago.format(Math.round(seconds / 3600), "hour");
  return ago.format(Math.round(seconds / 86_400), "day");
}

/** Relative time; the server and client clocks differ by a few seconds, so skip that mismatch. */
function Ago({ iso, prefix = "" }: { iso: string; prefix?: string }) {
  return (
    <time dateTime={iso} title={new Date(iso).toUTCString()} suppressHydrationWarning>
      {prefix}
      {relative(iso)}
    </time>
  );
}

const heading = "text-ui font-semibold tracking-[-0.01em] text-fg";

function Section({
  title,
  note,
  action,
  children,
  className,
}: {
  title: string;
  note?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={card(false, cn("min-w-0 p-5", className))}>
      {note || action ? (
        <div className="mb-4 flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
          <h2 className={heading}>{title}</h2>
          {note ? <p className="text-meta text-fg-muted">{note}</p> : null}
          {action}
        </div>
      ) : (
        <h2 className={cn(heading, "mb-4")}>{title}</h2>
      )}
      {children}
    </section>
  );
}

function Change({ value, invert = false }: { value: number | null; invert?: boolean }) {
  if (value === null || !Number.isFinite(value)) {
    return <span className="text-fg-muted">no prior data</span>;
  }
  const rounded = Math.round(value);
  const good = invert ? rounded < 0 : rounded > 0;
  return (
    <span className={cn("text-fg-muted", rounded !== 0 && !good && "font-medium text-fg")}>
      {rounded > 0 ? "+" : ""}
      {rounded}% vs previous
    </span>
  );
}

function Kpi({ label, value, sub }: { label: string; value: string; sub: ReactNode }) {
  return (
    <div className="border-line p-5 max-xl:nth-[-n+2]:border-b max-xl:odd:border-r xl:not-last:border-r">
      <p className="text-meta font-medium text-fg-muted">{label}</p>
      <p className="mt-3 font-mono text-[1.625rem] leading-none tracking-[-0.04em] text-fg tabular-nums sm:text-[2.25rem]">
        {value}
      </p>
      <p className="mt-3 text-meta">{sub}</p>
    </div>
  );
}

function OpsPage() {
  const report = Route.useLoaderData();
  const { window } = Route.useLoaderDeps();
  const navigate = Route.useNavigate();
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);

  const refresh = async () => {
    setRefreshing(true);
    try {
      await fetchOpsReport({ data: { window, fresh: true } });
      await router.invalidate();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <SegmentedControl
          label="Time window"
          value={window}
          options={OPS_WINDOWS.map((w) => ({ value: w, label: WINDOW_SPEC[w].label }))}
          onChange={(w) => navigate({ search: w === "7d" ? {} : { window: w } })}
        />
        <div className="flex items-center gap-3">
          <p className="text-meta text-fg-muted">
            <Ago iso={report.generatedAt} prefix="Updated " />
          </p>
          <button
            type="button"
            className={button("secondary", "sm")}
            onClick={refresh}
            disabled={refreshing}
          >
            {refreshing ? "Refreshing…" : "Refresh"}
          </button>
        </div>
      </div>

      <PostHogNotice report={report} />
      {report.summary ? <Overview report={report} /> : null}
      <FeedbackSection report={report} />
    </div>
  );
}

function PostHogNotice({ report }: { report: OpsReport }) {
  if (report.posthogConfigured && !report.posthogError) return null;
  return (
    <div className="hairline rounded-card p-5 text-caption text-fg-muted">
      {report.posthogConfigured ? (
        <>
          <p className="font-medium text-fg">PostHog didn't answer</p>
          <p className="mt-1 font-mono text-meta">{report.posthogError}</p>
        </>
      ) : (
        <>
          <p className="font-medium text-fg">Telemetry isn't connected</p>
          <p className="mt-1">
            Set <code className="font-mono text-fg">POSTHOG_PERSONAL_API_KEY</code> (a personal key
            with <code className="font-mono text-fg">query:read</code> on project{" "}
            <code className="font-mono text-fg">387102</code>) as a Worker secret. Feedback below
            still comes from Postgres.
          </p>
        </>
      )}
    </div>
  );
}

interface AttentionItem {
  key: string;
  count: number;
  title: string;
  kind: string;
  detail: string;
}

/** Everything that went wrong in the window, one row per cause, biggest first. */
function attentionItems(report: OpsReport): AttentionItem[] {
  const s = report.summary;
  const items: AttentionItem[] = report.errorGroups.map((g) => ({
    key: `${g.tool}:${g.kind}:${g.message}`,
    count: g.count,
    title: g.tool,
    kind: g.kind,
    detail: g.message,
  }));
  if (s?.uploadTokenFailed) {
    items.push({
      key: "upload-token",
      count: s.uploadTokenFailed,
      title: "upload_token rejected",
      kind: "auth",
      detail: "An agent sent an expired or invalid kdu_ token to POST /design/audits.",
    });
  }
  const otherAuth = (s?.authFailed ?? 0) - (s?.uploadTokenFailed ?? 0);
  if (otherAuth > 0) {
    items.push({
      key: "auth",
      count: otherAuth,
      title: "Bearer token rejected",
      kind: "auth",
      detail: "Invalid or missing token on /mcp after sign-in (not the OAuth discovery probe).",
    });
  }
  if (s?.rateLimited) {
    items.push({
      key: "rate",
      count: s.rateLimited,
      title: "Rate limited",
      kind: "429",
      detail: "Requests over 120 per minute from one IP.",
    });
  }
  return items.sort((a, b) => b.count - a.count);
}

function Overview({ report }: { report: OpsReport }) {
  const s = report.summary;
  if (!s) return null;
  const errorRate = rate(s.errors, s.calls);
  const prevRate = rate(s.prevErrors, s.prevCalls);
  const hourly = report.window === "24h";

  return (
    <>
      <div className={card(false, "grid grid-cols-2 overflow-hidden xl:grid-cols-4")}>
        <Kpi
          label="Tool calls"
          value={fmtInt.format(s.calls)}
          sub={<Change value={delta(s.calls, s.prevCalls)} />}
        />
        <Kpi
          label="Error rate"
          value={`${errorRate.toFixed(1)}%`}
          sub={
            <span className="text-fg-muted">
              {fmtInt.format(s.errors)} failed,{" "}
              <Change value={s.prevCalls ? errorRate - prevRate : null} invert />
            </span>
          }
        />
        <Kpi
          label="Active agents"
          value={fmtInt.format(s.users)}
          sub={
            <span className="text-fg-muted">
              {fmtInt.format(s.sessions)} sessions, <Change value={delta(s.users, s.prevUsers)} />
            </span>
          }
        />
        <Kpi
          label="Latency p50"
          value={ms(s.p50)}
          sub={
            <span className="text-fg-muted">
              p95 {ms(s.p95)}, p99 {ms(s.p99)}
            </span>
          }
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start">
        <Section
          title="Calls over time"
          action={
            <Legend
              items={[
                { label: "Calls", swatch: "bg-accent" },
                { label: "Errors", swatch: "bg-danger" },
              ]}
            />
          }
        >
          <CallsChart points={report.series} hourly={hourly} />
        </Section>
        <Section title="Needs attention">
          <AttentionList items={attentionItems(report)} />
        </Section>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Section title="Top tools">
          <ToolsTable report={report} />
        </Section>
        <div className="min-w-0 space-y-6">
          <Section title="Clients">
            <BarList
              empty="No calls in this window."
              rows={report.clients.slice(0, 10).map((c) => ({
                key: c.client,
                label: c.client,
                value: c.calls,
                errors: c.errors,
                detail: `${fmt.format(c.calls)} (${c.users})`,
              }))}
            />
          </Section>
          <Section title="Latency">
            <Histogram buckets={report.latency} />
          </Section>
        </div>
      </div>

      <Section title="Recent errors">
        <RecentErrors report={report} />
      </Section>
    </>
  );
}

function AttentionList({ items }: { items: AttentionItem[] }) {
  if (items.length === 0) {
    return <p className="text-meta text-fg-muted">Nothing failed in this window.</p>;
  }
  return (
    <ol className="divide-y divide-line">
      {items.slice(0, 5).map((item) => (
        <li key={item.key} className="flex gap-3 py-3 first:pt-0 last:pb-0">
          <span className="w-9 shrink-0 text-right font-mono text-ui font-medium text-fg tabular-nums">
            {item.count}
          </span>
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-meta">
              <span className="font-mono text-fg">{item.title}</span>
              <Badge>{item.kind}</Badge>
            </p>
            <p
              className="mt-1 line-clamp-2 max-w-[56ch] text-meta break-words text-fg-muted"
              title={item.detail}
            >
              {item.detail}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}

const th = "pb-2 text-left text-meta font-medium text-fg-muted";
const td = "py-2 font-mono text-meta tabular-nums text-fg-muted";

function ToolsTable({ report }: { report: OpsReport }) {
  if (report.tools.length === 0) return <p className="text-meta text-fg-muted">No calls yet.</p>;
  const max = Math.max(1, ...report.tools.map((t) => t.calls));
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse sm:min-w-[30rem]">
        <thead>
          <tr className="border-b border-line">
            <th className={th}>Tool</th>
            <th className={cn(th, "w-[30%] max-sm:hidden")}>
              <span className="sr-only">Share</span>
            </th>
            <th className={cn(th, "text-right")}>Calls</th>
            <th className={cn(th, "text-right")}>Errors</th>
            <th className={cn(th, "text-right")}>p50</th>
            <th className={cn(th, "text-right")}>p95</th>
          </tr>
        </thead>
        <tbody>
          {report.tools.map((t) => (
            <tr key={t.tool} className="border-b border-line last:border-0">
              <td className="py-2 pr-3 font-mono text-meta text-fg">{t.tool}</td>
              <td className="py-2 pr-3 max-sm:hidden" aria-hidden>
                <ShareBar value={t.calls} errors={t.errors} max={max} />
              </td>
              <td className={cn(td, "text-right text-fg")}>{fmtInt.format(t.calls)}</td>
              <td className={cn(td, "text-right", t.errors ? "text-danger" : "")}>
                {t.errors ? `${t.errors} (${rate(t.errors, t.calls).toFixed(0)}%)` : "0"}
              </td>
              <td className={cn(td, "text-right")}>{ms(t.p50)}</td>
              <td className={cn(td, "text-right")}>{ms(t.p95)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const EVENT_LABEL: Record<string, string> = {
  $mcp_tool_call: "tool",
  mcp_auth_failed: "auth",
  mcp_rate_limited: "rate limit",
};

function RecentErrors({ report }: { report: OpsReport }) {
  if (report.recentErrors.length === 0) {
    return <p className="text-meta text-fg-muted">Nothing failed in this window.</p>;
  }
  return (
    <ul className="grid divide-y divide-line md:grid-cols-2 md:gap-x-8 md:divide-y-0">
      {collapseRuns(report.recentErrors).map((e, i) => (
        <li key={`${e.at}:${i}`} className="border-line py-3 md:border-b">
          <p className="flex flex-wrap items-center gap-2 text-meta">
            <Badge>{EVENT_LABEL[e.event] ?? e.event}</Badge>
            <span className="font-mono text-fg">{e.tool ?? e.kind}</span>
            {e.repeats > 1 ? (
              <span className="font-mono text-fg tabular-nums">{e.repeats}×</span>
            ) : null}
            <span className="text-fg-muted">{e.client}</span>
            <span className="ml-auto text-fg-muted">
              <Ago iso={e.at} />
            </span>
          </p>
          {e.message ? (
            <p
              className="mt-1 line-clamp-2 max-w-[56ch] text-meta break-words text-fg-muted"
              title={e.message}
            >
              {e.message}
            </p>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

function FeedbackSection({ report }: { report: OpsReport }) {
  const { rows, source } = report.feedback;
  return (
    <Section
      title="Agent feedback"
      note={
        source === "postgres"
          ? "From Postgres"
          : source === "posthog"
            ? "From PostHog"
            : "No source connected"
      }
    >
      {rows.length === 0 ? (
        <p className="text-meta text-fg-muted">No feedback yet.</p>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {rows.map((f) => (
            <li key={f.id} className="hairline rounded-tile p-4">
              <p className="flex flex-wrap items-center gap-2 text-meta">
                <Badge>{f.type.replace(/_/g, " ")}</Badge>
                {f.tool ? <span className="font-mono text-fg-muted">{f.tool}</span> : null}
                {f.sentiment ? <span className="text-fg-muted">{f.sentiment}</span> : null}
                <span className="ml-auto text-fg-muted">
                  <Ago iso={f.at} />
                </span>
              </p>
              <p className="mt-2 text-caption font-medium text-fg">{f.summary}</p>
              {f.details ? (
                <p className="mt-2 line-clamp-3 text-meta text-fg-muted" title={f.details}>
                  {f.details}
                </p>
              ) : null}
              {f.suggestion ? (
                <p className="mt-2 line-clamp-2 text-meta text-fg-muted" title={f.suggestion}>
                  <span className="text-fg-muted">Suggests: </span>
                  {f.suggestion}
                </p>
              ) : null}
              {f.frictionPoints.length ? (
                <p className="mt-2 flex flex-wrap gap-2">
                  {f.frictionPoints.map((p) => (
                    <Badge key={p}>{p}</Badge>
                  ))}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}
