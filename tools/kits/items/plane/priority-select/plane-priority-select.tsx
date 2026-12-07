"use client";
// The directive comes first on purpose: the shadcn CLI drops a comment block that opens a file,
// and the notice below has to reach your copy.
//
// SPDX-License-Identifier: MIT
// Behaviour modelled on Plane (AGPL-3.0); no Plane code
//
// A work-item priority pill (signal-bar icon + name) that opens a short fixed list of five
// priorities, a check on the current one. Single choice, no search field. Built on the Radix
// popover that shadcn's `popover` wraps; the list is an ARIA listbox driven from the keyboard.
//
// Usage — works with no props at all (the five priorities, current value "Medium"):
//
//   import { PrioritySelect } from "@/components/plane-priority-select";
//
//   <PrioritySelect />
//   <PrioritySelect
//     value={priority}                 // optional: controlled value (or defaultValue)
//     onChange={(p) => save(p.id)}     // p = { id: "urgent" | … | "none", name }
//     theme="dark"                     // "auto" (default) | "light" | "dark" | "host"
//   />
//
// Keyboard: Enter, Space or ArrowDown on the pill opens the list with the current priority
// highlighted; ArrowUp/ArrowDown (wrapping), Home/End and a first letter move the highlight;
// Enter or Space picks it. Escape closes without a change. Tab stays inside the open list. Every
// close returns focus to the pill.
//
// Picking dispatches a bubbling `kesai:run` CustomEvent ({ detail: { value } }, value = the
// priority's id) from the popover, calls `onChange(priority)`, and closes.
//
// Styling ships with the kit (a scoped <style> keyed on `.ksp`), so it looks the same in any host
// app. theme="auto" follows a `.dark` class on an ancestor (else the system preference);
// theme="host" maps the surfaces onto the host's shadcn tokens (priority colours stay).

import * as PopoverPrimitive from "@radix-ui/react-popover";
import { Check } from "lucide-react";
import * as React from "react";

import { cn } from "@/lib/utils";

import {
  defaultPriorities,
  litBars,
  type Priority,
  type PriorityLevel,
} from "./plane-priority-select-data";

export type { Priority, PriorityLevel } from "./plane-priority-select-data";
export { defaultPriorities } from "./plane-priority-select-data";

export type PrioritySelectTheme = "auto" | "light" | "dark" | "host";

export interface PrioritySelectProps {
  /** The priorities to offer, in order (default: Urgent, High, Medium, Low, None). */
  priorities?: Priority[];
  /** Controlled current priority id. */
  value?: PriorityLevel;
  /** Initial priority id when uncontrolled (default "medium"). */
  defaultValue?: PriorityLevel;
  /** Called with the picked priority. */
  onChange?: (priority: Priority) => void;
  /** Controlled open state. */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** "auto" (default): light, dark under `.dark`. "light" / "dark": fixed. "host": shadcn tokens. */
  theme?: PrioritySelectTheme;
  /** Property name: the pill's accessible name ("Priority, Medium") and the popup's name. */
  label?: string;
  disabled?: boolean;
  /** Classes for the pill. */
  className?: string;
  /** Classes for the popover. */
  contentClassName?: string;
}

/* -------------------------------------------------------------------------- */
/* Scoped styles                                                              */
/* -------------------------------------------------------------------------- */
// Unlayered CSS, so it outranks Tailwind's layers (and shadcn's `* { border-color }`).
// Every value reads from a --ksp-* variable set on the pill and on the popover.

const PRIORITY_LIGHT = `
  --ksp-urgent: #c0221f;
  --ksp-high: #c2410c;
  --ksp-medium: #c2760c;
  --ksp-low: #2563eb;
  --ksp-none: #7e858e;
  --ksp-unlit: #aeb4bd;`;

const PRIORITY_DARK = `
  --ksp-urgent: #e7413c;
  --ksp-high: #f97d2e;
  --ksp-medium: #c99b45;
  --ksp-low: #7cb0ff;
  --ksp-none: #858c95;
  --ksp-unlit: #525961;`;

const VARS_LIGHT = `${PRIORITY_LIGHT}
  --ksp-pill-bg: #ffffff;
  --ksp-pill-bg-hover: #fcfcfc;
  --ksp-pill-border: #e1e2e3;
  --ksp-pill-border-hover: #d5d7d9;
  --ksp-pill-text: #313435;
  --ksp-bg: #ffffff;
  --ksp-border: #eaebec;
  --ksp-text: #0f0f10;
  --ksp-check: #313435;
  --ksp-highlight: rgba(9, 11, 11, 0.04);
  /* Not in the original (it shows no focus indicator): the kit's focus colour, 4.6:1 on white. */
  --ksp-ring: #3a6ae0;
  --ksp-shadow: 0 10px 10px -10px rgba(41, 47, 61, 0.04), 0 30px 60px -12px rgba(41, 47, 61, 0.1);`;

