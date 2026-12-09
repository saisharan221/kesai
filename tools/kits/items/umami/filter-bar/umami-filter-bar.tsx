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
// Source: the overview's filter bar, src/components/input/FilterBar.tsx (FilterBar and
// FilterItem), as WebsiteControls renders it under the Filter button
// (src/app/(main)/websites/[websiteId]/WebsiteControls.tsx), with the English labels
// (src/components/messages.ts, public/intl/messages/en-US.json). zen's Row, Text, Icon, Button
// and Tooltip (@umami/react-zen 0.255.0, MIT) are plain elements with zen's classes and a CSS
// tooltip. Made standalone: the filters come in as props (Umami reads them from the URL and
// pushes a new URL on remove), no i18n, no react-zen, Save segment calls onSaveSegment (Umami
// opens its segment dialog), zen's design tokens as --umami-* variables, Inter from Fontsource.
// Fixed, otherwise Umami's own code:
// - filters-listed: the chips are a list (<ul>/<li>), so a screen reader says how many filters
//   apply. In Umami they are divs.
// - filter-remove-reachable, filter-remove-keyboard: each chip's x is a button: Tab reaches it and
//   Enter or Space removes the filter. In Umami it is an icon with a click handler only.
// - filter-remove-named: the x is named "Remove filter: Path is /guides/sync". In Umami it has no
//   name.
// - clear-all-named: Clear all is named "Clear all", not only by its tooltip. In Umami it has no
//   name (axe button-name).
// - color-contrast: the operator ("Is") is #666666 on the chip (5.0:1), not #737373 (4.3:1).
//
// Usage:
//
//   import { FilterBar } from "@/components/umami-filter-bar";
//   <FilterBar
//     filters={[{ name: "path", label: "Path", operator: "Is", value: "/guides/sync" }]}
//     onRemove={(name) => …}  onClearAll={() => …}  onSaveSegment={() => …}
//   />
//
// With no filters it renders nothing, as Umami's does. Remove, Save segment and Clear all also
// dispatch a `kesai:run` event.
import "@fontsource-variable/inter";
import type { ReactNode } from "react";

export type UmamiTheme = "umami" | "host";

export interface AppliedFilter {
  /** The URL parameter it comes from: "path", "country". Passed back to onRemove. */
  name: string;
  /** "Path", "Country". */
  label: string;
  /** "Is", "Is not", "Contains". */
  operator: string;
  /** The value as shown: "/guides/sync", "France". */
  value: string;
}

const LABELS = {
  filters: "Filters",
  remove: "Remove filter",
  saveSegment: "Save segment",
  clearAll: "Clear all",
};

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

/** The --umami-* tokens. "umami": Umami's own colours (light, and dark under `.dark`). */
const umamiTheme = (theme: UmamiTheme) =>
  theme === "host"
    ? cx(
        "[--umami-sunken:var(--muted)] [--umami-chip:var(--secondary)] [--umami-fg:var(--foreground)]",
        "[--umami-edge:var(--border)] [--umami-fg-muted:var(--muted-foreground)]",
        "[--umami-focus-ring:var(--ring)] [--umami-tip:var(--foreground)] [--umami-tip-fg:var(--background)]",
        "[--umami-font:inherit]",
      )
    : cx(
        "[--umami-sunken:#f5f5f5] [--umami-chip:#f5f5f5] [--umami-fg:#171717] [--umami-edge:#d4d4d4]",
        "[--umami-fg-muted:#666666] [--umami-focus-ring:#a1a1a1]",
        "[--umami-tip:#171717] [--umami-tip-fg:#ffffff]",
        "dark:[--umami-sunken:#262626] dark:[--umami-chip:#262626] dark:[--umami-fg:#f5f5f5]",
        "dark:[--umami-edge:#404040] dark:[--umami-fg-muted:#a1a1a1] dark:[--umami-focus-ring:#737373]",
        "dark:[--umami-tip:#f5f5f5] dark:[--umami-tip-fg:#171717]",
        "[--umami-font:'Inter_Variable',Inter,ui-sans-serif,system-ui,sans-serif]",
      );

const run = (value: string) =>
  document.dispatchEvent(new CustomEvent("kesai:run", { detail: { value } }));

const Svg = ({ className, children }: { className: string; children: ReactNode }) => (
  <svg
    aria-hidden="true"
    className={cx("shrink-0", className)}
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth={2}
    viewBox="0 0 24 24"
  >
    {children}
  </svg>
);

