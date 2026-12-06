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
// Source: the Calendar, CalendarDayButton, button and toggle styles of @umami/react-zen 0.255.0
// (MIT, Umami Software, Inc.; Umami's own component library, read from its published package),
// over react-day-picker as there. Made standalone: zen's design tokens are --umami-* variables
// set by `umamiTheme` (Umami's measured light and dark values, or the host's shadcn tokens), and
// zen's icon set is two inline chevrons.
// Changed: --umami-primary is #155dfc, not Umami's #2b7fff, so white text on it meets 4.5:1
// (color-contrast; see the date range dialog).
import { type ComponentProps, useEffect, useRef } from "react";
import { type DayButtonProps, DayPicker, getDefaultClassNames } from "react-day-picker";

export type UmamiTheme = "umami" | "host";

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

/**
 * The --umami-* tokens. "umami": Umami's own colours (light, and dark under `.dark`).
 * "host": the host app's shadcn tokens.
 */
export const umamiTheme = (theme: UmamiTheme = "umami") =>
  theme === "host"
    ? cx(
        "[--umami-surface:var(--popover)] [--umami-fg:var(--popover-foreground)]",
        "[--umami-edge:var(--border)] [--umami-interactive:var(--accent)]",
        "[--umami-interactive-hover:var(--muted)] [--umami-fg-muted:var(--muted-foreground)]",
        "[--umami-primary:var(--primary)] [--umami-primary-fg:var(--primary-foreground)]",
        "[--umami-focus-ring:var(--ring)] [--umami-font:inherit]",
      )
    : cx(
        "[--umami-surface:#ffffff] [--umami-fg:#171717] [--umami-edge:#d4d4d4]",
        "[--umami-interactive:#f5f5f5] [--umami-interactive-hover:#e5e5e5]",
        "[--umami-fg-muted:#737373] [--umami-primary:#155dfc] [--umami-primary-fg:#fafafa]",
        "[--umami-focus-ring:#a1a1a1]",
        "dark:[--umami-surface:#171717] dark:[--umami-fg:#f5f5f5] dark:[--umami-edge:#404040]",
        "dark:[--umami-interactive:#262626] dark:[--umami-interactive-hover:#404040]",
        "dark:[--umami-fg-muted:#a1a1a1] dark:[--umami-focus-ring:#737373]",
        "[--umami-font:Inter,ui-sans-serif,system-ui,sans-serif]",
      );

const ring =
  "focus-visible:border-(--umami-focus-ring) focus-visible:ring-[3px] focus-visible:ring-(--umami-focus-ring)/50";

/** zen's button: base plus the variants the dialog uses. */
export const umamiButton = (variant: "default" | "primary" | "quiet" = "default") =>
  cx(
    "relative inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap",
    "rounded border border-transparent font-medium no-underline outline-none transition-all",
    ring,
    "disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0",
    variant === "default" &&
      "bg-(--umami-interactive) text-(--umami-fg) hover:bg-(--umami-interactive-hover)",
    variant === "primary" &&
      "bg-(--umami-primary) text-(--umami-primary-fg) hover:opacity-90 active:opacity-80",
    variant === "quiet" && "bg-transparent hover:bg-(--umami-interactive)",
  );

const Chevron = ({ orientation }: { orientation?: "up" | "down" | "left" | "right" }) => (
  <svg
    aria-hidden="true"
    className={cx("size-4", orientation === "up" && "rotate-180")}
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth={2}
    viewBox="0 0 24 24"
  >
    <path
      d={
        orientation === "left"
          ? "m15 18-6-6 6-6"
          : orientation === "right"
            ? "m9 18 6-6-6-6"
            : "m6 9 6 6 6-6"
      }
    />
  </svg>
);

