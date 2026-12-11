// Small HTML charts for `/admin`. Two series at most (calls, errors), so identity is carried by
// the legend plus position; errors use the reserved danger colour, never a categorical hue.
import { cn } from "@cc/ui";
import { useState } from "react";
import type { LatencyBucket, SeriesPoint } from "../../lib/ops.ts";

export const fmt = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
export const fmtInt = new Intl.NumberFormat("en");

export function ms(value: number | null): string {
  if (value === null) return "—";
  return value >= 1000 ? `${(value / 1000).toFixed(value >= 10_000 ? 0 : 1)}s` : `${value}ms`;
}

function niceMax(value: number): number {
  if (value <= 4) return 4;
  const pow = 10 ** Math.floor(Math.log10(value));
  const step = [1, 2, 2.5, 5, 10].find((s) => s * pow >= value) ?? 10;
  return step * pow;
}

function bucketLabel(t: number, hourly: boolean): string {
  const d = new Date(t);
  return hourly
    ? d.toLocaleTimeString("en", { hour: "numeric", timeZone: "UTC" })
    : d.toLocaleDateString("en", { month: "short", day: "numeric", timeZone: "UTC" });
}

export function Legend({ items }: { items: { label: string; swatch: string }[] }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-meta text-fg-muted">
      {items.map((item) => (
        <li key={item.label} className="inline-flex items-center gap-2">
          <span className={cn("size-2.5 rounded-[3px]", item.swatch)} aria-hidden />
          {item.label}
        </li>
      ))}
    </ul>
  );
}

