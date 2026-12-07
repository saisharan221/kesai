import { ChevronDown, ChevronsUpDown } from "lucide-react";

// SPDX-License-Identifier: MIT
// Behaviour modelled on Docmost (AGPL-3.0); no Docmost code
//
// Space switcher: the sidebar's current-space button and the popover it opens, a search field
// over the list of other spaces. Built from a written spec as a combobox with a listbox.
//
//   <SpaceSwitcher />
//
// Picking a space makes it current, dispatches a bubbling `kesai:run` CustomEvent
// ({ detail: { value: space.id } }) and calls `onSelect`.
//
// Keyboard: Enter or Space on the button opens with focus in the field; typing filters; Arrow
// Up/Down move (wrapping); Enter picks; Escape or Tab closes back to the button.
// Styles are scoped to `.kdsw`; dark follows `.dark` on <html>.
import * as React from "react";

export interface Space {
  id: string;
  name: string;
  /** Avatar fill; white initials sit on it. */
  color: string;
}

export const DEFAULT_CURRENT: Space = { id: "operations", name: "Operations", color: "#1864ab" };
export const DEFAULT_SPACES: Space[] = [
  { id: "committee", name: "Committee", color: "#0b7285" },
  { id: "general", name: "General", color: "#a82022" },
  { id: "members", name: "Members", color: "#0b7285" },
];

const DARK = `
  color-scheme: dark;
  --kdsw-bg: #2e2e2e; --kdsw-border: #424242; --kdsw-text: #c9c9c9; --kdsw-muted: #a6a6a6;
  --kdsw-field: #3b3b3b; --kdsw-highlight: #242424; --kdsw-ring: #1971c2;`;

const CSS = `
.kdsw {
  --kdsw-bg: #fff; --kdsw-border: #e9ecef; --kdsw-text: #000; --kdsw-muted: #5c636a;
  --kdsw-field: #f1f3f5; --kdsw-highlight: #f8f9fa; --kdsw-ring: #1971c2;
  position: relative; width: 300px; max-width: 100%; color: var(--kdsw-text);
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  -webkit-font-smoothing: antialiased;
}
.dark .kdsw {${DARK}}
.kdsw * { box-sizing: border-box; }
.kdsw-trigger {
  display: flex; align-items: center; gap: 10px; width: 100%; height: 36px; padding: 0 10px;
  border: 0; border-radius: 4px; background: transparent; color: inherit;
  font-family: inherit; font-size: 14px; cursor: pointer; text-align: left;
}
.kdsw-trigger:hover { background: var(--kdsw-highlight); }
.kdsw-trigger:focus-visible { outline: 2px solid var(--kdsw-ring); outline-offset: -2px; }
.kdsw-trigger svg { margin-left: auto; }
.kdsw-avatar {
  display: grid; flex: none; place-items: center; width: 20px; height: 20px; border-radius: 1000px;
  color: #fff; font-size: 8px; font-weight: 700; line-height: 12.4px;
}
.kdsw-pop { position: absolute; top: 40px; left: 0; width: 100%; z-index: 50; }
.kdsw-head {
  position: relative; padding: 19px 16px 8px; background: var(--kdsw-bg);
  border: 1px solid var(--kdsw-border); border-bottom: 0; border-radius: 4px 4px 0 0;
}
.kdsw-head svg { position: absolute; right: 28px; top: 30px; color: var(--kdsw-muted); pointer-events: none; }
.kdsw-input {
  display: block; width: 100%; height: 36px; padding: 0 36px 0 12px; outline: 0;
  border: 1px solid var(--kdsw-border); border-radius: 4px; background: var(--kdsw-field);
  color: var(--kdsw-text); font-family: inherit; font-size: 14px;
}
.dark .kdsw-head svg { color: #828282; }
.kdsw-input:focus { border-color: var(--kdsw-ring); }
.kdsw-input::placeholder { color: var(--kdsw-muted); }
.kdsw-list {
  overflow: hidden auto; max-height: 260px; background: var(--kdsw-bg);
  border: 1px solid var(--kdsw-border); border-radius: 4px;
  box-shadow: 0 1px 3px rgba(0,0,0,.05), 0 20px 25px -5px rgba(0,0,0,.05), 0 10px 10px -5px rgba(0,0,0,.04);
}
.kdsw-item {
  display: flex; align-items: center; gap: 12px; height: 32.35px; padding: 6px 10px;
  border-radius: 4px; font-size: 14px; line-height: 20.3px; cursor: pointer;
}
.kdsw-item[aria-selected="true"][data-moved] { background: var(--kdsw-highlight); }
.kdsw-empty { margin: 0; padding: 6px 10px; font-size: 14px; line-height: 20px; color: var(--kdsw-muted); }
`;

const initials = (name: string) => name.slice(0, 2).toUpperCase();