const VARS_DARK = `${PRIORITY_DARK}
  --ksp-pill-bg: #1d1f20;
  --ksp-pill-bg-hover: #222425;
  --ksp-pill-border: #2c2e30;
  --ksp-pill-border-hover: #36393a;
  --ksp-pill-text: #cacdce;
  --ksp-bg: #1d1f20;
  --ksp-border: #222425;
  --ksp-text: #e4e6e7;
  --ksp-check: #cacdce;
  --ksp-highlight: rgba(255, 255, 255, 0.05);
  --ksp-ring: #7a9cf5;
  --ksp-shadow: 0 10px 10px -10px rgba(41, 47, 61, 0.04), 0 30px 60px -12px rgba(41, 47, 61, 0.1);`;

const VARS_HOST = `
  --ksp-pill-bg: var(--background, #fff);
  --ksp-pill-bg-hover: var(--accent, #f5f5f5);
  --ksp-pill-border: var(--border, #e5e5e5);
  --ksp-pill-border-hover: var(--input, #e5e5e5);
  --ksp-pill-text: var(--foreground, #0a0a0a);
  --ksp-bg: var(--popover, #fff);
  --ksp-border: var(--border, #e5e5e5);
  --ksp-text: var(--popover-foreground, #0a0a0a);
  --ksp-check: var(--foreground, #0a0a0a);
  --ksp-highlight: var(--accent, #f5f5f5);
  --ksp-ring: var(--ring, #a1a1a1);
  --ksp-font: var(--font-sans, inherit);`;

const VARS_METRICS = `
  --ksp-font: "Inter Variable", Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --ksp-weight: 450;`;

const AUTO = '.ksp[data-kesai-theme="auto"]';
const HOST = '.ksp[data-kesai-theme="host"]';

const KIT_CSS = `
.ksp {${VARS_LIGHT}${VARS_METRICS}
}
.ksp[data-kesai-theme="dark"], .dark ${AUTO} {${VARS_DARK}
}
@media (prefers-color-scheme: dark) {
  :root:not(.light):not(.dark) ${AUTO} {${VARS_DARK}
  }
}
${HOST} {${VARS_HOST}
}
.dark ${HOST} {${PRIORITY_DARK}
}
.ksp, .ksp *, .ksp *::before, .ksp *::after { box-sizing: border-box; }

/* trigger pill */
.ksp.ksp-pill {
  display: inline-flex; align-items: center; gap: 4px; max-width: 100%;
  height: 24px; margin: 0; padding: 0 8px;
  border: 1px solid var(--ksp-pill-border); border-radius: 6px;
  background: var(--ksp-pill-bg); color: var(--ksp-pill-text); box-shadow: none;
  font-family: var(--ksp-font); font-size: 12px; font-weight: var(--ksp-weight); line-height: 14.4px;
  letter-spacing: normal; text-align: left; white-space: nowrap; cursor: pointer;
  -webkit-font-smoothing: antialiased; outline: none;
  transition: background-color 100ms ease, border-color 100ms ease;
}
.ksp.ksp-pill:hover { background: var(--ksp-pill-bg-hover); border-color: var(--ksp-pill-border-hover); }
.ksp.ksp-pill:focus-visible { outline: 2px solid var(--ksp-ring); outline-offset: 1px; }
.ksp.ksp-pill:disabled { cursor: default; opacity: 0.6; }
.ksp-pill .ksp-pill-icon { flex: 0 0 auto; width: 14px; height: 14px; }
.ksp-pill .ksp-pill-label { min-width: 0; overflow: hidden; text-overflow: ellipsis; }

/* popover: the popup itself takes focus on open (not a Tab stop); the listbox is the Tab stop */
.ksp.ksp-pop {
  z-index: 50; width: 204px; margin: 0; padding: 0; overflow: hidden;
  border: 1px solid var(--ksp-border); border-radius: 8px;
  background: var(--ksp-bg); color: var(--ksp-text); box-shadow: var(--ksp-shadow);
  font-family: var(--ksp-font); font-size: 13px; font-weight: var(--ksp-weight); line-height: 20px;
  letter-spacing: normal; text-align: left; -webkit-font-smoothing: antialiased; outline: none;
  transform-origin: var(--radix-popover-content-transform-origin, top left);
  animation: ksp-in 150ms cubic-bezier(0, 0, 0.2, 1);
}
@keyframes ksp-in { from { opacity: 0; transform: translateY(-4px) scale(0.98); } }

.ksp-pop .ksp-list {
  display: flex; flex-direction: column; margin: 0; padding: 4px; border-radius: 7px;
  max-height: 264px; overflow-x: hidden; overflow-y: auto; outline: none; list-style: none;
}
/* Not in the original: a visible focus indicator while the list has keyboard focus. */
.ksp-pop .ksp-list:focus-visible { box-shadow: inset 0 0 0 2px var(--ksp-ring); }
.ksp-pop .ksp-option {
  display: flex; flex: 0 0 auto; align-items: center; gap: 6px;
  height: 32px; margin: 0; padding: 0 8px; border-radius: 6px;
  background: transparent; color: var(--ksp-text); cursor: pointer; user-select: none;
}
.ksp-pop .ksp-option[data-highlighted] { background: var(--ksp-highlight); }
.ksp-pop .ksp-option-icon { flex: 0 0 auto; width: 16px; height: 16px; }
.ksp-pop .ksp-option-label { flex: 1 1 auto; min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.ksp-pop .ksp-check { flex: 0 0 auto; width: 16px; height: 16px; color: var(--ksp-check); }

@media (prefers-reduced-motion: reduce) {
  .ksp.ksp-pop { animation: none; }
  .ksp.ksp-pill { transition: none; }
}
`;

