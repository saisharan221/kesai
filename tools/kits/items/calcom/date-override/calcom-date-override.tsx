import * as Dialog from "@radix-ui/react-dialog";
import { ChevronLeft, ChevronRight, Plus, Trash2 } from "lucide-react";

// SPDX-License-Identifier: MIT
// Behaviour modelled on Cal.com (AGPL-3.0); no Cal.com code
//
// A "date override" dialog: pick one or more days on a month calendar, then give them hours that
// differ from the weekly schedule, or mark them unavailable for the whole day. Built from a
// written spec; nothing is fetched.
//
// Usage — works with no props at all (an "Add an override" button that opens the dialog):
//
//   import { DateOverride } from "@/components/calcom-date-override";
//
//   <DateOverride
//     onSave={(v) => saveOverride(v)}   // { dates: ["2026-12-10"], ranges: [{ start, end }], unavailable }
//   />
//
// Controlled: pass `open` and `onOpenChange`, and `trigger={null}` to open it from your own UI.
// Saving dispatches a bubbling `kesai:run` CustomEvent ({ detail: { value } }) and calls `onSave`.
// The days are one Tab stop (arrows, Home/End, Page Up/Down; Enter or Space picks).
//
// Styling ships with the kit (a scoped <style> keyed on `.kdo`): Cal.com's measured look, light
// and `.dark` on <html>. Pass theme="host" to use the host's shadcn tokens instead.

import * as React from "react";

export interface DateOverrideRange {
  /** "HH:mm", 24h. */
  start: string;
  end: string;
}

export interface DateOverrideValue {
  /** Picked days, "yyyy-mm-dd". */
  dates: string[];
  ranges: DateOverrideRange[];
  /** The days are unavailable all day (the ranges are ignored). */
  unavailable: boolean;
}

export type DateOverrideTimeFormat = "12h" | "24h";
export type DateOverrideTheme = "calcom" | "host";
/** A captured state the kit's demo can point a checker at. */
export type DateOverrideTargetState = "hover" | "focus" | "selected";

export interface DateOverrideLabels {
  title: string;
  hours: string;
  unavailable: string;
  close: string;
  save: string;
  previousMonth: string;
  nextMonth: string;
  trigger: string;
  startTime: string;
  endTime: string;
  addRange: string;
  removeRange: string;
}

export interface DateOverrideProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /**
   * The content of the button that opens the dialog (a bordered button with a plus icon).
   * Default: "Add an override". null: no button; open it with `open`.
   */
  trigger?: React.ReactNode;
  /** The month shown first (any date in it). Default: the month of `minDate`. */
  month?: Date;
  /** Days before it are closed. Default: `today`. */
  minDate?: Date;
  /** Pin "today" (it gets a dot). Default: now. */
  today?: Date;
  /** First day of the week, 0 = Sunday … 6 = Saturday. Default 1 (Monday). */
  weekStart?: number;
  /** The value the dialog starts from each time it opens. */
  defaultValue?: Partial<DateOverrideValue>;
  /** Fires on every change while the dialog is open. */
  onValueChange?: (value: DateOverrideValue) => void;
  /** "Save override": the dialog then closes. */
  onSave?: (value: DateOverrideValue) => void;
  timeFormat?: DateOverrideTimeFormat;
  /** Minutes between the times offered in the time fields. Default 15. */
  step?: number;
  labels?: Partial<DateOverrideLabels>;
  /**
   * Demo/verification only: marks days with `data-kesai-target` so a checker can drive a captured
   * state, e.g. `{ hover: "2026-12-09", focus: "2026-12-07", selected: "2026-12-10" }`.
   */
  targets?: Partial<Record<DateOverrideTargetState, string>>;
  /** "calcom" (default): the measured Cal.com look. "host": the host's shadcn tokens. */
  theme?: DateOverrideTheme;
  className?: string;
}

export const defaultDateOverrideLabels: DateOverrideLabels = {
  title: "Select the dates to override",
  hours: "Which hours are you free?",
  unavailable: "Mark unavailable (All day)",
  close: "Close",
  save: "Save override",
  previousMonth: "Previous month",
  nextMonth: "Next month",
  trigger: "Add an override",
  startTime: "Start time",
  endTime: "End time",
  addRange: "Add time range",
  removeRange: "Remove time range",
};

