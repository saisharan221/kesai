import * as Popover from "@radix-ui/react-popover";

// SPDX-License-Identifier: MIT
// Behaviour modelled on Cal.com (AGPL-3.0); no Cal.com code
//
// Weekly hours: the hours someone can be booked, per weekday. A row per day with an on/off
// switch and the day's name; an on day shows one or more time ranges (start - end), a button to
// add a range and one to copy the day's ranges to other days. Built from a written spec, on
// Radix Popover (what shadcn's popover wraps) for the copy menu.
//
// Usage: works with no props (Monday to Friday, 09:00-17:00):
//
//   import { WeeklySchedule } from "@/components/calcom-weekly-schedule";
//
//   <WeeklySchedule />
//   <WeeklySchedule value={value} onChange={setValue} weekStart={1} timeFormat="24h" />
//
// `value` has seven entries, index 0 = Sunday ... 6 = Saturday; each is a list of
// { start: "HH:mm", end: "HH:mm" } and an empty list means the day is off. "23:59" is the end of
// the day.
//
// Styling ships with the kit as a scoped <style> keyed on `.kws`, with Cal.com's measured light
// and dark looks as --kws-* variables; dark follows `.dark` on <html> (or the system setting when
// <html> has neither `.dark` nor `.light`).
import { Check, Copy, Plus, Trash } from "lucide-react";
import * as React from "react";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

export interface TimeRange {
  /** "HH:mm", 24-hour. */
  start: string;
  /** "HH:mm", 24-hour; "23:59" is the end of the day. */
  end: string;
}

/** Seven days, index 0 = Sunday ... 6 = Saturday. An empty list: the day is off. */
export type WeekSchedule = TimeRange[][];

export const WEEKDAYS = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
] as const;
export type Weekday = (typeof WEEKDAYS)[number];

/** A control in a day's row, for `targets`. */
export type WeeklyScheduleControl = "switch" | "start" | "end" | "add" | "copy";

export interface WeeklyScheduleLabels {
  /** Day names, index 0 = Sunday. */
  days: string[];
  group: string;
  copyTimesTo: string;
  selectAll: string;
  apply: string;
  /** "{day}" is replaced with the day's name. */
  addTimeRange: string;
  /** "{day}" is replaced with the day's name. */
  copyTimes: string;
  removeTimeRange: string;
  /** Hover tooltips of the add and copy buttons. */
  addTip: string;
  copyTip: string;
  startTime: string;
  endTime: string;
  range: string;
  times: string;
  noTimes: string;
}

export const DEFAULT_LABELS: WeeklyScheduleLabels = {
  days: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
  group: "Weekly hours",
  copyTimesTo: "Copy times to",
  selectAll: "Select all",
  apply: "Apply",
  addTimeRange: "Add time range for {day}",
  copyTimes: "Copy {day}'s times",
  removeTimeRange: "Remove time range",
  addTip: "Add time range",
  copyTip: "Copy times",
  startTime: "start time",
  endTime: "end time",
  range: "range",
  times: "Times",
  noTimes: "No matching times",
};

export interface WeeklyScheduleProps {
  /** Controlled value: seven days, index 0 = Sunday. */
  value?: WeekSchedule;
  /** Uncontrolled starting value. Default: Monday to Friday, 09:00-17:00. */
  defaultValue?: WeekSchedule;
  onChange?: (value: WeekSchedule) => void;
  /** First day of the week, 0 = Sunday ... 6 = Saturday. Default 1 (Monday). */
  weekStart?: number;
  /** "24h" (default) shows "09:00"; "12h" shows "9:00am". */
  timeFormat?: "12h" | "24h";
  /** Minutes between the times offered. Default 15. */
  step?: number;
  labels?: Partial<WeeklyScheduleLabels>;
  /**
   * State targets for a visual check: `{ hover: { day: "monday", control: "add" } }` marks that
   * control with `data-kesai-target="hover"`. A control named by several states gets them all.
   */
  targets?: Partial<Record<string, { day: Weekday; control: WeeklyScheduleControl }>>;
  className?: string;
  style?: React.CSSProperties;
}

