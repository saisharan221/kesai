"use client";

// SPDX-License-Identifier: MIT
// Behaviour modelled on Documenso (AGPL-3.0); no Documenso code
//
// A documents-table status filter: a dashed "Status" button that opens a short list of statuses,
// each with a coloured icon and a count. Choosing a status ticks it, choosing it again clears it,
// and more than one can be ticked. Built from a written spec on Radix Popover (the primitive under
// shadcn's popover).
//
// Usage — works with no props (seven fictional statuses with counts):
//
//   import { DocumensoStatusFilter } from "@/components/documenso-status-filter";
//   <DocumensoStatusFilter onChange={(ids) => setStatuses(ids)} />
//
// or controlled: <DocumensoStatusFilter options={…} value={ids} onChange={setIds} />
//
// The open list is a multi-select listbox named "Status": focus sits on it and the highlighted
// row is its aria-activedescendant. Arrow Up/Down, Home and End move the highlight; Enter or
// Space toggles the highlighted status; Escape closes and returns focus to the button. Each
// toggle dispatches a bubbling `kesai:run` CustomEvent on `document` with `detail: { value: id }`.
//
// Styling ships with the kit as scoped --ksf-* variables (light; dark under `.dark` on <html> or
// the system preference), so the host's shadcn tokens don't restyle it.

import * as PopoverPrimitive from "@radix-ui/react-popover";
import {
  Check,
  ChevronDown,
  CircleCheck,
  CircleX,
  Clock,
  File,
  ListFilter,
  type LucideIcon,
  Signature,
  TimerOff,
} from "lucide-react";
import * as React from "react";

export type StatusTone = "neutral" | "blue" | "green" | "red" | "yellow" | "orange";

export interface StatusOption {
  id: string;
  label: string;
  icon: LucideIcon;
  tone: StatusTone;
  count?: number;
}

export const defaultStatusOptions: StatusOption[] = [
  { id: "inbox", label: "Inbox", icon: Signature, tone: "neutral", count: 0 },
  { id: "pending", label: "Pending", icon: Clock, tone: "blue", count: 3 },
  { id: "completed", label: "Completed", icon: CircleCheck, tone: "green", count: 2 },
  { id: "canceled", label: "Canceled", icon: CircleX, tone: "red", count: 0 },
  { id: "draft", label: "Draft", icon: File, tone: "yellow", count: 2 },
  { id: "rejected", label: "Rejected", icon: CircleX, tone: "red", count: 1 },
  { id: "expired", label: "Expired", icon: TimerOff, tone: "orange", count: 0 },
];

export interface DocumensoStatusFilterProps {
  options?: StatusOption[];
  /** Ticked ids (controlled). */
  value?: string[];
  defaultValue?: string[];
  onChange?: (value: string[]) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Button text and the list's accessible name. */
  label?: string;
  /** Load Inter from Google Fonts (default true). */
  loadFonts?: boolean;
  className?: string;
}

/* -------------------------------------------------------------------------- */
/* Scoped styles                                                              */
/* -------------------------------------------------------------------------- */

const VARS_LIGHT = `
  --ksf-border: #e2e8f0;
  --ksf-trigger-fg: #64748b;
  --ksf-trigger-hover: #f1f5f9;
  --ksf-bg: #ffffff;
  --ksf-text: #0f172a;
  --ksf-hl: #f1f5f9;
  --ksf-hl-fg: #0f172a;
  --ksf-muted: #64748b;
  --ksf-ring: #3f7a14;
  --ksf-neutral: #64748b;
  --ksf-blue: #2563eb;
  --ksf-green: #22c55e;
  --ksf-red: #ef4444;
  --ksf-yellow: #eab308;
  --ksf-orange: #f97316;`;

const VARS_DARK = `
  --ksf-border: #474747;
  --ksf-trigger-fg: #d9d9d9;
  --ksf-trigger-hover: #3c3c3c;
  --ksf-bg: #262626;
  --ksf-text: #f7f7f7;
  --ksf-hl: #474747;
  --ksf-hl-fg: #a2e771;
  --ksf-muted: #d9d9d9;
  --ksf-ring: #a2e771;
  --ksf-neutral: #d9d9d9;
  --ksf-blue: #93c5fd;
  --ksf-green: #86efac;
  --ksf-red: #fca5a5;
  --ksf-yellow: #fef08a;
  --ksf-orange: #fdba74;`;

