"use client";
// The directive comes first on purpose: the shadcn CLI drops a comment block that opens a file,
// and the notice below has to reach your copy.
//
// SPDX-License-Identifier: MIT
// Behaviour modelled on Plane (AGPL-3.0); no Plane code
//
// A work-item state pill that opens a small searchable single-choice list: a search field on
// top, the project's workflow states below it, a check on the current one. Built on the Radix
// popover that shadcn's `popover` wraps; the search field is an ARIA combobox driving a listbox.
//
// Usage — works with no props at all (shipped example states, current value "Backlog"):
//
//   import { StateSelect } from "@/components/plane-state-select";
//
//   <StateSelect />
//   <StateSelect
//     states={states}                  // optional: [{ id, name, color, group }, …]
//     value={stateId}                  // optional: controlled value (or defaultValue)
//     onChange={(state) => save(state.id)}
//     theme="dark"                     // "auto" (default) | "light" | "dark" | "host"
//   />
//
// Picking a state dispatches a bubbling `kesai:run` CustomEvent ({ detail: { value } }, value =
// the state's id) from the popover, calls `onChange(state)`, closes, and returns focus to the pill.
//
// Keyboard: Enter, Space or ArrowDown on the pill opens it with the highlight on the current state
// (a pointer open highlights nothing until the first arrow key). Arrows, Home and End move the
// highlight; Enter picks; Escape closes. While open, Tab and Shift+Tab cycle between the search
// field and the list, each with a visible focus ring. The highlighted row carries
// aria-selected="true" (aria-activedescendant points at it); the current state is aria-checked.
//
// Styling ships with the kit (a scoped <style> keyed on `.kss`), so it looks the same in any host
// app. theme="auto" follows a `.dark` class on an ancestor (else the system preference);
// theme="host" maps everything onto the host's shadcn tokens instead.

import * as PopoverPrimitive from "@radix-ui/react-popover";
import { Check, Search } from "lucide-react";
import * as React from "react";

import { cn } from "@/lib/utils";

import {
  defaultStates,
  filterStates,
  shapeOf,
  sortStates,
  type WorkflowState,
} from "./plane-state-select-data";

export type { StateGroup, StateShape, WorkflowState } from "./plane-state-select-data";
export { defaultStates, filterStates, sortStates } from "./plane-state-select-data";

export type StateSelectTheme = "auto" | "light" | "dark" | "host";

