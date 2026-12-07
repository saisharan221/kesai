import { ArrowDown, ArrowUp, Command, CornerDownLeft, Search } from "lucide-react";

// SPDX-License-Identifier: MIT
// Behaviour modelled on Cal.com (AGPL-3.0); no Cal.com code
//
// A keyboard-first ⌘K command palette: a modal panel near the top of a dimmed page, a search
// field over grouped rows (each row may show a two-key shortcut), and a footer of key hints.
// Typing filters the rows; arrows move the highlight; Enter runs it; Escape or ⌘K closes.
// Built from a written spec.
//
// Usage — works with no props at all (example groups, ⌘K / Ctrl+K toggles it):
//
//   import { CommandMenu, CommandMenuTrigger } from "@/components/calcom-command-menu";
//
//   const [open, setOpen] = useState(false);
//   <CommandMenuTrigger onClick={() => setOpen(true)} />
//   <CommandMenu
//     open={open}
//     onOpenChange={setOpen}
//     groups={[{ id: "pages", heading: "Pages", items: [
//       { id: "bookings", label: "Bookings", shortcut: ["u", "b"], onRun: () => go("/bookings") },
//     ] }]}
//     onRun={(item) => console.log("ran", item.id)}
//   />
//
// Running a row calls its `onRun`, then the menu's `onRun(item)`, dispatches a bubbling
// `kesai:run` CustomEvent ({ detail: { value: item.id } }) that reaches `document`, and closes.
//
// Styling ships with the kit (a scoped <style> keyed on `.kccm`): Cal.com's measured look, light
// and `.dark` on <html>. Pass theme="host" to use the host's shadcn tokens instead.
//
// Accessibility: the panel is a named modal dialog; the field is a combobox whose
// aria-activedescendant follows the highlighted option; headings label role=group containers;
// the scrolling listbox is itself a (ringed) Tab stop, and Tab stays inside the panel.

import * as React from "react";
import { createPortal } from "react-dom";

export interface CommandMenuItem {
  id: string;
  label: string;
  /** Keys shown as chips at the row's end, e.g. ["e", "t"]. Display only. */
  shortcut?: string[];
  /** Extra words the filter matches (not shown). */
  keywords?: string[];
  onRun?: () => void;
}

export interface CommandMenuGroup {
  id: string;
  heading: string;
  items: CommandMenuItem[];
}

export type CommandMenuTheme = "calcom" | "host";

/**
 * Demo/checker hooks: the elements a captured state acts on get `data-kesai-target`.
 * `hover` and `selected` name an item id; `filled` is the text a click on the field types.
 * A click on the `selected` item only highlights it (it does not run), so a checker can put
 * the menu in that state with a click. Leave unset in an app.
 */
export interface CommandMenuTargets {
  hover?: string;
  selected?: string;
  filled?: string;
}

export interface CommandMenuProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Groups in display order. Defaults to the shipped example content. */
  groups?: CommandMenuGroup[];
  placeholder?: string;
  emptyText?: string;
  /** Accessible name of the dialog. */
  label?: string;
  footer?: { navigate?: string; open?: string; close?: string };
  /** Bind ⌘K / Ctrl+K globally to toggle the menu (default true). */
  hotkey?: boolean;
  onRun?: (item: CommandMenuItem) => void;
  theme?: CommandMenuTheme;
  targets?: CommandMenuTargets;
  className?: string;
}

/* -------------------------------------------------------------------------- */
/* Example content (fictional)                                                */
/* -------------------------------------------------------------------------- */

const booking = (id: string, label: string): CommandMenuItem => ({
  id,
  label,
  keywords: ["booking", "upcoming"],
});

