"use client";

// SPDX-License-Identifier: MIT
// From Umami v3.5.1 (MIT); made standalone by Kesai Teardowns
//
// Copyright (c) 2022 Umami Software, Inc. <hello@umami.is>
// colord, whose colour maths is re-implemented here: Copyright (c) 2020 Vlad Shilov (MIT, the
// terms below).
//
// The message-square-text icon is Lucide's (ISC). Copyright (c) for portions of Lucide are held
// by Cole Bemis 2013-2023 as part of Feather (MIT). All other copyright (c) for Lucide are held
// by Lucide Contributors 2025.
//
// Permission to use, copy, modify, and/or distribute this software for any purpose with or without
// fee is hereby granted, provided that the above copyright notice and this permission notice
// appear in all copies.
//
// THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH REGARD TO THIS
// SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE
// AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
// WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT,
// NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE
// OF THIS SOFTWARE.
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
// Source: the overview's pageviews chart. The panel (src/components/common/Panel.tsx, as
// WebsitePage.tsx uses it) holds PageviewsChart (src/components/metrics/PageviewsChart.tsx), drawn
// by BarChart and Chart (src/components/charts/), with Legend (src/components/metrics/Legend.tsx),
// ChartTooltip, Umami's chart colours (src/lib/colors.ts, THEME_COLORS in src/lib/constants.ts),
// date helpers (generateTimeSeries, parseBackendDate, DATE_FORMATS, DATE_FUNCTIONS in
// src/lib/date.ts), labels (src/lib/charts.ts, formatLongNumber in src/lib/format.ts) and English
// text (src/components/messages.ts, public/intl/messages/en-US.json). zen's FloatingTooltip and
// StatusLight (@umami/react-zen 0.255.0, MIT) are plain elements with zen's classes. Chart.js and
// its date-fns adapter draw the bars, as in Umami. Made standalone: the series come in as props
// (Umami fetches /api/websites/:id/pageviews), Notes calls onNotes (Umami opens AnnotationsModal),
// no annotations markers or compare lines, no react-zen, no i18n, zen's design tokens as --umami-*
// variables, Inter from Fontsource.
// Fixed, otherwise Umami's own code:
// - chart-named: the canvas is one image named "Visitors and views by hour". In Umami it has no
//   role and no name, so a screen reader skips it.
// - chart-data-reachable: every bucket's visitors and views are also a visually hidden table. In
//   Umami they are only on the canvas and in a tooltip that follows the mouse.
// - legend-toggle-reachable: the legend items are buttons. In Umami they are divs with a click
//   handler: a click hides a series, the keyboard cannot.
// - legend-toggle-state: each legend button says aria-pressed. In Umami a hidden series only greys
//   its legend text.
//
// Usage:
//
//   import { PageviewsChart } from "@/components/umami-pageviews-chart";
//   <PageviewsChart
//     unit="hour"
//     minDate={new Date(2026, 11, 6, 8)}
//     maxDate={new Date(2026, 11, 7, 8, 59, 59)}
//     data={{
//       pageviews: [{ x: "2026-12-06T10:00:00Z", y: 12 }, …],
//       sessions: [{ x: "2026-12-06T10:00:00Z", y: 5 }, …],
//     }}
//     onBarClick={(date) => …}
//     onNotes={() => …}
//   />
//
// Buckets ending in "Z" are read as wall-clock times, as Umami's API sends them (already in the
// website's time zone), so the chart draws the same in every browser time zone. minDate and
// maxDate are wall-clock too. A bar click and Notes also dispatch a `kesai:run` event.
import "@fontsource-variable/inter";
import ChartJS, { type ActiveElement, type ChartEvent, type TooltipModel } from "chart.js/auto";
import "chartjs-adapter-date-fns";
import {
  addDays,
  addHours,
  addMinutes,
  addMonths,
  addWeeks,
  addYears,
  format,
  isBefore,
  isEqual,
  startOfDay,
  startOfHour,
  startOfMinute,
  startOfMonth,
  startOfWeek,
  startOfYear,
} from "date-fns";
import {
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

export type UmamiTheme = "umami" | "host";
export type ChartUnit = "minute" | "hour" | "day" | "week" | "month" | "year";

/** One bucket as Umami's API sends it: x is the bucket's start, y the count. */
export interface PageviewsPoint {
  x: string;
  y: number;
  d?: string;
}

export interface PageviewsChartProps {
  data: { pageviews: PageviewsPoint[]; sessions: PageviewsPoint[] };
  unit: ChartUnit;
  /** The window's first and last moment (wall-clock); a bucket is drawn for every unit between. */
  minDate: Date;
  maxDate: Date;
  /** Called with the start of the clicked bar's bucket. Touch: the first tap shows the tooltip. */
  onBarClick?: (date: Date) => void;
  /** Shows a Notes button beside the legend (Umami: the annotations dialog). */
  onNotes?: () => void;
  /** The row above the chart, right-aligned (Umami: the unit filter, empty for an hourly range). */
  toolbar?: ReactNode;
  labels?: { visitors?: string; views?: string; notes?: string };
  /** "umami": Umami's own colours. "host": your shadcn tokens. */
  theme?: UmamiTheme;
  className?: string;
}

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

/** Umami's DATE_FUNCTIONS (src/lib/date.ts), the two it uses here. */
const DATE_FUNCTIONS: Record<
  ChartUnit,
  { add: (d: Date, n: number) => Date; start: (d: Date) => Date }
> = {
  minute: { add: addMinutes, start: startOfMinute },
  hour: { add: addHours, start: startOfHour },
  day: { add: addDays, start: startOfDay },
  week: { add: addWeeks, start: startOfWeek },
  month: { add: addMonths, start: startOfMonth },
  year: { add: addYears, start: startOfYear },
};

/** Umami's DATE_FORMATS: a bucket's key. */
const DATE_FORMATS: Record<ChartUnit, string> = {
  minute: "yyyy-MM-dd HH:mm",
  hour: "yyyy-MM-dd HH",
  day: "yyyy-MM-dd",
  week: "yyyy-'W'II",
  month: "yyyy-MM",
  year: "yyyy",
};

/** BarChart's tooltip titles. */
const TITLE_FORMATS: Record<ChartUnit, string> = {
  minute: "p",
  hour: "p - PP",
  day: "PPPP",
  week: "PPPP",
  month: "LLLL yyyy",
  year: "yyyy",
};

/** Umami's parseBackendDate: a "Z" time is the website's wall-clock time, read as local. */
function parseBackendDate(value: string | number | Date): Date {
  if (typeof value === "string" && value.endsWith("Z")) {
    const d = new Date(value);
    return new Date(
      d.getUTCFullYear(),
      d.getUTCMonth(),
      d.getUTCDate(),
      d.getUTCHours(),
      d.getUTCMinutes(),
      d.getUTCSeconds(),
      d.getUTCMilliseconds(),
    );
  }
  return new Date(value);
}

interface SeriesPoint {
  x: string;
  d?: string;
  y: number | null;
}

/** Umami's generateTimeSeries: one point per bucket from minDate to maxDate, gaps as null. */
function generateTimeSeries(
  data: PageviewsPoint[],
  minDate: Date,
  maxDate: Date,
  unit: ChartUnit,
): SeriesPoint[] {
  const { add, start } = DATE_FUNCTIONS[unit];
  const fmt = DATE_FORMATS[unit];
  let current = start(minDate);
  const end = start(maxDate);
  const timeseries: string[] = [];
  while (isBefore(current, end) || isEqual(current, end)) {
    timeseries.push(format(current, fmt));
    current = add(current, 1);
  }
  const lookup = new Map(
    data.map(({ x, y, d }) => [format(parseBackendDate(x), fmt), { x, y, d }]),
  );
  return timeseries.map((t) => {
    const { x, y, d } = lookup.get(t) ?? {};
    return { x: t, d: d ?? x, y: y ?? null };
  });
}

/** Umami's formatLongNumber. */
export function formatLongNumber(value: number): string {
  const n = Number(value);
  if (n >= 999950000) return `${(n / 1000000000).toFixed(1)}b`;
  if (n >= 999500) return `${(n / 1000000).toFixed(1)}m`;
  if (n >= 99950) return `${(n / 1000).toFixed(0)}k`;
  if (n >= 9995) return `${(n / 1000).toFixed(1)}k`;
  if (n >= 999.5) return `${(n / 1000).toFixed(2)}k`;
  return n.toFixed(0);
}

/** Umami's renderDateLabels: the x axis ticks. */
function dateLabel(unit: ChartUnit, value: number, label: string): string {
  const d = new Date(value);
  switch (unit) {
    case "minute":
    case "hour":
      return format(d, "p");
    case "day":
      return format(d, "PP").replace(/\W*20\d{2}\W*/, "");
    case "month":
      return format(d, "MMM");
    case "year":
      return format(d, "yyyy");
    default:
      return label;
  }
}

/** The --umami-* tokens. "umami": Umami's own colours (light, and dark under `.dark`). */
const tokens = (theme: UmamiTheme) =>
  theme === "host"
    ? cx(
        "[--umami-surface:var(--card)] [--umami-fg:var(--foreground)] [--umami-edge:var(--border)]",
        "[--umami-fg-disabled:var(--muted-foreground)] [--umami-interactive:var(--accent)]",
        "[--umami-focus-ring:var(--ring)] [--umami-chart-primary:var(--primary)]",
        "[--umami-chart-text:var(--muted-foreground)] [--umami-chart-line:var(--border)]",
        "[--umami-font:inherit]",
      )
    : cx(
        "[--umami-surface:#ffffff] [--umami-fg:#171717] [--umami-edge:#d4d4d4]",
        "[--umami-fg-disabled:#a1a1a1] [--umami-interactive:#f5f5f5] [--umami-focus-ring:#a1a1a1]",
        "[--umami-chart-primary:#2680eb] [--umami-chart-text:#838383] [--umami-chart-line:#d9d9d9]",
        "dark:[--umami-surface:#171717] dark:[--umami-fg:#f5f5f5] dark:[--umami-edge:#404040]",
        "dark:[--umami-fg-disabled:#737373] dark:[--umami-interactive:#262626]",
        "dark:[--umami-focus-ring:#737373] dark:[--umami-chart-text:#7b7b7b]",
        "dark:[--umami-chart-line:#3a3a3a]",
        "[--umami-font:'Inter_Variable',Inter,ui-sans-serif,system-ui,sans-serif]",
      );

interface Palette {
  primary: [number, number, number];
  text: string;
  line: string;
  font: string;
}

/** A CSS colour of any syntax (oklch, lab, var()) as rgb, through a 1px canvas. */
function toRgb(css: string): [number, number, number] {
  const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (!ctx) return [38, 128, 235];
  ctx.fillStyle = "#000";
  ctx.fillStyle = css;
  ctx.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0] = ctx.getImageData(0, 0, 1, 1).data;
  return [r, g, b];
}

