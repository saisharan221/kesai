import * as React from "react";

// SPDX-License-Identifier: MIT
// Behaviour modelled on Cal.com (AGPL-3.0); no Cal.com code
//
// Bookings status tabs: a segmented switch with five fixed options (Upcoming, Unconfirmed,
// Recurring, Past, Canceled). Exactly one is picked; picking another tells the host to show that
// list. Built from a written spec as a WAI-ARIA radio group (the pattern shadcn's radio-group and
// toggle-group follow), with a roving Tab stop: Tab lands on the picked option, the arrow keys move
// to the next or previous option and pick it, wrapping at the ends.
//
// Usage: works with no props (Upcoming picked):
//
//   import { BookingsTabs } from "@/components/calcom-bookings-tabs";
//
//   <BookingsTabs />
//   <BookingsTabs value={status} onValueChange={setStatus} />
//
// Styling ships with the kit as a scoped <style> keyed on `.kbt`, with Cal.com's measured light
// and dark looks as --kbt-* variables; dark follows `.dark` on <html> (or the system setting when
// <html> has neither `.dark` nor `.light`).
/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

export interface BookingsTabsOption {
  value: string;
  label: string;
}

export const DEFAULT_OPTIONS: BookingsTabsOption[] = [
  { value: "upcoming", label: "Upcoming" },
  { value: "unconfirmed", label: "Unconfirmed" },
  { value: "recurring", label: "Recurring" },
  { value: "past", label: "Past" },
  { value: "cancelled", label: "Canceled" },
];

export interface BookingsTabsProps {
  /** The options, in order. Default: the five booking statuses. */
  options?: BookingsTabsOption[];
  /** Controlled value: the picked option's `value`. */
  value?: string;
  /** Uncontrolled starting value. Default "upcoming" (else the first option). */
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** The group's accessible name. Default "Booking status". */
  label?: string;
  /**
   * State targets for a visual check: `{ hover: "past" }` marks the Past option with
   * `data-kesai-target="hover"`. An option named by several states gets them all.
   */
  targets?: Partial<Record<string, string>>;
  className?: string;
  style?: React.CSSProperties;
}

/* -------------------------------------------------------------------------- */
/* Styles                                                                     */
/* -------------------------------------------------------------------------- */

const VARS_LIGHT = `
  --kbt-track: rgba(0, 0, 0, 0.04);
  --kbt-text: #3c3e44;
  --kbt-text-hover: #070a0d;
  --kbt-picked: #ffffff;
  --kbt-picked-border: #e5e7eb;
  --kbt-ring: #6b6e76;`;

const VARS_DARK = `
  --kbt-track: rgba(255, 255, 255, 0.06);
  --kbt-text: #d4d4d4;
  --kbt-text-hover: #fafafa;
  --kbt-picked: #0f0f0f;
  --kbt-picked-border: #262626;
  --kbt-ring: #a3a3a3;`;

const KIT_CSS = `
.kbt {${VARS_LIGHT}
  --kbt-font: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
}
.dark .kbt {${VARS_DARK}
}
@media (prefers-color-scheme: dark) {
  :root:not(.light):not(.dark) .kbt {${VARS_DARK}
  }
}
.kbt {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  gap: 2px;
  max-width: 100%;
  height: 32px;
  padding: 2px;
  border-radius: 10px;
  background: var(--kbt-track);
  overflow-x: auto;
  overflow-y: hidden;
  scrollbar-width: none;
  font-family: var(--kbt-font);
  -webkit-font-smoothing: antialiased;
}
.kbt::-webkit-scrollbar { display: none; }
.kbt-option {
  box-sizing: border-box;
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 28px;
  margin: 0;
  padding: 6px;
  border: 1px solid transparent;
  border-radius: 10px;
  background: transparent;
  color: var(--kbt-text);
  font: inherit;
  font-size: 14px;
  line-height: 14px;
  font-weight: 400;
  letter-spacing: normal;
  white-space: nowrap;
  cursor: pointer;
  outline: none;
  transition: color 120ms ease, background-color 120ms ease, border-color 120ms ease;
}
.kbt-option:hover { color: var(--kbt-text-hover); }
.kbt-option[aria-checked="true"] {
  background: var(--kbt-picked);
  border-color: var(--kbt-picked-border);
  box-shadow: 0 2px 3px rgba(0, 0, 0, 0.03), 0 2px 2px -1px rgba(0, 0, 0, 0.03);
}
.kbt-option:focus-visible {
  outline: 2px solid var(--kbt-ring);
  outline-offset: -1px;
}
@media (prefers-reduced-motion: reduce) {
  .kbt-option { transition: none; }
}
`;

/** Injected once per document (React 19 hoists and de-duplicates by href). */
function KitStyles() {
  return (
    <style href="kesai-calcom-bookings-tabs" precedence="medium">
      {KIT_CSS}
    </style>
  );
}

/* -------------------------------------------------------------------------- */
/* Component                                                                  */
/* -------------------------------------------------------------------------- */

export function BookingsTabs({
  options = DEFAULT_OPTIONS,
  value: valueProp,
  defaultValue,
  onValueChange,
  label = "Booking status",
  targets,
  className,
  style,
}: BookingsTabsProps) {
  const [inner, setInner] = React.useState(
    () =>
      defaultValue ??
      (options.some((o) => o.value === "upcoming") ? "upcoming" : (options[0]?.value ?? "")),
  );
  const value = valueProp ?? inner;
  const refs = React.useRef<(HTMLButtonElement | null)[]>([]);

  const pick = (next: string) => {
    if (next === value) return;
    if (valueProp === undefined) setInner(next);
    onValueChange?.(next);
  };

  // The Tab stop: the picked option, or the first when nothing matches.
  const picked = options.findIndex((o) => o.value === value);
  const stop = Math.max(0, picked);

  const onKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    const n = options.length;
    if (!n) return;
    let to = -1;
    switch (e.key) {
      case "ArrowRight":
      case "ArrowDown":
        to = (index + 1) % n;
        break;
      case "ArrowLeft":
      case "ArrowUp":
        to = (index - 1 + n) % n;
        break;
      case "Home":
        to = 0;
        break;
      case "End":
        to = n - 1;
        break;
      default:
        return;
    }
    e.preventDefault();
    const option = options[to];
    if (!option) return;
    pick(option.value);
    const el = refs.current[to];
    el?.focus();
    el?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  };

  const targetsOf = (v: string) => {
    if (!targets) return undefined;
    const states = Object.entries(targets)
      .filter(([, t]) => t === v)
      .map(([s]) => s);
    return states.length ? states.join(" ") : undefined;
  };

  return (
    <>
      <KitStyles />
      <div
        role="radiogroup"
        aria-label={label}
        data-kesai-part="bookings-tabs"
        className={className ? `kbt ${className}` : "kbt"}
        style={style}
      >
        {options.map((o, i) => {
          const on = i === picked;
          return (
            // biome-ignore lint/a11y/useSemanticElements: a button with the radio role, as shadcn's radio-group (Radix) renders, so the segment styles as a button and roves focus
            <button
              key={o.value}
              ref={(el) => {
                refs.current[i] = el;
              }}
              type="button"
              role="radio"
              aria-checked={on}
              tabIndex={i === stop ? 0 : -1}
              data-kesai-item=""
              data-kesai-target={targetsOf(o.value)}
              data-state={on ? "checked" : "unchecked"}
              data-value={o.value}
              className="kbt-option"
              onClick={() => pick(o.value)}
              onKeyDown={(e) => onKeyDown(e, i)}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </>
  );
}

export default BookingsTabs;