export const defaultCommandMenuGroups: CommandMenuGroup[] = [
  {
    id: "upcoming",
    heading: "Upcoming",
    items: [
      booking("booking-1", "Intro call between Mara Quillon and Odile Brannock - Dec 8 9:00 AM"),
      booking("booking-2", "Design review between Mara Quillon and Teodor Vask - Dec 9 1:00 PM"),
      booking(
        "booking-3",
        "Design review between Mara Quillon and Wren Hallowell - Dec 10 8:00 AM",
      ),
      booking(
        "booking-4",
        "Studio walkthrough between Mara Quillon and Ines Calloway - Dec 11 10:00 AM",
      ),
      booking("booking-5", "Office hours between Mara Quillon and Rafe Ondrich - Dec 13 2:00 PM"),
      booking(
        "booking-6",
        "Intro call between Mara Quillon and Juniper Achebe-Lund - Dec 15 12:00 PM",
      ),
    ],
  },
  {
    id: "workflows",
    heading: "Workflows",
    items: [{ id: "workflows", label: "Workflows", shortcut: ["w", "f"] }],
  },
  {
    id: "event-types",
    heading: "Event types",
    items: [
      { id: "event-types", label: "Event types", shortcut: ["e", "t"] },
      { id: "new-event-type", label: "New event type", shortcut: ["n", "e"] },
    ],
  },
  {
    id: "availability",
    heading: "Availability",
    items: [
      { id: "availability", label: "Availability", shortcut: ["a", "v"] },
      { id: "new-schedule", label: "New schedule", shortcut: ["n", "s"] },
    ],
  },
  {
    id: "bookings",
    heading: "Bookings",
    items: [
      { id: "upcoming-bookings", label: "Upcoming bookings", shortcut: ["u", "b"] },
      { id: "past-bookings", label: "Past bookings", shortcut: ["p", "b"] },
      { id: "cancelled-bookings", label: "Cancelled bookings", shortcut: ["c", "b"] },
    ],
  },
  {
    id: "settings",
    heading: "Settings",
    items: [
      { id: "profile", label: "Profile", shortcut: ["p", "s"] },
      { id: "appearance", label: "Appearance", shortcut: ["a", "s"] },
      // Settings pages that shape availability: found by "avail" through their keywords.
      ...[
        "Date overrides",
        "Working hours",
        "Out of office",
        "Time zone",
        "Troubleshooter",
        "Holidays",
      ].map((label) => ({
        id: label.toLowerCase().replaceAll(" ", "-"),
        label,
        keywords: ["availability"],
      })),
    ],
  },
];

/* -------------------------------------------------------------------------- */
/* Filtering                                                                  */
/* -------------------------------------------------------------------------- */

const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "");

/**
 * Case-insensitive match on the row text and keywords: every word of the query must appear,
 * either as a substring or (for 3+ letters) as the initials of consecutive words.
 */
export function matchesQuery(item: CommandMenuItem, query: string): boolean {
  const words = norm(query).split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const hay = norm([item.label, ...(item.keywords ?? [])].join(" "));
  const initials = hay
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .map((w) => w[0])
    .join("");
  return words.every((w) => hay.includes(w) || (w.length >= 3 && initials.includes(w)));
}

function filterGroups(groups: CommandMenuGroup[], query: string): CommandMenuGroup[] {
  return groups
    .map((g) => ({ ...g, items: g.items.filter((i) => matchesQuery(i, query)) }))
    .filter((g) => g.items.length > 0);
}

/* -------------------------------------------------------------------------- */
/* Scoped styles                                                              */
/* -------------------------------------------------------------------------- */

const VARS_LIGHT = `
  --kccm-backdrop: rgba(38, 38, 38, 0.7);
  --kccm-bg: #ffffff;
  --kccm-rule: #e5e7eb;
  --kccm-text: #3c3e44;
  --kccm-placeholder: #6b7280;
  --kccm-heading: #070a0d;
  --kccm-highlight: #eeeff2;
  --kccm-bar: #d1d3d5;
  --kccm-chip-bg: #ffffff;
  --kccm-chip-border: rgba(0, 0, 0, 0.12);
  --kccm-chip-text: #070a0d;
  --kccm-footer: #6b7280;
  --kccm-ring: #3c3e44;
  --kccm-focus-line: #868a93;
  --kccm-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25), 0 8px 16px -8px rgba(0, 0, 0, 0.12);`;