export interface StateSelectProps {
  /** The project's states, in any order (listed by group, then as given). */
  states?: WorkflowState[];
  /** Controlled current state id. */
  value?: string;
  /** Initial state id when uncontrolled (default: the first listed state). */
  defaultValue?: string;
  /** Called with the picked state. */
  onChange?: (state: WorkflowState) => void;
  /** Controlled open state. */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** "auto" (default): light, dark under `.dark`. "light" / "dark": fixed. "host": shadcn tokens. */
  theme?: StateSelectTheme;
  /** Property name in the pill's accessible name ("State, Backlog"). */
  label?: string;
  /** Search placeholder; also names the popover and the search field. */
  placeholder?: string;
  emptyText?: string;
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
// Every value reads from a --kss-* variable set on the pill and on the popover.

const VARS_LIGHT = `
  --kss-pill-bg: #ffffff;
  --kss-pill-bg-hover: #fcfcfc;
  --kss-pill-border: #e1e2e3;
  --kss-pill-border-hover: #d5d7d9;
  --kss-pill-text: #313435;
  --kss-bg: #ffffff;
  --kss-border: #eaebec;
  --kss-text: #0f0f10;
  --kss-muted: #494d50;
  --kss-check: #313435;
  --kss-highlight: rgba(9, 11, 11, 0.04);
  /* Not in the original (it shows no focus indicator): the kit's focus colour, 4.6:1 on white. */
  --kss-ring: #3a6ae0;
  --kss-shadow: 0 10px 10px -10px rgba(41, 47, 61, 0.04), 0 30px 60px -12px rgba(41, 47, 61, 0.1);`;

const VARS_DARK = `
  --kss-pill-bg: #1d1f20;
  --kss-pill-bg-hover: #222425;
  --kss-pill-border: #2c2e30;
  --kss-pill-border-hover: #36393a;
  --kss-pill-text: #cacdce;
  --kss-bg: #1d1f20;
  --kss-border: #222425;
  --kss-text: #e4e6e7;
  --kss-muted: #afb3b6;
  --kss-check: #cacdce;
  --kss-highlight: rgba(255, 255, 255, 0.05);
  --kss-ring: #7a9cf5;
  --kss-shadow: 0 10px 10px -10px rgba(41, 47, 61, 0.04), 0 30px 60px -12px rgba(41, 47, 61, 0.1);`;

const VARS_HOST = `
  --kss-pill-bg: var(--background, #fff);
  --kss-pill-bg-hover: var(--accent, #f5f5f5);
  --kss-pill-border: var(--border, #e5e5e5);
  --kss-pill-border-hover: var(--input, #e5e5e5);
  --kss-pill-text: var(--foreground, #0a0a0a);
  --kss-bg: var(--popover, #fff);
  --kss-border: var(--border, #e5e5e5);
  --kss-text: var(--popover-foreground, #0a0a0a);
  --kss-muted: var(--muted-foreground, #737373);
  --kss-check: var(--foreground, #0a0a0a);
  --kss-highlight: var(--accent, #f5f5f5);
  --kss-ring: var(--ring, #a1a1a1);
  --kss-font: var(--font-sans, inherit);`;

const VARS_METRICS = `
  --kss-font: "Inter Variable", Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --kss-weight: 450;`;

const AUTO = '.kss[data-kesai-theme="auto"]';

const KIT_CSS = `
.kss {${VARS_LIGHT}${VARS_METRICS}
}
.kss[data-kesai-theme="dark"], .dark ${AUTO} {${VARS_DARK}
}
@media (prefers-color-scheme: dark) {
  :root:not(.light):not(.dark) ${AUTO} {${VARS_DARK}
  }
}
.kss[data-kesai-theme="host"] {${VARS_HOST}
}
.kss, .kss *, .kss *::before, .kss *::after { box-sizing: border-box; }

/* trigger pill */
.kss.kss-pill {
  display: inline-flex; align-items: center; gap: 4px; max-width: 100%;
  height: 24px; margin: 0; padding: 0 8px;
  border: 1px solid var(--kss-pill-border); border-radius: 6px;
  background: var(--kss-pill-bg); color: var(--kss-pill-text); box-shadow: none;
  font-family: var(--kss-font); font-size: 12px; font-weight: var(--kss-weight); line-height: 14.4px;
  letter-spacing: normal; text-align: left; white-space: nowrap; cursor: pointer;
  -webkit-font-smoothing: antialiased; outline: none;
  transition: background-color 100ms ease, border-color 100ms ease;
}
.kss.kss-pill:hover { background: var(--kss-pill-bg-hover); border-color: var(--kss-pill-border-hover); }
.kss.kss-pill:focus-visible { outline: 2px solid var(--kss-ring); outline-offset: 1px; }
.kss.kss-pill:disabled { cursor: default; opacity: 0.6; }
.kss-pill .kss-pill-icon { flex: 0 0 auto; width: 14px; height: 14px; }
.kss-pill .kss-pill-label { min-width: 0; overflow: hidden; text-overflow: ellipsis; }

/* popover */
.kss.kss-pop {
  z-index: 50; width: 204px; margin: 0; padding: 0; overflow: hidden;
  border: 1px solid var(--kss-border); border-radius: 8px;
  background: var(--kss-bg); color: var(--kss-text); box-shadow: var(--kss-shadow);
  font-family: var(--kss-font); font-size: 13px; font-weight: var(--kss-weight); line-height: 20px;
  letter-spacing: normal; text-align: left; -webkit-font-smoothing: antialiased; outline: none;
  transform-origin: var(--radix-popover-content-transform-origin, top left);
  animation: kss-in 150ms cubic-bezier(0, 0, 0.2, 1);
}
@keyframes kss-in { from { opacity: 0; transform: translateY(-4px) scale(0.98); } }

.kss-pop .kss-search {
  display: flex; align-items: center; gap: 6px; margin: 0; padding: 8px 12px;
  border: 0; border-bottom: 1px solid var(--kss-border);
}
/* Not in the original: a visible focus indicator for the search field (a 2px underline). */
.kss-pop .kss-search:focus-within { box-shadow: inset 0 -2px 0 var(--kss-ring); }
.kss-pop .kss-search-icon { flex: 0 0 auto; width: 16px; height: 16px; color: var(--kss-muted); }
.kss-pop .kss-input {
  flex: 1 1 auto; min-width: 0; height: 20px; margin: 0; padding: 0;
  border: 0; border-radius: 0; background: transparent; box-shadow: none; outline: none;
  appearance: none; color: var(--kss-text);
  font: inherit; font-size: 13px; line-height: 20px;
}
.kss-pop .kss-input::placeholder { color: var(--kss-muted); opacity: 1; }
.kss-pop .kss-input:focus, .kss-pop .kss-input:focus-visible { outline: none; box-shadow: none; }

.kss-pop .kss-list {
  display: flex; flex-direction: column; margin: 0; padding: 4px; border-radius: 0 0 7px 7px;
  max-height: 264px; overflow-x: hidden; overflow-y: auto; outline: none; list-style: none;
}
/* The list is the popover's second Tab stop; it shows an inset ring when it has focus. */
.kss-pop .kss-list:focus-visible { box-shadow: inset 0 0 0 2px var(--kss-ring); }
.kss-pop .kss-option {
  display: flex; flex: 0 0 auto; align-items: center; gap: 6px;
  height: 32px; margin: 0; padding: 0 8px; border-radius: 6px;
  background: transparent; color: var(--kss-text); cursor: pointer; user-select: none;
}
.kss-pop .kss-option[data-highlighted] { background: var(--kss-highlight); }
.kss-pop .kss-option-icon { flex: 0 0 auto; width: 16px; height: 16px; }
.kss-pop .kss-option-label { flex: 1 1 auto; min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.kss-pop .kss-check { flex: 0 0 auto; width: 16px; height: 16px; color: var(--kss-check); }
.kss-pop .kss-empty {
  display: flex; align-items: center; height: 32px; margin: 0; padding: 0 8px; color: var(--kss-muted);
}
.kss-sr {
  position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; border: 0;
  overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap;
}

@media (prefers-reduced-motion: reduce) {
  .kss.kss-pop { animation: none; }
  .kss.kss-pill { transition: none; }
}
`;

/** Injected once per document (React 19 hoists and de-duplicates by href). */
function KitStyles() {
  return (
    <style href="kesai-plane-state-select" precedence="medium">
      {KIT_CSS}
    </style>
  );
}

/* -------------------------------------------------------------------------- */
/* State icon                                                                 */
/* -------------------------------------------------------------------------- */

/** The state's group icon (16px artwork) drawn in the state's colour. */
export function StateIcon({
  state,
  size = 16,
  className,
}: {
  state: WorkflowState;
  size?: number;
  className?: string;
}) {
  const c = state.color;
  const shape = shapeOf(state);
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
      {shape === "dashed-ring" && (
        <circle
          cx="8"
          cy="8"
          r="6.25"
          stroke={c}
          strokeWidth="1.4"
          pathLength={28}
          strokeDasharray="1 1"
        />
      )}
      {shape === "ring" && <circle cx="8" cy="8" r="6.25" stroke={c} strokeWidth="1.5" />}
      {shape === "progress" && (
        <>
          <circle
            cx="8"
            cy="8"
            r="6.5"
            stroke={c}
            strokeWidth="1.5"
            pathLength={24}
            strokeDasharray="1.1 0.9"
          />
          <circle cx="8" cy="8" r="3.25" stroke={c} strokeWidth="1.5" />
        </>
      )}
      {shape === "double-ring" && (
        <>
          <circle cx="8" cy="8" r="6.25" stroke={c} strokeWidth="1.5" />
          <circle cx="8" cy="8" r="3" stroke={c} strokeWidth="1.5" />
        </>
      )}
      {shape === "check" && (
        <>
          <circle cx="8" cy="8" r="7" fill={c} />
          <path
            d="M5.1 8.2 7.1 10.1 10.9 6.2"
            stroke="#fff"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}
      {shape === "cross" && (
        <>
          <circle cx="8" cy="8" r="7" fill={c} />
          <path
            d="M5.8 5.8l4.4 4.4M10.2 5.8l-4.4 4.4"
            stroke="#fff"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </>
      )}
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/* StateSelect                                                                */
/* -------------------------------------------------------------------------- */

const TABBABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** The popover's own Tab stops, in document order (the search field, then the list). */
function tabbablesIn(root: HTMLElement | null): HTMLElement[] {
  if (!root) return [];
  return [...root.querySelectorAll<HTMLElement>(TABBABLE)].filter(
    (el) => el.tabIndex >= 0 && el.getClientRects().length > 0 && !el.closest("[inert]"),
  );
}

export function StateSelect({
  states: statesProp,
  value: valueProp,
  defaultValue,
  onChange,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  theme = "auto",
  label = "State",
  placeholder = "Search states...",
  emptyText = "No results found",
  disabled = false,
  className,
  contentClassName,
}: StateSelectProps) {
  const states = React.useMemo(() => sortStates(statesProp ?? defaultStates), [statesProp]);

  /* ---- value (controlled or not) ---- */
  const [valueState, setValueState] = React.useState(defaultValue ?? states[0]?.id);
  const value = valueProp ?? valueState;
  const current = states.find((s) => s.id === value);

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

  /* ---- query and highlight ---- */
  const [query, setQuery] = React.useState("");
  const [highlight, setHighlight] = React.useState<string | null>(null);
  const visible = React.useMemo(() => filterStates(states, query), [states, query]);

  // Opened from the keyboard (Enter, Space or ArrowDown on the pill)? Then the highlight starts on
  // the current state, so the arrow keys move from where you are (the ARIA combobox pattern).
  // Opened by pointer or open on mount: nothing is highlighted until the first arrow key.
  const keyboardOpenRef = React.useRef(false);

  // Every open starts fresh: empty search, highlight as above (only a new open resets it).
  React.useLayoutEffect(() => {
    if (!isOpen) return;
    setQuery("");
    setHighlight(keyboardOpenRef.current ? (value ?? null) : null);
    keyboardOpenRef.current = false;
  }, [isOpen]);

  const baseId = React.useId();
  const listId = `${baseId}-list`;
  const optionId = (index: number) => `${baseId}-option-${index}`;
  const highlightIndex = highlight === null ? -1 : visible.findIndex((s) => s.id === highlight);
  const activeId = highlightIndex >= 0 ? optionId(highlightIndex) : undefined;

  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const contentRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  // Keep the highlighted row in view.
  React.useEffect(() => {
    if (activeId) document.getElementById(activeId)?.scrollIntoView({ block: "nearest" });
  }, [activeId]);

  /* ---- selecting ---- */
  const select = (state: WorkflowState) => {
    contentRef.current?.dispatchEvent(
      new CustomEvent("kesai:run", { bubbles: true, detail: { value: state.id } }),
    );
    if (valueProp === undefined) setValueState(state.id);
    onChange?.(state);
    setOpen(false);
  };

  const move = (to: number) => {
    if (visible.length === 0) return;
    const index = Math.min(visible.length - 1, Math.max(0, to));
    setHighlight(visible[index]?.id ?? null);
  };

  // Keys for the whole popover: the search field and the list share them.
  const onContentKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.nativeEvent.isComposing) return;
    const onList = e.target !== inputRef.current;
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        // First press lands on the first row; then down, stopping at the last.
        move(highlightIndex < 0 ? 0 : highlightIndex + 1);
        break;
      case "ArrowUp":
        e.preventDefault();
        move(highlightIndex < 0 ? visible.length - 1 : highlightIndex - 1);
        break;
      case "Home":
        if (visible.length === 0) break;
        e.preventDefault();
        move(0);
        break;
      case "End":
        if (visible.length === 0) break;
        e.preventDefault();
        move(visible.length - 1);
        break;
      case "Enter":
      case " ": {
        if (e.key === " " && !onList) break; // a space in the search field is text
        const state = highlightIndex >= 0 ? visible[highlightIndex] : undefined;
        if (!state) break;
        e.preventDefault();
        select(state);
        break;
      }
      case "Tab": {
        // Focus stays in the popover while it is open: Tab and Shift+Tab cycle over its own stops
        // (the search field and the list). Escape, a pick or a click outside closes it.
        e.preventDefault();
        const stops = tabbablesIn(contentRef.current);
        if (stops.length === 0) break;
        const at = stops.indexOf(document.activeElement as HTMLElement);
        const next = e.shiftKey
          ? (at <= 0 ? stops.length : at) - 1
          : at < 0 || at === stops.length - 1
            ? 0
            : at + 1;
        const target = stops[next];
        // After the event: the popover's own focus loop handles the same Tab key on this element
        // after this handler and would otherwise send focus back to the first stop.
        if (target) queueMicrotask(() => target.focus({ preventScroll: true }));
        break;
      }
      default:
        // Typing on the list goes back to the search field, which takes the character.
        if (onList && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
          inputRef.current?.focus({ preventScroll: true });
        }
    }
  };