/* -------------------------------------------------------------------------- */
/* Time helpers                                                               */
/* -------------------------------------------------------------------------- */

const END_OF_DAY = 23 * 60 + 59;

const toMinutes = (t: string) => {
  const [h = "0", m = "0"] = t.split(":");
  return Number(h) * 60 + Number(m);
};

const toTime = (minutes: number) => {
  const m = Math.max(0, Math.min(END_OF_DAY, minutes));
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};

function formatTime(t: string, format: "12h" | "24h") {
  if (format === "24h") return t;
  const minutes = toMinutes(t);
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, "0")}${h < 12 ? "am" : "pm"}`;
}

/** Every `step` minutes over the day; end fields also get the end of the day. */
function timeOptions(step: number, end: boolean): string[] {
  const s = Math.max(1, Math.round(step));
  const out: string[] = [];
  for (let m = 0; m < 24 * 60; m += s) out.push(toTime(m));
  if (end && out[out.length - 1] !== "23:59") out.push("23:59");
  return out;
}

const nineToFive = (): TimeRange[] => [{ start: "09:00", end: "17:00" }];

export const DEFAULT_SCHEDULE: WeekSchedule = [
  [],
  nineToFive(),
  nineToFive(),
  nineToFive(),
  nineToFive(),
  nineToFive(),
  [],
];

/* -------------------------------------------------------------------------- */
/* Scoped styles                                                              */
/* -------------------------------------------------------------------------- */
// Unlayered CSS, so it outranks Tailwind's layers (including `* { border-color }`).

const VARS_LIGHT = `
  color-scheme: light;
  --kws-text: #3c3e44;
  --kws-border: #e5e7eb;
  --kws-field-border: #d1d5db;
  --kws-field-border-open: #9ca3af;
  --kws-field-text: #3c3e44;
  --kws-field-bg: transparent;
  --kws-field-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
  --kws-switch-on: #292929;
  --kws-switch-off: #e5e7eb;
  --kws-thumb-on: #ffffff;
  --kws-thumb-off: #ffffff;
  --kws-hover-bg: #eeeff2;
  --kws-hover-border: #e5e7eb;
  --kws-menu-bg: #ffffff;
  --kws-menu-border: #e5e7eb;
  --kws-menu-shadow: 0 4px 12px rgba(0, 0, 0, 0.08), 0 1px 3px rgba(0, 0, 0, 0.06);
  --kws-option-active: #f3f4f6;
  --kws-tip-bg: #000000;
  --kws-tip-text: #ffffff;
  --kws-muted: #6b6d73;
  --kws-button-bg: #292929;
  --kws-button-text: #ffffff;
  --kws-ring: #292929;`;

const VARS_DARK = `
  color-scheme: dark;
  --kws-text: #d4d4d4;
  --kws-border: #262626;
  --kws-field-border: #4d4d4d;
  --kws-field-border-open: #8c8c8c;
  --kws-field-text: #ffffff;
  --kws-field-bg: transparent;
  --kws-field-shadow: none;
  --kws-switch-on: #e1e1e1;
  --kws-switch-off: #404040;
  --kws-thumb-on: #000000;
  --kws-thumb-off: #0f0f0f;
  --kws-hover-bg: #262626;
  --kws-hover-border: #262626;
  --kws-menu-bg: #141414;
  --kws-menu-border: #2e2e2e;
  --kws-menu-shadow: 0 4px 12px rgba(0, 0, 0, 0.4);
  --kws-option-active: #404040;
  --kws-tip-bg: #ffffff;
  --kws-tip-text: #000000;
  --kws-muted: #a3a3a3;
  --kws-button-bg: #e1e1e1;
  --kws-button-text: #000000;
  --kws-ring: #e1e1e1;`;

const ROOTS = ".kws, .kws-menu";