const X = ({ className }: { className: string }) => (
  <Svg className={className}>
    <path d="M18 6 6 18" />
    <path d="m6 6 12 12" />
  </Svg>
);

const Bookmark = () => (
  <Svg className="size-4">
    <path d="M17 3a2 2 0 0 1 2 2v15a1 1 0 0 1-1.496.868l-4.512-2.578a2 2 0 0 0-1.984 0l-4.512 2.578A1 1 0 0 1 5 20V5a2 2 0 0 1 2-2z" />
  </Svg>
);

/** zen's quiet icon Button with its Tooltip, shown on hover and keyboard focus. */
function IconButton({
  label,
  hook,
  onPress,
  children,
}: {
  label: string;
  hook: "save" | "clear";
  onPress: () => void;
  children: ReactNode;
}) {
  return (
    <span className="group/tip relative inline-flex">
      <button
        type="button"
        aria-label={label}
        {...{ [`data-kesai-${hook}`]: "" }}
        onClick={onPress}
        className={cx(
          "relative inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-2 rounded border-0 bg-transparent px-4 py-2 text-sm font-medium text-(--umami-fg) outline-none transition-all",
          "focus-visible:ring-[3px] focus-visible:ring-(--umami-focus-ring)/50",
        )}
      >
        {children}
      </button>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-(--umami-tip) px-2 py-1 text-sm text-(--umami-tip-fg) group-hover/tip:block group-has-[:focus-visible]/tip:block"
      >
        {label}
      </span>
    </span>
  );
}

export interface FilterBarProps {
  filters: AppliedFilter[];
  /** A chip's x: drop that filter (Umami clears its URL parameter). */
  onRemove?: (name: string) => void;
  /** Clear all: drop every filter. */
  onClearAll?: () => void;
  /** Save segment: shown only when given (Umami opens its segment dialog). */
  onSaveSegment?: () => void;
  /** The list's accessible name. */
  label?: string;
  /** "umami": Umami's own colours. "host": your shadcn tokens. */
  theme?: UmamiTheme;
  className?: string;
}

export function FilterBar({
  filters,
  onRemove,
  onClearAll,
  onSaveSegment,
  label = LABELS.filters,
  theme = "umami",
  className,
}: FilterBarProps) {
  if (!filters.length) return null;
  return (
    <div
      data-kesai-part="filter-bar"
      className={cx(
        umamiTheme(theme),
        "flex flex-wrap items-center justify-between gap-3 bg-(--umami-sunken) p-2",
        "font-(family-name:--umami-font) text-sm/[1.5] text-(--umami-fg) antialiased",
        className,
      )}
    >
      <ul
        aria-label={label}
        className="m-0 flex w-full list-none flex-wrap items-center gap-2 p-0 md:w-auto"
      >
        {filters.map((f) => {
          const said = `${f.label} ${f.operator} ${f.value}`;
          return (
            <li
              key={f.name}
              data-kesai-item=""
              className="flex items-center justify-between rounded-md border border-(--umami-edge) bg-(--umami-chip) p-2 text-(--umami-fg)"
            >
              <span className="flex items-center gap-4">
                <span className="flex min-w-0 max-w-[min(500px,calc(100vw-10rem))] items-center gap-2 overflow-hidden">
                  <span className="text-sm/5 font-bold">{f.label}</span>
                  <span className="text-sm/5 text-(--umami-fg-muted)">{f.operator}</span>
                  <span className="truncate text-sm/5 font-bold">{f.value}</span>
                </span>
                <button
                  type="button"
                  data-kesai-remove=""
                  aria-label={`${LABELS.remove}: ${said}`}
                  onClick={() => {
                    run(`remove:${f.name}`);
                    onRemove?.(f.name);
                  }}
                  className="inline-flex size-3 shrink-0 cursor-pointer items-center justify-center rounded-sm border-0 bg-transparent p-0 text-inherit outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--umami-focus-ring)"
                >
                  <X className="size-3" />
                </button>
              </span>
            </li>
          );
        })}
      </ul>
      <div className="flex items-center">
        {onSaveSegment && (
          <IconButton
            label={LABELS.saveSegment}
            hook="save"
            onPress={() => {
              run("save-segment");
              onSaveSegment();
            }}
          >
            <Bookmark />
          </IconButton>
        )}
        <IconButton
          label={LABELS.clearAll}
          hook="clear"
          onPress={() => {
            run("clear-all");
            onClearAll?.();
          }}
        >
          <X className="size-4" />
        </IconButton>
      </div>
    </div>
  );
}