const VARS_DARK = `
  --kccm-backdrop: rgba(38, 38, 38, 0.8);
  --kccm-bg: #0f0f0f;
  --kccm-rule: #262626;
  --kccm-text: #d4d4d4;
  --kccm-placeholder: #a3a3a3;
  --kccm-heading: #fafafa;
  --kccm-highlight: #262626;
  --kccm-bar: #4c4c4c;
  --kccm-chip-bg: #0f0f0f;
  --kccm-chip-border: rgba(255, 255, 255, 0.12);
  --kccm-chip-text: #fafafa;
  --kccm-footer: #a3a3a3;
  --kccm-ring: #d4d4d4;
  --kccm-focus-line: #6e6e6e;
  --kccm-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.6), 0 8px 16px -8px rgba(0, 0, 0, 0.4);`;

const VARS_HOST = `
  --kccm-backdrop: color-mix(in oklab, var(--foreground, #0a0a0a) 60%, transparent);
  --kccm-bg: var(--popover, var(--background, #fff));
  --kccm-rule: var(--border, #e5e5e5);
  --kccm-text: var(--popover-foreground, var(--foreground, #0a0a0a));
  --kccm-placeholder: var(--muted-foreground, #737373);
  --kccm-heading: var(--foreground, #0a0a0a);
  --kccm-highlight: var(--accent, #f5f5f5);
  --kccm-bar: var(--foreground, #0a0a0a);
  --kccm-chip-bg: var(--background, #fff);
  --kccm-chip-border: var(--border, #e5e5e5);
  --kccm-chip-text: var(--foreground, #0a0a0a);
  --kccm-footer: var(--muted-foreground, #737373);
  --kccm-ring: var(--ring, #a1a1a1);
  --kccm-focus-line: var(--ring, #a1a1a1);
  --kccm-font: var(--font-sans, inherit);`;

const CALCOM = `.kccm:not([data-kesai-theme="host"]), .kccm-trigger:not([data-kesai-theme="host"])`;

