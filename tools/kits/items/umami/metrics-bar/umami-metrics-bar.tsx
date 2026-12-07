"use client";

// SPDX-License-Identifier: MIT
// From Umami v3.5.1 (MIT); made standalone by Kesai Teardowns
//
// Copyright (c) 2022 Umami Software, Inc. <hello@umami.is>
//
// Permission is hereby granted, free of charge, to any person obtaining a copy of this software
// and associated documentation files (the "Software"), to deal in the Software without
// restriction, including without limitation the rights to use, copy, modify, merge, publish,
// distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the
// Software is furnished to do so, subject to the following conditions:
//
// The above copyright notice and this permission notice shall be included in all copies or
// substantial portions of the Software.
//
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING
// BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
// NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM,
// DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
// OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
//
// Source: the overview's metrics bar, src/app/(main)/websites/[websiteId]/WebsiteMetricsBar.tsx,
// with src/components/metrics/MetricsBar.tsx (+ MetricsBar.module.css),
// src/components/metrics/MetricCard.tsx, src/components/metrics/ChangeLabel.tsx,
// src/components/common/LoadingPanel.tsx, the formatters in src/lib/format.ts and the English
// labels (src/components/messages.ts, public/intl/messages/en-US.json). zen's Grid, Column, Row,
// Text, Icon and Loading (@umami/react-zen 0.255.0, MIT) are plain elements with zen's classes.
// Made standalone: the numbers come in as props (Umami queries its stats API), no i18n, no
// react-zen, values shown as given (Umami springs them up from zero unless motion is reduced),
// zen's design tokens as --umami-* variables, Inter (Umami's font) from Fontsource.
// Fixed, otherwise Umami's own code:
// - metrics-grouped: the bar is a description list, each card a <dt> label and <dd> value, so the
//   number is read with its name. In Umami the cards are plain divs.
// - change-direction-named: each change says "up", "down" or "no change" to a screen reader. In
//   Umami the direction is only the arrow's rotation and the pill's colour.
// - change-detail-reachable: the raw difference (Umami's hover title) is in the text a screen
//   reader reads. In Umami it is a title on a div that never takes focus.
// - color-contrast: the change pills' text is green-700 / red-700 on their tints (5:1 and more),
//   green-400 / red-400 in dark, not green-500 / red-500 (2.3:1 to 3.8:1).
//
// Usage:
//
//   import { MetricsBar, websiteMetrics } from "@/components/umami-metrics-bar";
//   <MetricsBar metrics={websiteMetrics(stats)} />   // stats: Umami's /api/websites/:id/stats
//   <MetricsBar isLoading />                         // while the stats load
//
// Or pass your own metrics: { label, value, change, format, reverseColors }.
import "@fontsource-variable/inter";

export type UmamiTheme = "umami" | "host";

export interface Metric {
  label: string;
  value: number;
  /** value minus the previous period's value. */
  change?: number;
  /** How the value (and the change) is written. Default: Umami's formatLongNumber. */
  format?: (n: number) => string;
  /** A rise is bad (bounce rate): up is red, down is green. */
  reverseColors?: boolean;
}

/** Umami's stats response (`GET /api/websites/:id/stats`). */
export interface WebsiteStats {
  pageviews: number;
  visitors: number;
  visits: number;
  bounces: number;
  totaltime: number;
  comparison: Omit<WebsiteStats, "comparison">;
}

const LABELS = {
  visitors: "Visitors",
  visits: "Visits",
  views: "Views",
  bounceRate: "Bounce rate",
  visitDuration: "Visit duration",
  metrics: "Metrics",
  loading: "Loading",
  up: "up",
  down: "down",
  same: "no change",
  previous: "from the previous period",
};

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

/** Umami's formatNumber and formatLongNumber: 58, 1.20k, 34.5k, 120k, 1.2m. */
export function formatLongNumber(value: number): string {
  const n = Number(value);
  if (n >= 999950000) return `${(n / 1000000000).toFixed(1)}b`;
  if (n >= 999500) return `${(n / 1000000).toFixed(1)}m`;
  if (n >= 99950) return `${(n / 1000).toFixed(0)}k`;
  if (n >= 9995) return `${(n / 1000).toFixed(1)}k`;
  if (n >= 999.5) return `${(n / 1000).toFixed(2)}k`;
  return n.toFixed(0);
}

