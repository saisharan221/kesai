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
// Source: the overview's date filter, src/components/input/DateFilter.tsx (as
// WebsiteDateFilter.tsx uses it), with DateDisplay (src/components/common/DateDisplay.tsx) for a
// custom range, the breakpoint from useMobile (src/components/hooks/useMobile.ts) and the English
// labels (src/components/messages.ts, public/intl/messages/en-US.json). zen's Select, ListItem and
// ListSeparator (@umami/react-zen 0.255.0, MIT) are Base UI's Select used directly, with zen's
// classes. Made standalone: Custom range calls onCustomRange (Umami opens DatePickerForm in a
// modal; the umami/date-range kit's DateRangeDialog is that dialog), no i18n, no react-zen, zen's
// design tokens as --umami-* variables, Inter (Umami's font) from Fontsource.
// Fixed, otherwise Umami's own code:
// - trigger-named: the select is named "Date range" as well as its value. In Umami it has no
//   name (axe: button-name): a combobox doesn't take its name from its text.
// - list-named: the open list is named "Date range" too. In Umami it is an unnamed listbox.
//
// Usage:
//
//   import { DateFilter } from "@/components/umami-date-filter";
//   <DateFilter value="24hour" onChange={(value) => …} onCustomRange={() => setPicking(true)} />
//
// Values are Umami's: "0day" (Today), "24hour", "0week", "7day", "0month", "30day", "90day",
// "0year", "6month", "12month", "all", and "range:<start ms>:<end ms>" for a custom range, shown
// as its dates. Choosing a preset also dispatches a `kesai:run` event.
import "@fontsource-variable/inter";
import { Select } from "@base-ui/react/select";
import { differenceInDays, format, isSameDay, isValid } from "date-fns";
import { Fragment, type ReactNode, useEffect, useId, useState } from "react";

export type UmamiTheme = "umami" | "host";

const LABELS = {
  dateRange: "Date range",
  selectDate: "Select date",
  today: "Today",
  last24Hours: "Last 24 hours",
  thisWeek: "This week",
  last7Days: "Last 7 days",
  thisMonth: "This month",
  last30Days: "Last 30 days",
  last90Days: "Last 90 days",
  thisYear: "This year",
  last6Months: "Last 6 months",
  last12Months: "Last 12 months",
  allTime: "All time",
  customRange: "Custom range",
};

interface Option {
  label: string;
  value: string;
  divider?: boolean;
}

/** DateFilter's presets, in Umami's order; a divider rule goes above the ones that have it. */
const presets = (showAllTime: boolean): Option[] =>
  [
    { label: LABELS.today, value: "0day" },
    { label: LABELS.last24Hours, value: "24hour" },
    { label: LABELS.thisWeek, value: "0week", divider: true },
    { label: LABELS.last7Days, value: "7day" },
    { label: LABELS.thisMonth, value: "0month", divider: true },
    { label: LABELS.last30Days, value: "30day" },
    { label: LABELS.last90Days, value: "90day" },
    { label: LABELS.thisYear, value: "0year" },
    { label: LABELS.last6Months, value: "6month", divider: true },
    { label: LABELS.last12Months, value: "12month" },
    ...(showAllTime ? [{ label: LABELS.allTime, value: "all", divider: true }] : []),
    { label: LABELS.customRange, value: "custom", divider: true },
  ] as Option[];

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

/** The --umami-* tokens. "umami": Umami's own colours (light, and dark under `.dark`). */
const umamiTheme = (theme: UmamiTheme) =>
  theme === "host"
    ? cx(
        "[--umami-surface:var(--popover)] [--umami-fg:var(--popover-foreground)]",
        "[--umami-edge:var(--border)] [--umami-edge-muted:var(--border)]",
        "[--umami-edge-strong:var(--ring)] [--umami-interactive:var(--accent)]",
        "[--umami-fg-muted:var(--muted-foreground)] [--umami-focus-ring:var(--ring)]",
        "[--umami-font:inherit]",
      )
    : cx(
        "[--umami-surface:#ffffff] [--umami-fg:#171717] [--umami-edge:#d4d4d4]",
        "[--umami-edge-muted:#e5e5e5] [--umami-edge-strong:#a1a1a1] [--umami-interactive:#f5f5f5]",
        "[--umami-fg-muted:#737373] [--umami-focus-ring:#a1a1a1]",
        "dark:[--umami-surface:#171717] dark:[--umami-fg:#f5f5f5] dark:[--umami-edge:#404040]",
        "dark:[--umami-edge-muted:#303030] dark:[--umami-edge-strong:#525252]",
        "dark:[--umami-interactive:#262626] dark:[--umami-fg-muted:#a1a1a1]",
        "dark:[--umami-focus-ring:#737373]",
        "[--umami-font:'Inter_Variable',Inter,ui-sans-serif,system-ui,sans-serif]",
      );