const KIT_CSS = `
${ROOTS} {${VARS_LIGHT}
  --kws-font: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
}
.dark :is(${ROOTS}) {${VARS_DARK}
}
@media (prefers-color-scheme: dark) {
  :root:not(.light):not(.dark) :is(${ROOTS}) {${VARS_DARK}
  }
}
.kws {
  container-type: inline-size;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 16px;
  border: 1px solid var(--kws-border);
  border-radius: 8px;
  background: transparent;
  color: var(--kws-text);
  font-family: var(--kws-font);
  font-size: 14px;
  line-height: 20px;
}
.kws *, .kws-menu * { box-sizing: border-box; }
.kws-row { display: flex; align-items: flex-start; gap: 24px; min-height: 36px; }
.kws-day { display: flex; align-items: center; gap: 8px; width: 128px; height: 36px; flex: none; white-space: nowrap; }
.kws-name { font-size: 14px; line-height: 20px; font-weight: 400; text-transform: capitalize; }
.kws-switch {
  all: unset;
  position: relative;
  box-sizing: border-box;
  flex: none;
  width: 44px;
  height: 24px;
  border: 2px solid transparent;
  border-radius: 9999px;
  background: var(--kws-switch-off);
  cursor: pointer;
}
.kws-switch[aria-checked="true"] { background: var(--kws-switch-on); }
.kws-thumb {
  position: absolute;
  top: 0;
  left: 0;
  width: 20px;
  height: 20px;
  border-radius: 9999px;
  background: var(--kws-thumb-off);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.12);
  transition: transform 150ms ease;
}
.kws-switch[aria-checked="true"] .kws-thumb { transform: translateX(20px); background: var(--kws-thumb-on); }
.kws-ranges { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
.kws-range { display: flex; align-items: center; height: 36px; }
.kws-time { position: relative; flex: none; align-self: flex-start; }
.kws-field {
  all: unset;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  width: 100px;
  height: 32px;
  padding: 0 12px;
  border: 1px solid var(--kws-field-border);
  border-radius: 10px;
  background: var(--kws-field-bg);
  box-shadow: var(--kws-field-shadow);
  color: var(--kws-field-text);
  font-family: var(--kws-font);
  font-size: 14px;
  line-height: 20px;
  cursor: pointer;
  white-space: nowrap;
}
.kws-field[aria-expanded="true"] { border-color: var(--kws-field-border-open); }
.kws-dash { width: 8px; margin: 0 12px; text-align: center; font-size: 16px; line-height: 24px; }
.kws-actions { display: flex; align-items: center; gap: 8px; margin-left: 8px; }
.kws-icon-button {
  all: unset;
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  flex: none;
  border: 1px solid transparent;
  border-radius: 10px;
  color: var(--kws-text);
  cursor: pointer;
}
.kws-icon-button:hover { background: var(--kws-hover-bg); border-color: var(--kws-hover-border); }
.kws-icon-button svg { width: 16px; height: 16px; }
.kws-icon-button[data-tip] { position: relative; }
.kws-icon-button[data-tip]::after {
  content: attr(data-tip);
  position: absolute;
  bottom: calc(100% + 8px);
  left: 50%;
  z-index: 60;
  display: none;
  padding: 4px 8px;
  border-radius: 6px;
  background: var(--kws-tip-bg);
  color: var(--kws-tip-text);
  font-size: 12px;
  line-height: 16px;
  font-weight: 600;
  white-space: nowrap;
  transform: translateX(-50%);
  pointer-events: none;
}
.kws-icon-button[data-tip]:hover::after, .kws-icon-button[data-tip]:focus-visible::after { display: block; }
.kws :focus-visible, .kws-menu :focus-visible { outline: 2px solid var(--kws-ring); outline-offset: 2px; }
.kws-list {
  position: absolute;
  top: calc(100% + 8px);
  left: 0;
  z-index: 50;
  width: 100%;
  min-width: 100px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  max-height: 308px;
  margin: 0;
  padding: 4px;
  overflow-y: auto;
  list-style: none;
  border: 1px solid var(--kws-menu-border);
  border-radius: 8px;
  background: var(--kws-menu-bg);
  box-shadow: var(--kws-menu-shadow);
  color: var(--kws-text);
  font-size: 14px;
  line-height: 20px;
}
.kws-option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex: none;
  height: 32px;
  margin: 0 2px;
  padding: 0 12px 0 14px;
  border-radius: 6px;
  cursor: pointer;
  white-space: nowrap;
}
.kws-option[data-active="true"] { background: var(--kws-option-active); }
.kws-option svg { width: 12px; height: 12px; flex: none; }
.kws-empty { padding: 6px 12px; color: var(--kws-muted); }
.kws-menu {
  z-index: 50;
  width: 220px;
  padding: 12px;
  border: 1px solid var(--kws-menu-border);
  border-radius: 8px;
  background: var(--kws-menu-bg);
  box-shadow: var(--kws-menu-shadow);
  color: var(--kws-text);
  font-family: var(--kws-font);
  font-size: 14px;
  line-height: 20px;
}
.kws-menu-title { margin: 0 0 8px; font-size: 12px; line-height: 16px; font-weight: 500; letter-spacing: 0.02em; text-transform: uppercase; color: var(--kws-muted); }
.kws-check { display: flex; align-items: center; justify-content: space-between; gap: 8px; height: 32px; padding: 0 4px; border-radius: 6px; cursor: pointer; }
.kws-check:hover { background: var(--kws-option-active); }
.kws-check input { width: 16px; height: 16px; margin: 0; accent-color: var(--kws-switch-on); cursor: pointer; }
.kws-check input:disabled { cursor: default; }
.kws-apply {
  all: unset;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 36px;
  margin-top: 8px;
  border-radius: 10px;
  background: var(--kws-button-bg);
  color: var(--kws-button-text);
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
}
.kws-sr { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
@container (max-width: 560px) {
  .kws-row { flex-direction: column; align-items: stretch; gap: 20px; min-height: 28px; }
  .kws-day { height: 28px; }
  .kws-range { height: 32px; }
  .kws-dash { margin: 0 8px; }
  .kws-actions { gap: 4px; margin-left: 4px; }
}
@media (max-width: 639px) {
  .kws { gap: 24px; padding: 13px 8px 11px; }
  .kws-field { width: 90px; }
}
@media (prefers-reduced-motion: reduce) {
  .kws-thumb { transition: none; }
}
`;

