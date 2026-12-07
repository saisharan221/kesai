import { ChevronDown, ChevronLeft, ChevronRight, Clock, Globe, MapPin } from "lucide-react";

// SPDX-License-Identifier: MIT
// Behaviour modelled on Cal.com (AGPL-3.0); no Cal.com code
//
// A public booking page in one box: the event's details, a month of days (open days are filled
// tiles) and the picked day's start times. Built from a written spec; nothing is fetched.
//
// Usage — works with no props at all (an example event, open Monday to Friday 09:00–17:00):
//
//   import { Booker } from "@/components/calcom-booker";
//
//   <Booker
//     event={{ title: "Intro call", description: "…", durationMinutes: 15,
//              location: "In Person (Organizer Address)", host: { name: "Mara Quillon" } }}
//     timezone="Europe/London"
//     availability={(date) => (isWeekday(date) ? ["09:00", "09:15", …] : [])}
//     onSelectSlot={(date, time, iso) => openBookingForm(iso)}
//   />
//
// Picking a time dispatches a bubbling `kesai:run` CustomEvent ({ detail: { value: iso } }) from
// the root and calls `onSelectSlot`. The days are one Tab stop (arrows, Home/End, Page Up/Down);
// the 12h/24h toggle is a radio group; every slot is its own Tab stop.
//
// Styling ships with the kit (a scoped <style> keyed on `.kbk`): Cal.com's measured look, light
// and `.dark`. Pass theme="host" to use the host's shadcn tokens instead.

import * as React from "react";

export interface BookerEvent {
  title: string;
  description?: string;
  durationMinutes: number;
  location?: string;
  host: { name: string; avatarUrl?: string };
}

export type BookerTimeFormat = "12h" | "24h";
export type BookerTheme = "calcom" | "host";
/** A captured state the kit's demo can point a checker at. */
export type BookerTargetState = "hover" | "focus" | "selected";

export interface BookerProps {
  event?: BookerEvent;
  /** Shown in the details column. Defaults to the browser's zone. */
  timezone?: string;
  /** The month shown first (any date in it). Defaults to the month of `today`. */
  month?: Date;
  /** Pin "today" (days before it are closed). Defaults to now. */
  today?: Date;
  /** Free start times ("HH:mm", 24h) on a date; an empty list closes the day. */
  availability?: (date: Date) => string[];
  /** Controlled picked day. */
  selectedDate?: Date;
  /** Uncontrolled initial picked day. Default: the first open day on or after `today`. */
  defaultSelectedDate?: Date;
  onSelectDate?: (date: Date) => void;
  timeFormat?: BookerTimeFormat;
  defaultTimeFormat?: BookerTimeFormat;
  onTimeFormatChange?: (format: BookerTimeFormat) => void;
  /** A time was picked: the date, its "HH:mm" and the ISO start ("2026-12-07T09:00:00"). */
  onSelectSlot?: (date: Date, time: string, iso: string) => void;
  onMonthChange?: (month: Date) => void;
  /** The timezone button was pressed (the kit ships no zone picker). */
  onTimezoneClick?: () => void;
  /**
   * Demo/verification only: marks days with `data-kesai-target` so a checker can drive a captured
   * state, e.g. `{ hover: "2026-12-09", focus: "2026-12-07", selected: "2026-12-10" }`.
   */
  targets?: Partial<Record<BookerTargetState, string>>;
  /** "calcom" (default): the measured Cal.com look. "host": the host's shadcn tokens. */
  theme?: BookerTheme;
  /**
   * Stacked layout (phones, hosts under 1080px): "viewport" (default) caps the box at the
   * viewport's height and scrolls inside it, like an embedded booking page; "auto" lets it grow
   * to its full height so the page scrolls.
   */
  stackedHeight?: "viewport" | "auto";
  className?: string;
}

/* -------------------------------------------------------------------------- */
/* Dates                                                                      */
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
/** Monday first. */
const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

