"use client";

// SPDX-License-Identifier: MIT
// Behaviour modelled on Documenso (AGPL-3.0); no Documenso code
//
// A search-and-jump dialog: a search field, scope chips (All, Settings, …), then grouped rows
// (pages to go to, and matching documents and templates once you type). Arrow keys move the
// highlight, Enter or a click runs the row and closes. Built from a written spec on Radix Dialog
// (the primitive under shadcn's dialog).
//
// Usage — works with no props (fictional demo content; ⌘K / Ctrl+K opens it):
//
//   import { DocumensoCommandMenu } from "@/components/documenso-command-menu";
//   <DocumensoCommandMenu onRun={(id) => router.push(routes[id])} />
//
// That renders the header's Search button and the dialog. Or drive the dialog yourself:
//
//   <CommandMenu open={open} onOpenChange={setOpen} groups={myGroups} onRun={run} />
//
// Running a row calls `onRun(id)`, dispatches a bubbling `kesai:run` CustomEvent on `document`
// with `detail: { value: id }`, and closes. Every close returns focus to the element that had it
// before opening.
//
// Styling ships with the kit as scoped --kdk-* variables (light; dark under `.dark` on <html> or
// the system preference), so the host's shadcn tokens don't restyle it.
// Deviation from the measured look, for WCAG 4.5:1: light muted text is #5e6c80 (not #64748b),
// so hints stay readable on the highlighted row and the current chip.

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { CornerDownLeft, Search } from "lucide-react";
import * as React from "react";
import {
  type CommandMenuGroup,
  type CommandMenuItem,
  defaultCommandGroups,
} from "./documenso-command-menu-data";

export type { CommandMenuGroup, CommandMenuItem };
export { defaultCommandGroups };

/* -------------------------------------------------------------------------- */
/* Scoped styles                                                              */
/* -------------------------------------------------------------------------- */

const VARS_LIGHT = `
  --kdk-bg: #ffffff;
  --kdk-border: #e2e8f0;
  --kdk-text: #0f172a;
  --kdk-muted: #5e6c80;
  --kdk-accent: #f1f5f9;
  --kdk-chip-on: #f1f5f9;
  --kdk-chip-on-fg: #0f172a;
  --kdk-cap: rgba(241, 245, 249, 0.5);
  --kdk-footer: #f8fafc;
  --kdk-mark: rgba(162, 231, 113, 0.4);
  --kdk-ring: #64748b;
  --kdk-backdrop: rgba(255, 255, 255, 0.8);
  --kdk-shadow: 0 10px 38px -10px rgba(15, 23, 42, 0.25), 0 10px 20px -15px rgba(15, 23, 42, 0.2);`;

const VARS_DARK = `
  --kdk-bg: #262626;
  --kdk-border: #474747;
  --kdk-text: #f7f7f7;
  --kdk-muted: #d9d9d9;
  --kdk-accent: #474747;
  --kdk-chip-on: #3c3c3c;
  --kdk-chip-on-fg: #f7f7f7;
  --kdk-cap: rgba(60, 60, 60, 0.5);
  --kdk-footer: #2b2b2b;
  --kdk-mark: rgba(162, 231, 113, 0.25);
  --kdk-ring: #a2e771;
  --kdk-backdrop: rgba(38, 38, 38, 0.8);
  --kdk-shadow: 0 10px 38px -10px rgba(0, 0, 0, 0.6), 0 10px 20px -15px rgba(0, 0, 0, 0.5);`;