/** Injected once per document (React 19 hoists and de-duplicates by href). */
function KitStyles() {
  return (
    <style href="kesai-calcom-weekly-schedule" precedence="medium">
      {KIT_CSS}
    </style>
  );
}

/* -------------------------------------------------------------------------- */
/* Time field: a button with a listbox of times                               */
/* -------------------------------------------------------------------------- */

interface TimeFieldProps {
  value: string;
  options: string[];
  format: "12h" | "24h";
  label: string;
  listLabel: string;
  emptyLabel: string;
  onPick: (value: string) => void;
  target?: string;
  fieldRef?: (el: HTMLButtonElement | null) => void;
}

function TimeField({
  value,
  options,
  format,
  label,
  listLabel,
  emptyLabel,
  onPick,
  target,
  fieldRef,
}: TimeFieldProps) {
  const id = React.useId();
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [active, setActive] = React.useState(0);
  const listRef = React.useRef<HTMLDivElement>(null);
  const scrollMode = React.useRef<"bottom" | "nearest">("bottom");

  const shown = React.useMemo(() => {
    if (!query) return options;
    const q = query.replace(/[^0-9apm]/gi, "").toLowerCase();
    return options.filter((t) =>
      formatTime(t, format).replace(/:/g, "").toLowerCase().startsWith(q),
    );
  }, [options, query, format]);

  const openList = () => {
    setQuery("");
    const i = options.indexOf(value);
    setActive(Math.max(0, i));
    scrollMode.current = "bottom";
    setOpen(true);
  };
  const close = () => {
    setOpen(false);
    setQuery("");
  };
  const pick = (t: string | undefined) => {
    if (t && t !== value) onPick(t);
    close();
  };

  // Keep the highlighted time in view: on opening, the current time sits at the bottom of the
  // visible list (as captured); after that the list scrolls only as far as it must.
  React.useLayoutEffect(() => {
    if (!open) return;
    const list = listRef.current;
    const el = list?.querySelector<HTMLElement>('[data-active="true"]');
    if (!list || !el) return;
    if (scrollMode.current === "bottom") {
      list.scrollTop = el.offsetTop + el.offsetHeight + 14 - list.clientHeight;
      scrollMode.current = "nearest";
    } else if (el.offsetTop < list.scrollTop) {
      list.scrollTop = el.offsetTop - 4;
    } else if (el.offsetTop + el.offsetHeight > list.scrollTop + list.clientHeight) {
      list.scrollTop = el.offsetTop + el.offsetHeight + 4 - list.clientHeight;
    }
  }, [open, active]);

  const onKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        openList();
      }
      return;
    }
    const last = shown.length - 1;
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setActive((i) => Math.min(last, i + 1));
        return;
      case "ArrowUp":
        e.preventDefault();
        if (e.altKey) pick(shown[active]);
        else setActive((i) => Math.max(0, i - 1));
        return;
      case "Home":
        e.preventDefault();
        setActive(0);
        return;
      case "End":
        e.preventDefault();
        setActive(last);
        return;
      case "PageDown":
        e.preventDefault();
        setActive((i) => Math.min(last, i + 8));
        return;
      case "PageUp":
        e.preventDefault();
        setActive((i) => Math.max(0, i - 8));
        return;
      case "Enter":
        e.preventDefault();
        pick(shown[active]);
        return;
      case "Escape":
        e.preventDefault();
        e.stopPropagation();
        close();
        return;
      case "Tab":
        close();
        return;
      case "Backspace":
        e.preventDefault();
        setQuery((q) => q.slice(0, -1));
        setActive(0);
        return;
      default:
        if (e.key.length === 1 && /[0-9:apmAPM]/.test(e.key) && !e.metaKey && !e.ctrlKey) {
          e.preventDefault();
          setQuery((q) => q + e.key);
          setActive(0);
          scrollMode.current = "nearest";
        }
    }
  };

  const activeId = open && shown[active] ? `${id}-o-${active}` : undefined;

  return (
    <div className="kws-time">
      <button
        ref={fieldRef}
        type="button"
        role="combobox"
        className="kws-field"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? `${id}-list` : undefined}
        aria-activedescendant={activeId}
        data-kesai-time=""
        data-kesai-target={target}
        onClick={() => (open ? close() : openList())}
        onKeyDown={onKeyDown}
        onBlur={close}
      >
        {formatTime(value, format)}
      </button>
      {open ? (
        <div
          ref={listRef}
          id={`${id}-list`}
          role="listbox"
          aria-label={listLabel}
          className="kws-list"
        >
          {shown.length === 0 ? (
            // biome-ignore lint/a11y/useFocusableInteractive: focus stays on the combobox
            <div role="option" aria-selected={false} aria-disabled className="kws-empty">
              {emptyLabel}
            </div>
          ) : (
            shown.map((t, i) => (
              // biome-ignore lint/a11y/useFocusableInteractive: focus stays on the combobox, which points here with aria-activedescendant
              // biome-ignore lint/a11y/useKeyWithClickEvents: the keyboard picks through the combobox (Arrow keys, Enter)
              <div
                key={t}
                id={`${id}-o-${i}`}
                role="option"
                aria-selected={t === value}
                data-active={i === active}
                className="kws-option"
                // Keep focus on the field: the list is driven from it.
                onMouseDown={(e) => e.preventDefault()}
                onMouseMove={() => {
                  if (i !== active) {
                    scrollMode.current = "nearest";
                    setActive(i);
                  }
                }}
                onClick={() => pick(t)}
              >
                {formatTime(t, format)}
                {t === value ? <Check aria-hidden strokeWidth={2} /> : null}
              </div>
            ))
          )}
        </div>
      ) : null}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Copy times menu                                                            */