const pad2 = (n: number) => String(n).padStart(2, "0");
const day0 = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const monthStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1);
const daysIn = (y: number, m: number) => new Date(y, m + 1, 0).getDate();
/** The same day of month `n` months away, clamped to that month's length. */
function addMonths(d: Date, n: number) {
  const y = d.getFullYear();
  const m = d.getMonth() + n;
  const first = new Date(y, m, 1);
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
/** 0 = Monday … 6 = Sunday. */
const weekdayIndex = (d: Date) => (d.getDay() + 6) % 7;
export const dateKey = (d: Date) =>
  `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const fullDate = (d: Date) =>
  `${WEEKDAYS[weekdayIndex(d)]}, ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;

/** "09:00" → "9:00am" (12h) or "09:00" (24h). */
export function formatTime(time: string, format: BookerTimeFormat) {
  const [h = 0, m = 0] = time.split(":").map(Number);
  if (format === "24h") return `${pad2(h)}:${pad2(m)}`;
  return `${h % 12 || 12}:${pad2(m)}${h < 12 ? "am" : "pm"}`;
}

/** Start times every `step` minutes from `from` up to (not including) `to`, "HH:mm". */
export function timesBetween(from: string, to: string, step: number) {
  const mins = (t: string) => {
    const [h = 0, m = 0] = t.split(":").map(Number);
    return h * 60 + m;
  };
  const out: string[] = [];
  for (let t = mins(from); t + step <= mins(to); t += step)
    out.push(`${pad2(Math.floor(t / 60))}:${pad2(t % 60)}`);
  return out;
}

export const defaultBookerEvent: BookerEvent = {
  title: "Intro call",
  description: "A short first conversation about your project and timeline.",
  durationMinutes: 15,
  location: "In Person (Organizer Address)",
  host: { name: "Mara Quillon" },
};

/** Monday to Friday, 09:00–17:00, every 15 minutes. */
export const weekdayAvailability = (date: Date) =>
  weekdayIndex(date) < 5 ? timesBetween("09:00", "17:00", 15) : [];

const formatDuration = (min: number) =>
  min < 60 ? `${min}m` : min % 60 ? `${Math.floor(min / 60)}h ${min % 60}m` : `${min / 60}h`;

/* -------------------------------------------------------------------------- */
/* Scoped styles                                                              */
/* -------------------------------------------------------------------------- */
// Unlayered CSS, so it outranks Tailwind's layers. Every colour reads from a --kbk-* variable.

const VARS_LIGHT = `
  --kbk-bg: #ffffff;
  --kbk-border: #e5e7eb;
  --kbk-text: #3c3e44;
  --kbk-strong: #070a0d;
  --kbk-muted: #6b7280;
  --kbk-day: #e5e7eb;
  --kbk-day-text: #070a0d;
  --kbk-closed-text: #3c3e44;
  --kbk-picked: #292929;
  --kbk-picked-text: #ffffff;
  --kbk-hover-ring: #292929;
  --kbk-slot-bg: #ffffff;
  --kbk-slot-border: #d1d5db;
  --kbk-slot-text: #070a0d;
  --kbk-slot-hover-bg: #f6f7f9;
  --kbk-slot-hover-border: #292929;
  --kbk-dot: #00c950;
  --kbk-track: rgba(7, 10, 13, 0.04);
  --kbk-chip: #ffffff;
  --kbk-chip-border: #e5e7eb;
  --kbk-nav-hover: #f3f4f6;
  --kbk-avatar-bg: #e5e7eb;
  --kbk-avatar-fg: #1f2937;
  --kbk-ring: #6b7280;
  --kbk-ring-picked: #9ca3af;`;

const VARS_DARK = `
  --kbk-bg: #171717;
  --kbk-border: #262626;
  --kbk-text: #d4d4d4;
  --kbk-strong: #fafafa;
  --kbk-muted: #a3a3a3;
  --kbk-day: #404040;
  --kbk-day-text: #fafafa;
  --kbk-closed-text: #d4d4d4;
  --kbk-picked: #fafafa;
  --kbk-picked-text: #000000;
  --kbk-hover-ring: #fafafa;
  --kbk-slot-bg: #0f0f0f;
  --kbk-slot-border: #4d4d4d;
  --kbk-slot-text: #d4d4d4;
  --kbk-slot-hover-bg: #171717;
  --kbk-slot-hover-border: #fafafa;
  --kbk-dot: #00c950;
  --kbk-track: rgba(255, 255, 255, 0.06);
  --kbk-chip: #0f0f0f;
  --kbk-chip-border: #262626;
  --kbk-nav-hover: #262626;
  --kbk-avatar-bg: #f5f5f5;
  --kbk-avatar-fg: #171717;
  --kbk-ring: #a3a3a3;
  --kbk-ring-picked: #737373;`;

const VARS_HOST = `
  --kbk-bg: var(--background, #fff);
  --kbk-border: var(--border, #e5e5e5);
  --kbk-text: var(--foreground, #0a0a0a);
  --kbk-strong: var(--foreground, #0a0a0a);
  --kbk-muted: var(--muted-foreground, #737373);
  --kbk-day: var(--secondary, #f5f5f5);
  --kbk-day-text: var(--secondary-foreground, #171717);
  --kbk-closed-text: var(--foreground, #0a0a0a);
  --kbk-picked: var(--primary, #171717);
  --kbk-picked-text: var(--primary-foreground, #fafafa);
  --kbk-hover-ring: var(--primary, #171717);
  --kbk-slot-bg: var(--background, #fff);
  --kbk-slot-border: var(--border, #e5e5e5);
  --kbk-slot-text: var(--foreground, #0a0a0a);
  --kbk-slot-hover-bg: var(--accent, #f5f5f5);
  --kbk-slot-hover-border: var(--primary, #171717);
  --kbk-track: var(--muted, #f5f5f5);
  --kbk-chip: var(--background, #fff);
  --kbk-chip-border: var(--border, #e5e5e5);
  --kbk-nav-hover: var(--accent, #f5f5f5);
  --kbk-avatar-bg: var(--muted, #f5f5f5);
  --kbk-avatar-fg: var(--foreground, #0a0a0a);
  --kbk-ring: var(--ring, #a1a1a1);
  --kbk-ring-picked: var(--ring, #a1a1a1);
  --kbk-font: var(--font-sans, inherit);`;

const CALCOM = `.kbk:not([data-kesai-theme="host"])`;
const STACKED = "@media (max-width: 1079.98px)";

const KIT_CSS = `
.kbk {${VARS_LIGHT}
  --kbk-font: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
}
.dark ${CALCOM} {${VARS_DARK}
}
@media (prefers-color-scheme: dark) {
  :root:not(.light):not(.dark) ${CALCOM} {${VARS_DARK}
  }
}
.kbk[data-kesai-theme="host"] {${VARS_HOST}
}

.kbk {
  box-sizing: border-box;
  display: grid;
  grid-template-columns: 280px minmax(0, 1fr) 280px;
  width: 1040px;
  max-width: 100%;
  margin-inline: auto;
  background: var(--kbk-bg);
  color: var(--kbk-text);
  border: 1px solid var(--kbk-border);
  border-radius: 8px;
  font-family: var(--kbk-font);
  font-size: 14px;
  line-height: 20px;
  text-align: left;
  -webkit-font-smoothing: antialiased;
}
.kbk *, .kbk *::before, .kbk *::after { box-sizing: border-box; }
.kbk button {
  font: inherit;
  color: inherit;
  background: none;
  border: 0;
  margin: 0;
  padding: 0;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}
.kbk button:focus { outline: none; }
.kbk button:focus-visible { outline: 2px solid var(--kbk-ring); outline-offset: -2px; }
.kbk .kbk-sr {
  position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px;
  overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0;
}

/* details */
.kbk .kbk-details { padding: 24px; min-width: 0; }
.kbk .kbk-avatar {
  display: block; width: 24px; height: 24px; border-radius: 9999px; overflow: hidden;
  background: var(--kbk-avatar-bg); color: var(--kbk-avatar-fg); object-fit: cover;
}
.kbk .kbk-host { margin: 8px 0 0; font-size: 14px; line-height: 20px; font-weight: 600; color: var(--kbk-muted); }
.kbk .kbk-title { margin: 8px 0 0; font-size: 20px; line-height: 28px; font-weight: 600; color: var(--kbk-text); }
.kbk .kbk-desc {
  margin: 8px 0 0; max-height: 40px; overflow-y: auto; font-size: 14px; line-height: 20px;
  font-weight: 400; color: var(--kbk-text); overflow-wrap: anywhere;
}
.kbk .kbk-meta { list-style: none; margin: 32px 0 0; padding: 0; display: flex; flex-direction: column; gap: 16px; }
.kbk .kbk-meta li { display: flex; align-items: center; gap: 8px; font-weight: 500; color: var(--kbk-text); min-width: 0; }
.kbk .kbk-icon { width: 16px; height: 16px; flex: none; }
.kbk .kbk-tz { display: inline-flex; align-items: center; gap: 4px; border-radius: 6px; font-weight: 500; }
.kbk .kbk-tz:hover { text-decoration: underline; text-underline-offset: 3px; }

/* calendar */
.kbk .kbk-cal { padding: 12px 20px; border-left: 1px solid var(--kbk-border); min-width: 0; }
.kbk .kbk-cal-head { display: flex; align-items: center; justify-content: space-between; height: 36px; }
.kbk .kbk-month { margin: 0; font-size: 16px; line-height: 24px; font-weight: 600; color: var(--kbk-strong); }
.kbk .kbk-year { font-weight: 500; color: var(--kbk-muted); }
.kbk .kbk-nav { display: flex; }
.kbk .kbk-nav button {
  display: inline-flex; align-items: center; justify-content: center; width: 36px; height: 36px;
  border-radius: 10px; color: var(--kbk-muted);
}
.kbk .kbk-nav button:hover:not(:disabled) { background: var(--kbk-nav-hover); color: var(--kbk-strong); }
.kbk .kbk-nav button:disabled { opacity: 0.45; cursor: default; }
.kbk .kbk-nav svg { width: 16px; height: 16px; }
.kbk .kbk-weekdays, .kbk .kbk-week {
  display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px; max-width: 438px;
}
.kbk .kbk-weekdays { margin-top: 19px; }
.kbk .kbk-wd {
  font-size: 12px; line-height: 16px; font-weight: 500; letter-spacing: 0.08em;
  text-transform: uppercase; text-align: center; color: var(--kbk-strong);
}
.kbk .kbk-days { display: flex; flex-direction: column; gap: 4px; margin-top: 16px; }
.kbk .kbk-cell { aspect-ratio: 1 / 1; min-width: 0; }
.kbk .kbk-day {
  position: relative; display: flex; align-items: center; justify-content: center;
  width: 100%; height: 100%; border-radius: 8px; font-size: 14px; line-height: 20px;
  font-variant-numeric: tabular-nums;
}
.kbk .kbk-day[data-open] { background: var(--kbk-day); color: var(--kbk-day-text); font-weight: 500; }
.kbk .kbk-day:not([data-open]) { color: var(--kbk-closed-text); font-weight: 300; cursor: default; }
.kbk .kbk-day[data-open]:hover { box-shadow: inset 0 0 0 2px var(--kbk-hover-ring); }
.kbk .kbk-day[data-picked] { background: var(--kbk-picked); color: var(--kbk-picked-text); }
.kbk .kbk-day[data-picked]:hover { box-shadow: none; }
.kbk .kbk-day[data-picked]:focus-visible { outline-color: var(--kbk-ring-picked); }
.kbk .kbk-today {
  position: absolute; left: 50%; top: calc(50% + 12px); width: 5px; height: 5px;
  margin: -2.5px 0 0 -2.5px; border-radius: 9999px; background: currentColor;
}

/* slots */
.kbk .kbk-slots { position: relative; border-left: 1px solid var(--kbk-border); min-width: 0; }
.kbk .kbk-slots-inner { position: absolute; inset: 0; display: flex; flex-direction: column; padding: 12px 20px 0; }
.kbk .kbk-slots-head { display: flex; align-items: center; justify-content: space-between; height: 32px; flex: none; }
.kbk .kbk-slots-day { margin: 0; font-weight: 500; line-height: 24px; white-space: nowrap; }
.kbk .kbk-slots-wd { font-size: 16px; line-height: 24px; color: var(--kbk-strong); }
.kbk .kbk-slots-dd { font-size: 14px; line-height: 20px; color: var(--kbk-text); }
.kbk .kbk-format { display: flex; gap: 2px; padding: 2px; border-radius: 10px; background: var(--kbk-track); }
.kbk .kbk-format button {
  height: 28px; padding: 0 7px; border-radius: 10px; border: 1px solid transparent;
  font-size: 14px; line-height: 20px; font-weight: 500; color: var(--kbk-text);
}
.kbk .kbk-format button[aria-checked="true"] {
  background: var(--kbk-chip); border-color: var(--kbk-chip-border); color: var(--kbk-strong);
}
.kbk .kbk-list {
  list-style: none; margin: 12px 0 0; padding: 0 0 12px; flex: 1 1 auto; min-height: 0;
  overflow-y: auto; scrollbar-width: none; display: flex; flex-direction: column; gap: 8px;
}
.kbk .kbk-list::-webkit-scrollbar { display: none; }
.kbk .kbk-slot {
  display: flex; align-items: center; justify-content: center; gap: 8px; width: 100%; height: 36px;
  border-radius: 10px; border: 1px solid var(--kbk-slot-border); background: var(--kbk-slot-bg);
  color: var(--kbk-slot-text); font-size: 14px; line-height: 20px; font-weight: 500;
  font-variant-numeric: tabular-nums;
  box-shadow: 0 2px 3px rgba(0, 0, 0, 0.03), 0 2px 2px -1px rgba(0, 0, 0, 0.03);
}
.kbk .kbk-slot:hover { border-color: var(--kbk-slot-hover-border); background: var(--kbk-slot-hover-bg); }
.kbk .kbk-dot { width: 8px; height: 8px; border-radius: 9999px; background: var(--kbk-dot); flex: none; }
.kbk .kbk-empty { margin: 12px 0 0; color: var(--kbk-muted); }

/* stacked: phone and narrow hosts */
${STACKED} {
  .kbk { grid-template-columns: minmax(0, 1fr); width: 100%; border: 0; border-radius: 0; }
  .kbk[data-stacked-height="viewport"] { max-height: 100dvh; overflow-y: auto; overscroll-behavior: contain; }
  .kbk .kbk-cal { border-left: 0; }
  .kbk .kbk-weekdays, .kbk .kbk-week { max-width: none; }
  .kbk .kbk-weekdays {
    margin-top: 4px; padding: 15.5px 0; border-top: 1px solid var(--kbk-border);
    border-bottom: 1px solid var(--kbk-border);
  }
  .kbk .kbk-days { margin-top: 8px; }
  .kbk .kbk-slots { border-left: 0; }
  .kbk .kbk-slots-inner { position: static; padding: 12px 20px 12px; }
  .kbk .kbk-list { overflow: visible; padding: 0; }
}

@media (prefers-reduced-motion: no-preference) {
  .kbk .kbk-day, .kbk .kbk-slot, .kbk .kbk-nav button { transition: background-color 120ms, box-shadow 120ms, border-color 120ms; }
}
`;

/** Injected once per document (React 19 hoists and de-duplicates by href). */
function KitStyles() {
  return (
    <style href="kesai-calcom-booker" precedence="medium">
      {KIT_CSS}
    </style>
  );
}

function AvatarPlaceholder() {
  return (
    <svg className="kbk-avatar" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="9.5" r="4" fill="currentColor" />
      <path d="M4.5 21.5c.8-4 3.9-6.3 7.5-6.3s6.7 2.3 7.5 6.3Z" fill="currentColor" />
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/* Booker                                                                     */
/* -------------------------------------------------------------------------- */

export function Booker({
  event = defaultBookerEvent,
  timezone,
  month,
  today: todayProp,
  availability = weekdayAvailability,
  selectedDate: selectedProp,
  defaultSelectedDate,
  onSelectDate,
  timeFormat: formatProp,
  defaultTimeFormat = "24h",
  onTimeFormatChange,
  onSelectSlot,
  onMonthChange,
  onTimezoneClick,
  targets,
  theme = "calcom",
  stackedHeight = "viewport",
  className,
}: BookerProps) {
  const id = React.useId();
  const rootRef = React.useRef<HTMLElement>(null);
  const gridRef = React.useRef<HTMLDivElement>(null);
  const slotsRef = React.useRef<HTMLDivElement>(null);
  const today = React.useMemo(() => day0(todayProp ?? new Date()), [todayProp]);
  const zone = React.useMemo(
    () => timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone,
    [timezone],
  );

  const slotsFor = React.useCallback(
    (d: Date) => (day0(d) < today ? [] : availability(d)),
    [availability, today],
  );
  const isOpen = React.useCallback((d: Date) => slotsFor(d).length > 0, [slotsFor]);

  const firstOpen = React.useMemo(() => {
    for (let i = 0; i < 366; i++) {
      const d = addDays(today, i);
      if (isOpen(d)) return d;
    }
    return today;
  }, [today, isOpen]);

  const [selectedState, setSelectedState] = React.useState<Date>(() =>
    day0(defaultSelectedDate ?? firstOpen),
  );
  const selected = selectedProp ? day0(selectedProp) : selectedState;

  const [shown, setShown] = React.useState<Date>(() => monthStart(month ?? selectedProp ?? today));
  const [formatState, setFormatState] = React.useState<BookerTimeFormat>(defaultTimeFormat);
  const format = formatProp ?? formatState;

  // The day that holds the grid's single Tab stop.
  const [focusDay, setFocusDay] = React.useState<Date | null>(null);
  const tabDay = React.useMemo(() => {
    if (focusDay && sameMonth(focusDay, shown)) return focusDay;
    if (sameMonth(selected, shown)) return selected;
    if (sameMonth(today, shown)) return today;
    for (let d = 1; d <= daysIn(shown.getFullYear(), shown.getMonth()); d++) {
      const date = new Date(shown.getFullYear(), shown.getMonth(), d);
      if (isOpen(date)) return date;
    }
    return shown;
  }, [focusDay, selected, shown, today, isOpen]);

  const wantFocus = React.useRef(false);
  React.useEffect(() => {
    if (!wantFocus.current) return;
    wantFocus.current = false;
    gridRef.current?.querySelector<HTMLElement>(`[data-kesai-day="${dateKey(tabDay)}"]`)?.focus();
  }, [tabDay]);

  const minMonth = monthStart(today);
  const canPrev = shown > minMonth;

  const showMonth = (m: Date) => {
    const next = monthStart(m);
    if (next < minMonth) return;
    setShown(next);
    onMonthChange?.(next);
  };

  const pick = (d: Date, reveal = false) => {
    if (!isOpen(d)) return;
    // Stacked, a tap on a day brings its times into view (keyboard picks keep focus in place).
    if (reveal && window.matchMedia("(max-width: 1079.98px)").matches)
      requestAnimationFrame(() => slotsRef.current?.scrollIntoView({ block: "start" }));
    setFocusDay(d);
    if (!selectedProp) setSelectedState(d);
    onSelectDate?.(d);
  };

  const moveFocus = (d: Date) => {
    if (monthStart(d) < minMonth) return;
    if (!sameMonth(d, shown)) showMonth(d);
    wantFocus.current = true;
    setFocusDay(d);
  };

  const onGridKey = (e: React.KeyboardEvent) => {
    const from = tabDay;
    let to: Date | null = null;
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
        pick(from);
        return;
      default:
        return;
    }
    e.preventDefault();
    moveFocus(to);
  };

  const setFormat = (f: BookerTimeFormat) => {
    if (!formatProp) setFormatState(f);
    onTimeFormatChange?.(f);
  };
  const formatRefs = React.useRef<(HTMLButtonElement | null)[]>([]);
  const onFormatKey = (e: React.KeyboardEvent) => {
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) return;
    e.preventDefault();
    const next: BookerTimeFormat = format === "12h" ? "24h" : "12h";
    setFormat(next);
    formatRefs.current[next === "12h" ? 0 : 1]?.focus();
  };

  const runSlot = (time: string) => {
    const iso = `${dateKey(selected)}T${time}:00`;
    rootRef.current?.dispatchEvent(
      new CustomEvent("kesai:run", { bubbles: true, detail: { value: iso } }),
    );
    onSelectSlot?.(selected, time, iso);
  };

  // Six week rows, always (the box keeps its height from month to month).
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

  const targetsFor = (d: Date) => {
    if (!targets) return undefined;
    const key = dateKey(d);
    const on = (Object.keys(targets) as BookerTargetState[]).filter((s) => targets[s] === key);
    return on.length ? on.join(" ") : undefined;
  };

  const slots = slotsFor(selected);
  const monthId = `${id}-month`;
  const pickedLabel = `${WEEKDAYS[weekdayIndex(selected)]} ${selected.getDate()} ${MONTHS[selected.getMonth()]}`;

  return (
    <section
      ref={rootRef}
      className={["kbk", className].filter(Boolean).join(" ")}
      data-kesai-part="booker"
      data-kesai-theme={theme}
      data-stacked-height={stackedHeight}
      aria-label={`Book ${event.title}`}
    >
      <KitStyles />

      <div className="kbk-details">
        {event.host.avatarUrl ? (
          <img className="kbk-avatar" src={event.host.avatarUrl} alt="" />
        ) : (
          <AvatarPlaceholder />
        )}
        <p className="kbk-host">{event.host.name}</p>
        <h2 className="kbk-title">{event.title}</h2>
        {event.description ? <p className="kbk-desc">{event.description}</p> : null}
        <ul className="kbk-meta">
          <li>
            <Clock className="kbk-icon" strokeWidth={2} aria-hidden />
            <span>
              <span className="kbk-sr">Duration: </span>
              {formatDuration(event.durationMinutes)}
            </span>
          </li>
          {event.location ? (
            <li>
              <MapPin className="kbk-icon" strokeWidth={2} aria-hidden />
              <span>
                <span className="kbk-sr">Location: </span>
                {event.location}
              </span>
            </li>
          ) : null}
          <li>
            <Globe className="kbk-icon" strokeWidth={2} aria-hidden />
            <button type="button" className="kbk-tz" onClick={onTimezoneClick}>
              <span className="kbk-sr">Timezone: </span>
              {zone}
              <ChevronDown className="kbk-icon" strokeWidth={2} aria-hidden />
            </button>
          </li>
        </ul>
      </div>

      <div className="kbk-cal">
        <div className="kbk-cal-head">
          <h3 className="kbk-month" id={monthId} data-kesai-month aria-live="polite">
            {MONTHS[shown.getMonth()]} <span className="kbk-year">{shown.getFullYear()}</span>
          </h3>
          <div className="kbk-nav">
            <button
              type="button"
              aria-label="Previous month"
              disabled={!canPrev}
              onClick={() => showMonth(addMonths(shown, -1))}
            >
              <ChevronLeft strokeWidth={2} aria-hidden />
            </button>
            <button
              type="button"
              aria-label="Next month"
              data-kesai-next-month
              onClick={() => showMonth(addMonths(shown, 1))}
            >
              <ChevronRight strokeWidth={2} aria-hidden />
            </button>
          </div>
        </div>

        {/* biome-ignore lint/a11y/useSemanticElements: an ARIA grid gives one Tab stop and arrow keys */}
        <div ref={gridRef} role="grid" aria-labelledby={monthId} onKeyDown={onGridKey}>
          {/* biome-ignore lint/a11y/useFocusableInteractive: a grid row isn't a control */}
          {/* biome-ignore lint/a11y/useSemanticElements: rows of an ARIA grid */}
          <div role="row" className="kbk-weekdays">
            {WEEKDAYS.map((w) => (
              // biome-ignore lint/a11y/useFocusableInteractive: a column header isn't a control
              // biome-ignore lint/a11y/useSemanticElements: a header cell of an ARIA grid
              <div key={w} role="columnheader" className="kbk-wd" aria-label={w}>
                {w.slice(0, 3)}
              </div>
            ))}
          </div>
          <div className="kbk-days">
            {weeks.map((week) => (
              // biome-ignore lint/a11y/useFocusableInteractive: a grid row isn't a control
              // biome-ignore lint/a11y/useSemanticElements: rows of an ARIA grid
              <div
                role="row"
                className="kbk-week"
                key={dateKey(week.find(Boolean) ?? shown) + week.indexOf(null)}
              >
                {week.map((d, c) => {
                  const cellKey = d ? dateKey(d) : `blank-${c}`;
                  if (!d) {
                    // biome-ignore lint/a11y/useFocusableInteractive: an empty cell
                    // biome-ignore lint/a11y/useSemanticElements: a cell of an ARIA grid
                    return <div key={cellKey} role="gridcell" className="kbk-cell" />;
                  }
                  const open = isOpen(d);
                  const picked = sameDay(d, selected);
                  const isToday = sameDay(d, today);
                  return (
                    // biome-ignore lint/a11y/useFocusableInteractive: its button takes focus
                    // biome-ignore lint/a11y/useSemanticElements: a cell of an ARIA grid
                    <div key={cellKey} role="gridcell" className="kbk-cell" aria-selected={picked}>
                      <button
                        type="button"
                        className="kbk-day"
                        data-kesai-day={dateKey(d)}
                        data-kesai-target={targetsFor(d)}
                        data-open={open ? "" : undefined}
                        data-picked={picked ? "" : undefined}
                        aria-disabled={open ? undefined : "true"}
                        aria-current={isToday ? "date" : undefined}
                        aria-label={`${fullDate(d)}${isToday ? ", today" : ""}, ${open ? "available" : "unavailable"}`}
                        tabIndex={sameDay(d, tabDay) ? 0 : -1}
                        onFocus={() => setFocusDay(d)}
                        onClick={() => pick(d, true)}
                      >
                        {d.getDate()}
                        {isToday ? <span className="kbk-today" aria-hidden="true" /> : null}
                      </button>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="kbk-slots" ref={slotsRef}>
        <div className="kbk-slots-inner">
          <div className="kbk-slots-head">
            <h3 className="kbk-slots-day">
              <span className="kbk-slots-wd">{WEEKDAYS[weekdayIndex(selected)]?.slice(0, 3)}</span>{" "}
              <span className="kbk-slots-dd">{pad2(selected.getDate())}</span>
            </h3>{" "}
            <div
              role="radiogroup"
              aria-label="Time format"
              className="kbk-format"
              data-kesai-format
              onKeyDown={onFormatKey}
            >
              {(["12h", "24h"] as const).map((f, i) => (
                // biome-ignore lint/a11y/useSemanticElements: a styled radio, the native one can't look like this
                <button
                  key={f}
                  ref={(el) => {
                    formatRefs.current[i] = el;
                  }}
                  type="button"
                  role="radio"
                  aria-checked={format === f}
                  tabIndex={format === f ? 0 : -1}
                  onClick={() => setFormat(f)}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>
          {slots.length ? (
            <ul className="kbk-list" aria-label={`Available times for ${pickedLabel}`}>
              {slots.map((t) => (
                <li key={t}>
                  <button
                    type="button"
                    className="kbk-slot"
                    data-kesai-slot
                    onClick={() => runSlot(t)}
                  >
                    <span className="kbk-dot" aria-hidden="true" />
                    {formatTime(t, format)}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="kbk-empty">No times available on {pickedLabel}.</p>
          )}
        </div>
      </div>
    </section>
  );
}

export default Booker;