function CalendarDayButton({ className, day, modifiers, ...props }: DayButtonProps) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (modifiers.focused) ref.current?.focus();
  }, [modifiers.focused]);
  return (
    <button
      ref={ref}
      type="button"
      data-day={day.date.toLocaleDateString()}
      data-selected-single={
        modifiers.selected &&
        !modifiers.range_start &&
        !modifiers.range_end &&
        !modifiers.range_middle
      }
      data-range-start={modifiers.range_start}
      data-range-end={modifiers.range_end}
      data-range-middle={modifiers.range_middle}
      {...props}
      className={cx(
        umamiButton("quiet"),
        "isolate z-10 flex aspect-square size-auto w-full min-w-8 flex-col gap-1 rounded border-0 font-normal leading-none",
        "group-data-[focused=true]/day:relative group-data-[focused=true]/day:z-10",
        "group-data-[focused=true]/day:border-(--umami-focus-ring) group-data-[focused=true]/day:ring-[3px] group-data-[focused=true]/day:ring-(--umami-focus-ring)/50",
        "data-[selected-single=true]:bg-(--umami-primary) data-[selected-single=true]:text-(--umami-primary-fg)",
        "data-[range-start=true]:rounded-l data-[range-start=true]:bg-(--umami-primary) data-[range-start=true]:text-(--umami-primary-fg)",
        "data-[range-end=true]:rounded-r data-[range-end=true]:bg-(--umami-primary) data-[range-end=true]:text-(--umami-primary-fg)",
        "data-[range-middle=true]:rounded-none data-[range-middle=true]:bg-(--umami-interactive) data-[range-middle=true]:text-(--umami-fg)",
        getDefaultClassNames().day,
        className,
      )}
    />
  );
}

export type CalendarProps = ComponentProps<typeof DayPicker> & {
  minValue?: Date;
  maxValue?: Date;
  theme?: UmamiTheme;
};

/** zen's Calendar: react-day-picker with Umami's look; minValue/maxValue disable days outside. */
export function Calendar({
  className,
  classNames,
  minValue,
  maxValue,
  theme = "umami",
  showOutsideDays = true,
  components,
  ...props
}: CalendarProps) {
  const d = getDefaultClassNames();
  const disabled = [
    ...(minValue ? [{ before: minValue }] : []),
    ...(maxValue ? [{ after: maxValue }] : []),
  ];
  return (
    <DayPicker
      disabled={disabled}
      {...(props as object)}
      showOutsideDays={showOutsideDays}
      className={cx(
        umamiTheme(theme),
        "group/calendar w-fit max-w-full text-sm text-(--umami-fg)",
        "[&_table]:m-0 [&_table]:w-auto [&_table]:border-0 [&_table]:text-[length:inherit]",
        "[&_th]:border-0 [&_th]:p-0 [&_th]:text-center [&_th]:align-middle",
        "[&_td]:border-0 [&_td]:p-0 [&_td]:text-center [&_td]:align-middle",
        className,
      )}
      classNames={{
        root: cx(d.root, "w-fit"),
        months: cx(d.months, "relative flex flex-col gap-4 md:flex-row"),
        month: cx(d.month, "flex w-full flex-col gap-4"),
        nav: cx(d.nav, "absolute inset-x-0 top-0 flex w-full items-center justify-between gap-1"),
        button_previous: cx(
          d.button_previous,
          umamiButton("quiet"),
          "size-7 p-0 select-none aria-disabled:opacity-50",
        ),
        button_next: cx(
          d.button_next,
          umamiButton("quiet"),
          "size-7 p-0 select-none aria-disabled:opacity-50",
        ),
        month_caption: cx(
          d.month_caption,
          "flex h-8 w-full items-center justify-center px-8 font-medium",
        ),
        caption_label: cx(d.caption_label, "select-none font-medium text-sm"),
        month_grid: cx(d.month_grid, "w-full border-collapse"),
        weekdays: cx(d.weekdays, "flex"),
        weekday: cx(
          d.weekday,
          "flex-1 select-none rounded text-[0.8rem] font-normal text-(--umami-fg-muted)",
        ),
        week: cx(d.week, "mt-2 flex w-full"),
        day: cx(
          d.day,
          "group/day relative aspect-square h-full w-full select-none p-0 text-center",
        ),
        range_start: cx(d.range_start, "rounded-l bg-(--umami-interactive)"),
        range_middle: cx(d.range_middle, "rounded-none bg-(--umami-interactive)"),
        range_end: cx(d.range_end, "rounded-r bg-(--umami-interactive)"),
        today: cx(
          d.today,
          "rounded bg-(--umami-interactive) text-(--umami-fg) data-[selected=true]:rounded-none",
        ),
        outside: cx(d.outside, "text-(--umami-fg-muted) aria-selected:text-(--umami-fg-muted)"),
        disabled: cx(d.disabled, "opacity-50"),
        hidden: cx(d.hidden, "invisible"),
        ...classNames,
      }}
      components={{ Chevron, DayButton: CalendarDayButton, ...components }}
    />
  );
}