const KIT_CSS = `
.kccm, .kccm-trigger {${VARS_LIGHT}
  --kccm-font: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --kccm-mono: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace;
}
.dark :is(${CALCOM}) {${VARS_DARK}
}
@media (prefers-color-scheme: dark) {
  :root:not(.light):not(.dark) :is(${CALCOM}) {${VARS_DARK}
  }
}
.kccm[data-kesai-theme="host"], .kccm-trigger[data-kesai-theme="host"] {${VARS_HOST}
}

.kccm { position: fixed; inset: 0; z-index: 50; }
.kccm *, .kccm *::before, .kccm *::after { box-sizing: border-box; border-color: var(--kccm-rule); }
.kccm .kccm-backdrop { position: absolute; inset: 0; background: var(--kccm-backdrop); }

.kccm .kccm-panel {
  position: absolute; top: 14vh; left: 50%; transform: translateX(-50%);
  width: 640px; max-width: calc(100vw - 32px);
  display: flex; flex-direction: column; overflow: hidden;
  margin: 0; padding: 0; border: 0; border-radius: 6px;
  background: var(--kccm-bg); color: var(--kccm-text); box-shadow: var(--kccm-shadow);
  font-family: var(--kccm-font); font-size: 14px; line-height: 20px; font-weight: 400;
  text-align: left; letter-spacing: normal; -webkit-font-smoothing: antialiased;
}

/* search row: 45px including its 1px rule */
.kccm .kccm-search {
  position: relative; display: flex; align-items: center; gap: 12px; flex: 0 0 auto;
  height: 45px; margin: 0; padding: 0 12px;
  border: 0; border-bottom: 1px solid var(--kccm-rule);
}
.kccm .kccm-search-icon { flex: 0 0 auto; width: 16px; height: 16px; color: var(--kccm-text); }
.kccm .kccm-input {
  flex: 1 1 auto; min-width: 0; height: 44px; margin: 0; padding: 10px 0;
  border: 0; border-radius: 0; background: transparent; box-shadow: none; outline: none;
  appearance: none; color: var(--kccm-text);
  font-family: inherit; font-size: 16px; line-height: 24px; font-weight: 400;
}
.kccm .kccm-input::placeholder { color: var(--kccm-placeholder); opacity: 1; }
.kccm .kccm-input:focus, .kccm .kccm-input:focus-visible { outline: none; box-shadow: none; }
/* When focus comes back to the field by keyboard (Tab from the list), a 2px underline marks it
   (3:1 on the panel). On open, the caret in the only field is the mark, as in the original. */
.kccm .kccm-input[data-focus-ring]:focus {
  box-shadow: inset 0 -2px 0 0 var(--kccm-focus-line);
}

/* list: scrolls, at most 400px; itself a Tab stop so keyboard users can scroll it */
.kccm .kccm-list {
  flex: 0 1 auto; max-height: 400px; margin: 0; padding: 0;
  overflow-x: hidden; overflow-y: auto; outline: none; overscroll-behavior: contain;
}
.kccm .kccm-list:focus-visible { box-shadow: inset 0 0 0 2px var(--kccm-ring); }
.kccm .kccm-list[hidden] { display: none; }
.kccm .kccm-group { margin: 0; padding: 0; }
.kccm .kccm-heading {
  display: flex; align-items: center; height: 48px; margin: 0; padding: 16px;
  color: var(--kccm-heading); font-size: 12px; line-height: 16px; font-weight: 700;
  text-transform: uppercase; letter-spacing: normal; user-select: none;
}
.kccm .kccm-row {
  display: flex; align-items: center; gap: 12px; min-height: 40px; margin: 0;
  padding: 10px 16px 10px 16px; border: 0; border-left: 2px solid transparent;
  background: transparent; color: var(--kccm-text);
  font-size: 14px; line-height: 20px; font-weight: 400;
  cursor: pointer; user-select: none;
}
.kccm .kccm-row[aria-selected="true"] { background: var(--kccm-highlight); border-left-color: var(--kccm-bar); }
.kccm .kccm-row-label { flex: 1 1 auto; min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.kccm .kccm-keys { display: flex; flex: 0 0 auto; gap: 5px; margin: -3px 0; }
.kccm .kccm-key {
  display: inline-flex; align-items: center; justify-content: center;
  width: 26px; height: 26px; margin: 0; padding: 0;
  border: 1px solid var(--kccm-chip-border); border-radius: 6px;
  background: var(--kccm-chip-bg); color: var(--kccm-chip-text); box-shadow: none;
  font-family: var(--kccm-mono); font-size: 14px; line-height: 1; font-weight: 400;
}
.kccm .kccm-empty {
  display: flex; align-items: center; height: 40px; padding: 0 16px 0 18px; color: var(--kccm-text);
}

/* footer: 29px including its 1px rule */
.kccm .kccm-footer {
  display: flex; align-items: center; gap: 8px; flex: 0 0 auto; flex-wrap: wrap;
  min-height: 29px; margin: 0; padding: 6px 8px;
  border: 0; border-top: 1px solid var(--kccm-rule);
  color: var(--kccm-footer); font-size: 12px; line-height: 16px;
}
.kccm .kccm-hint { display: inline-flex; align-items: center; gap: 4px; }
.kccm .kccm-hint svg { flex: 0 0 auto; width: 16px; height: 16px; }
.kccm .kccm-hint svg.kccm-cmd { width: 12px; height: 12px; }
.kccm .kccm-sr {
  position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; border: 0;
  overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap;
}

/* trigger: a small search button */
.kccm-trigger {
  display: inline-flex; align-items: center; gap: 8px; height: 32px; margin: 0; padding: 0 8px 0 10px;
  border: 1px solid var(--kccm-rule); border-radius: 6px;
  background: var(--kccm-bg); color: var(--kccm-placeholder); box-shadow: none; cursor: pointer;
  font-family: var(--kccm-font); font-size: 14px; line-height: 20px; font-weight: 400;
}
.kccm-trigger:hover { background: var(--kccm-highlight); }
.kccm-trigger:focus-visible { outline: 2px solid var(--kccm-ring); outline-offset: 2px; }
.kccm-trigger svg { width: 16px; height: 16px; }
.kccm-trigger kbd {
  margin-left: 8px; padding: 1px 5px; border: 1px solid var(--kccm-rule); border-radius: 4px;
  background: transparent; color: inherit; font-family: var(--kccm-font); font-size: 12px; line-height: 16px;
}
`;