/* -------------------------------------------------------------------------- */

interface CopyMenuProps {
  day: number;
  order: number[];
  labels: WeeklyScheduleLabels;
  onApply: (days: number[]) => void;
  target?: string;
}

function CopyMenu({ day, order, labels, onApply, target }: CopyMenuProps) {
  const [open, setOpen] = React.useState(false);
  const [picked, setPicked] = React.useState<Set<number>>(new Set());
  const titleId = React.useId();
  const others = order.filter((d) => d !== day);
  const all = others.every((d) => picked.has(d));
  const dayName = labels.days[day] ?? WEEKDAYS[day];

  return (
    <Popover.Root
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) setPicked(new Set());
      }}
    >
      <Popover.Trigger
        type="button"
        className="kws-icon-button"
        aria-label={labels.copyTimes.replace("{day}", dayName)}
        data-tip={labels.copyTip}
        data-kesai-copy=""
        data-kesai-target={target}
      >
        <Copy aria-hidden strokeWidth={1.75} />
      </Popover.Trigger>
      {/* No portal: the menu stays inside the part, under its scoped variables. */}
      <Popover.Content
        className="kws-menu"
        side="bottom"
        align="end"
        sideOffset={4}
        collisionPadding={8}
        aria-labelledby={titleId}
      >
        <p id={titleId} className="kws-menu-title">
          {labels.copyTimesTo}
        </p>
        <label className="kws-check">
          <span>{labels.selectAll}</span>
          <input
            type="checkbox"
            checked={all}
            onChange={() => setPicked(all ? new Set() : new Set(others))}
          />
        </label>
        {order.map((d) => (
          <label key={d} className="kws-check">
            <span>{labels.days[d]}</span>
            <input
              type="checkbox"
              checked={d === day || picked.has(d)}
              disabled={d === day}
              onChange={() =>
                setPicked((p) => {
                  const next = new Set(p);
                  if (next.has(d)) next.delete(d);
                  else next.add(d);
                  return next;
                })
              }
            />
          </label>
        ))}
        <button
          type="button"
          className="kws-apply"
          onClick={() => {
            onApply([...picked]);
            setOpen(false);
          }}
        >
          {labels.apply}
        </button>
      </Popover.Content>
    </Popover.Root>
  );
}