const CSS = `
.kdk {${VARS_LIGHT}
  --kdk-font: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
}
.dark .kdk {${VARS_DARK}
}
@media (prefers-color-scheme: dark) {
  :root:not(.light):not(.dark) .kdk {${VARS_DARK}
  }
}
.kdk, .kdk * { box-sizing: border-box; }
.kdk-overlay {
  position: fixed; inset: 0; z-index: 50;
  background: var(--kdk-backdrop);
  backdrop-filter: blur(4px); -webkit-backdrop-filter: blur(4px);
  animation: kdk-fade 150ms ease-out;
}
.kdk-dialog {
  position: fixed; z-index: 51; left: 50%; top: 99px; translate: -50% 0;
  width: 620px; max-width: calc(100vw - 32px); max-height: min(560px, calc(100dvh - 115px));
  display: flex; flex-direction: column; overflow: hidden;
  background: var(--kdk-bg); color: var(--kdk-text);
  border: 1px solid var(--kdk-border); border-radius: 8px; box-shadow: var(--kdk-shadow);
  font-family: var(--kdk-font); font-size: 14px; line-height: 20px;
  -webkit-font-smoothing: antialiased;
  animation: kdk-in 150ms ease-out;
}
.kdk-dialog:focus { outline: none; }
@media (max-width: 639px) { .kdk-dialog { top: 93px; } .kdk-foot-keys { display: none !important; } }
@keyframes kdk-fade { from { opacity: 0; } }
@keyframes kdk-in { from { opacity: 0; scale: 0.96; } }
@media (prefers-reduced-motion: reduce) { .kdk-overlay, .kdk-dialog { animation: none; } }
.kdk-sr { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden;
  clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
.kdk-search {
  flex: none; height: 57px; display: flex; align-items: center; gap: 8px;
  padding: 0 52px 0 12px; border-bottom: 1px solid var(--kdk-border);
}
.kdk-search svg { flex: none; width: 16px; height: 16px; color: var(--kdk-muted); }
.kdk-input {
  flex: 1; min-width: 0; height: 100%; border: 0; outline: none; background: transparent;
  color: var(--kdk-text); font: inherit; font-size: 15px; line-height: 22.5px; padding: 0;
}
.kdk-input::placeholder { color: var(--kdk-muted); opacity: 1; }
.kdk-cap {
  display: inline-flex; align-items: center; justify-content: center;
  border: 1px solid var(--kdk-border); border-radius: 5px; background: var(--kdk-cap);
  color: var(--kdk-muted); font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
}
.kdk-esc {
  position: absolute; top: 17px; right: 12px; height: 22.5px; padding: 2px 6px;
  font-size: 11px; line-height: 16.5px; letter-spacing: 0.04em; cursor: pointer;
}
.kdk-esc:hover { color: var(--kdk-text); }
.kdk-chips {
  flex: none; display: flex; gap: 6px; padding: 10px 14px; overflow-x: auto;
  border-bottom: 1px solid var(--kdk-border);
}
.kdk-chip {
  flex: none; height: 28px; padding: 0 10px; display: inline-flex; align-items: center; gap: 6px;
  border: 1px solid var(--kdk-border); border-radius: 6px; background: var(--kdk-bg);
  color: var(--kdk-muted); font: inherit; font-size: 13px; line-height: 19.5px; font-weight: 500;
  cursor: pointer;
}
.kdk-chip:hover { color: var(--kdk-text); }
.kdk-chip[aria-pressed="true"] { background: var(--kdk-chip-on); color: var(--kdk-chip-on-fg); }
.kdk-chip span { font-weight: 400; color: var(--kdk-muted); }
.kdk :focus-visible { outline: 2px solid var(--kdk-ring); outline-offset: 1px; }
.kdk .kdk-input:focus-visible { outline: none; }
.kdk .kdk-list:focus-visible { outline-offset: -2px; }
.kdk-list { flex: 0 1 auto; min-height: 0; max-height: 412px; overflow-y: auto; padding: 2px 8px 8px; overscroll-behavior: contain; }
.kdk-group { padding-top: 4px; }
.kdk-heading {
  padding: 8px 10px 4px; font-size: 11px; line-height: 16.5px; font-weight: 600;
  letter-spacing: 0.08em; text-transform: uppercase; color: var(--kdk-muted);
}
.kdk-row {
  height: 50px; padding: 8px 10px; border-radius: 8px; display: flex; align-items: center;
  gap: 12px; cursor: pointer; user-select: none; scroll-margin: 28px 0 8px;
}
.kdk-row[data-highlighted] { background: var(--kdk-accent); }
.kdk-tile {
  flex: none; width: 34px; height: 34px; border-radius: 8px; display: grid; place-items: center;
  border: 1px solid var(--kdk-border); background: var(--kdk-bg); color: var(--kdk-muted);
}
.kdk-tile svg { width: 16px; height: 16px; }
.kdk-label { flex: 1; min-width: 0; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.kdk-label mark { background: var(--kdk-mark); color: inherit; border-radius: 2px; }
.kdk-hint { flex: none; font-size: 12px; line-height: 16px; letter-spacing: 0.12em; color: var(--kdk-muted); }
.kdk-enter { flex: none; width: 22px; height: 22px; }
.kdk-enter svg { width: 12px; height: 12px; }
.kdk-empty { flex: none; margin: 0; padding: 32px 10px; text-align: center; color: var(--kdk-muted); }
.kdk-foot {
  flex: none; height: 40px; padding: 0 14px; display: flex; align-items: center; gap: 14px;
  border-top: 1px solid var(--kdk-border); background: var(--kdk-footer);
  font-size: 12px; line-height: 16px; color: var(--kdk-muted);
}
.kdk-foot-keys { display: flex; align-items: center; gap: 14px; }
.kdk-foot-key { display: inline-flex; align-items: center; gap: 7px; }
.kdk-foot .kdk-cap { min-width: 17px; height: 17px; padding: 0 4px; border-radius: 4px; font-size: 10px; line-height: 1; background: var(--kdk-bg); }
.kdk-foot-count { margin-left: auto; }
.kdk-trigger {
  display: inline-flex; align-items: center; gap: 8px; width: 534px; max-width: 100%; height: 40px;
  padding: 0 8px 0 12px; border: 1px solid var(--kdk-border); border-radius: 6px;
  background: var(--kdk-bg); color: var(--kdk-muted); font-family: var(--kdk-font);
  font-size: 14px; line-height: 20px; cursor: pointer; text-align: left;
}
.kdk-trigger:hover { color: var(--kdk-text); }
.kdk-trigger svg { flex: none; width: 16px; height: 16px; }
.kdk-trigger > span:nth-of-type(1) { flex: 1; }
.kdk-trigger .kdk-cap { height: 22px; padding: 0 6px; font-size: 11px; }
`;