const CSS = `
.ksf {${VARS_LIGHT}
  --ksf-font: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
}
.dark .ksf {${VARS_DARK}
}
@media (prefers-color-scheme: dark) {
  :root:not(.light):not(.dark) .ksf {${VARS_DARK}
  }
}
.ksf, .ksf * { box-sizing: border-box; }
.ksf-trigger {
  display: inline-flex; align-items: center; gap: 8px; height: 40px; padding: 8px 16px;
  border: 1px dashed var(--ksf-border); border-radius: 6px; background: transparent;
  color: var(--ksf-trigger-fg); font-family: var(--ksf-font); font-size: 14px; line-height: 20px;
  font-weight: 500; white-space: nowrap; cursor: pointer; -webkit-font-smoothing: antialiased;
  transition: background-color 150ms;
}
.ksf-trigger:hover { background: var(--ksf-trigger-hover); }
.ksf-trigger:focus-visible { outline: 2px solid var(--ksf-ring); outline-offset: 2px; }
.ksf-trigger svg { width: 16px; height: 16px; flex: none; }
.ksf-chev { opacity: 0.5; }
.ksf-content {
  z-index: 50; width: 208px; padding: 4px; outline: none;
  background: var(--ksf-bg); color: var(--ksf-text);
  border: 1px solid var(--ksf-border); border-radius: 6px;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.1);
  font-family: var(--ksf-font); font-size: 14px; line-height: 20px;
  -webkit-font-smoothing: antialiased;
  transform-origin: var(--radix-popover-content-transform-origin);
}
.ksf-content[data-state="open"] { animation: ksf-in 150ms ease-out; }
.ksf-content[data-state="closed"] { animation: ksf-out 150ms ease-in; }
@keyframes ksf-in { from { opacity: 0; transform: scale(0.95); } }
@keyframes ksf-out { to { opacity: 0; transform: scale(0.95); } }
@media (prefers-reduced-motion: reduce) {
  .ksf-content[data-state] { animation: none; }
}
.ksf-list { display: block; margin: 0; padding: 0; list-style: none; outline: none; border-radius: 4px; }
.ksf-list[data-kbd]:focus-visible, .ksf-list[data-kbd]:focus {
  box-shadow: 0 0 0 2px var(--ksf-ring);
}
.ksf-row {
  display: flex; align-items: center; gap: 8px; height: 32px; padding: 6px 8px;
  border-radius: 4px; cursor: default; user-select: none; color: var(--ksf-text);
}
.ksf-row[data-highlighted] { background: var(--ksf-hl); color: var(--ksf-hl-fg); }
.ksf-list:not([data-kbd]) .ksf-row:hover { background: var(--ksf-hl); color: var(--ksf-hl-fg); }
.ksf-list:not([data-kbd]):hover .ksf-row[data-highlighted]:not(:hover) {
  background: transparent; color: var(--ksf-text);
}
.ksf-tick { width: 16px; height: 16px; flex: none; visibility: hidden; }
.ksf-row[aria-selected="true"] .ksf-tick { visibility: visible; }
.ksf-icon { width: 16px; height: 16px; flex: none; }
.ksf-name { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ksf-count { flex: none; padding-left: 16px; font-size: 12px; line-height: 16px; color: var(--ksf-muted); font-variant-numeric: tabular-nums; }
.ksf-tone-neutral { color: var(--ksf-neutral); }
.ksf-tone-blue { color: var(--ksf-blue); }
.ksf-tone-green { color: var(--ksf-green); }
.ksf-tone-red { color: var(--ksf-red); }
.ksf-tone-yellow { color: var(--ksf-yellow); }
.ksf-tone-orange { color: var(--ksf-orange); }
`;

const FONTS_HREF = "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap";

function useKitStyles(loadFonts: boolean) {
  React.useInsertionEffect(() => {
    if (!document.getElementById("ksf-styles")) {
      const style = document.createElement("style");
      style.id = "ksf-styles";
      style.textContent = CSS;
      document.head.appendChild(style);
    }
    if (loadFonts && !document.getElementById("ksf-fonts")) {
      const link = document.createElement("link");
      link.id = "ksf-fonts";
      link.rel = "stylesheet";
      link.href = FONTS_HREF;
      document.head.appendChild(link);
    }
  }, [loadFonts]);
}

function useControllable<T>(value: T | undefined, initial: T, onChange?: (v: T) => void) {
  const [inner, setInner] = React.useState(initial);
  const current = value === undefined ? inner : value;
  const set = React.useCallback(
    (v: T) => {
      if (value === undefined) setInner(v);
      onChange?.(v);
    },
    [value, onChange],
  );
  return [current, set] as const;
}

/* -------------------------------------------------------------------------- */
/* Component                                                                  */
/* -------------------------------------------------------------------------- */

