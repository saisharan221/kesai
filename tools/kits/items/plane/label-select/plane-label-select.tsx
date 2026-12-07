"use client";
// The directive comes first on purpose: the shadcn CLI drops a comment block that opens a file,
// and the notice below has to reach your copy.
//
// SPDX-License-Identifier: MIT
// Behaviour modelled on Plane (AGPL-3.0); no Plane code
//
// A work-item labels control: the item's labels as pills; clicking them (or Enter) opens a small
// searchable multi-choice list with a checkbox per label. Picking toggles a label and the list
// stays open. When the search matches no label, the list offers to create one with that name.
// Built on the Radix popover that shadcn's `popover` wraps; the search field is an ARIA combobox
// driving a multi-select listbox.
//
// Usage — works with no props at all (shipped example labels, two checked):
//
//   import { LabelSelect } from "@/components/plane-label-select";
//
//   <LabelSelect />
//   <LabelSelect
//     labels={labels}                  // optional: [{ id, name, color }, …] in project order
//     value={ids}                      // optional: controlled checked ids (or defaultValue)
//     onChange={(ids) => save(ids)}
//     onCreate={(name) => api.create(name)} // optional; may return the saved label
//     display="pills"                  // "pills" (default, one per label) | "summary" ("2 labels")
//     theme="dark"                     // "auto" (default) | "light" | "dark" | "host"
//   />
//
// Toggling dispatches a bubbling `kesai:run` CustomEvent ({ detail: { value, checked } }, value =
// the label's id) from the popover and calls `onChange(ids)`. Escape closes and returns focus to
// the pills.
//
// Styling ships with the kit (a scoped <style> keyed on `.kls`), so it looks the same in any host
// app. theme="auto" follows a `.dark` class on an ancestor (else the system preference);
// theme="host" maps everything onto the host's shadcn tokens instead.

import * as PopoverPrimitive from "@radix-ui/react-popover";
import { Check, Plus, Search, Tag } from "lucide-react";
import * as React from "react";

import { cn } from "@/lib/utils";

import {
  defaultLabels,
  defaultValue as exampleValue,
  filterLabels,
  makeLabel,
  orderOnOpen,
  type WorkItemLabel,
} from "./plane-label-select-data";

export type { WorkItemLabel } from "./plane-label-select-data";
export { defaultLabels, filterLabels, makeLabel, orderOnOpen } from "./plane-label-select-data";

export type LabelSelectTheme = "auto" | "light" | "dark" | "host";

export interface LabelSelectProps {
  /** The project's labels, in project order. Default: the shipped example labels. */
  labels?: WorkItemLabel[];
  /** Controlled checked label ids. */
  value?: string[];
  /** Initial checked ids when uncontrolled (default: the example's two, or none with `labels`). */
  defaultValue?: string[];
  /** Called with the checked ids after every toggle or create. */
  onChange?: (ids: string[]) => void;
  /**
   * Called when the create row runs. Return the saved label to use its id and colour; return
   * nothing and the kit makes one (neutral colour). Set `allowCreate={false}` to hide the row.
   */
  onCreate?: (name: string) => unknown;
  allowCreate?: boolean;
  /** Controlled open state. */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** "pills": one pill per checked label (wide rows). "summary": one pill, "<n> labels". */
  display?: "pills" | "summary";
  /** "auto" (default): light, dark under `.dark`. "light" / "dark": fixed. "host": shadcn tokens. */
  theme?: LabelSelectTheme;
  /** Property name in the trigger's accessible name ("Labels, Performance, Offline"). */
  label?: string;
  /** Search placeholder; also names the popover and the search field. */
  placeholder?: string;
  /** Shown when nothing matches and creating is off. */
  emptyText?: string;
  disabled?: boolean;
  /** Classes for the trigger. */
  className?: string;
  /** Classes for the popover. */
  contentClassName?: string;
}

/* -------------------------------------------------------------------------- */
/* Scoped styles                                                              */
/* -------------------------------------------------------------------------- */
// Unlayered CSS, so it outranks Tailwind's layers (and shadcn's `* { border-color }`).
// Every value reads from a --kls-* variable set on the trigger and on the popover.