const FONTS_HREF = "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap";

function useKitStyles(loadFonts: boolean) {
  React.useInsertionEffect(() => {
    if (!document.getElementById("kdk-styles")) {
      const style = document.createElement("style");
      style.id = "kdk-styles";
      style.textContent = CSS;
      document.head.appendChild(style);
    }
    if (loadFonts && !document.getElementById("kdk-fonts")) {
      const link = document.createElement("link");
      link.id = "kdk-fonts";
      link.rel = "stylesheet";
      link.href = FONTS_HREF;
      document.head.appendChild(link);
    }
  }, [loadFonts]);
}

/* -------------------------------------------------------------------------- */
/* Filtering                                                                  */
/* -------------------------------------------------------------------------- */

const ALL = "All";

interface Section {
  key: string;
  label: string;
  scope: string;
  items: CommandMenuItem[];
}

function matches(item: CommandMenuItem, q: string) {
  return [item.label, ...(item.keywords ?? [])].some((t) => t.toLowerCase().includes(q));
}

/** The sections to show for `query` (all scopes), merged by scope while searching. */
function sectionsFor(groups: CommandMenuGroup[], query: string): Section[] {
  const q = query.trim().toLowerCase();
  if (!q) {
    return groups
      .filter((g) => !g.searchOnly && g.items.length)
      .map((g) => ({ key: g.id, label: g.label, scope: g.scope, items: g.items }));
  }
  const byScope = new Map<string, Section>();
  for (const g of groups) {
    const items = g.items.filter((i) => matches(i, q));
    if (!items.length) continue;
    const s = byScope.get(g.scope);
    if (s) s.items = [...s.items, ...items];
    else byScope.set(g.scope, { key: g.id, label: g.label, scope: g.scope, items });
  }
  return [...byScope.values()];
}