/* -------------------------------------------------------------------------- */
/* Dates and times                                                            */
/* -------------------------------------------------------------------------- */

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
/** Sunday first, as Date#getDay. */
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const pad2 = (n: number) => String(n).padStart(2, "0");
const day0 = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const monthStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1);
const daysIn = (y: number, m: number) => new Date(y, m + 1, 0).getDate();
function addMonths(d: Date, n: number) {
  const first = new Date(d.getFullYear(), d.getMonth() + n, 1);
  return new Date(
    first.getFullYear(),
    first.getMonth(),
    Math.min(d.getDate(), daysIn(first.getFullYear(), first.getMonth())),
  );
}
const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();
const sameMonth = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
export const dateKey = (d: Date) =>
  `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const fullDate = (d: Date) =>
  `${DAY_NAMES[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;

const toMinutes = (t: string) => {
  const [h = 0, m = 0] = t.split(":").map(Number);
  return h * 60 + m;
};
const fromMinutes = (n: number) => `${pad2(Math.floor(n / 60))}:${pad2(n % 60)}`;

/** "09:00" → "9:00am" (12h) or "09:00" (24h). */
export function formatTime(time: string, format: DateOverrideTimeFormat) {
  const [h = 0, m = 0] = time.split(":").map(Number);
  if (format === "24h") return `${pad2(h)}:${pad2(m)}`;
  return `${h % 12 || 12}:${pad2(m)}${h < 12 ? "am" : "pm"}`;
}

const DEFAULT_RANGE: DateOverrideRange = { start: "09:00", end: "17:00" };

/* -------------------------------------------------------------------------- */
/* Scoped styles                                                              */
/* -------------------------------------------------------------------------- */
// Unlayered CSS, so it outranks Tailwind's layers. Every colour reads from a --kdo-* variable.

const VARS_LIGHT = `
  --kdo-bg: #ffffff;
  --kdo-overlay: rgba(38, 38, 38, 0.7);
  --kdo-rule: #e5e7eb;
  --kdo-title: #070a0d;
  --kdo-text: #3c3e44;
  --kdo-year: #6b7280;
  --kdo-strong: #070a0d;
  --kdo-muted: #6b7280;
  --kdo-day: #e5e7eb;
  --kdo-day-text: #070a0d;
  --kdo-closed-text: #000000;
  --kdo-picked: #292929;
  --kdo-picked-text: #ffffff;
  --kdo-hover-ring: #292929;
  --kdo-dot: #292929;
  --kdo-field-border: #d1d5db;
  --kdo-field-text: #3c3e44;
  --kdo-field-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
  --kdo-switch-off: #e5e7eb;
  --kdo-switch-on: #292929;
  --kdo-thumb: #ffffff;
  --kdo-ghost-hover: #f3f4f6;
  --kdo-primary: #292929;
  --kdo-primary-text: #ffffff;
  --kdo-ring: #6b7280;
  --kdo-ring-picked: #9ca3af;
  --kdo-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25), 0 8px 16px -8px rgba(0, 0, 0, 0.12);`;

const VARS_DARK = `
  --kdo-bg: #0f0f0f;
  --kdo-overlay: rgba(38, 38, 38, 0.8);
  --kdo-rule: #262626;
  --kdo-title: #fafafa;
  --kdo-text: #d4d4d4;
  --kdo-year: #a3a3a3;
  --kdo-strong: #fafafa;
  --kdo-muted: #a3a3a3;
  --kdo-day: #404040;
  --kdo-day-text: #fafafa;
  --kdo-closed-text: #ffffff;
  --kdo-picked: #fafafa;
  --kdo-picked-text: #000000;
  --kdo-hover-ring: #fafafa;
  --kdo-dot: #fafafa;
  --kdo-field-border: #4d4d4d;
  --kdo-field-text: #ffffff;
  --kdo-field-shadow: none;
  --kdo-switch-off: #404040;
  --kdo-switch-on: #e1e1e1;
  --kdo-thumb: #ffffff;
  --kdo-ghost-hover: #262626;
  --kdo-primary: #fafafa;
  --kdo-primary-text: #000000;
  --kdo-ring: #a3a3a3;
  --kdo-ring-picked: #737373;
  --kdo-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.6);`;

const VARS_HOST = `
  --kdo-bg: var(--background, #fff);
  --kdo-overlay: rgba(0, 0, 0, 0.5);
  --kdo-rule: var(--border, #e5e5e5);
  --kdo-title: var(--foreground, #0a0a0a);
  --kdo-text: var(--foreground, #0a0a0a);
  --kdo-year: var(--muted-foreground, #737373);
  --kdo-strong: var(--foreground, #0a0a0a);
  --kdo-muted: var(--muted-foreground, #737373);
  --kdo-day: var(--secondary, #f5f5f5);
  --kdo-day-text: var(--secondary-foreground, #171717);
  --kdo-closed-text: var(--foreground, #0a0a0a);
  --kdo-picked: var(--primary, #171717);
  --kdo-picked-text: var(--primary-foreground, #fafafa);
  --kdo-hover-ring: var(--primary, #171717);
  --kdo-dot: currentColor;
  --kdo-field-border: var(--input, #e5e5e5);
  --kdo-field-text: var(--foreground, #0a0a0a);
  --kdo-switch-off: var(--input, #e5e5e5);
  --kdo-switch-on: var(--primary, #171717);
  --kdo-thumb: var(--background, #fff);
  --kdo-ghost-hover: var(--accent, #f5f5f5);
  --kdo-primary: var(--primary, #171717);
  --kdo-primary-text: var(--primary-foreground, #fafafa);
  --kdo-ring: var(--ring, #a1a1a1);
  --kdo-ring-picked: var(--ring, #a1a1a1);
  --kdo-font: var(--font-sans, inherit);
  --kdo-display: var(--font-sans, inherit);`;

const KDO = `:is(.kdo, .kdo-overlay, .kdo-trigger)`;
const CALCOM = `${KDO}:not([data-kesai-theme="host"])`;
const STACKED = "@media (max-width: 767.98px)";

const KIT_CSS = `
${KDO} {${VARS_LIGHT}
  --kdo-font: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --kdo-display: "Cal Sans", "Inter Display", Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
}
.dark ${CALCOM} {${VARS_DARK}
}
@media (prefers-color-scheme: dark) {
  :root:not(.light):not(.dark) ${CALCOM} {${VARS_DARK}
  }
}
${KDO}[data-kesai-theme="host"] {${VARS_HOST}
}

.kdo-overlay { position: fixed; inset: 0; z-index: 50; background: var(--kdo-overlay); }

.kdo {
  position: fixed; z-index: 50; left: 50%; top: 50%; transform: translate(-50%, -50%);
  box-sizing: border-box; display: grid; grid-template-columns: 384px 384px; width: 768px;
  min-height: 469px; max-width: calc(100vw - 20px); max-height: calc(100dvh - 20px); overflow-y: auto;
  background: var(--kdo-bg); color: var(--kdo-text); border-radius: 16px; box-shadow: var(--kdo-shadow);
  font-family: var(--kdo-font); font-size: 14px; line-height: 20px; text-align: left;
  -webkit-font-smoothing: antialiased;
}
.kdo:focus { outline: none; }
.kdo *, .kdo *::before, .kdo *::after { box-sizing: border-box; }
.kdo button, .kdo select {
  font: inherit; color: inherit; background: none; border: 0; margin: 0; padding: 0;
  cursor: pointer; -webkit-tap-highlight-color: transparent;
}
.kdo button:disabled { cursor: default; }
.kdo :is(button, select):focus { outline: none; }
.kdo :is(button, select):focus-visible { outline: 2px solid var(--kdo-ring); outline-offset: 2px; }

/* calendar pane */
.kdo .kdo-cal { padding: 32px; min-width: 0; }
.kdo .kdo-title {
  margin: 0; font-family: var(--kdo-display); font-size: 20px; line-height: 28px; font-weight: 700;
  letter-spacing: -0.025em; color: var(--kdo-title);
}
.kdo .kdo-head { display: flex; align-items: center; justify-content: space-between; height: 32px; margin-top: 17px; }
.kdo .kdo-month { margin: 0; font-size: 16px; line-height: 24px; font-weight: 600; color: var(--kdo-text); }
.kdo .kdo-year { font-weight: 400; color: var(--kdo-year); }
.kdo .kdo-nav { display: flex; gap: 4px; }
.kdo .kdo-nav button {
  display: inline-flex; align-items: center; justify-content: center; width: 32px; height: 32px;
  border-radius: 10px; color: var(--kdo-strong);
}
.kdo .kdo-nav button:focus-visible { outline-offset: -2px; }
.kdo .kdo-nav button:hover:not(:disabled) { background: var(--kdo-ghost-hover); }
.kdo .kdo-nav button:disabled { opacity: 0.35; }
.kdo .kdo-nav svg { width: 16px; height: 16px; }
.kdo .kdo-weekdays, .kdo .kdo-week { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px; }
.kdo .kdo-weekdays { margin-top: 22px; }
.kdo .kdo-wd {
  font-size: 12px; line-height: 16px; font-weight: 500; letter-spacing: 0.08em;
  text-transform: uppercase; text-align: center; color: var(--kdo-strong);
}
.kdo .kdo-days { display: flex; flex-direction: column; gap: 4px; margin-top: 16px; }
.kdo .kdo-cell { aspect-ratio: 1 / 1; min-width: 0; }
.kdo .kdo-day {
  position: relative; display: flex; align-items: center; justify-content: center;
  width: 100%; height: 100%; border-radius: 8px; font-size: 14px; line-height: 20px;
  font-variant-numeric: tabular-nums;
}
.kdo .kdo-day[data-open] { background: var(--kdo-day); color: var(--kdo-day-text); font-weight: 500; }
.kdo .kdo-day:not([data-open]) { color: var(--kdo-closed-text); font-weight: 300; cursor: default; }
.kdo .kdo-day[data-open]:hover { box-shadow: inset 0 0 0 2px var(--kdo-hover-ring); }
.kdo .kdo-day[data-picked] { background: var(--kdo-picked); color: var(--kdo-picked-text); }
.kdo .kdo-day:focus-visible { outline-offset: 0; }
.kdo .kdo-day[data-picked]:focus-visible { outline-color: var(--kdo-ring-picked); }
.kdo .kdo-today {
  position: absolute; left: 50%; top: calc(50% + 13px); width: 5px; height: 5px;
  margin: -2.5px 0 0 -2.5px; border-radius: 9999px; background: var(--kdo-dot);
}
.kdo .kdo-day[data-picked] .kdo-today { background: currentColor; }

/* hours pane */
.kdo .kdo-side { display: flex; flex-direction: column; padding: 32px; border-left: 1px solid var(--kdo-rule); min-width: 0; }
.kdo .kdo-hours { display: flex; flex-direction: column; }
.kdo .kdo-question { margin: 0; font-size: 14px; line-height: 20px; color: var(--kdo-text); }
.kdo .kdo-ranges { display: flex; flex-direction: column; gap: 8px; margin-top: 14px; }
.kdo .kdo-range { display: flex; align-items: center; }
.kdo .kdo-field {
  appearance: none; -webkit-appearance: none; width: 100px; height: 36px; padding: 0 12px;
  border: 1px solid var(--kdo-field-border); border-radius: 10px; box-shadow: var(--kdo-field-shadow);
  background: transparent; color: var(--kdo-field-text); font-size: 14px; line-height: 20px;
  font-variant-numeric: tabular-nums;
}
.kdo .kdo-field option { color: initial; background: initial; }
.kdo .kdo-field:focus-visible { outline-offset: 1px; }
.kdo .kdo-dash { width: 8px; margin: 0 12px; text-align: center; font-size: 16px; line-height: 24px; color: var(--kdo-text); }
.kdo .kdo-icon-btn {
  display: inline-flex; align-items: center; justify-content: center; width: 32px; height: 32px;
  margin-left: 10px; border-radius: 10px; color: var(--kdo-strong);
}
.kdo .kdo-icon-btn:hover { background: var(--kdo-ghost-hover); }
.kdo .kdo-icon-btn svg { width: 16px; height: 16px; }
.kdo .kdo-toggle { display: flex; align-items: center; gap: 9px; margin-top: 18px; cursor: pointer; }
.kdo .kdo-switch {
  position: relative; flex: none; width: 44px; height: 24px; border: 2px solid transparent;
  border-radius: 9999px; background: var(--kdo-switch-off);
}
.kdo .kdo-switch[aria-checked="true"] { background: var(--kdo-switch-on); }
.kdo .kdo-thumb {
  position: absolute; top: 0; left: 0; width: 20px; height: 20px; border-radius: 9999px;
  background: var(--kdo-thumb); box-shadow: 0 1px 2px rgba(0, 0, 0, 0.15);
}
.kdo .kdo-switch[aria-checked="true"] .kdo-thumb { transform: translateX(20px); }
.dark .kdo:not([data-kesai-theme="host"]) .kdo-switch[aria-checked="true"] .kdo-thumb { background: #0f0f0f; }
.kdo .kdo-toggle-label { font-size: 14px; line-height: 20px; font-weight: 500; color: var(--kdo-strong); }
.kdo .kdo-footer { display: flex; justify-content: flex-end; align-items: center; gap: 8px; margin-top: auto; }
.kdo .kdo-hours + .kdo-footer { padding-top: 32px; }
.kdo .kdo-btn {
  display: inline-flex; align-items: center; justify-content: center; height: 32px; padding: 0 12px;
  border-radius: 10px; font-size: 14px; line-height: 20px; font-weight: 500; white-space: nowrap;
}
.kdo .kdo-close { color: var(--kdo-muted); }
.kdo .kdo-close:hover { background: var(--kdo-ghost-hover); color: var(--kdo-strong); }
.kdo .kdo-save {
  min-width: 114px; background: var(--kdo-primary); color: var(--kdo-primary-text);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
}
.kdo .kdo-save:hover:not(:disabled) { opacity: 0.9; }
.kdo .kdo-save:disabled { opacity: 0.5; }

/* the trigger ("Add an override") */
.kdo-trigger {
  display: inline-flex; align-items: center; gap: 6px; height: 36px; padding: 0 12px;
  border: 1px solid var(--kdo-field-border); border-radius: 10px; background: transparent;
  color: var(--kdo-strong); font-family: var(--kdo-font); font-size: 14px; line-height: 20px;
  font-weight: 500; cursor: pointer;
}
.kdo-trigger:hover { background: var(--kdo-ghost-hover); }
.kdo-trigger:focus { outline: none; }
.kdo-trigger:focus-visible { outline: 2px solid var(--kdo-ring); outline-offset: 2px; }
.kdo-trigger svg { width: 16px; height: 16px; }

/* stacked: phones */
${STACKED} {
  .kdo { grid-template-columns: minmax(0, 1fr); width: calc(100vw - 20px); min-height: 0; }
  .kdo .kdo-cal { padding: 24px 24px 0; }
  .kdo .kdo-weekdays { margin-top: 6px; padding: 16px 0; border-top: 1px solid var(--kdo-rule); border-bottom: 1px solid var(--kdo-rule); }
  .kdo .kdo-days { margin-top: 8px; }
  .kdo .kdo-side { border-left: 0; padding: 32px 24px 24px; }
}

@media (prefers-reduced-motion: no-preference) {
  .kdo .kdo-day, .kdo .kdo-btn, .kdo .kdo-nav button { transition: background-color 120ms, box-shadow 120ms; }
  .kdo .kdo-thumb { transition: transform 150ms ease; }
}
`;

/** Injected once per document (React 19 hoists and de-duplicates by href). */
function KitStyles() {
  return (
    <style href="kesai-calcom-date-override" precedence="medium">
      {KIT_CSS}
    </style>
  );
}

/* -------------------------------------------------------------------------- */
/* Pieces                                                                     */
/* -------------------------------------------------------------------------- */

function TimeField({
  value,
  label,
  options,
  format,
  onChange,
}: {
  value: string;
  label: string;
  options: string[];
  format: DateOverrideTimeFormat;
  onChange: (t: string) => void;
}) {
  const list = options.includes(value) ? options : [...options, value].sort();
  return (
    <select
      className="kdo-field"
      aria-label={label}
      value={value}
      data-kesai-time=""
      onChange={(e) => onChange(e.target.value)}
    >
      {list.map((t) => (
        <option key={t} value={t}>
          {formatTime(t, format)}
        </option>
      ))}
    </select>
  );
}

/* -------------------------------------------------------------------------- */
/* DateOverride                                                               */
/* -------------------------------------------------------------------------- */

export function DateOverride({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  trigger,
  month,
  minDate,
  today: todayProp,
  weekStart = 1,
  defaultValue,
  onValueChange,
  onSave,
  timeFormat = "24h",
  step = 15,
  labels: labelsProp,
  targets,
  theme = "calcom",
  className,
}: DateOverrideProps) {
  const labels = { ...defaultDateOverrideLabels, ...labelsProp };
  const id = React.useId();
  const titleId = `${id}-title`;
  const monthId = `${id}-month`;
  const contentRef = React.useRef<HTMLDivElement>(null);
  const gridRef = React.useRef<HTMLDivElement>(null);

  const today = React.useMemo(() => day0(todayProp ?? new Date()), [todayProp]);
  const min = React.useMemo(() => day0(minDate ?? today), [minDate, today]);
  const isOpenDay = React.useCallback((d: Date) => day0(d) >= min, [min]);

  const [openState, setOpenState] = React.useState(defaultOpen);
  const open = openProp ?? openState;

  const initial = React.useCallback(
    (): DateOverrideValue => ({
      dates: defaultValue?.dates ?? [],
      ranges: defaultValue?.ranges?.length ? defaultValue.ranges : [DEFAULT_RANGE],
      unavailable: defaultValue?.unavailable ?? false,
    }),
    [defaultValue],
  );
  const [value, setValueState] = React.useState<DateOverrideValue>(initial);
  const setValue = (next: DateOverrideValue) => {
    setValueState(next);
    onValueChange?.(next);
  };

  const firstMonth = React.useCallback(
    () => monthStart(month ?? (defaultValue?.dates?.[0] ? parseKey(defaultValue.dates[0]) : min)),
    [month, defaultValue, min],
  );
  const [shown, setShown] = React.useState<Date>(firstMonth);

  const setOpen = (next: boolean) => {
    if (next) {
      // Each opening starts from the default value and month.
      setValueState(initial());
      setShown(firstMonth());
      setFocusDay(null);
    }
    if (openProp === undefined) setOpenState(next);
    onOpenChange?.(next);
  };

  // A controlled open (no trigger click) also starts fresh.
  const wasOpen = React.useRef(open);
  React.useEffect(() => {
    if (open && !wasOpen.current && openProp !== undefined) {
      setValueState(initial());
      setShown(firstMonth());
      setFocusDay(null);
    }
    wasOpen.current = open;
  }, [open, openProp, initial, firstMonth]);

  const picked = React.useMemo(() => new Set(value.dates), [value.dates]);
  const weekdayIndex = (d: Date) => (d.getDay() - weekStart + 7) % 7;

  // The day that holds the grid's single Tab stop.
  const [focusDay, setFocusDay] = React.useState<Date | null>(null);
  const tabDay = React.useMemo(() => {
    if (focusDay && sameMonth(focusDay, shown)) return focusDay;
    const count = daysIn(shown.getFullYear(), shown.getMonth());
    const days = Array.from(
      { length: count },
      (_, i) => new Date(shown.getFullYear(), shown.getMonth(), i + 1),
    );
    return (
      days.find((d) => picked.has(dateKey(d))) ??
      days.find((d) => sameDay(d, today) && isOpenDay(d)) ??
      days.find(isOpenDay) ??
      shown
    );
  }, [focusDay, shown, picked, today, isOpenDay]);

  const wantFocus = React.useRef(false);
  React.useEffect(() => {
    if (!wantFocus.current) return;
    wantFocus.current = false;
    gridRef.current?.querySelector<HTMLElement>(`[data-kesai-day="${dateKey(tabDay)}"]`)?.focus();
  }, [tabDay]);

  const minMonth = monthStart(min);
  const canPrev = shown > minMonth;
  const showMonth = (m: Date) => {
    const next = monthStart(m);
    if (next < minMonth) return;
    setShown(next);
  };

  const toggle = (d: Date) => {
    if (!isOpenDay(d)) return;
    setFocusDay(d);
    const key = dateKey(d);
    const dates = picked.has(key)
      ? value.dates.filter((k) => k !== key)
      : [...value.dates, key].sort();
    setValue({ ...value, dates });
  };

  const moveFocus = (d: Date) => {
    if (monthStart(d) < minMonth) return;
    if (!sameMonth(d, shown)) setShown(monthStart(d));
    wantFocus.current = true;
    setFocusDay(d);
  };

  const onGridKey = (e: React.KeyboardEvent) => {
    const from = tabDay;
    let to: Date;
    switch (e.key) {
      case "ArrowLeft":
        to = addDays(from, -1);
        break;
      case "ArrowRight":
        to = addDays(from, 1);
        break;
      case "ArrowUp":
        to = addDays(from, -7);
        break;
      case "ArrowDown":
        to = addDays(from, 7);
        break;
      case "Home":
        to = addDays(from, -weekdayIndex(from));
        break;
      case "End":
        to = addDays(from, 6 - weekdayIndex(from));
        break;
      case "PageUp":
        to = addMonths(from, -1);
        break;
      case "PageDown":
        to = addMonths(from, 1);
        break;
      case "Enter":
      case " ":
        e.preventDefault();
        toggle(from);
        return;
      default:
        return;
    }
    e.preventDefault();
    moveFocus(to);
  };

  const times = React.useMemo(() => {
    const out: string[] = [];
    for (let t = 0; t < 24 * 60; t += step) out.push(fromMinutes(t));
    return out;
  }, [step]);

  const setRange = (i: number, patch: Partial<DateOverrideRange>) =>
    setValue({
      ...value,
      ranges: value.ranges.map((r, j) => (j === i ? { ...r, ...patch } : r)),
    });
  const addRange = () => {
    const last = value.ranges[value.ranges.length - 1] ?? DEFAULT_RANGE;
    const start = Math.min(toMinutes(last.end) + 60, 24 * 60 - 2 * step);
    const end = Math.min(start + 60, 24 * 60 - step);
    setValue({
      ...value,
      ranges: [...value.ranges, { start: fromMinutes(start), end: fromMinutes(end) }],
    });
  };
  const removeRange = (i: number) =>
    setValue({ ...value, ranges: value.ranges.filter((_, j) => j !== i) });

  const save = () => {
    if (!value.dates.length) return;
    contentRef.current?.dispatchEvent(
      new CustomEvent("kesai:run", { bubbles: true, detail: { value } }),
    );
    onSave?.(value);
    setOpen(false);
  };

  // Always six week rows: the dialog keeps its height from month to month.
  const lead = weekdayIndex(shown);
  const count = daysIn(shown.getFullYear(), shown.getMonth());
  const weeks: (Date | null)[][] = [];
  for (let w = 0; w < 6; w++) {
    const row: (Date | null)[] = [];
    for (let c = 0; c < 7; c++) {
      const n = w * 7 + c - lead + 1;
      row.push(n >= 1 && n <= count ? new Date(shown.getFullYear(), shown.getMonth(), n) : null);
    }
    weeks.push(row);
  }
  const weekdays = Array.from({ length: 7 }, (_, i) => DAY_NAMES[(weekStart + i) % 7] ?? "");

  const targetsFor = (d: Date) => {
    if (!targets) return undefined;
    const key = dateKey(d);
    const on = (Object.keys(targets) as DateOverrideTargetState[]).filter(
      (s) => targets[s] === key,
    );
    return on.length ? on.join(" ") : undefined;
  };

  const hasDays = value.dates.length > 0;

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <KitStyles />
      {trigger === null ? null : (
        <Dialog.Trigger className="kdo-trigger" data-kesai-theme={theme} data-kesai-trigger="">
          <Plus strokeWidth={2} aria-hidden />
          {trigger ?? labels.trigger}
        </Dialog.Trigger>
      )}
      <Dialog.Portal>
        <Dialog.Overlay className="kdo-overlay" data-kesai-theme={theme} />
        <Dialog.Content
          ref={contentRef}
          className={["kdo", className].filter(Boolean).join(" ")}
          data-kesai-part="date-override"
          data-kesai-theme={theme}
          aria-labelledby={titleId}
          aria-describedby={undefined}
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            const day = contentRef.current?.querySelector<HTMLElement>(
              '[data-kesai-day][tabindex="0"]',
            );
            (day ?? contentRef.current)?.focus();
          }}
        >
          <div className="kdo-cal">
            <Dialog.Title className="kdo-title" id={titleId}>
              {labels.title}
            </Dialog.Title>
            <div className="kdo-head">
              <h3 className="kdo-month" id={monthId} data-kesai-month aria-live="polite">
                {MONTHS[shown.getMonth()]} <span className="kdo-year">{shown.getFullYear()}</span>
              </h3>
              <div className="kdo-nav">
                <button
                  type="button"
                  aria-label={labels.previousMonth}
                  disabled={!canPrev}
                  onClick={() => showMonth(addMonths(shown, -1))}
                >
                  <ChevronLeft strokeWidth={2} aria-hidden />
                </button>
                <button
                  type="button"
                  aria-label={labels.nextMonth}
                  data-kesai-next-month
                  onClick={() => showMonth(addMonths(shown, 1))}
                >
                  <ChevronRight strokeWidth={2} aria-hidden />
                </button>
              </div>
            </div>

            {/* biome-ignore lint/a11y/useSemanticElements: an ARIA grid gives one Tab stop and arrow keys */}
            <div
              ref={gridRef}
              role="grid"
              aria-labelledby={monthId}
              aria-multiselectable="true"
              onKeyDown={onGridKey}
            >
              {/* biome-ignore lint/a11y/useFocusableInteractive: a grid row isn't a control */}
              {/* biome-ignore lint/a11y/useSemanticElements: rows of an ARIA grid */}
              <div role="row" className="kdo-weekdays">
                {weekdays.map((w) => (
                  // biome-ignore lint/a11y/useFocusableInteractive: a column header isn't a control
                  // biome-ignore lint/a11y/useSemanticElements: a header cell of an ARIA grid
                  <div key={w} role="columnheader" className="kdo-wd" aria-label={w}>
                    {w.slice(0, 3)}
                  </div>
                ))}
              </div>
              <div className="kdo-days">
                {weeks.map((week, w) => (
                  // biome-ignore lint/a11y/useFocusableInteractive: a grid row isn't a control
                  // biome-ignore lint/a11y/useSemanticElements: rows of an ARIA grid
                  <div role="row" className="kdo-week" key={w}>
                    {week.map((d, c) => {
                      if (!d) {
                        return (
                          // biome-ignore lint/a11y/useFocusableInteractive: an empty cell
                          // biome-ignore lint/a11y/useSemanticElements: a cell of an ARIA grid
                          <div key={`blank-${c}`} role="gridcell" className="kdo-cell" />
                        );
                      }
                      const key = dateKey(d);
                      const openDay = isOpenDay(d);
                      const isPicked = picked.has(key);
                      const isToday = sameDay(d, today);
                      return (
                        // biome-ignore lint/a11y/useFocusableInteractive: its button takes focus
                        // biome-ignore lint/a11y/useSemanticElements: a cell of an ARIA grid
                        <div
                          key={key}
                          role="gridcell"
                          className="kdo-cell"
                          aria-selected={isPicked}
                        >
                          <button
                            type="button"
                            className="kdo-day"
                            data-kesai-day={key}
                            data-kesai-target={targetsFor(d)}
                            data-open={openDay ? "" : undefined}
                            data-picked={isPicked ? "" : undefined}
                            aria-disabled={openDay ? undefined : "true"}
                            aria-current={isToday ? "date" : undefined}
                            aria-label={`${fullDate(d)}${isToday ? ", today" : ""}`}
                            tabIndex={sameDay(d, tabDay) ? 0 : -1}
                            onFocus={() => setFocusDay(d)}
                            onClick={() => toggle(d)}
                          >
                            {d.getDate()}
                            {isToday ? <span className="kdo-today" aria-hidden="true" /> : null}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="kdo-side">
            {hasDays ? (
              <div className="kdo-hours">
                <p className="kdo-question">{labels.hours}</p>
                {value.unavailable ? null : (
                  <div className="kdo-ranges">
                    {value.ranges.map((r, i) => {
                      const nth = i > 0 ? `, range ${i + 1}` : "";
                      return (
                        <div className="kdo-range" key={i}>
                          <TimeField
                            value={r.start}
                            label={`${labels.startTime}${nth}`}
                            options={times}
                            format={timeFormat}
                            onChange={(start) => setRange(i, { start })}
                          />
                          <span className="kdo-dash" aria-hidden="true">
                            -
                          </span>
                          <TimeField
                            value={r.end}
                            label={`${labels.endTime}${nth}`}
                            options={times}
                            format={timeFormat}
                            onChange={(end) => setRange(i, { end })}
                          />
                          {i === 0 ? (
                            <button
                              type="button"
                              className="kdo-icon-btn"
                              aria-label={labels.addRange}
                              onClick={addRange}
                            >
                              <Plus strokeWidth={2} aria-hidden />
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="kdo-icon-btn"
                              aria-label={`${labels.removeRange} ${i + 1}`}
                              onClick={() => removeRange(i)}
                            >
                              <Trash2 strokeWidth={2} aria-hidden />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
                <label className="kdo-toggle">
                  <button
                    type="button"
                    role="switch"
                    className="kdo-switch"
                    aria-checked={value.unavailable}
                    aria-labelledby={`${id}-unavailable`}
                    onClick={() => setValue({ ...value, unavailable: !value.unavailable })}
                  >
                    <span className="kdo-thumb" aria-hidden="true" />
                  </button>
                  <span className="kdo-toggle-label" id={`${id}-unavailable`}>
                    {labels.unavailable}
                  </span>
                </label>
              </div>
            ) : null}
            <div className="kdo-footer">
              <Dialog.Close className="kdo-btn kdo-close">{labels.close}</Dialog.Close>
              {hasDays ? (
                <button type="button" className="kdo-btn kdo-save" onClick={save}>
                  {labels.save}
                </button>
              ) : null}
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function parseKey(key: string) {
  const [y = 1970, m = 1, d = 1] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export default DateOverride;