const VARS_LIGHT = `
  --kls-pill-bg: #ffffff;
  --kls-pill-bg-hover: #fcfcfc;
  --kls-pill-border: #e1e2e3;
  --kls-pill-border-hover: #d5d7d9;
  --kls-pill-text: #313435;
  --kls-bg: #ffffff;
  --kls-border: #eaebec;
  --kls-text: #0f0f10;
  --kls-muted: #494d50;
  --kls-highlight: rgba(9, 11, 11, 0.04);
  --kls-box-ring: #494d50;
  --kls-box-on: #006399;
  --kls-box-check: #ffffff;
  /* Not in the original (it shows no focus indicator): the kit's focus colour, 4.6:1 on white. */
  --kls-ring: #3a6ae0;
  --kls-shadow: 0 10px 10px -10px rgba(41, 47, 61, 0.04), 0 30px 60px -12px rgba(41, 47, 61, 0.1);`;

const VARS_DARK = `
  --kls-pill-bg: #1d1f20;
  --kls-pill-bg-hover: #222425;
  --kls-pill-border: #2c2e30;
  --kls-pill-border-hover: #36393a;
  --kls-pill-text: #cacdce;
  --kls-bg: #1d1f20;
  --kls-border: #222425;
  --kls-text: #e4e6e7;
  --kls-muted: #afb3b6;
  --kls-highlight: rgba(255, 255, 255, 0.05);
  --kls-box-ring: #afb3b6;
  --kls-box-on: #2893cc;
  --kls-box-check: #ffffff;
  --kls-ring: #7a9cf5;
  --kls-shadow: 0 10px 10px -10px rgba(41, 47, 61, 0.04), 0 30px 60px -12px rgba(41, 47, 61, 0.1);`;

const VARS_HOST = `
  --kls-pill-bg: var(--background, #fff);
  --kls-pill-bg-hover: var(--accent, #f5f5f5);
  --kls-pill-border: var(--border, #e5e5e5);
  --kls-pill-border-hover: var(--input, #e5e5e5);
  --kls-pill-text: var(--foreground, #0a0a0a);
  --kls-bg: var(--popover, #fff);
  --kls-border: var(--border, #e5e5e5);
  --kls-text: var(--popover-foreground, #0a0a0a);
  --kls-muted: var(--muted-foreground, #737373);
  --kls-highlight: var(--accent, #f5f5f5);
  --kls-box-ring: var(--muted-foreground, #737373);
  --kls-box-on: var(--primary, #171717);
  --kls-box-check: var(--primary-foreground, #fafafa);
  --kls-ring: var(--ring, #a1a1a1);
  --kls-font: var(--font-sans, inherit);`;

const VARS_METRICS = `
  --kls-font: "Inter Variable", Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --kls-weight: 450;`;

const AUTO = '.kls[data-kesai-theme="auto"]';