function Highlight({ text, query }: { text: string; query: string }) {
  const q = query.trim().toLowerCase();
  const at = q ? text.toLowerCase().indexOf(q) : -1;
  if (at < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <mark>{text.slice(at, at + q.length)}</mark>
      {text.slice(at + q.length)}
    </>
  );
}

const isTextField = (el: EventTarget | null) =>
  el instanceof HTMLElement &&
  (el.isContentEditable ||
    el instanceof HTMLTextAreaElement ||
    el instanceof HTMLSelectElement ||
    (el instanceof HTMLInputElement &&
      !["button", "checkbox", "radio", "submit", "reset", "range", "color", "file"].includes(
        el.type,
      )));

/* -------------------------------------------------------------------------- */
/* Dialog                                                                     */
/* -------------------------------------------------------------------------- */

export interface CommandMenuProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  groups?: CommandMenuGroup[];
  /** Called with the row's id when a row runs (Enter or click). */
  onRun?: (id: string) => void;
  /** Open on ⌘K / Ctrl+K anywhere except inside a text field (default true). */
  hotkey?: boolean;
  placeholder?: string;
  /** Accessible name of the dialog. */
  label?: string;
  /** Load Inter from Google Fonts (default true). */
  loadFonts?: boolean;
  /** Where focus goes on close when nothing had it at open (say, it opened on load). */
  returnFocus?: React.RefObject<HTMLElement | null>;
}