/** Umami's bounce-rate format: 47%. */
export const formatPercent = (n: number) => `${Math.round(+n)}%`;

/** Umami's visit-duration format (formatShortTime, minutes and seconds): 1m 12s, 48s. */
export function formatDuration(n: number): string {
  const v = Math.abs(~~n);
  const m = ~~(v / 60);
  const s = v - m * 60;
  const t = `${m > 0 ? `${m}m ` : ""}${s > 0 ? `${s}s` : ""}`.trim() || "0s";
  return `${+n < 0 ? "-" : ""}${t}`;
}

/** The overview's five metrics from Umami's stats, as WebsiteMetricsBar builds them. */
export function websiteMetrics(stats: WebsiteStats): Metric[] {
  const { pageviews, visitors, visits, bounces, totaltime, comparison: c } = stats;
  const rate = (Math.min(visits, bounces) / visits) * 100;
  const prevRate = (Math.min(c.visits, c.bounces) / c.visits) * 100;
  const time = totaltime / visits;
  const prevTime = c.totaltime / c.visits;
  return [
    { label: LABELS.visitors, value: visitors, change: visitors - c.visitors },
    { label: LABELS.visits, value: visits, change: visits - c.visits },
    { label: LABELS.views, value: pageviews, change: pageviews - c.pageviews },
    {
      label: LABELS.bounceRate,
      value: rate,
      change: rate - prevRate,
      format: formatPercent,
      reverseColors: true,
    },
    {
      label: LABELS.visitDuration,
      value: time,
      change: time - prevTime,
      format: formatDuration,
    },
  ];
}

/** The --umami-* tokens. "umami": Umami's own colours (light, and dark under `.dark`). */
const umamiTheme = (theme: UmamiTheme) =>
  theme === "host"
    ? cx(
        "[--umami-surface:var(--card)] [--umami-fg:var(--card-foreground)]",
        "[--umami-edge:var(--border)] [--umami-fg-muted:var(--muted-foreground)]",
        "[--umami-raised:var(--muted)] [--umami-font:inherit]",
        "[--umami-good:var(--foreground)] [--umami-good-bg:var(--muted)]",
        "[--umami-bad:var(--destructive)] [--umami-bad-bg:var(--muted)]",
      )
    : cx(
        "[--umami-surface:#ffffff] [--umami-fg:#171717] [--umami-edge:#d4d4d4]",
        "[--umami-fg-muted:#737373] [--umami-raised:#fafafa]",
        "[--umami-good:#008236] [--umami-good-bg:#f0fdf4]",
        "[--umami-bad:#c10007] [--umami-bad-bg:#fef2f2]",
        "dark:[--umami-surface:#171717] dark:[--umami-fg:#f5f5f5] dark:[--umami-edge:#404040]",
        "dark:[--umami-fg-muted:#a1a1a1] dark:[--umami-raised:#262626]",
        "dark:[--umami-good:#05df72] dark:[--umami-good-bg:rgb(0_201_80/0.2)]",
        "dark:[--umami-bad:#ff6467] dark:[--umami-bad-bg:rgb(251_44_54/0.2)]",
        "[--umami-font:'Inter_Variable',Inter,ui-sans-serif,system-ui,sans-serif]",
      );

const Arrow = ({ up }: { up: boolean }) => (
  <span
    aria-hidden="true"
    className="inline-flex shrink-0 items-center justify-center"
    style={{ transform: `rotate(${up ? -90 : 90}deg)` }}
  >
    <svg
      aria-hidden="true"
      className="size-4"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      viewBox="0 0 24 24"
    >
      <path d="M5 12h14" />
      <path d="m12 5 7 7-7 7" />
    </svg>
  </span>
);