const KIT_CSS = `
.kls {${VARS_LIGHT}${VARS_METRICS}
}
.kls[data-kesai-theme="dark"], .dark ${AUTO} {${VARS_DARK}
}
@media (prefers-color-scheme: dark) {
  :root:not(.light):not(.dark) ${AUTO} {${VARS_DARK}
  }
}
.kls[data-kesai-theme="host"] {${VARS_HOST}
}
.kls, .kls *, .kls *::before, .kls *::after { box-sizing: border-box; }

/* trigger: the label pills, one button */
.kls.kls-trigger {
  display: inline-flex; align-items: center; flex-wrap: wrap; gap: 4px; max-width: 100%;
  min-height: 24px; margin: 0; padding: 0; border: 0; border-radius: 6px;
  background: transparent; color: var(--kls-pill-text); box-shadow: none;
  font-family: var(--kls-font); font-size: 12px; font-weight: var(--kls-weight); line-height: 14.4px;
  letter-spacing: normal; text-align: left; white-space: nowrap; cursor: pointer;
  -webkit-font-smoothing: antialiased; outline: none;
}
.kls.kls-trigger:focus-visible { outline: 2px solid var(--kls-ring); outline-offset: 1px; }
.kls.kls-trigger:disabled { cursor: default; opacity: 0.6; }
.kls-trigger .kls-pill {
  display: inline-flex; align-items: center; gap: 4px; min-width: 0; max-width: 100%;
  height: 24px; padding: 0 8px;
  border: 1px solid var(--kls-pill-border); border-radius: 6px; background: var(--kls-pill-bg);
  transition: background-color 100ms ease, border-color 100ms ease;
}
.kls.kls-trigger:hover .kls-pill { background: var(--kls-pill-bg-hover); border-color: var(--kls-pill-border-hover); }
.kls-trigger .kls-pill-text { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.kls-trigger .kls-pill-icon { flex: 0 0 auto; width: 14px; height: 14px; color: var(--kls-muted); }
.kls .kls-dot-slot {
  display: inline-flex; flex: 0 0 auto; align-items: center; justify-content: center;
}
.kls .kls-dot { display: block; width: 8px; height: 8px; border-radius: 9999px; }

/* popover */
.kls.kls-pop {
  z-index: 50; width: 204px; margin: 0; padding: 0; overflow: hidden;
  border: 1px solid var(--kls-border); border-radius: 8px;
  background: var(--kls-bg); color: var(--kls-text); box-shadow: var(--kls-shadow);
  font-family: var(--kls-font); font-size: 13px; font-weight: var(--kls-weight); line-height: 20px;
  letter-spacing: normal; text-align: left; -webkit-font-smoothing: antialiased; outline: none;
  transform-origin: var(--radix-popover-content-transform-origin, top left);
  animation: kls-in 150ms cubic-bezier(0, 0, 0.2, 1);
}
@keyframes kls-in { from { opacity: 0; transform: translateY(-4px) scale(0.98); } }

.kls-pop .kls-search {
  display: flex; align-items: center; gap: 6px; margin: 0; padding: 8px 12px;
  border: 0; border-bottom: 1px solid var(--kls-border);
}
/* Not in the original: a visible focus indicator for the search field (a 2px underline). */
.kls-pop .kls-search:focus-within { box-shadow: inset 0 -2px 0 var(--kls-ring); }
.kls-pop .kls-search-icon { flex: 0 0 auto; width: 16px; height: 16px; color: var(--kls-muted); }
.kls-pop .kls-input {
  flex: 1 1 auto; min-width: 0; height: 20px; margin: 0; padding: 0;
  border: 0; border-radius: 0; background: transparent; box-shadow: none; outline: none;
  appearance: none; color: var(--kls-text);
  font: inherit; font-size: 13px; line-height: 20px;
}
.kls-pop .kls-input::placeholder { color: var(--kls-muted); opacity: 1; }
.kls-pop .kls-input:focus, .kls-pop .kls-input:focus-visible { outline: none; box-shadow: none; }

.kls-pop .kls-list {
  display: flex; flex-direction: column; margin: 0; padding: 4px;
  max-height: 264px; overflow-x: hidden; overflow-y: auto; outline: none; list-style: none;
}
/* Not in the original: the list is the popover's second Tab stop; an inset ring while it has focus. */
.kls-pop .kls-list:focus-visible { box-shadow: inset 0 0 0 2px var(--kls-ring); }
.kls-pop .kls-option {
  display: flex; flex: 0 0 auto; align-items: center; gap: 6px;
  height: 32px; margin: 0; padding: 0 8px; border-radius: 6px;
  background: transparent; color: var(--kls-text); cursor: pointer; user-select: none; outline: none;
}
.kls-pop .kls-option[data-highlighted] { background: var(--kls-highlight); }
.kls-pop .kls-option .kls-dot-slot { width: 16px; height: 16px; }
.kls-pop .kls-option-label { flex: 1 1 auto; min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.kls-pop .kls-option-icon { flex: 0 0 auto; width: 16px; height: 16px; color: var(--kls-text); }
.kls-pop .kls-box {
  display: inline-flex; flex: 0 0 auto; align-items: center; justify-content: center;
  width: 16px; height: 16px; border-radius: 4px;
  background: transparent; box-shadow: inset 0 0 0 1px var(--kls-box-ring); color: var(--kls-box-check);
}
.kls-pop .kls-box[data-checked] { background: var(--kls-box-on); box-shadow: none; }
.kls-pop .kls-box-check { width: 12px; height: 12px; }
.kls-pop .kls-empty {
  display: flex; align-items: center; height: 32px; margin: 4px; padding: 0 8px; color: var(--kls-muted);
}
.kls-sr {
  position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; border: 0;
  overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap;
}

@media (prefers-reduced-motion: reduce) {
  .kls.kls-pop { animation: none; }
  .kls-trigger .kls-pill { transition: none; }
}
`;