function Avatar({ space }: { space: Space }) {
  return (
    <span className="kdsw-avatar" style={{ background: space.color }} aria-hidden>
      {initials(space.name)}
    </span>
  );
}

export interface SpaceSwitcherProps {
  /** The space shown on the button at first. */
  current?: Space;
  /** The other spaces. */
  spaces?: Space[];
  defaultOpen?: boolean;
  onSelect?: (space: Space) => void;
}

export function SpaceSwitcher({
  current: initial = DEFAULT_CURRENT,
  spaces = DEFAULT_SPACES,
  defaultOpen = false,
  onSelect,
}: SpaceSwitcherProps) {
  const [open, setOpen] = React.useState(defaultOpen);
  const [current, setCurrent] = React.useState(initial);
  const [query, setQuery] = React.useState("");
  // The first row is active from the start, so Enter has a target and it is announced.
  const [active, setActive] = React.useState(0);
  // The fill shows once the keyboard or pointer is in use, not after a pointer press opens it.
  const [shown, setShown] = React.useState(false);
  const trigger = React.useRef<HTMLButtonElement>(null);
  const input = React.useRef<HTMLInputElement>(null);
  const root = React.useRef<HTMLDivElement>(null);
  const id = React.useId();

  const matches = [initial, ...spaces].filter(
    (s) => s.id !== current.id && s.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const index = Math.min(active, matches.length - 1);
  const optionId = (s: Space) => `${id}-${s.id}`;

  const close = React.useCallback((refocus: boolean) => {
    setOpen(false);
    setQuery("");
    setActive(0);
    setShown(false);
    if (refocus) trigger.current?.focus();
  }, []);

  React.useEffect(() => {
    if (!open) return;
    input.current?.focus();
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) close(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close(true);
    };
    document.addEventListener("pointerdown", onDown, true);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown, true);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, close]);

  const run = (space: Space) => {
    setCurrent(space);
    close(true);
    trigger.current?.dispatchEvent(
      new CustomEvent("kesai:run", { bubbles: true, detail: { value: space.id } }),
    );
    onSelect?.(space);
  };

  const move = (next: number) => {
    setActive(next);
    setShown(true);
    const s = matches[next];
    if (s) document.getElementById(optionId(s))?.scrollIntoView({ block: "nearest" });
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const n = matches.length;
    if (e.key === "Tab") {
      close(true);
      return;
    }
    if (!n) return;
    if (e.key === "ArrowDown") move((index + 1) % n);
    else if (e.key === "ArrowUp") move((index - 1 + n) % n);
    else if (e.key === "Enter") {
      const s = matches[index];
      if (s) run(s);
    } else return;
    e.preventDefault();
  };

  const activeSpace = matches[index];

  return (
    <div ref={root} className="kdsw">
      <style href="kesai-docmost-space-switcher" precedence="medium">
        {CSS}
      </style>
      <button
        ref={trigger}
        type="button"
        className="kdsw-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        data-kesai-trigger
        // Enter and Space arrive as a click with detail 0.
        onClick={(e) => {
          if (open) return close(true);
          setShown(e.detail === 0);
          setOpen(true);
        }}
      >
        <Avatar space={current} />
        {current.name}
        <ChevronDown aria-hidden size={16} />
      </button>
      {open && (
        <div className="kdsw-pop">
          <div className="kdsw-head">
            <input
              ref={input}
              className="kdsw-input"
              role="combobox"
              aria-label="Search for spaces"
              aria-expanded="true"
              aria-controls={id}
              aria-autocomplete="list"
              aria-activedescendant={activeSpace ? optionId(activeSpace) : undefined}
              placeholder="Search for spaces"
              autoComplete="off"
              data-kesai-input
              value={query}
              onKeyDown={onKeyDown}
              onChange={(e) => {
                setQuery(e.target.value);
                setActive(0);
                setShown(true);
              }}
            />
            <ChevronsUpDown aria-hidden size={14} />
          </div>
          <div className="kdsw-list" data-kesai-part="space-switcher">
            <div id={id} role="listbox" aria-label="Spaces" tabIndex={-1}>
              {matches.map((s, i) => (
                // biome-ignore lint/a11y/useKeyWithClickEvents: the field's onKeyDown picks rows
                <div
                  key={s.id}
                  id={optionId(s)}
                  role="option"
                  tabIndex={-1}
                  aria-selected={i === index}
                  data-moved={shown && i === index ? "" : undefined}
                  className="kdsw-item"
                  data-kesai-item
                  onPointerMove={() => {
                    setActive(i);
                    setShown(true);
                  }}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => run(s)}
                >
                  <Avatar space={s} />
                  {s.name}
                </div>
              ))}
            </div>
            {!matches.length && (
              <p className="kdsw-empty" role="status">
                No spaces found
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