/** Umami's ChangeLabel: a tinted pill, green when good, red when bad, grey when flat. */
function Change({ metric }: { metric: Metric }) {
  const { value, change = 0, reverseColors } = metric;
  const format = metric.format ?? formatLongNumber;
  const diff = value - change;
  const pct = Number(diff !== 0 ? (change / diff) * 100 : value !== 0 ? 100 : 0) || 0;
  const neutral = change === 0 || Number.isNaN(change);
  const positive = change >= 0;
  const good = reverseColors ? !positive : positive;
  const shown = `${Math.abs(~~pct)}%`;
  const raw = format(change);
  const said = neutral
    ? `${LABELS.same}`
    : `${positive ? LABELS.up : LABELS.down} ${shown} (${raw}) ${LABELS.previous}`;
  return (
    <span
      data-kesai-change=""
      title={raw}
      className={cx(
        "flex items-center gap-2 self-start px-2 py-1",
        neutral
          ? "bg-(--umami-raised) text-(--umami-fg-muted)"
          : good
            ? "bg-(--umami-good-bg) text-(--umami-good)"
            : "bg-(--umami-bad-bg) text-(--umami-bad)",
      )}
    >
      {!neutral && <Arrow up={positive} />}
      <span aria-hidden="true" className="text-sm">
        {shown}
      </span>
      <span className="sr-only">{said}</span>
    </span>
  );
}

/** zen's Loading, dots: three blinking dots in the middle of the bar's slot. */
function Loading() {
  return (
    <div className="relative flex w-full flex-col">
      <span className="sr-only">{LABELS.loading}</span>
      <style>{`@keyframes umami-dots-blink{0%,100%{opacity:.2}50%{opacity:1}}`}</style>
      <div className="absolute inset-0 flex items-center justify-center gap-1.5" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="size-2 rounded-full bg-(--umami-fg)"
            style={{
              animation: "umami-dots-blink 1.2s ease-in-out infinite",
              animationDelay: `${i * 0.2}s`,
            }}
          />
        ))}
      </div>
    </div>
  );
}

export interface MetricsBarProps {
  metrics?: Metric[];
  /** While the numbers load: three dots in the bar's place, as Umami's LoadingPanel shows. */
  isLoading?: boolean;
  /** Show each metric's change on the previous period (Umami hides it for "All time"). */
  showChange?: boolean;
  /** The list's accessible name. */
  label?: string;
  /** "umami": Umami's own colours. "host": your shadcn tokens. */
  theme?: UmamiTheme;
  className?: string;
}

export function MetricsBar({
  metrics = [],
  isLoading,
  showChange = true,
  label = LABELS.metrics,
  theme = "umami",
  className,
}: MetricsBarProps) {
  const base = cx(
    umamiTheme(theme),
    "font-(family-name:--umami-font) text-sm/[1.5] text-(--umami-fg) antialiased",
  );
  if (isLoading) {
    return (
      <div
        data-kesai-part="metrics-bar"
        role="status"
        aria-busy="true"
        className={cx(base, "flex min-h-[138px] w-full", className)}
      >
        <Loading />
      </div>
    );
  }
  return (
    <div
      data-kesai-part="metrics-bar"
      className={cx(
        base,
        "overflow-hidden rounded-md border border-(--umami-edge) bg-(--umami-surface)",
        className,
      )}
    >
      <dl
        aria-label={label}
        className="m-0 mr-[-1px] mb-[-1px] grid grid-cols-[repeat(auto-fit,minmax(160px,1fr))]"
      >
        {metrics.map((m) => (
          <div
            key={m.label}
            data-kesai-item=""
            className="flex flex-col justify-center gap-2 border-r border-b border-(--umami-edge) px-6 py-4"
          >
            <dt className="flex items-center justify-between">
              <span className="text-sm font-bold whitespace-nowrap">{m.label}</span>
            </dt>
            <dd className="m-0 flex flex-col gap-2">
              <span className="text-4xl/[40px] font-bold whitespace-nowrap" title={String(m.value)}>
                {(m.format ?? formatLongNumber)(m.value)}
              </span>
              {showChange && <Change metric={m} />}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
