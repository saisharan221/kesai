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
// Source: the Pages panel of src/app/(main)/websites/[websiteId]/WebsitePanels.tsx, with
// src/components/common/Panel.tsx, src/components/metrics/MetricsTable.tsx,
// src/components/metrics/ListTable.tsx, src/components/common/LinkButton.tsx,
// src/components/common/LoadingPanel.tsx, src/components/common/Empty.tsx and the English labels
// (src/components/messages.ts, public/intl/messages/en-US.json). zen's Tabs, Grid, Button and
// Loading (@umami/react-zen 0.255.0, MIT) are Base UI's Tabs and plain elements with zen's
// classes. Made standalone: the rows come in as props (Umami queries its API), no i18n, no
// react-zen, counts shown as given (Umami springs them up from zero), zen's design tokens as
// --umami-* variables, Inter (Umami's font) from Fontsource.
// Fixed, otherwise Umami's own code:
// - rows-are-a-table: the ranked rows are an ARIA table (rows, cells, and column headers Path,
//   Visitors and a visually hidden Share), so a screen reader can say what each number is. In
//   Umami they are plain divs: a link, then a bare count and percentage.
// - row-link-purpose: each row's link is described as filtering the dashboard by that row
//   (aria-describedby). In Umami it is named only by its path.
// - focus-visible: the tab panel, which takes focus, shows a ring. Umami's has outline-none.
// - color-contrast: a hovered row's share is #666666 (5.7:1 on the hover background), not
//   #737373 (4.3:1).
//
// Usage:
//
//   import { PagesTable } from "@/components/umami-pages-table";
//   <PagesTable
//     tabs={[{ id: "path", label: "Path", title: "Path", rows: [{ label: "/", count: 34, percent: 31, href: "?path=eq.%2F" }] }, …]}
//     moreHref={(tab) => `?view=${tab}`}
//   />
//
// Choosing a tab calls onValueChange (fetch its rows there and pass isLoading meanwhile). Row
// links and More are plain links; each also dispatches a `kesai:run` event.
import "@fontsource-variable/inter";
import { Tabs } from "@base-ui/react/tabs";
import { type KeyboardEvent, type ReactNode, useId } from "react";

export type UmamiTheme = "umami" | "host";

export interface PagesRow {
  label: string;
  count: number;
  /** Share of the total, 0 to 100. */
  percent: number;
  /** Where the row's link goes (Umami: the dashboard filtered by this row). No link without it. */
  href?: string;
}

export interface PagesTab {
  id: string;
  /** The tab's label: "Path", "URL", "Entry page", "Exit page". */
  label: string;
  /** The first column's header: "Path", "URL". */
  title: string;
  rows?: PagesRow[];
  isLoading?: boolean;
}

const LABELS = {
  pages: "Pages",
  visitors: "Visitors",
  share: "Share",
  more: "More",
  noData: "No data available",
  loading: "Loading",
  filterHint: "Filters the dashboard by this page",
};

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

/** The --umami-* tokens. "umami": Umami's own colours (light, and dark under `.dark`). */
const umamiTheme = (theme: UmamiTheme) =>
  theme === "host"
    ? cx(
        "[--umami-surface:var(--card)] [--umami-fg:var(--card-foreground)]",
        "[--umami-edge:var(--border)] [--umami-edge-strong:var(--input)]",
        "[--umami-interactive:var(--accent)] [--umami-fg-muted:var(--muted-foreground)]",
        "[--umami-fg-muted-strong:var(--foreground)] [--umami-primary:var(--primary)]",
        "[--umami-focus-ring:var(--ring)] [--umami-font:inherit]",
      )
    : cx(
        "[--umami-surface:#ffffff] [--umami-fg:#171717] [--umami-edge:#d4d4d4]",
        "[--umami-edge-strong:#a1a1a1] [--umami-interactive:#f5f5f5]",
        "[--umami-fg-muted:#737373] [--umami-fg-muted-strong:#666666]",
        "[--umami-primary:#2b7fff] [--umami-focus-ring:#a1a1a1]",
        "dark:[--umami-surface:#171717] dark:[--umami-fg:#f5f5f5] dark:[--umami-edge:#404040]",
        "dark:[--umami-edge-strong:#525252] dark:[--umami-interactive:#262626]",
        "dark:[--umami-fg-muted:#a1a1a1] dark:[--umami-fg-muted-strong:#a1a1a1]",
        "dark:[--umami-focus-ring:#737373]",
        "[--umami-font:'Inter_Variable',Inter,ui-sans-serif,system-ui,sans-serif]",
      );