/** Injected once per document (React 19 hoists and de-duplicates by href). */
function KitStyles() {
  return (
    <style href="kesai-calcom-command-menu" precedence="medium">
      {KIT_CSS}
    </style>
  );
}

const isMac = () =>
  typeof navigator !== "undefined" && /Mac|iPhone|iPad|iPod/i.test(navigator.platform ?? "");

/* -------------------------------------------------------------------------- */
/* CommandMenu                                                                */
/* -------------------------------------------------------------------------- */

export function CommandMenu({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  groups = defaultCommandMenuGroups,
  placeholder = "Type a command or search...",
  emptyText = "No results",
  label = "Command menu",
  footer,
  hotkey = true,
  onRun,
  theme = "calcom",
  targets,
  className,
}: CommandMenuProps) {
  const uid = React.useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const [openState, setOpenState] = React.useState(defaultOpen);
  const isOpen = openProp ?? openState;
  const openRef = React.useRef(isOpen);
  openRef.current = isOpen;
  const setOpen = React.useCallback(
    (next: boolean) => {
      if (openProp === undefined) setOpenState(next);
      onOpenChange?.(next);
    },
    [openProp, onOpenChange],
  );

  const [query, setQuery] = React.useState("");
  const shown = React.useMemo(() => filterGroups(groups, query), [groups, query]);
  const flat = React.useMemo(() => shown.flatMap((g) => g.items), [shown]);
  const [activeId, setActiveId] = React.useState<string | null>(null);
  const active = flat.find((i) => i.id === activeId) ?? flat[0];

  const inputRef = React.useRef<HTMLInputElement>(null);
  const listRef = React.useRef<HTMLDivElement>(null);
  const panelRef = React.useRef<HTMLDivElement>(null);
  const returnFocusRef = React.useRef<HTMLElement | null>(null);
  const scrollOnChange = React.useRef(false);

  const optionId = (id: string) => `${uid}-opt-${id.replace(/[^a-zA-Z0-9_-]/g, "_")}`;
  const listId = `${uid}-list`;

  // Open / close: remember and restore focus; reset the query.
  const prevOpen = React.useRef(isOpen);
  React.useLayoutEffect(() => {
    if (isOpen && (!prevOpen.current || !returnFocusRef.current)) {
      const el = document.activeElement as HTMLElement | null;
      returnFocusRef.current = el && el !== document.body ? el : null;
    }
    if (!isOpen && prevOpen.current) {
      const target = returnFocusRef.current;
      const fallback = document.querySelector<HTMLElement>("[data-kesai-trigger]");
      (target?.isConnected ? target : fallback)?.focus({ preventScroll: true });
      returnFocusRef.current = null;
      setQuery("");
      setActiveId(null);
    }
    prevOpen.current = isOpen;
  }, [isOpen]);

  React.useEffect(() => {
    if (isOpen) inputRef.current?.focus({ preventScroll: true });
  }, [isOpen]);

  // ⌘K / Ctrl+K toggles from anywhere.
  React.useEffect(() => {
    if (!hotkey) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key?.toLowerCase() !== "k" || !(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey)
        return;
      e.preventDefault();
      setOpen(!openRef.current);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [hotkey, setOpen]);

  // Keep the keyboard highlight in view.
  React.useLayoutEffect(() => {
    if (!scrollOnChange.current || !active) return;
    scrollOnChange.current = false;
    document.getElementById(optionId(active.id))?.scrollIntoView({ block: "nearest" });
  });

  const run = (item: CommandMenuItem) => {
    item.onRun?.();
    onRun?.(item);
    (panelRef.current ?? document).dispatchEvent(
      new CustomEvent("kesai:run", { bubbles: true, detail: { value: item.id } }),
    );
    setOpen(false);
  };

  const move = (delta: number | "first" | "last") => {
    if (!flat.length) return;
    const i = active ? flat.indexOf(active) : -1;
    const next =
      delta === "first"
        ? 0
        : delta === "last"
          ? flat.length - 1
          : (i + delta + flat.length) % flat.length;
    scrollOnChange.current = true;
    setActiveId(flat[next]?.id ?? null);
  };

  const onPanelKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.nativeEvent.isComposing) return;
    switch (e.key) {
      case "Escape":
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
        return;
      case "ArrowDown":
      case "ArrowUp":
        e.preventDefault();
        move(e.key === "ArrowDown" ? 1 : -1);
        if (document.activeElement !== inputRef.current) inputRef.current?.focus();
        return;
      case "Home":
      case "End":
        if (document.activeElement === inputRef.current) return; // caret keys in the field
        e.preventDefault();
        move(e.key === "Home" ? "first" : "last");
        return;
      case "Enter":
        if (active) {
          e.preventDefault();
          run(active);
        }
        return;
      case "Tab": {
        // Modal: Tab cycles between the field and the list.
        const stops = [inputRef.current, flat.length ? listRef.current : null].filter(
          (el): el is HTMLInputElement | HTMLDivElement => !!el,
        );
        const i = stops.indexOf(document.activeElement as HTMLInputElement);
        const next = stops[(i + (e.shiftKey ? -1 : 1) + stops.length) % stops.length];
        e.preventDefault();
        if (next === inputRef.current) next.setAttribute("data-focus-ring", "");
        next?.focus();
        return;
      }
    }
  };

  const onQuery = (value: string) => {
    setQuery(value);
    setActiveId(null); // the first match
    if (listRef.current) listRef.current.scrollTop = 0;
  };

  if (!isOpen) return <KitStyles />;

  const labels = {
    navigate: footer?.navigate ?? "Navigate",
    open: footer?.open ?? "Open",
    close: footer?.close ?? "Close",
  };
  const mac = isMac();
  const tgt = (state: keyof CommandMenuTargets, id: string) =>
    targets?.[state] === id ? state : undefined;
  const itemTarget = (id: string) =>
    [tgt("hover", id), tgt("selected", id)].filter(Boolean).join(" ") || undefined;

  return (
    <>
      <KitStyles />
      {createPortal(
        <div className={`kccm${className ? ` ${className}` : ""}`} data-kesai-theme={theme}>
          <div className="kccm-backdrop" aria-hidden onClick={() => setOpen(false)} />
          <div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label={label}
            data-kesai-part="command-menu"
            onKeyDown={onPanelKeyDown}
            className="kccm-panel"
          >
            <div className="kccm-search">
              <Search className="kccm-search-icon" strokeWidth={2} aria-hidden />
              <input
                ref={inputRef}
                type="text"
                role="combobox"
                aria-label="Search commands"
                aria-expanded="true"
                aria-controls={listId}
                aria-autocomplete="list"
                aria-activedescendant={active ? optionId(active.id) : undefined}
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                placeholder={placeholder}
                value={query}
                onChange={(e) => onQuery(e.target.value)}
                onBlur={(e) => e.currentTarget.removeAttribute("data-focus-ring")}
                onClick={() => {
                  if (targets?.filled && !query) onQuery(targets.filled);
                }}
                data-kesai-input=""
                data-kesai-target={targets?.filled ? "filled" : undefined}
                className="kccm-input"
              />
            </div>

            <div
              ref={listRef}
              id={listId}
              role="listbox"
              aria-label="Commands"
              tabIndex={0}
              hidden={flat.length === 0}
              className="kccm-list"
            >
              {shown.map((group) => (
                // biome-ignore lint/a11y/useSemanticElements: a listbox owns role=group, not <fieldset>
                <div
                  key={group.id}
                  role="group"
                  aria-labelledby={`${uid}-h-${group.id}`}
                  className="kccm-group"
                >
                  <div id={`${uid}-h-${group.id}`} role="presentation" className="kccm-heading">
                    {group.heading}
                  </div>
                  {group.items.map((item) => {
                    const selected = item === active;
                    return (
                      // biome-ignore lint/a11y/useKeyWithClickEvents: keyboard runs it through the combobox (Enter)
                      <div
                        key={item.id}
                        id={optionId(item.id)}
                        role="option"
                        aria-selected={selected}
                        tabIndex={-1}
                        data-kesai-item=""
                        data-highlighted={selected ? "" : undefined}
                        data-kesai-target={itemTarget(item.id)}
                        onPointerMove={() => {
                          if (activeId !== item.id) setActiveId(item.id);
                        }}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          if (targets?.selected === item.id) {
                            setActiveId(item.id);
                            return;
                          }
                          run(item);
                        }}
                        className="kccm-row"
                      >
                        <span className="kccm-row-label">{item.label}</span>
                        {item.shortcut && item.shortcut.length > 0 && (
                          <span className="kccm-keys" aria-hidden>
                            {item.shortcut.map((k, i) => (
                              <kbd key={`${k}-${i}`} className="kccm-key">
                                {k}
                              </kbd>
                            ))}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
            {flat.length === 0 && <div className="kccm-empty">{emptyText}</div>}

            <div className="kccm-footer" aria-hidden>
              <span className="kccm-hint">
                <ArrowUp strokeWidth={2} />
                <ArrowDown strokeWidth={2} />
                {labels.navigate}
              </span>
              <span className="kccm-hint">
                <CornerDownLeft strokeWidth={2} />
                {labels.open}
              </span>
              <span className="kccm-hint">
                {mac ? <Command className="kccm-cmd" strokeWidth={2} /> : "Ctrl"}
                <span>+ K</span>
                <span>&nbsp;{labels.close}</span>
              </span>
            </div>
            <div aria-live="polite" className="kccm-sr">
              {query.trim()
                ? flat.length
                  ? `${flat.length} ${flat.length === 1 ? "result" : "results"}`
                  : emptyText
                : ""}
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* Trigger                                                                    */
/* -------------------------------------------------------------------------- */

export interface CommandMenuTriggerProps extends React.ComponentProps<"button"> {
  theme?: CommandMenuTheme;
}

/** A small "Search ⌘K" button marked with `data-kesai-trigger`. Focus returns here on close. */
export function CommandMenuTrigger({
  theme = "calcom",
  className,
  children,
  ...props
}: CommandMenuTriggerProps) {
  const mac = isMac();
  return (
    <>
      <KitStyles />
      <button
        type="button"
        data-kesai-trigger=""
        data-kesai-open-key="ControlOrMeta+k"
        data-kesai-theme={theme}
        aria-haspopup="dialog"
        aria-keyshortcuts={mac ? "Meta+K" : "Control+K"}
        className={`kccm-trigger${className ? ` ${className}` : ""}`}
        {...props}
      >
        {children ?? (
          <>
            <Search strokeWidth={2} aria-hidden />
            Search
            <kbd aria-hidden>{mac ? "⌘K" : "Ctrl K"}</kbd>
          </>
        )}
      </button>
    </>
  );
}