export function CommandMenu({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  groups = defaultCommandGroups,
  onRun,
  hotkey = true,
  placeholder = "Type a command or search...",
  label = "Search",
  loadFonts = true,
  returnFocus,
}: CommandMenuProps) {
  useKitStyles(loadFonts);
  const [openState, setOpenState] = React.useState(defaultOpen);
  const open = openProp ?? openState;
  const setOpen = React.useCallback(
    (next: boolean) => {
      if (openProp === undefined) setOpenState(next);
      onOpenChange?.(next);
    },
    [openProp, onOpenChange],
  );

  const [query, setQuery] = React.useState("");
  const [scope, setScope] = React.useState(ALL);
  const [active, setActive] = React.useState<string | null>(null);
  const returnTo = React.useRef<HTMLElement | null>(null);
  const listRef = React.useRef<HTMLDivElement>(null);
  const baseId = React.useId().replace(/:/g, "");
  const optionId = (id: string) => `${baseId}-opt-${id.replace(/[^\w-]/g, "_")}`;

  // ⌘K / Ctrl+K toggles, except while typing in some other text field.
  React.useEffect(() => {
    if (!hotkey) return;
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.altKey || e.key.toLowerCase() !== "k") return;
      const inMenu = e.target instanceof Element && e.target.closest(".kdk-dialog");
      if (!inMenu && isTextField(e.target)) return;
      e.preventDefault();
      setOpen(!open);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [hotkey, open, setOpen]);

  // Each opening starts fresh.
  React.useEffect(() => {
    if (open) {
      setQuery("");
      setScope(ALL);
    }
  }, [open]);

  const allSections = React.useMemo(() => sectionsFor(groups, query), [groups, query]);
  const searching = query.trim() !== "";
  const chips = React.useMemo(() => {
    const count = (s: string) =>
      allSections.filter((x) => x.scope === s).reduce((n, x) => n + x.items.length, 0);
    const total = allSections.reduce((n, x) => n + x.items.length, 0);
    const scopes = searching
      ? [...new Set(allSections.map((s) => s.scope))]
      : [...new Set(groups.filter((g) => g.chip && !g.searchOnly).map((g) => g.scope))];
    return [
      { scope: ALL, count: total },
      ...scopes.map((s) => ({ scope: s, count: count(s) })).filter((c) => c.count > 0),
    ];
  }, [allSections, groups, searching]);
  const current = chips.some((c) => c.scope === scope) ? scope : ALL;
  const sections = current === ALL ? allSections : allSections.filter((s) => s.scope === current);
  const flat = React.useMemo(() => sections.flatMap((s) => s.items), [sections]);
  const highlighted = flat.find((i) => i.id === active) ?? flat[0];

  // A new query or scope highlights the first row again.
  React.useEffect(() => {
    setActive(null);
    listRef.current?.scrollTo({ top: 0 });
  }, [query, current]);

  const move = (delta: number) => {
    if (!flat.length) return;
    const at = highlighted ? flat.indexOf(highlighted) : -1;
    const next = flat[Math.min(flat.length - 1, Math.max(0, at + delta))];
    setActive(next.id);
    document.getElementById(optionId(next.id))?.scrollIntoView({ block: "nearest" });
  };

  const run = (item: CommandMenuItem | undefined) => {
    if (!item) return;
    onRun?.(item.id);
    document.dispatchEvent(
      new CustomEvent("kesai:run", { bubbles: true, detail: { value: item.id } }),
    );
    setOpen(false);
  };

  const onKeys = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      move(1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      move(-1);
    } else if (e.key === "Enter") {
      e.preventDefault();
      run(highlighted);
    }
  };

  const listId = `${baseId}-list`;
  const count = flat.length;

  return (
    <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="kdk kdk-overlay" />
        <DialogPrimitive.Content
          className="kdk kdk-dialog"
          data-kesai-part="command-menu"
          aria-label={label}
          aria-describedby={undefined}
          onOpenAutoFocus={(e) => {
            const prev = document.activeElement;
            returnTo.current = prev instanceof HTMLElement && prev !== document.body ? prev : null;
            e.preventDefault();
            (e.currentTarget as HTMLElement).querySelector<HTMLInputElement>("input")?.focus();
          }}
          onCloseAutoFocus={(e) => {
            // Back to whatever had focus before (Radix only does this for its own Trigger).
            const target = returnTo.current?.isConnected ? returnTo.current : returnFocus?.current;
            if (target) {
              e.preventDefault();
              target.focus();
            }
          }}
        >
          <DialogPrimitive.Title className="kdk-sr">{label}</DialogPrimitive.Title>
          <div className="kdk-search">
            <Search aria-hidden />
            <input
              className="kdk-input"
              role="combobox"
              aria-label={label}
              aria-expanded="true"
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={highlighted ? optionId(highlighted.id) : undefined}
              placeholder={placeholder}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={onKeys}
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              data-kesai-input=""
              data-kesai-target="filled"
              data-kesai-fill="lease"
            />
          </div>
          <div className="kdk-chips" role="toolbar" aria-label="Filter results">
            {chips.map((c) => (
              <button
                key={c.scope}
                type="button"
                className="kdk-chip"
                aria-pressed={current === c.scope}
                onClick={() => setScope(c.scope)}
              >
                {c.scope}
                <span>{c.count}</span>
              </button>
            ))}
          </div>
          {count === 0 ? <p className="kdk-empty">No results found.</p> : null}
          {/* The scroll box is the listbox itself: focusable (Tab after the chips), and the same
              keys work there as in the field. */}
          <div
            className="kdk-list"
            ref={listRef}
            id={listId}
            role="listbox"
            aria-label={searching ? "Results" : "Pages"}
            aria-activedescendant={highlighted ? optionId(highlighted.id) : undefined}
            tabIndex={0}
            hidden={!count}
            onKeyDown={onKeys}
          >
            {sections.map((s) => (
              // biome-ignore lint/a11y/useSemanticElements: an ARIA group inside a listbox, not a form fieldset
              <div
                key={s.key}
                className="kdk-group"
                role="group"
                aria-labelledby={`${baseId}-h-${s.key}`}
              >
                <div className="kdk-heading" id={`${baseId}-h-${s.key}`} aria-hidden>
                  {s.label}
                </div>
                {s.items.map((item) => {
                  const on = item === highlighted;
                  const Icon = item.icon;
                  return (
                    // biome-ignore lint/a11y/useFocusableInteractive: options stay unfocusable; the field owns focus via aria-activedescendant
                    // biome-ignore lint/a11y/useKeyWithClickEvents: the keyboard runs rows with Enter in the field or listbox
                    <div
                      key={item.id}
                      id={optionId(item.id)}
                      role="option"
                      aria-selected={on}
                      className="kdk-row"
                      data-kesai-item=""
                      data-value={item.id}
                      data-highlighted={on ? "" : undefined}
                      onPointerMove={() => {
                        if (!on) setActive(item.id);
                      }}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => run(item)}
                    >
                      <span className="kdk-tile" aria-hidden>
                        <Icon />
                      </span>
                      <span className="kdk-label">
                        <Highlight text={item.label} query={query} />
                      </span>
                      {item.hint ? (
                        <span className="kdk-hint" aria-hidden>
                          {item.hint}
                        </span>
                      ) : null}
                      {on ? (
                        <span className="kdk-cap kdk-enter" aria-hidden>
                          <CornerDownLeft />
                        </span>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
          <div className="kdk-foot">
            <div className="kdk-foot-keys" aria-hidden>
              <span className="kdk-foot-key">
                <span className="kdk-cap">↑</span>
                <span className="kdk-cap">↓</span>
                Navigate
              </span>
              <span className="kdk-foot-key">
                <span className="kdk-cap">↵</span>
                Open
              </span>
              <span className="kdk-foot-key">
                <span className="kdk-cap">esc</span>
                Close
              </span>
            </div>
            <span className="kdk-foot-count" aria-live="polite">
              {count}{" "}
              {searching ? (count === 1 ? "result" : "results") : count === 1 ? "item" : "items"}
            </span>
          </div>
          {/* Last in the DOM so Tab goes field → chips → Close; drawn in the search row. */}
          <DialogPrimitive.Close className="kdk-cap kdk-esc" aria-label="Close">
            esc
          </DialogPrimitive.Close>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

/* -------------------------------------------------------------------------- */
/* Trigger + all-in-one                                                       */
/* -------------------------------------------------------------------------- */

export const CommandMenuTrigger = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement>
>(function CommandMenuTrigger({ className, ...props }, ref) {
  useKitStyles(false);
  const [mac, setMac] = React.useState(true);
  React.useEffect(() => setMac(/Mac|iPhone|iPad/.test(navigator.platform)), []);
  return (
    <button
      ref={ref}
      type="button"
      className={`kdk kdk-trigger${className ? ` ${className}` : ""}`}
      aria-haspopup="dialog"
      aria-keyshortcuts={mac ? "Meta+K" : "Control+K"}
      data-kesai-trigger=""
      {...props}
    >
      <Search aria-hidden />
      <span>Search</span>
      <span className="kdk-cap" aria-hidden>
        {mac ? "⌘+K" : "Ctrl+K"}
      </span>
    </button>
  );
});

export interface DocumensoCommandMenuProps extends Omit<CommandMenuProps, "returnFocus"> {
  /** Class for the Search button. */
  triggerClassName?: string;
}

/** The header's Search button and its command menu, ready to drop in. */
export function DocumensoCommandMenu({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  triggerClassName,
  ...rest
}: DocumensoCommandMenuProps) {
  const [openState, setOpenState] = React.useState(defaultOpen);
  const open = openProp ?? openState;
  const trigger = React.useRef<HTMLButtonElement>(null);
  const setOpen = (next: boolean) => {
    if (openProp === undefined) setOpenState(next);
    onOpenChange?.(next);
  };
  return (
    <>
      <CommandMenuTrigger
        ref={trigger}
        className={triggerClassName}
        aria-expanded={open}
        onClick={() => setOpen(true)}
      />
      <CommandMenu {...rest} open={open} onOpenChange={setOpen} returnFocus={trigger} />
    </>
  );
}

export default DocumensoCommandMenu;