export function DocumensoStatusFilter({
  options = defaultStatusOptions,
  value,
  defaultValue = [],
  onChange,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  label = "Status",
  loadFonts = true,
  className,
}: DocumensoStatusFilterProps) {
  useKitStyles(loadFonts);
  const [picked, setPicked] = useControllable(value, defaultValue, onChange);
  const [open, setOpen] = useControllable(openProp, defaultOpen, onOpenChange);
  const [highlight, setHighlight] = React.useState(0);
  // Keyboard modality: the list shows a focus ring only for keyboard users.
  const [kbd, setKbd] = React.useState(false);
  const listRef = React.useRef<HTMLDivElement>(null);
  const baseId = React.useId();
  const rowId = (i: number) => `${baseId}-row-${i}`;

  const onOpen = (next: boolean) => {
    if (next) setHighlight(0);
    else setKbd(false);
    setOpen(next);
  };

  const toggle = (i: number) => {
    const opt = options[i];
    if (!opt) return;
    const next = picked.includes(opt.id)
      ? picked.filter((id) => id !== opt.id)
      : [...picked, opt.id];
    setPicked(next);
    document.dispatchEvent(
      new CustomEvent("kesai:run", { bubbles: true, detail: { value: opt.id } }),
    );
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const last = options.length - 1;
    const move = (i: number) => {
      e.preventDefault();
      setKbd(true);
      setHighlight(i);
    };
    switch (e.key) {
      case "ArrowDown":
        return move(Math.min(last, highlight + 1));
      case "ArrowUp":
        return move(Math.max(0, highlight - 1));
      case "Home":
      case "PageUp":
        return move(0);
      case "End":
      case "PageDown":
        return move(last);
      case "Enter":
      case " ":
        e.preventDefault();
        setKbd(true);
        toggle(highlight);
        return;
      case "Tab":
        // The list is the popup's one stop: keep focus on it (Escape leaves).
        e.preventDefault();
        setKbd(true);
        return;
    }
  };

  const count = picked.length;

  return (
    <PopoverPrimitive.Root open={open} onOpenChange={onOpen}>
      <PopoverPrimitive.Trigger
        className={`ksf ksf-trigger${className ? ` ${className}` : ""}`}
        data-kesai-trigger=""
        onKeyDown={(e) => {
          // Opening from the keyboard shows no ring yet: the highlighted row marks the spot, and
          // the ring follows the first key pressed in the list.
          if (e.key === "ArrowDown" && !open) {
            e.preventDefault();
            onOpen(true);
          }
        }}
        onPointerDown={() => setKbd(false)}
      >
        <ListFilter aria-hidden="true" />
        <span>{count > 0 ? `${label} · ${count}` : label}</span>
        <ChevronDown aria-hidden="true" className="ksf-chev" />
      </PopoverPrimitive.Trigger>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          className="ksf ksf-content"
          data-kesai-part="status-filter"
          aria-label={label}
          align="start"
          sideOffset={4}
          collisionPadding={0}
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            listRef.current?.focus({ preventScroll: true });
          }}
        >
          <div
            ref={listRef}
            className="ksf-list"
            role="listbox"
            data-kesai-input=""
            aria-label={label}
            aria-multiselectable="true"
            aria-activedescendant={rowId(highlight)}
            tabIndex={0}
            data-kbd={kbd ? "" : undefined}
            onKeyDown={onKeyDown}
            onPointerMove={() => kbd && setKbd(false)}
          >
            {options.map((opt, i) => {
              const Icon = opt.icon;
              const selected = picked.includes(opt.id);
              return (
                // biome-ignore lint/a11y/useKeyWithClickEvents: the listbox handles keys (aria-activedescendant)
                <div
                  key={opt.id}
                  id={rowId(i)}
                  role="option"
                  tabIndex={-1}
                  onMouseDown={(e) => e.preventDefault()}
                  aria-selected={selected}
                  aria-label={opt.count === undefined ? undefined : `${opt.label}, ${opt.count}`}
                  className="ksf-row"
                  data-kesai-item=""
                  data-kesai-target={opt.id === "completed" ? "hover" : undefined}
                  data-highlighted={highlight === i ? "" : undefined}
                  onPointerMove={() => highlight !== i && setHighlight(i)}
                  onClick={() => {
                    setHighlight(i);
                    toggle(i);
                    listRef.current?.focus({ preventScroll: true });
                  }}
                >
                  <Check aria-hidden="true" className="ksf-tick" />
                  <Icon aria-hidden="true" className={`ksf-icon ksf-tone-${opt.tone}`} />
                  <span className="ksf-name">{opt.label}</span>
                  {opt.count !== undefined && (
                    <span className="ksf-count" aria-hidden="true">
                      {opt.count}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}

export default DocumensoStatusFilter;