const Svg = ({ children }: { children: ReactNode }) => (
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
    {children}
  </svg>
);
const ChevronDown = () => (
  <Svg>
    <path d="m6 9 6 6 6-6" />
  </Svg>
);
const ChevronUp = () => (
  <Svg>
    <path d="m18 15-6-6-6 6" />
  </Svg>
);
const Check = () => (
  <Svg>
    <path d="M20 6 9 17l-5-5" />
  </Svg>
);
const CalendarIcon = () => (
  <Svg>
    <path d="M8 2v4" />
    <path d="M16 2v4" />
    <rect width="18" height="18" x="3" y="4" rx="2" />
    <path d="M3 10h18" />
  </Svg>
);

/** Umami's isMobile: below zen's lg breakpoint (1024px) the list fills the screen. */
function useMobile() {
  const query = "(max-width: 1023.98px)";
  const [mobile, setMobile] = useState(
    () => typeof window !== "undefined" && !!window.matchMedia?.(query).matches,
  );
  useEffect(() => {
    const m = window.matchMedia?.(query);
    if (!m) return;
    const on = () => setMobile(m.matches);
    on();
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return mobile;
}

/** "range:<start>:<end>" → its dates. */
function parseRange(value: string | undefined) {
  const m = /^range:(\d+):(\d+)/.exec(value ?? "");
  if (!m) return null;
  const startDate = new Date(Number(m[1]));
  const endDate = new Date(Number(m[2]));
  return isValid(startDate) && isValid(endDate) ? { startDate, endDate } : null;
}

/** Umami's DateDisplay: a calendar icon and "Dec 1, 2026 — Dec 7, 2026". */
function DateDisplay({ startDate, endDate }: { startDate: Date; endDate: Date }) {
  const single = differenceInDays(endDate, startDate) === 0;
  return (
    <span className="flex flex-row flex-nowrap items-center gap-3">
      <CalendarIcon />
      <span className="whitespace-nowrap">
        {format(startDate, "PP")}
        {!single && !isSameDay(startDate, endDate) && ` — ${format(endDate, "PP")}`}
      </span>
    </span>
  );
}

const run = (value: string) =>
  document.dispatchEvent(new CustomEvent("kesai:run", { detail: { value } }));

export interface DateFilterProps {
  /** Umami's date value: a preset ("24hour") or "range:<start ms>:<end ms>". */
  value?: string;
  onChange?: (value: string) => void;
  /** Custom range was chosen: open your range picker (umami/date-range's DateRangeDialog). */
  onCustomRange?: () => void;
  /** List All time (Umami does when the website has data). */
  showAllTime?: boolean;
  /** Show the dates instead of the preset's name (Umami does once you step back a period). */
  renderDate?: { startDate: Date; endDate: Date };
  /** The list's side of the trigger. */
  side?: "bottom" | "top";
  /** "umami": Umami's own colours. "host": your shadcn tokens. */
  theme?: UmamiTheme;
  className?: string;
  /** Own the open state, or start open with `defaultOpen`. */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function DateFilter({
  value = "24hour",
  onChange,
  onCustomRange,
  showAllTime = true,
  renderDate,
  side = "bottom",
  theme = "umami",
  className,
  open,
  defaultOpen,
  onOpenChange,
}: DateFilterProps) {
  const id = useId();
  const labelId = `${id}-label`;
  const valueId = `${id}-value`;
  const isMobile = useMobile();
  const options = presets(showAllTime);
  const tokens = umamiTheme(theme);
  const range = renderDate ?? parseRange(value);
  const selected = value.endsWith(":all") ? "all" : value;
  const label = options.find((o) => o.value === selected)?.label;

  return (
    <div data-slot="select" className={cx(tokens, "flex flex-col gap-2", className)}>
      <span id={labelId} className="sr-only">
        {LABELS.dateRange}
      </span>
      <Select.Root
        value={selected}
        items={options.map((o) => ({ value: o.value, label: o.label }))}
        onValueChange={(next) => {
          if (typeof next !== "string") return;
          if (next === "custom") {
            onCustomRange?.();
            return;
          }
          run(next);
          onChange?.(next);
        }}
        open={open}
        defaultOpen={defaultOpen}
        onOpenChange={(next) => onOpenChange?.(next)}
      >
        <Select.Trigger
          data-kesai-trigger=""
          aria-labelledby={`${labelId} ${valueId}`}
          className={cx(
            "relative flex h-9 w-full cursor-pointer items-center justify-between gap-2 rounded border border-(--umami-edge) bg-(--umami-surface) px-3 py-0",
            "whitespace-nowrap font-(family-name:--umami-font) text-base text-(--umami-fg) outline-none transition-[color,box-shadow,border-color] md:text-sm",
            "hover:border-(--umami-edge-strong) focus-visible:border-(--umami-focus-ring) focus-visible:ring-[3px] focus-visible:ring-(--umami-focus-ring)/50",
          )}
        >
          <span id={valueId} data-slot="select-value" className="truncate text-start">
            {range && (value.startsWith("range") || renderDate) ? (
              <DateDisplay startDate={range.startDate} endDate={range.endDate} />
            ) : (
              (label ?? LABELS.selectDate)
            )}
          </span>
          <Select.Icon className="flex shrink-0 items-center justify-center text-(--umami-fg-muted)">
            <ChevronDown />
          </Select.Icon>
        </Select.Trigger>
        <Select.Portal>
          <Select.Positioner
            side={side}
            sideOffset={4}
            alignItemWithTrigger={false}
            className={cx(
              "z-50",
              // zen's fullscreen select on a phone: the positioner covers the screen.
              isMobile && "fixed! inset-0! h-auto! w-auto! transform-none!",
            )}
            style={
              isMobile
                ? {
                    position: "fixed",
                    top: 0,
                    right: 0,
                    bottom: 0,
                    left: 0,
                    width: "100vw",
                    height: "100dvh",
                    transform: "none",
                  }
                : { minWidth: 200 }
            }
          >
            <Select.Popup
              data-kesai-part="date-filter"
              className={cx(
                tokens,
                "relative flex max-h-(--available-height) min-w-(--anchor-width) flex-col overflow-x-hidden outline-none",
                "bg-(--umami-surface) font-(family-name:--umami-font) text-sm/[1.5] text-(--umami-fg)",
                "transition-[transform,opacity] duration-200 ease-out data-[ending-style]:ease-in",
                isMobile
                  ? "size-full overflow-hidden rounded-none border-0 shadow-none"
                  : "overflow-y-auto rounded-md border border-(--umami-edge) data-[ending-style]:-translate-y-2 data-[starting-style]:-translate-y-2 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0",
              )}
            >
              <Select.ScrollUpArrow className="top-0 z-[1] flex w-full cursor-default items-center justify-center bg-(--umami-surface) py-1 text-(--umami-fg-muted)">
                <ChevronUp />
              </Select.ScrollUpArrow>
              <Select.List
                aria-labelledby={labelId}
                className="grid min-h-0 flex-1 gap-1 overflow-auto p-1 outline-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {options.map((o) => (
                  <Fragment key={o.value}>
                    {o.divider && (
                      <Select.Separator className="block h-px bg-(--umami-edge-muted)" />
                    )}
                    <Select.Item
                      value={o.value}
                      data-kesai-item=""
                      className={cx(
                        "flex min-w-[120px] cursor-pointer items-center justify-between gap-3 rounded px-3 py-2 text-sm text-(--umami-fg) outline-none",
                        "data-[highlighted]:bg-(--umami-interactive) focus-visible:bg-(--umami-interactive) data-[selected]:font-semibold",
                      )}
                    >
                      <Select.ItemText>{o.label}</Select.ItemText>
                      <Select.ItemIndicator className="flex shrink-0 items-center justify-center">
                        <Check />
                      </Select.ItemIndicator>
                    </Select.Item>
                  </Fragment>
                ))}
              </Select.List>
              <Select.ScrollDownArrow className="bottom-0 z-[1] flex w-full cursor-default items-center justify-center bg-(--umami-surface) py-1 text-(--umami-fg-muted)">
                <ChevronDown />
              </Select.ScrollDownArrow>
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
    </div>
  );
}