/* -------------------------------------------------------------------------- */
/* Weekly schedule                                                            */
/* -------------------------------------------------------------------------- */

const cloneWeek = (w: WeekSchedule): WeekSchedule =>
  Array.from({ length: 7 }, (_, d) => (w[d] ?? []).map((r) => ({ ...r })));

export function WeeklySchedule({
  value,
  defaultValue = DEFAULT_SCHEDULE,
  onChange,
  weekStart = 1,
  timeFormat = "24h",
  step = 15,
  labels: labelsProp,
  targets,
  className,
  style,
}: WeeklyScheduleProps) {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const [inner, setInner] = React.useState<WeekSchedule>(() => cloneWeek(defaultValue));
  const week = value ?? inner;
  const fields = React.useRef(new Map<string, HTMLButtonElement>());
  const focusNext = React.useRef<string | null>(null);

  const startOptions = React.useMemo(() => timeOptions(step, false), [step]);
  const endOptions = React.useMemo(() => timeOptions(step, true), [step]);
  const order = Array.from({ length: 7 }, (_, i) => (((weekStart % 7) + 7 + i) % 7) as number);

  const commit = (next: WeekSchedule) => {
    if (value === undefined) setInner(next);
    onChange?.(next);
  };
  const update = (fn: (w: WeekSchedule) => void) => {
    const next = cloneWeek(week);
    fn(next);
    commit(next);
  };

  React.useEffect(() => {
    if (!focusNext.current) return;
    fields.current.get(focusNext.current)?.focus();
    focusNext.current = null;
  });

  const targetOf = (day: number, control: WeeklyScheduleControl) => {
    if (!targets) return undefined;
    const states = Object.entries(targets)
      .filter(([, t]) => t && t.day === WEEKDAYS[day] && t.control === control)
      .map(([state]) => state);
    return states.length ? states.join(" ") : undefined;
  };

  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset's legend and rendering quirks add nothing here; role=group with a name is equivalent
    <div
      role="group"
      aria-label={labels.group}
      className={className ? `kws ${className}` : "kws"}
      style={style}
      data-kesai-part="weekly-schedule"
    >
      <KitStyles />
      {order.map((d) => {
        const ranges = week[d] ?? [];
        const on = ranges.length > 0;
        const name = labels.days[d] ?? WEEKDAYS[d];
        const lastEnd = ranges.length ? toMinutes(ranges[ranges.length - 1]?.end ?? "00:00") : 0;
        return (
          <div key={d} className="kws-row" data-kesai-weekday={WEEKDAYS[d]}>
            <div className="kws-day">
              <button
                type="button"
                role="switch"
                aria-checked={on}
                aria-label={name}
                className="kws-switch"
                data-kesai-target={targetOf(d, "switch")}
                onClick={() =>
                  update((w) => {
                    w[d] = on ? [] : nineToFive();
                  })
                }
              >
                <span className="kws-thumb" aria-hidden />
              </button>
              <span className="kws-name" aria-hidden>
                {name}
              </span>
            </div>
            {on ? (
              <div className="kws-ranges">
                {ranges.map((r, i) => {
                  const suffix = i > 0 ? `, ${labels.range} ${i + 1}` : "";
                  const many = ranges.length > 1;
                  const remove = (
                    <button
                      type="button"
                      className="kws-icon-button"
                      aria-label={labels.removeTimeRange}
                      data-tip={labels.removeTimeRange}
                      onClick={() =>
                        update((w) => {
                          w[d] = (w[d] ?? []).filter((_, j) => j !== i);
                        })
                      }
                    >
                      <Trash aria-hidden strokeWidth={1.75} />
                    </button>
                  );
                  return (
                    <div key={i} className="kws-range">
                      <TimeField
                        value={r.start}
                        options={startOptions}
                        format={timeFormat}
                        label={`${name} ${labels.startTime}${suffix}`}
                        listLabel={labels.times}
                        emptyLabel={labels.noTimes}
                        target={i === 0 ? targetOf(d, "start") : undefined}
                        fieldRef={(el) => {
                          const k = `${d}-${i}`;
                          if (el) fields.current.set(k, el);
                          else fields.current.delete(k);
                        }}
                        onPick={(t) =>
                          update((w) => {
                            const range = w[d]?.[i];
                            if (range) range.start = t;
                          })
                        }
                      />
                      <span className="kws-dash" aria-hidden>
                        -
                      </span>
                      <TimeField
                        value={r.end}
                        options={endOptions}
                        format={timeFormat}
                        label={`${name} ${labels.endTime}${suffix}`}
                        listLabel={labels.times}
                        emptyLabel={labels.noTimes}
                        target={i === 0 ? targetOf(d, "end") : undefined}
                        onPick={(t) =>
                          update((w) => {
                            const range = w[d]?.[i];
                            if (range) range.end = t;
                          })
                        }
                      />
                      <div className="kws-actions">
                        {i === 0 ? (
                          <>
                            <button
                              type="button"
                              className="kws-icon-button"
                              aria-label={labels.addTimeRange.replace("{day}", name)}
                              data-tip={labels.addTip}
                              data-kesai-add=""
                              data-kesai-target={targetOf(d, "add")}
                              disabled={lastEnd >= END_OF_DAY}
                              onClick={() => {
                                focusNext.current = `${d}-${ranges.length}`;
                                update((w) => {
                                  w[d] = [
                                    ...(w[d] ?? []),
                                    { start: toTime(lastEnd), end: toTime(lastEnd + 60) },
                                  ];
                                });
                              }}
                            >
                              <Plus aria-hidden strokeWidth={1.75} />
                            </button>
                            <CopyMenu
                              day={d}
                              order={order}
                              labels={labels}
                              target={targetOf(d, "copy")}
                              onApply={(days) =>
                                update((w) => {
                                  for (const t of days) w[t] = ranges.map((x) => ({ ...x }));
                                })
                              }
                            />
                            {many ? remove : null}
                          </>
                        ) : (
                          remove
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

export default WeeklySchedule;