/** Tool calls per bucket, errors stacked on top. Hover or focus a column for its numbers. */
export function CallsChart({ points, hourly }: { points: SeriesPoint[]; hourly: boolean }) {
  const [active, setActive] = useState<number | null>(null);
  const top = niceMax(Math.max(0, ...points.map((p) => p.calls)));
  const hovered = active === null ? null : points[active];
  const ticks = [top, top / 2, 0];
  const labelEvery = Math.max(1, Math.ceil(points.length / 4));

  return (
    <div>
      <div className="relative grid grid-cols-[2.75rem_1fr] gap-2">
        <div className="relative h-64 text-right font-mono text-meta text-fg-muted tabular-nums">
          {ticks.map((tick, i) => (
            <span
              key={tick}
              className="absolute right-0 -translate-y-1/2"
              style={{ top: `${(i / (ticks.length - 1)) * 100}%` }}
            >
              {fmt.format(tick)}
            </span>
          ))}
        </div>
        <div className="relative h-64">
          {ticks.map((tick, i) => (
            <div
              key={tick}
              className="absolute inset-x-0 border-t border-line"
              style={{ top: `${(i / (ticks.length - 1)) * 100}%` }}
              aria-hidden
            />
          ))}
          <div
            className="absolute inset-0 flex items-end gap-[2px]"
            aria-hidden
            onMouseLeave={() => setActive(null)}
          >
            {points.map((p, i) => {
              const ok = p.calls - p.errors;
              return (
                // biome-ignore lint/a11y/noStaticElementInteractions: pointer-only hover readout; the same numbers are in "Show as table".
                <div
                  key={p.t}
                  className="relative flex h-full min-w-0 flex-1 flex-col justify-end"
                  onMouseEnter={() => setActive(i)}
                >
                  <span
                    className={cn(
                      "absolute inset-x-0 inset-y-0 rounded-[4px] transition-colors",
                      active === i && "bg-surface-2",
                    )}
                    aria-hidden
                  />
                  {p.errors > 0 ? (
                    <span
                      className="relative mb-[2px] rounded-t-[2px] bg-danger"
                      style={{ height: `${(p.errors / top) * 100}%`, minHeight: 2 }}
                    />
                  ) : null}
                  <span
                    className={cn("relative bg-accent", p.errors > 0 ? "" : "rounded-t-[2px]")}
                    style={{ height: `${(ok / top) * 100}%`, minHeight: ok > 0 ? 2 : 0 }}
                  />
                </div>
              );
            })}
          </div>
          {hovered ? (
            <div
              className="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 -translate-y-full rounded-item bg-surface-3 px-3 py-2 text-meta whitespace-nowrap shadow-pop"
              style={{
                left: `${((active ?? 0) + 0.5) * (100 / points.length)}%`,
              }}
            >
              <p className="font-medium text-fg">{bucketLabel(hovered.t, hourly)}</p>
              <p className="text-fg-muted tabular-nums">
                {fmtInt.format(hovered.calls)} calls, {fmtInt.format(hovered.errors)} errors
              </p>
            </div>
          ) : null}
        </div>
      </div>
      <div className="relative mt-2 ml-[3.25rem] h-5 font-mono text-meta text-fg-muted">
        {points.map((p, i) => {
          if (i % labelEvery !== 0) return null;
          const left = i === 0 ? 0 : ((i + 0.5) / points.length) * 100;
          const edge = i === 0 ? "" : left > 85 ? "-translate-x-full" : "-translate-x-1/2";
          return (
            <span
              key={p.t}
              className={cn("absolute top-0 whitespace-nowrap", edge)}
              style={{ left: `${left}%` }}
            >
              {bucketLabel(p.t, hourly)}
            </span>
          );
        })}
      </div>
      <details className="mt-4 text-meta">
        <summary className="cursor-pointer text-fg-muted hover:text-fg">Show as table</summary>
        <table className="mt-3 w-full max-w-md font-mono tabular-nums">
          <thead>
            <tr className="border-b border-line text-left text-fg-muted">
              <th className="py-2 font-medium">Bucket (UTC)</th>
              <th className="py-2 text-right font-medium">Calls</th>
              <th className="py-2 text-right font-medium">Errors</th>
            </tr>
          </thead>
          <tbody>
            {points.map((p) => (
              <tr key={p.t} className="border-b border-line last:border-0">
                <td className="py-2 text-fg">{bucketLabel(p.t, hourly)}</td>
                <td className="py-2 text-right text-fg-muted">{p.calls}</td>
                <td className="py-2 text-right text-fg-muted">{p.errors}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}

/** A share of `max` on a visible track, so a tiny value still reads as a bar, not a dot. */
export function ShareBar({
  value,
  errors = 0,
  max,
}: {
  value: number;
  errors?: number;
  max: number;
}) {
  const err = Math.min(errors, value);
  return (
    <span className="flex h-2.5 overflow-hidden rounded-full bg-surface-2" aria-hidden>
      <span className="bg-accent" style={{ width: `${((value - err) / max) * 100}%` }} />
      {err > 0 ? (
        <span
          className="ml-[2px] bg-danger"
          style={{ width: `${(err / max) * 100}%`, minWidth: 2 }}
        />
      ) : null}
    </span>
  );
}

export interface BarRow {
  key: string;
  label: string;
  value: number;
  /** Shown to the right of the bar (defaults to the value). */
  detail?: string;
  /** Errors inside `value`, drawn as a danger segment at the end of the bar. */
  errors?: number;
}

/** Ranked horizontal bars, labels left, numbers right. One series, so no legend box. */
export function BarList({ rows, empty }: { rows: BarRow[]; empty: string }) {
  if (rows.length === 0) return <p className="py-6 text-meta text-fg-muted">{empty}</p>;
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="space-y-3">
      {rows.map((row) => {
        const err = row.errors ? Math.min(row.errors, row.value) : 0;
        return (
          <li
            key={row.key}
            className="grid grid-cols-[minmax(0,9rem)_1fr_auto] items-center gap-3"
            title={`${row.label}: ${fmtInt.format(row.value)}${err ? ` (${err} errors)` : ""}`}
          >
            <span className="truncate text-meta text-fg">{row.label}</span>
            <ShareBar value={row.value} errors={err} max={max} />
            <span className="font-mono text-meta text-fg-muted tabular-nums">
              {row.detail ?? fmtInt.format(row.value)}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** Latency distribution as columns; p50 and p95 are named in the header, not drawn as lines. */
export function Histogram({ buckets }: { buckets: LatencyBucket[] }) {
  const total = buckets.reduce((sum, b) => sum + b.count, 0);
  const max = Math.max(1, ...buckets.map((b) => b.count));
  return (
    <div>
      <div className="flex h-40 items-end gap-[2px]" role="img" aria-label="Latency distribution">
        {buckets.map((b) => (
          <div
            key={b.label}
            className="flex h-full flex-1 flex-col justify-end"
            title={`${b.label}: ${fmtInt.format(b.count)} calls (${total ? Math.round((b.count / total) * 100) : 0}%)`}
          >
            <span className="mb-1 text-center font-mono text-meta text-fg-muted tabular-nums">
              {total ? `${Math.round((b.count / total) * 100)}%` : ""}
            </span>
            <span
              className="rounded-t-[4px] bg-accent"
              style={{ height: `${(b.count / max) * 80}%`, minHeight: b.count ? 2 : 0 }}
            />
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-[2px] border-t border-line pt-2">
        {buckets.map((b) => (
          <span key={b.label} className="flex-1 text-center font-mono text-meta text-fg-muted">
            {b.label}
          </span>
        ))}
      </div>
    </div>
  );
}