/** The canvas can't read CSS variables: resolve the chart tokens on the panel. */
function readPalette(el: HTMLElement): Palette {
  const s = getComputedStyle(el);
  const v = (name: string) => s.getPropertyValue(name).trim();
  const rgb = (name: string) => `rgb(${toRgb(v(name)).join(", ")})`;
  return {
    primary: toRgb(v("--umami-chart-primary")),
    text: rgb("--umami-chart-text"),
    line: rgb("--umami-chart-line"),
    font: s.fontFamily,
  };
}

const rgba = ([r, g, b]: [number, number, number], a: number) => `rgba(${r}, ${g}, ${b}, ${a})`;

interface Tip {
  title: string;
  color?: string;
  value: string;
}

/** zen's StatusLight: an 8px dot in a 12px box, then the text. */
function StatusLight({ color, children }: { color?: string; children: ReactNode }) {
  return (
    <span className="flex flex-row items-center gap-2 text-sm">
      <span
        aria-hidden="true"
        className="relative flex size-3 flex-row items-center justify-center"
      >
        <span className="size-2 rounded-full bg-neutral-400" style={{ backgroundColor: color }} />
      </span>
      {children}
    </span>
  );
}

const EDGE_PADDING = 8;
const POINTER_OFFSET = 10;

/** zen's FloatingTooltip with ChartTooltip inside: follows the pointer, kept on screen. */
function ChartTooltip({ tip, start }: { tip: Tip; start: { x: number; y: number } }) {
  const ref = useRef<HTMLDivElement>(null);
  const pointer = useRef(start);
  const [pos, setPos] = useState({ x: -1000, y: -1000 });
  const place = useCallback(() => {
    const rect = ref.current?.getBoundingClientRect();
    const half = (rect?.width ?? 0) / 2;
    const height = rect?.height ?? 0;
    const minX = half + EDGE_PADDING;
    const maxX = Math.max(minX, window.innerWidth - half - EDGE_PADDING);
    const minY = height + POINTER_OFFSET + EDGE_PADDING;
    const maxY = Math.max(minY, window.innerHeight - EDGE_PADDING);
    const { x, y } = pointer.current;
    setPos({ x: Math.min(Math.max(x, minX), maxX), y: Math.min(Math.max(y, minY), maxY) });
  }, []);
  useLayoutEffect(place, []);
  useEffect(() => {
    let frame = 0;
    const onMove = (e: MouseEvent) => {
      pointer.current = { x: e.clientX, y: e.clientY };
      if (!frame) {
        frame = requestAnimationFrame(() => {
          frame = 0;
          place();
        });
      }
    };
    document.addEventListener("mousemove", onMove, { passive: true });
    return () => {
      document.removeEventListener("mousemove", onMove);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [place]);
  return (
    <div
      ref={ref}
      role="tooltip"
      className="pointer-events-none fixed z-50 w-fit max-w-xs -translate-x-1/2 -translate-y-[calc(100%+10px)] text-sm"
      style={{ left: pos.x, top: pos.y }}
    >
      <div className="flex flex-col gap-[10.5px] rounded-[5.25px] bg-black/80 p-[14px] text-white">
        <span className="text-[12.25px]/[17.5px]">{tip.title}</span>
        <div className="flex flex-row items-center">
          <StatusLight color={tip.color}>
            <span className="text-[12.25px]/[17.5px]">{tip.value}</span>
          </StatusLight>
        </div>
      </div>
    </div>
  );
}

/** Touch has no hover: Umami shows the tooltip on the first tap and drills in on the second. */
function isTouch(event?: { pointerType?: string }) {
  if (event?.pointerType) return event.pointerType === "touch";
  return typeof window !== "undefined" && !!window.matchMedia?.("(hover: none)").matches;
}

const run = (value: string) =>
  document.dispatchEvent(new CustomEvent("kesai:run", { detail: { value } }));

export function PageviewsChart({
  data,
  unit,
  minDate,
  maxDate,
  onBarClick,
  onNotes,
  toolbar,
  labels,
  theme = "umami",
  className,
}: PageviewsChartProps) {
  const visitorsLabel = labels?.visitors ?? "Visitors";
  const viewsLabel = labels?.views ?? "Views";
  const notesLabel = labels?.notes ?? "Notes";
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const chart = useRef<ChartJS<"bar", SeriesPoint[]> | null>(null);
  const pointer = useRef({ x: -1000, y: -1000 });
  const tapped = useRef<number | null>(null);
  const onBarClickRef = useRef(onBarClick);
  onBarClickRef.current = onBarClick;
  const [palette, setPalette] = useState<Palette | null>(null);
  const [hidden, setHidden] = useState<boolean[]>([false, false]);
  const [tip, setTip] = useState<Tip | null>(null);

  const series = useMemo(
    () => ({
      visitors: generateTimeSeries(data.sessions, minDate, maxDate, unit),
      views: generateTimeSeries(data.pageviews, minDate, maxDate, unit),
    }),
    [data, minDate, maxDate, unit],
  );

  // Where the pointer is, so a new tooltip starts under it (zen's waits for the next move).
  useEffect(() => {
    const el = root.current;
    const onMove = (e: MouseEvent) => {
      pointer.current = { x: e.clientX, y: e.clientY };
    };
    el?.addEventListener("mousemove", onMove, { passive: true });
    return () => el?.removeEventListener("mousemove", onMove);
  }, []);

  // Resolve the chart colours now, and again whenever the theme flips (.dark, or the system's).
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const read = () => setPalette(readPalette(el));
    read();
    const observer = new MutationObserver(read);
    for (const n of [document.documentElement, document.body]) {
      observer.observe(n, { attributes: true, attributeFilter: ["class", "style", "data-theme"] });
    }
    const media = window.matchMedia?.("(prefers-color-scheme: dark)");
    media?.addEventListener("change", read);
    // The ticks are drawn in Inter: draw again once it has loaded.
    document.fonts?.load("12px 'Inter Variable'").then(read, () => {});
    return () => {
      observer.disconnect();
      media?.removeEventListener("change", read);
    };
  }, []);

  const handleTooltip = useCallback(
    ({ tooltip }: { tooltip: TooltipModel<"bar"> }) => {
      const point = tooltip.dataPoints?.[0];
      const raw = point?.raw as SeriesPoint | undefined;
      const next: Tip | null =
        tooltip.opacity && point && raw
          ? {
              title: format(parseBackendDate(raw.d || raw.x), TITLE_FORMATS[unit]),
              color: String(
                tooltip.labelColors?.[0]?.borderColor || tooltip.labelColors?.[0]?.backgroundColor,
              ),
              value: `${formatLongNumber(raw.y ?? 0)} ${point.dataset.label}`,
            }
          : null;
      setTip((prev) =>
        prev?.title === next?.title && prev?.color === next?.color && prev?.value === next?.value
          ? prev
          : next,
      );
    },
    [unit],
  );

  // Umami's datasets and options (PageviewsChart, BarChart, Chart), with the resolved colours.
  const config = useMemo(() => {
    if (!palette) return null;
    const { primary, text, line, font } = palette;
    const min = format(minDate, DATE_FORMATS[unit]);
    const max = format(maxDate, DATE_FORMATS[unit]);
    return {
      datasets: [
        {
          type: "bar" as const,
          label: visitorsLabel,
          data: series.visitors,
          borderWidth: 1,
          barPercentage: 0.9,
          categoryPercentage: 0.9,
          hoverBackgroundColor: rgba(primary, 0.9),
          backgroundColor: rgba(primary, 0.6),
          borderColor: rgba(primary, 0.9),
          hoverBorderColor: rgba(primary, 1),
          order: 3,
        },
        {
          type: "bar" as const,
          label: viewsLabel,
          data: series.views,
          barPercentage: 0.9,
          categoryPercentage: 0.9,
          borderWidth: 1,
          hoverBackgroundColor: rgba(primary, 0.7),
          backgroundColor: rgba(primary, 0.4),
          borderColor: rgba(primary, 0.7),
          hoverBorderColor: rgba(primary, 1),
          order: 4,
        },
      ],
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 300, resize: { duration: 0 }, active: { duration: 0 } },
        plugins: {
          legend: { display: false },
          tooltip: { enabled: false, intersect: true, external: handleTooltip },
        },
        onClick: (event: ChartEvent, elements: ActiveElement[]) => {
          const native = event.native as (MouseEvent & { pointerType?: string }) | null;
          if (!onBarClickRef.current) return;
          if (!elements.length) {
            tapped.current = null;
            return;
          }
          const { add, start } = DATE_FUNCTIONS[unit];
          const date = add(start(minDate), elements[0]?.index ?? 0);
          if (isTouch(native ?? undefined) && tapped.current !== date.getTime()) {
            tapped.current = date.getTime();
            return;
          }
          tapped.current = null;
          run(`bar ${date.toISOString()}`);
          onBarClickRef.current(date);
        },
        onHover: (event: ChartEvent, elements: ActiveElement[]) => {
          const target = (event.native?.target ?? null) as HTMLElement | null;
          if (target && onBarClickRef.current) {
            target.style.cursor = elements.length ? "pointer" : "default";
          }
        },
        scales: {
          x: {
            type: "timeseries" as const,
            stacked: true,
            min,
            max,
            offset: true,
            time: { unit },
            grid: { display: false },
            border: { color: line },
            ticks: {
              color: text,
              font: { family: font },
              autoSkip: false,
              maxRotation: 0,
              callback: (label: string | number, index: number, values: { value: number }[]) =>
                dateLabel(unit, values[index]?.value ?? 0, String(label)),
            },
          },
          y: {
            type: "linear" as const,
            min: 0,
            beginAtZero: true,
            stacked: false,
            grid: { color: line },
            border: { color: line },
            ticks: {
              color: text,
              font: { family: font },
              callback: (label: string | number) =>
                +label > 1000 ? formatLongNumber(+label) : label,
            },
          },
        },
      },
    };
  }, [palette, series, unit, minDate, maxDate, visitorsLabel, viewsLabel, handleTooltip]);

  // Create the chart once the colours are known, then update it in place (as Umami's Chart does).
  useEffect(() => {
    if (!config || !canvas.current) return;
    const current = chart.current;
    if (current) {
      current.data.datasets = config.datasets;
      current.options = config.options as never;
      for (const [i, h] of hidden.entries()) current.setDatasetVisibility(i, !h);
      current.update();
      return;
    }
    chart.current = new ChartJS(canvas.current, {
      type: "bar",
      data: { datasets: config.datasets },
      options: config.options as never,
    });
  }, [config]);

  useEffect(
    () => () => {
      chart.current?.destroy();
      chart.current = null;
    },
    [],
  );

  const toggle = (index: number) => {
    const next = hidden.map((h, i) => (i === index ? !h : h));
    setHidden(next);
    const c = chart.current;
    if (c) {
      c.setDatasetVisibility(index, !next[index]);
      c.update();
    }
  };

  const legend = [
    // Legend.tsx: the dot is the series' fill with 0.2 more alpha.
    { label: visitorsLabel, color: palette ? rgba(palette.primary, 0.8) : undefined },
    { label: viewsLabel, color: palette ? rgba(palette.primary, 0.6) : undefined },
  ];
  const chartName = `${visitorsLabel} and ${viewsLabel.toLowerCase()} by ${unit}`;
  const legendRow = (
    // biome-ignore lint/a11y/useSemanticElements: a group of toggle buttons, not a fieldset
    <div role="group" aria-label="Series" className="flex flex-row flex-wrap justify-center gap-3">
      {legend.map((item, i) => (
        <button
          key={item.label}
          type="button"
          data-kesai-legend=""
          aria-pressed={!hidden[i]}
          onClick={() => toggle(i)}
          className="flex cursor-pointer flex-row rounded border-0 bg-transparent p-0 text-inherit outline-none focus-visible:ring-[3px] focus-visible:ring-(--umami-focus-ring)/50"
        >
          <StatusLight color={item.color}>
            <span
              className={cx(
                "max-w-[300px] truncate text-sm",
                hidden[i] && "text-(--umami-fg-disabled)",
              )}
            >
              {item.label}
            </span>
          </StatusLight>
        </button>
      ))}
    </div>
  );

  return (
    <div
      ref={root}
      data-kesai-part="pageviews-chart"
      className={cx(
        tokens(theme),
        "relative flex min-h-[520px] flex-col gap-3 rounded-md border border-(--umami-edge) bg-(--umami-surface) px-3 py-6 md:px-6",
        "font-(family-name:--umami-font) text-sm/[1.5] text-(--umami-fg) antialiased",
        className,
      )}
    >
      <div className="flex flex-row justify-end">{toolbar}</div>
      <div className="flex flex-col gap-6">
        <div className="h-[400px]">
          <div className="relative size-full overflow-hidden">
            <canvas
              ref={canvas}
              role="img"
              aria-label={chartName}
              aria-describedby={`${id}-table`}
              className="absolute top-0 left-0"
            />
          </div>
        </div>
        {onNotes ? (
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
            <div className="col-start-2">{legendRow}</div>
            <div className="justify-self-end">
              <button
                type="button"
                data-kesai-notes=""
                onClick={() => {
                  run("notes");
                  onNotes();
                }}
                className="relative inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded border border-transparent bg-transparent px-4 py-2 text-sm font-medium text-inherit outline-none transition-all hover:bg-(--umami-interactive) focus-visible:border-(--umami-focus-ring) focus-visible:ring-[3px] focus-visible:ring-(--umami-focus-ring)/50"
              >
                <span className="flex flex-row items-center gap-2">
                  <span className="inline-flex shrink-0 items-center justify-center">
                    {/* lucide message-square-text (ISC) */}
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="size-4"
                      aria-hidden="true"
                    >
                      <path d="M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z" />
                      <path d="M7 11h10" />
                      <path d="M7 15h6" />
                      <path d="M7 7h8" />
                    </svg>
                  </span>
                  <span className="text-sm">{notesLabel}</span>
                </span>
              </button>
            </div>
          </div>
        ) : (
          legendRow
        )}
      </div>
      {/* The wrapper is what hides it: a table ignores the 1px width and would widen the page. */}
      <div className="sr-only">
        <table id={`${id}-table`}>
          <caption>{chartName}</caption>
          <thead>
            <tr>
              <th scope="col">Time</th>
              <th scope="col">{visitorsLabel}</th>
              <th scope="col">{viewsLabel}</th>
            </tr>
          </thead>
          <tbody>
            {series.visitors.map((v, i) => (
              <tr key={v.x}>
                <th scope="row">
                  {format(
                    DATE_FUNCTIONS[unit].add(DATE_FUNCTIONS[unit].start(minDate), i),
                    TITLE_FORMATS[unit],
                  )}
                </th>
                <td>{v.y ?? 0}</td>
                <td>{series.views[i]?.y ?? 0}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {tip && <ChartTooltip tip={tip} start={pointer.current} />}
    </div>
  );
}
