"use client";

// SPDX-License-Identifier: MIT
// From Medusa v2.23.2 (MIT); made standalone by Kesai Teardowns
//
// Copyright (c) 2023 Medusajs (Medusa UI, packages/design-system/ui)
// Copyright (c) 2021 Medusajs (Medusa, the rest of the repository)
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
// Source: the Medusa admin's order Activity timeline (packages/admin/dashboard/src/routes/
// orders/order-detail/components/order-activity-section/order-timeline.tsx): a dot and a
// connector per event, its title, the relative time with the full date in a tooltip, and, past
// three events, the middle ones folded behind "Show N more activities"; Medusa UI's Tooltip and
// Text for its pieces.
// Made standalone: the events arrive as props (title, time, an optional line beneath); the
// admin's order-change, return, claim and exchange lookups, its item popovers and notes are left
// out. Relative times are worded by Intl.RelativeTimeFormat, full dates by Intl.DateTimeFormat;
// pass `formatRelative` and `formatFull` to word them yourself.
// Fixes (each check fails on the admin and passes here):
//   expand-keeps-focus: Show more removes itself when it opens; focus now moves to the first event
//     it revealed, not to the page body.
//   events-are-a-list: the events are an ordered list (<ol>), each event one <li>.
//   full-time-reachable: each time is a <time datetime> carrying the full date for a screen
//     reader, not only in a pointer-hover tooltip.
//   focus-visible: Show more shows a focus ring.
// The list carries `medusa-ui` (Medusa's hairline colour) and the kit's hooks:
// data-kesai-part="order-timeline", data-kesai-item on each event's time, data-kesai-expand on
// Show more.
//
// Usage:
//
//   <OrderTimeline events={[
//     { id: "d", title: "Items delivered", time: "2026-12-07T01:55:00Z", detail: "4 items" },
//     …,
//     { id: "p", title: "Order placed", time: "2026-12-07T01:55:00Z", detail: "€ 206.00 EUR" },
//   ]} />
import { Tooltip as RadixTooltip } from "radix-ui";
import * as React from "react";
import { clx, Text } from "@/components/medusa-ui";

export interface TimelineEvent {
  id: string;
  title: React.ReactNode;
  /** When it happened: an ISO string or a Date. */
  time?: string | Date | null;
  /** A line beneath the title: "4 items", the amount. */
  detail?: React.ReactNode;
}

export interface OrderTimelineProps extends React.ComponentPropsWithoutRef<"ol"> {
  /** Newest first, as the admin lists them; the last is the order's first event. */
  events: TimelineEvent[];
  formatRelative?: (date: Date) => string;
  formatFull?: (date: Date) => string;
  /** The fold's label, given how many events it holds. */
  showMoreLabel?: (count: number) => string;
}

// Spread, not written as a JSX attribute, so a Base UI host's import rewrite leaves it alone.
const AS_CHILD = { asChild: true } as const;

const fullFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" });

/** "about 1 hour ago", as the admin's date-fns words it. */
function relative(date: Date): string {
  const seconds = (date.getTime() - Date.now()) / 1000;
  const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ["year", 31_536_000],
    ["month", 2_592_000],
    ["day", 86_400],
    ["hour", 3_600],
    ["minute", 60],
  ];
  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size) {
      const n = Math.round(seconds / size);
      const text = rtf.format(n, unit);
      return unit === "hour" && Math.abs(n) === 1 ? `about ${text}` : text;
    }
  }
  return "less than a minute ago";
}