const ring =
  "focus-visible:ring-[3px] focus-visible:ring-(--umami-focus-ring)/50 focus-visible:outline-none";

const Maximize = () => (
  <svg
    aria-hidden="true"
    className="size-4 shrink-0"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth={2}
    viewBox="0 0 24 24"
  >
    <path d="M8 3H5a2 2 0 0 0-2 2v3" />
    <path d="M21 8V5a2 2 0 0 0-2-2h-3" />
    <path d="M3 16v3a2 2 0 0 0 2 2h3" />
    <path d="M16 21h3a2 2 0 0 0 2-2v-3" />
  </svg>
);

const run = (value: string) =>
  document.dispatchEvent(new CustomEvent("kesai:run", { detail: { value } }));

/** Umami's formatLongNumber: 1.2k, 3.4m. */
const formatCount = (n: number) =>
  n >= 1_000_000
    ? `${(n / 1_000_000).toFixed(1)}m`
    : n >= 100_000
      ? `${(n / 1_000).toFixed(0)}k`
      : n >= 10_000
        ? `${(n / 1_000).toFixed(1)}k`
        : n >= 1_000
          ? `${(n / 1_000).toFixed(2)}k`
          : String(n);

/** zen's Loading, dots: three blinking dots in the middle of the panel. */
function Loading() {
  return (
    <div className="relative flex min-h-[400px] w-full flex-col" role="status">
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

/**
 * ARIA table roles on zen's grid divs: a styled <table> (display grid or flex) drops its table
 * semantics in some browsers, and Umami's layout is a grid.
 */
const ARIA = {
  table: { role: "table" },
  rowgroup: { role: "rowgroup" },
  row: { role: "row" },
  columnheader: { role: "columnheader" },
  cell: { role: "cell" },
} as const;

function ListTable({ tab, metric, hintId }: { tab: PagesTab; metric: string; hintId: string }) {
  const rows = tab.rows ?? [];
  return (
    <div {...ARIA.table} aria-label={tab.title} className="flex flex-col gap-3">
      <div {...ARIA.rowgroup}>
        <div
          {...ARIA.row}
          className="relative grid grid-cols-[1fr_100px] items-center justify-between pl-2"
        >
          <span {...ARIA.columnheader} className="text-sm font-bold">
            {tab.title}
          </span>
          <span {...ARIA.columnheader} className="text-center text-sm font-bold">
            {metric}
          </span>
          <span {...ARIA.columnheader} className="sr-only">
            {LABELS.share}
          </span>
        </div>
      </div>
      <div {...ARIA.rowgroup} className="flex flex-col gap-1">
        {rows.length === 0 && (
          <div
            {...ARIA.row}
            className="flex h-full min-h-[70px] w-full grow items-center justify-center text-(--umami-fg-muted)"
          >
            <span {...ARIA.cell}>{LABELS.noData}</span>
          </div>
        )}
        {rows.map((row, i) => (
          <div
            key={`${row.label}${i}`}
            {...ARIA.row}
            data-kesai-item=""
            className="group grid grid-cols-[1fr_50px_50px] items-center gap-3 rounded-md pl-2 hover:bg-(--umami-interactive)"
          >
            <div {...ARIA.cell} className="flex items-center">
              <span className="max-w-[200px] truncate text-sm md:max-w-[400px]" title={row.label}>
                {row.href ? (
                  <a
                    href={row.href}
                    aria-describedby={hintId}
                    onClick={() => run(`filter:${tab.id}:${row.label}`)}
                    className="text-inherit no-underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-(--umami-focus-ring)"
                  >
                    {row.label}
                  </a>
                ) : (
                  row.label
                )}
              </span>
            </div>
            <div {...ARIA.cell} className="flex h-[30px] items-center justify-end">
              <span className="text-sm font-bold" title={String(row.count)}>
                {formatCount(row.count)}
              </span>
            </div>
            <div
              {...ARIA.cell}
              className="relative flex items-center justify-start border-l border-(--umami-edge-strong) pl-3 text-(--umami-fg-muted) group-hover:text-(--umami-fg-muted-strong)"
            >
              {`${row.percent.toFixed(0)}%`}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export interface PagesTableProps {
  tabs: PagesTab[];
  /** The panel's heading. */
  title?: string;
  /** The count column's header. */
  metric?: string;
  /** The tab shown; leave out to let the panel keep it (it starts on the first). */
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  /** Where More goes for a tab (Umami: the full list, `?view=<tab>`). No More without it or onMore. */
  moreHref?: (tab: string) => string;
  onMore?: (tab: string) => void;
  /** What a row's link does, read after its name. */
  filterHint?: string;
  /** "umami": Umami's own colours. "host": your shadcn tokens. */
  theme?: UmamiTheme;
  className?: string;
  children?: ReactNode;
}

export function PagesTable({
  tabs,
  title = LABELS.pages,
  metric = LABELS.visitors,
  value,
  defaultValue,
  onValueChange,
  moreHref,
  onMore,
  filterHint = LABELS.filterHint,
  theme = "umami",
  className,
}: PagesTableProps) {
  const hintId = useId();
  return (
    <section
      data-kesai-part="pages-table"
      aria-label={title}
      className={cx(
        umamiTheme(theme),
        "relative flex flex-col gap-3 rounded-md border border-(--umami-edge) bg-(--umami-surface) px-3 py-6 md:min-h-[570px] md:px-6",
        "font-(family-name:--umami-font) text-sm/[1.5] text-(--umami-fg) antialiased",
        className,
      )}
    >
      <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
      <span id={hintId} hidden>
        {filterHint}
      </span>
      <Tabs.Root
        value={value}
        defaultValue={defaultValue ?? tabs[0]?.id}
        onValueChange={(next) => onValueChange?.(String(next))}
        className="relative flex w-full flex-col gap-6"
      >
        <Tabs.List className="relative flex items-center gap-6 border-b border-(--umami-edge)">
          {tabs.map((t) => (
            <Tabs.Tab
              key={t.id}
              value={t.id}
              className={cx(
                "relative flex cursor-pointer select-none items-center justify-center gap-2 whitespace-nowrap bg-transparent py-2 text-sm text-(--umami-fg-muted) outline-none transition-colors",
                "hover:text-(--umami-fg) aria-selected:text-(--umami-fg)",
                ring,
              )}
            >
              {t.label}
            </Tabs.Tab>
          ))}
          <Tabs.Indicator className="absolute bottom-0 left-0 h-0.5 w-(--active-tab-width) translate-x-(--active-tab-left) bg-(--umami-primary) transition-[width,translate] duration-200" />
        </Tabs.List>
        {tabs.map((t) => (
          <Tabs.Panel key={t.id} value={t.id} className={cx("flex-1 rounded-sm", ring)}>
            {t.isLoading ? (
              <Loading />
            ) : (
              <div className="grid p-2">
                <ListTable tab={t} metric={metric} hintId={hintId} />
                {(moreHref || onMore) && (
                  <div className="flex items-end justify-center pt-4">
                    <a
                      href={moreHref?.(t.id) ?? "#"}
                      data-kesai-more=""
                      onClick={(e) => {
                        run(`more:${t.id}`);
                        if (onMore) {
                          e.preventDefault();
                          onMore(t.id);
                        }
                      }}
                      onKeyDown={(e: KeyboardEvent<HTMLAnchorElement>) => {
                        // Umami's More is a button that is a link: Space works too.
                        if (e.key === " ") {
                          e.preventDefault();
                          e.currentTarget.click();
                        }
                      }}
                      className={cx(
                        "relative inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded border border-transparent px-4 py-2",
                        "text-sm font-medium text-(--umami-fg) no-underline outline-none transition-all hover:bg-(--umami-interactive)",
                        ring,
                      )}
                    >
                      <span className="flex items-center gap-2">
                        <Maximize />
                        {LABELS.more}
                      </span>
                    </a>
                  </div>
                )}
              </div>
            )}
          </Tabs.Panel>
        ))}
      </Tabs.Root>
    </section>
  );
}