/** Injected once per document (React 19 hoists and de-duplicates by href). */
function KitStyles() {
  return (
    <style href="kesai-plane-priority-select" precedence="medium">
      {KIT_CSS}
    </style>
  );
}

/* -------------------------------------------------------------------------- */
/* Priority icon                                                              */
/* -------------------------------------------------------------------------- */

const BAR_X = [2.75, 6.75, 10.75];
const BAR_H = [4.5, 8.5, 12.5];

/**
 * The priority's 16px glyph: three ascending signal bars (lit ones in the priority colour), a
 * filled rounded square with "!" for urgent, a short dash for none. Colours come from the kit's
 * --ksp-* variables, so render it inside a `.ksp` element (the pill or the popover).
 */
export function PriorityIcon({
  priority,
  size = 16,
  className,
}: {
  priority: PriorityLevel;
  size?: number;
  className?: string;
}) {
  const colour = `var(--ksp-${priority})`;
  return (
    <svg
      viewBox="0 0 16 16"
      width={size}
      height={size}
      fill="none"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      {priority === "urgent" && (
        <>
          <rect x="1.5" y="1.5" width="13" height="13" rx="3" fill={colour} />
          <path d="M8 4.6v4.1" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" />
          <circle cx="8" cy="11.1" r="0.95" fill="#fff" />
        </>
      )}
      {priority === "none" && (
        <path d="M3.5 8h9" stroke={colour} strokeWidth="1.6" strokeLinecap="round" />
      )}
      {priority !== "urgent" &&
        priority !== "none" &&
        BAR_X.map((x, i) => (
          <rect
            key={x}
            x={x}
            y={14 - (BAR_H[i] ?? 0)}
            width="2.5"
            height={BAR_H[i]}
            rx="1.25"
            fill={i < litBars[priority] ? colour : "var(--ksp-unlit)"}
          />
        ))}
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/* PrioritySelect                                                             */
/* -------------------------------------------------------------------------- */

export function PrioritySelect({
  priorities = defaultPriorities,
  value: valueProp,
  defaultValue = "medium",
  onChange,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  theme = "auto",
  label = "Priority",
  disabled = false,
  className,
  contentClassName,
}: PrioritySelectProps) {
  /* ---- value (controlled or not) ---- */
  const [valueState, setValueState] = React.useState<PriorityLevel>(defaultValue);
  const value = valueProp ?? valueState;
  const current = priorities.find((p) => p.id === value);

  /* ---- open (controlled or not) ---- */
  const [openState, setOpenState] = React.useState(defaultOpen);
  const isOpen = openProp ?? openState;
  const setOpen = React.useCallback(
    (next: boolean) => {
      if (openProp === undefined) setOpenState(next);
      onOpenChange?.(next);
    },
    [openProp, onOpenChange],
  );

  /* ---- highlight ---- */
  const [highlight, setHighlight] = React.useState(-1);
  // Opened from the keyboard: start on the current priority. From the pointer: nothing.
  const keyboardOpenRef = React.useRef(false);
  // Only on open: the value can't change while the list is open without closing it.
  React.useLayoutEffect(() => {
    if (!isOpen) return;
    setHighlight(
      keyboardOpenRef.current
        ? Math.max(
            0,
            priorities.findIndex((p) => p.id === value),
          )
        : -1,
    );
    keyboardOpenRef.current = false;
  }, [isOpen]);

  const baseId = React.useId();
  const optionId = (index: number) => `${baseId}-option-${index}`;
  const activeId =
    highlight >= 0 && highlight < priorities.length ? optionId(highlight) : undefined;

  const contentRef = React.useRef<HTMLDivElement>(null);
  const listRef = React.useRef<HTMLDivElement>(null);

  /* ---- picking ---- */
  const pick = (priority: Priority) => {
    contentRef.current?.dispatchEvent(
      new CustomEvent("kesai:run", { bubbles: true, detail: { value: priority.id } }),
    );
    if (valueProp === undefined) setValueState(priority.id);
    onChange?.(priority);
    setOpen(false); // Radix returns focus to the pill.
  };

  const n = priorities.length;
  /** Move the highlight and put keyboard focus on the listbox, so the change is announced. */
  const moveTo = (index: number) => {
    if (n === 0) return;
    setHighlight(((index % n) + n) % n);
    if (document.activeElement !== listRef.current) listRef.current?.focus({ preventScroll: true });
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.nativeEvent.isComposing) return;
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        moveTo(highlight < 0 ? 0 : highlight + 1);
        return;
      case "ArrowUp":
        e.preventDefault();
        moveTo(highlight < 0 ? n - 1 : highlight - 1);
        return;
      case "Home":
        e.preventDefault();
        moveTo(0);
        return;
      case "End":
        e.preventDefault();
        moveTo(n - 1);
        return;
      case "Enter":
      case " ": {
        e.preventDefault();
        const p = priorities[highlight];
        if (p) pick(p);
        else moveTo(0);
        return;
      }
      case "Tab":
        // Focus stays inside the open list (its only Tab stop is the listbox).
        e.preventDefault();
        listRef.current?.focus({ preventScroll: true });
        return;
    }
    // Typeahead: a letter jumps to the next priority starting with it.
    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const ch = e.key.toLowerCase();
      for (let step = 1; step <= n; step++) {
        const i = (Math.max(highlight, -1) + step) % n;
        if (priorities[i]?.name.toLowerCase().startsWith(ch)) {
          e.preventDefault();
          moveTo(i);
          return;
        }
      }
    }
  };

  return (
    <PopoverPrimitive.Root open={isOpen} onOpenChange={setOpen}>
      <KitStyles />
      <PopoverPrimitive.Trigger
        disabled={disabled}
        aria-label={`${label}, ${current?.name ?? "None"}`}
        data-kesai-trigger=""
        data-kesai-theme={theme}
        onKeyDown={(e) => {
          if (isOpen) return;
          if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown") {
            e.preventDefault();
            keyboardOpenRef.current = true;
            setOpen(true);
          }
        }}
        // Space activates a button on key-up; the list is already open by then.
        onKeyUp={(e) => {
          if (e.key === " ") e.preventDefault();
        }}
        className={cn("ksp ksp-pill", className)}
      >
        <PriorityIcon priority={current?.id ?? "none"} size={14} className="ksp-pill-icon" />
        <span className="ksp-pill-label">{current?.name ?? "None"}</span>
      </PopoverPrimitive.Trigger>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          ref={contentRef}
          side="bottom"
          align="start"
          sideOffset={4}
          collisionPadding={8}
          aria-label={label}
          tabIndex={-1}
          data-kesai-part="priority-select"
          data-kesai-theme={theme}
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            contentRef.current?.focus({ preventScroll: true });
          }}
          onKeyDown={onKeyDown}
          className={cn("ksp ksp-pop", contentClassName)}
        >
          <div
            ref={listRef}
            role="listbox"
            aria-label={label}
            aria-activedescendant={activeId}
            tabIndex={0}
            onPointerLeave={() => setHighlight(-1)}
            className="ksp-list"
          >
            {priorities.map((priority, index) => {
              const highlighted = index === highlight;
              const checked = priority.id === value;
              return (
                // The listbox keeps focus: rows are reached with the arrow keys through
                // aria-activedescendant, and clicked with the pointer.
                // biome-ignore lint/a11y/useKeyWithClickEvents: keyboard picking lives on the listbox
                <div
                  key={priority.id}
                  id={optionId(index)}
                  role="option"
                  tabIndex={-1}
                  aria-selected={highlighted}
                  aria-checked={checked}
                  data-kesai-item=""
                  data-value={priority.id}
                  data-highlighted={highlighted ? "" : undefined}
                  onPointerMove={() => {
                    if (!highlighted) setHighlight(index);
                  }}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => pick(priority)}
                  className="ksp-option"
                >
                  <PriorityIcon priority={priority.id} className="ksp-option-icon" />
                  <span className="ksp-option-label">{priority.name}</span>
                  {checked && <Check className="ksp-check" strokeWidth={1.75} aria-hidden />}
                </div>
              );
            })}
          </div>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}