  const resultsNote = query.trim()
    ? visible.length === 0
      ? emptyText
      : `${visible.length} ${visible.length === 1 ? "result" : "results"}`
    : "";

  return (
    <PopoverPrimitive.Root open={isOpen} onOpenChange={setOpen}>
      <KitStyles />
      <PopoverPrimitive.Trigger
        ref={triggerRef}
        disabled={disabled}
        aria-label={`${label}, ${current?.name ?? "none"}`}
        data-kesai-trigger=""
        data-kesai-theme={theme}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" && !isOpen) {
            e.preventDefault();
            keyboardOpenRef.current = true;
            setOpen(true);
          }
        }}
        onClick={(e) => {
          // A click with detail 0 came from Enter or Space on the pill.
          keyboardOpenRef.current = !isOpen && e.detail === 0;
        }}
        className={cn("kss kss-pill", className)}
      >
        {current && <StateIcon state={current} size={14} className="kss-pill-icon" />}
        <span className="kss-pill-label">{current?.name ?? label}</span>
      </PopoverPrimitive.Trigger>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          ref={contentRef}
          side="bottom"
          align="start"
          sideOffset={4}
          collisionPadding={8}
          aria-label={placeholder}
          data-kesai-part="state-select"
          data-kesai-theme={theme}
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            inputRef.current?.focus({ preventScroll: true });
          }}
          onKeyDown={onContentKeyDown}
          onCloseAutoFocus={(e) => {
            // Escape, a pick or a click outside: focus goes back to the pill, unless the click
            // outside put it on another control.
            e.preventDefault();
            const active = document.activeElement;
            if (!active || active === document.body || contentRef.current?.contains(active)) {
              triggerRef.current?.focus({ preventScroll: true });
            }
          }}
          className={cn("kss kss-pop", contentClassName)}
        >
          <div className="kss-search">
            <Search className="kss-search-icon" strokeWidth={1.5} aria-hidden />
            <input
              ref={inputRef}
              type="text"
              role="combobox"
              aria-label={placeholder}
              aria-expanded="true"
              aria-controls={visible.length > 0 ? listId : undefined}
              aria-autocomplete="list"
              aria-activedescendant={activeId}
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              placeholder={placeholder}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setHighlight(null);
              }}
              data-kesai-input=""
              className="kss-input"
            />
          </div>
          {visible.length === 0 ? (
            <div className="kss-empty">{emptyText}</div>
          ) : (
            <div
              id={listId}
              role="listbox"
              aria-label={label}
              aria-activedescendant={activeId}
              tabIndex={0}
              className="kss-list"
            >
              {visible.map((state, index) => {
                const highlighted = index === highlightIndex;
                const selected = state.id === value;
                return (
                  // The search field keeps focus (combobox pattern): rows are reached with the
                  // arrow keys through aria-activedescendant, and clicked with the pointer.
                  // biome-ignore lint/a11y/useKeyWithClickEvents: keyboard selection lives on the combobox
                  <div
                    key={state.id}
                    id={optionId(index)}
                    role="option"
                    tabIndex={-1}
                    // The ARIA listbox pattern: aria-selected follows the highlight (the row
                    // aria-activedescendant points at); the current value is aria-checked.
                    aria-selected={highlighted}
                    aria-checked={selected}
                    data-kesai-item=""
                    data-value={state.id}
                    data-highlighted={highlighted ? "" : undefined}
                    onPointerMove={() => {
                      if (!highlighted) setHighlight(state.id);
                    }}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => select(state)}
                    className="kss-option"
                  >
                    <StateIcon state={state} className="kss-option-icon" />
                    <span className="kss-option-label">{state.name}</span>
                    {selected && <Check className="kss-check" strokeWidth={1.75} aria-hidden />}
                  </div>
                );
              })}
            </div>
          )}
          <div aria-live="polite" className="kss-sr">
            {resultsNote}
          </div>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}