/** Injected once per document (React 19 hoists and de-duplicates by href). */
function KitStyles() {
  return (
    <style href="kesai-plane-label-select" precedence="medium">
      {KIT_CSS}
    </style>
  );
}

/** The label's colour dot in a fixed slot. */
function Dot({ color }: { color: string }) {
  return (
    <span className="kls-dot-slot" aria-hidden="true">
      <span className="kls-dot" style={{ backgroundColor: color }} />
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/* LabelSelect                                                                */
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

const CREATE = "\u0000create";

/** Whether `onCreate` handed back a label to use. */
function isLabel(x: unknown): x is WorkItemLabel {
  const l = x as WorkItemLabel | null;
  return typeof l?.id === "string" && typeof l.name === "string" && typeof l.color === "string";
}

type Row = { key: string; label: WorkItemLabel } | { key: typeof CREATE; name: string };

export function LabelSelect({
  labels: labelsProp,
  value: valueProp,
  defaultValue,
  onChange,
  onCreate,
  allowCreate = true,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  display = "pills",
  theme = "auto",
  label = "Labels",
  placeholder = "Search labels...",
  emptyText = "No matching labels",
  disabled = false,
  className,
  contentClassName,
}: LabelSelectProps) {
  /* ---- labels (the project's, plus any made here) ---- */
  const [created, setCreated] = React.useState<WorkItemLabel[]>([]);
  const labels = React.useMemo(() => {
    const base = labelsProp ?? defaultLabels;
    const ids = new Set(base.map((l) => l.id));
    return [...base, ...created.filter((l) => !ids.has(l.id))];
  }, [labelsProp, created]);
  const byId = React.useMemo(() => new Map(labels.map((l) => [l.id, l])), [labels]);

  /* ---- checked ids (controlled or not) ---- */
  const [valueState, setValueState] = React.useState<string[]>(
    () => defaultValue ?? (labelsProp ? [] : exampleValue),
  );
  const value = valueProp ?? valueState;
  const checked = React.useMemo(() => new Set(value), [value]);
  const setValue = (next: string[]) => {
    if (valueProp === undefined) setValueState(next);
    onChange?.(next);
  };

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

  /* ---- order, query and highlight ---- */
  // The order is taken when the list opens (checked first) and kept while it stays open, so
  // toggling never moves a row under the pointer.
  const [order, setOrder] = React.useState<string[]>(() => orderOnOpen(labels, value));
  const [query, setQuery] = React.useState("");
  const [highlight, setHighlight] = React.useState<string | null>(null);

  // Opened from the keyboard (Enter, Space or ArrowDown on the pills)? Then the highlight starts
  // on the first checked label (else the first row), so the arrow keys move from there (the ARIA
  // combobox pattern). Opened by pointer or open on mount: nothing is highlighted.
  const keyboardOpenRef = React.useRef(false);

  // Every open starts fresh: empty search, checked labels first, highlight as above.
  React.useLayoutEffect(() => {
    if (!isOpen) return;
    const next = orderOnOpen(labels, value);
    setOrder(next);
    setQuery("");
    setHighlight(keyboardOpenRef.current ? (next[0] ?? null) : null);
    keyboardOpenRef.current = false;
  }, [isOpen]);

  const ordered = React.useMemo(() => {
    const seen = new Set(order);
    return [...order.flatMap((id) => byId.get(id) ?? []), ...labels.filter((l) => !seen.has(l.id))];
  }, [order, byId, labels]);

  const rows = React.useMemo<Row[]>(() => {
    const matches = filterLabels(ordered, query);
    if (matches.length > 0) return matches.map((l) => ({ key: l.id, label: l }));
    const name = query.trim();
    return allowCreate && name ? [{ key: CREATE, name }] : [];
  }, [ordered, query, allowCreate]);

  const baseId = React.useId();
  const listId = `${baseId}-list`;
  const optionId = (index: number) => `${baseId}-option-${index}`;
  const highlightIndex = highlight === null ? -1 : rows.findIndex((r) => r.key === highlight);
  const activeId = highlightIndex >= 0 ? optionId(highlightIndex) : undefined;

  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const contentRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  // Keep the highlighted row in view.
  React.useEffect(() => {
    if (activeId) document.getElementById(activeId)?.scrollIntoView({ block: "nearest" });
  }, [activeId]);

  /* ---- running a row ---- */
  const announce = (id: string, on: boolean) =>
    contentRef.current?.dispatchEvent(
      new CustomEvent("kesai:run", { bubbles: true, detail: { value: id, checked: on } }),
    );

  const toggle = (item: WorkItemLabel) => {
    const on = !checked.has(item.id);
    const next = on ? [...value, item.id] : value.filter((id) => id !== item.id);
    announce(item.id, on);
    setValue(next);
  };

  const create = (name: string) => {
    const saved = onCreate?.(name);
    const made = isLabel(saved) ? saved : makeLabel(name, labels);
    setCreated((list) => [...list.filter((l) => l.id !== made.id), made]);
    setOrder((list) => [...list.filter((id) => id !== made.id), made.id]);
    setQuery("");
    setHighlight(null);
    announce(made.id, true);
    setValue(value.includes(made.id) ? value : [...value, made.id]);
    inputRef.current?.focus({ preventScroll: true });
  };

  const run = (row: Row) => {
    if ("label" in row) toggle(row.label);
    else create(row.name);
  };

  const move = (to: number) => {
    if (rows.length === 0) return;
    const index = Math.min(rows.length - 1, Math.max(0, to));
    setHighlight(rows[index]?.key ?? null);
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
        move(highlightIndex < 0 ? rows.length - 1 : highlightIndex - 1);
        break;
      case "Home":
        if (rows.length === 0) break;
        e.preventDefault();
        move(0);
        break;
      case "End":
        if (rows.length === 0) break;
        e.preventDefault();
        move(rows.length - 1);
        break;
      case "Enter":
      case " ": {
        if (e.key === " " && !onList) break; // a space in the search field is text
        const row = highlightIndex >= 0 ? rows[highlightIndex] : undefined;
        if (!row) break;
        e.preventDefault();
        run(row);
        break;
      }
      case "Tab": {
        // Focus stays in the popover while it is open: Tab and Shift+Tab cycle over its own stops
        // (the search field and the list). Escape or a click outside closes it.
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

  /* ---- trigger content ---- */
  // The accessible name comes from the content ("Labels, Performance, Offline"), so it always
  // contains the visible text: a hidden property name in front and hidden commas between pills.
  const current = labels.filter((l) => checked.has(l.id));
  const sr = (text: string) => <span className="kls-sr">{text}</span>;
  let pills: React.ReactNode;
  if (current.length === 0) {
    pills = (
      <span className="kls-pill">
        <Tag className="kls-pill-icon" strokeWidth={1.5} aria-hidden />
        <span className="kls-pill-text">{label}</span>
        {sr(", none")}
      </span>
    );
  } else if (display === "pills" || current.length === 1) {
    pills = (
      <>
        {sr(`${label}, `)}
        {current.map((l, i) => (
          <span key={l.id} className="kls-pill">
            <Dot color={l.color} />
            <span className="kls-pill-text">
              {l.name}
              {i < current.length - 1 && sr(",")}
            </span>
          </span>
        ))}
      </>
    );
  } else {
    pills = (
      <span className="kls-pill">
        <Dot color="var(--kls-muted)" />
        <span className="kls-pill-text">{`${current.length} ${label.toLowerCase()}`}</span>
        {sr(`: ${current.map((l) => l.name).join(", ")}`)}
      </span>
    );
  }

  const resultsNote = query.trim()
    ? rows.length === 0
      ? emptyText
      : rows[0]?.key === CREATE
        ? `No matching labels. Add "${query.trim()}" is available.`
        : `${rows.length} ${rows.length === 1 ? "result" : "results"}`
    : "";

  return (
    <PopoverPrimitive.Root open={isOpen} onOpenChange={setOpen}>
      <KitStyles />
      <PopoverPrimitive.Trigger
        ref={triggerRef}
        disabled={disabled}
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
          // A click with detail 0 came from Enter or Space on the pills.
          keyboardOpenRef.current = !isOpen && e.detail === 0;
        }}
        className={cn("kls kls-trigger", className)}
      >
        {pills}
      </PopoverPrimitive.Trigger>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          ref={contentRef}
          side="bottom"
          align="start"
          sideOffset={4}
          collisionPadding={8}
          aria-label={placeholder}
          data-kesai-part="label-select"
          data-kesai-theme={theme}
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            inputRef.current?.focus({ preventScroll: true });
          }}
          onKeyDown={onContentKeyDown}
          onCloseAutoFocus={(e) => {
            // Escape or a click outside: focus goes back to the pills, unless the click outside
            // put it on another control.
            e.preventDefault();
            const active = document.activeElement;
            if (!active || active === document.body || contentRef.current?.contains(active)) {
              triggerRef.current?.focus({ preventScroll: true });
            }
          }}
          className={cn("kls kls-pop", contentClassName)}
        >
          <div className="kls-search">
            <Search className="kls-search-icon" strokeWidth={1.5} aria-hidden />
            <input
              ref={inputRef}
              type="text"
              role="combobox"
              aria-label={placeholder}
              aria-expanded="true"
              aria-controls={rows.length > 0 ? listId : undefined}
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
              className="kls-input"
            />
          </div>
          {rows.length === 0 ? (
            <div className="kls-empty">{emptyText}</div>
          ) : (
            <div
              id={listId}
              role="listbox"
              aria-label={label}
              aria-multiselectable="true"
              aria-activedescendant={activeId}
              tabIndex={0}
              className="kls-list"
            >
              {rows.map((row, index) => {
                const highlighted = index === highlightIndex;
                const isLabel = "label" in row;
                const on = isLabel && checked.has(row.label.id);
                return (
                  // The search field keeps focus (combobox pattern): rows are reached with the
                  // arrow keys through aria-activedescendant, and clicked with the pointer.
                  // biome-ignore lint/a11y/useKeyWithClickEvents: keyboard toggling lives on the combobox and the list
                  <div
                    key={row.key}
                    id={optionId(index)}
                    role="option"
                    tabIndex={-1}
                    // The ARIA listbox pattern: aria-selected follows the highlight (the row
                    // aria-activedescendant points at); a checked label is aria-checked.
                    aria-selected={highlighted}
                    aria-checked={on}
                    data-kesai-item=""
                    data-value={isLabel ? row.label.id : "create"}
                    data-highlighted={highlighted ? "" : undefined}
                    onPointerMove={() => {
                      if (!highlighted) setHighlight(row.key);
                    }}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => run(row)}
                    className="kls-option"
                  >
                    {isLabel ? (
                      <>
                        <span className="kls-box" data-checked={on ? "" : undefined} aria-hidden>
                          {on && <Check className="kls-box-check" strokeWidth={2.25} />}
                        </span>
                        <Dot color={row.label.color} />
                        <span className="kls-option-label">{row.label.name}</span>
                      </>
                    ) : (
                      <>
                        <Plus className="kls-option-icon" strokeWidth={1.5} aria-hidden />
                        <span className="kls-option-label">{`Add "${row.name}" to labels`}</span>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          )}
          <div aria-live="polite" className="kls-sr">
            {resultsNote}
          </div>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}