export const OrderTimeline = React.forwardRef<HTMLOListElement, OrderTimelineProps>(
  (
    {
      events,
      formatRelative = relative,
      formatFull = (d) => fullFormat.format(d).replace(/(\d{4}),/, "$1"),
      showMoreLabel = (n) => `Show ${n} more activities`,
      className,
      ...props
    },
    ref,
  ) => {
    const [open, setOpen] = React.useState(false);
    const firstRevealed = React.useRef<HTMLLIElement>(null);
    const fold = events.length > 3 && !open;
    const shown = fold ? [...events.slice(0, 2), null, events[events.length - 1]] : events;
    const item = (e: TimelineEvent, i: number, last: boolean) => (
      <EventItem
        key={e.id}
        ref={open && events.length > 3 && i === 2 ? firstRevealed : undefined}
        event={e}
        isFirst={last}
        formatRelative={formatRelative}
        formatFull={formatFull}
      />
    );

    return (
      <RadixTooltip.Provider delayDuration={100} skipDelayDuration={300}>
        <ol
          ref={ref}
          data-kesai-part="order-timeline"
          {...props}
          className={clx("medusa-ui flex flex-col gap-y-0.5", className)}
        >
          {shown.map((e, i) =>
            e ? (
              item(e, fold && i === 3 ? events.length - 1 : i, i === shown.length - 1)
            ) : (
              <li key="more" className="grid grid-cols-[20px_1fr] items-start gap-2">
                <div className="flex size-full flex-col items-center">
                  <div className="w-px flex-1 bg-[linear-gradient(var(--color-ui-border-strong)_33%,transparent_0%)] bg-size-[1px_3px] bg-right bg-repeat-y" />
                </div>
                {/* The admin's Show more is an inline button on a 16px/24px line: its line box
                    sits 3px taller than the label, and this keeps that spacing. */}
                <div className="pb-4 text-[16px] leading-6">
                  <button
                    type="button"
                    aria-expanded={false}
                    data-kesai-expand=""
                    onClick={() => {
                      setOpen(true);
                      // The button goes away as it opens: hand focus to the first event it revealed.
                      requestAnimationFrame(() => firstRevealed.current?.focus());
                    }}
                    className="-mx-1 rounded-sm px-1 text-left outline-hidden focus-visible:shadow-borders-focus"
                  >
                    <Text
                      as="span"
                      size="small"
                      leading="compact"
                      weight="plus"
                      className="block text-ui-fg-muted dark:text-ui-fg-subtle"
                    >
                      {showMoreLabel(events.length - 3)}
                    </Text>
                  </button>
                </div>
              </li>
            ),
          )}
        </ol>
      </RadixTooltip.Provider>
    );
  },
);
OrderTimeline.displayName = "OrderTimeline";

const EventItem = React.forwardRef<
  HTMLLIElement,
  {
    event: TimelineEvent;
    isFirst: boolean;
    formatRelative: (d: Date) => string;
    formatFull: (d: Date) => string;
  }
>(({ event, isFirst, formatRelative, formatFull }, ref) => {
  const date = event.time ? new Date(event.time) : null;
  return (
    <li
      ref={ref}
      tabIndex={-1}
      className="grid grid-cols-[20px_1fr] items-start gap-2 rounded-sm outline-hidden"
    >
      <div className="flex size-full flex-col items-center gap-y-0.5" aria-hidden>
        <div className="flex size-5 items-center justify-center">
          <div className="flex size-2.5 items-center justify-center rounded-full bg-ui-bg-base shadow-borders-base">
            <div className="size-1.5 rounded-full bg-ui-tag-neutral-icon" />
          </div>
        </div>
        {!isFirst && <div className="w-px flex-1 bg-ui-border-base" />}
      </div>
      <div className={clx({ "pb-4": !isFirst })}>
        <div className="flex items-center justify-between">
          <Text size="small" leading="compact" weight="plus">
            {event.title}
          </Text>
          {date && (
            <RadixTooltip.Root>
              <RadixTooltip.Trigger {...AS_CHILD}>
                <time
                  dateTime={date.toISOString()}
                  data-kesai-item=""
                  className="txt-compact-small text-right font-sans text-ui-fg-subtle"
                >
                  <span aria-hidden>{formatRelative(date)}</span>
                  <span className="sr-only">{formatFull(date)}</span>
                </time>
              </RadixTooltip.Trigger>
              <RadixTooltip.Portal>
                <RadixTooltip.Content
                  sideOffset={8}
                  align="center"
                  className="medusa-ui txt-compact-xsmall z-50 rounded-lg bg-ui-bg-base px-2.5 py-1 text-ui-fg-subtle shadow-elevation-tooltip"
                  style={{ maxWidth: 220 }}
                >
                  {formatFull(date)}
                </RadixTooltip.Content>
              </RadixTooltip.Portal>
            </RadixTooltip.Root>
          )}
        </div>
        {event.detail && (
          <Text as="div" size="small" className="text-ui-fg-subtle">
            {event.detail}
          </Text>
        )}
      </div>
    </li>
  );
});
EventItem.displayName = "EventItem";
