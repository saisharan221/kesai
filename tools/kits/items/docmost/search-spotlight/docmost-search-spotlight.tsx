import { Building2, CaseSensitive, ChevronDown, FileText, Plus, Search } from "lucide-react";

// SPDX-License-Identifier: MIT
// Behaviour modelled on Docmost (AGPL-3.0); no Docmost code
//
// Search dialog: a "Search ⌘K" button and the dialog it opens, with a search field, a filter row
// and a list of pages with the matched words in bold. Built from a written spec.
//
//   <SearchSpotlight />                  the button and the dialog
//   <SearchSpotlight defaultOpen defaultQuery="check" />
//
// Opening a result closes the dialog, dispatches a bubbling `kesai:run` CustomEvent
// ({ detail: { value: page.id } }) and calls `onOpenPage`.
//
// Keyboard: ⌘K / Ctrl+K opens; the first result is highlighted at once; Arrow Up/Down move
// (wrapping); Enter opens; Escape closes and returns focus; Tab stays inside the dialog.
// Styles are scoped to `.kdss`; dark follows `.dark` on <html>.
import * as React from "react";

export interface SearchPage {
  id: string;
  emoji: string;
  title: string;
  age: string;
  excerpt: string;
}

const intro = (word: string) =>
  `${word} checklist for the Harbourline crew. Update this page when ... changes. Tide tables are checked every Monday before the rota ... Walk the pontoon and check the cleats Charge both handheld`;
const SHARED =
  'changes. Tide tables are checked every Monday before the rota ... Walk the pontoon and check the cleats Charge both handheld ... Radio check channel=12 echo "Harbourline, radio check on $channel';

const page = (id: string, emoji: string, title: string, excerpt = SHARED): SearchPage => ({
  id,
  emoji,
  title,
  age: "24 minutes ago",
  excerpt,
});

export const DEFAULT_PAGES: SearchPage[] = [
  page("opening", "🌅", "Opening checklist", intro("Opening")),
  page("closing", "🌙", "Closing checklist", intro("Closing")),
  page("radio", "📻", "Radio procedure"),
  page("distress", "🆘", "Distress calls"),
  page("crane", "🪝", "Crane inspection"),
  page("handbook", "⚓", "Harbour handbook"),
  page("maintenance", "🛠️", "Maintenance log"),
  page("calendar", "📅", "Season calendar"),
  page("suppliers", "🧾", "Supplier notes"),
];

const DARK = `
  color-scheme: dark;
  --kdss-bg: #242424; --kdss-text: #c9c9c9; --kdss-muted: #9a9a9a; --kdss-chip: #9a9a9a;
  --kdss-icon: #828282; --kdss-border: #424242; --kdss-highlight: #3b3b3b; --kdss-on-highlight: #b4b4b4;
  --kdss-ring: #4dabf7;`;

const CSS = `
.kdss, .kdss-trigger {
  --kdss-bg: #fff; --kdss-text: #000; --kdss-muted: #4b5563; --kdss-chip: #495057;
  --kdss-icon: #4b5563; --kdss-border: #e9ecef; --kdss-highlight: #f1f3f5; --kdss-on-highlight: #4b5563;
  --kdss-ring: #1971c2;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  -webkit-font-smoothing: antialiased;
}
.dark :is(.kdss, .kdss-trigger) {${DARK}}
.kdss *, .kdss-trigger { box-sizing: border-box; }
.kdss-trigger {
  display: inline-flex; align-items: center; gap: 8px; height: 32px; padding: 0 12px;
  background: var(--kdss-bg); color: var(--kdss-muted); border: 1px solid var(--kdss-border);
  border-radius: 4px; font-size: 14px; cursor: pointer;
}
.kdss-trigger:focus-visible { outline: 2px solid var(--kdss-ring); outline-offset: 2px; }
.kdss-trigger kbd { font-size: 11px; font-weight: 600; line-height: 1; border: 1px solid var(--kdss-border); border-radius: 4px; padding: 3px 5px; }
.kdss { position: fixed; inset: 0; z-index: 50; background: rgba(0, 0, 0, 0.55); color: var(--kdss-text); }
.kdss-panel {
  position: absolute; top: 80px; left: 50%; transform: translateX(-50%);
  display: flex; flex-direction: column; width: min(780px, 90vw); max-height: calc(100dvh - 160px);
  overflow: hidden; background: var(--kdss-bg); border-radius: 4px;
  box-shadow: 0 1px 3px rgba(0,0,0,.05), 0 36px 28px -7px rgba(0,0,0,.05), 0 17px 17px -7px rgba(0,0,0,.04);
}
.kdss-field { position: relative; flex: none; margin: 12px 12px 0; height: 50px; }
.kdss-field svg { position: absolute; left: 15px; top: 15px; color: var(--kdss-icon); pointer-events: none; }
.kdss-input {
  width: 100%; height: 50px; padding: 0 16px 0 48px; border: 1px solid transparent; border-radius: 4px;
  background: transparent; color: var(--kdss-text); font-family: inherit; font-size: 18px; line-height: 48px;
  outline: 0;
}
.kdss-input::placeholder { color: var(--kdss-muted); }
.kdss-filters {
  display: flex; flex: none; gap: 10px; overflow: hidden; height: 66px; padding: 23px 17px 13px;
}
.kdss-chip {
  display: inline-flex; flex: none; align-items: center; gap: 10px; height: 30px; padding: 0 12px;
  border: 0; border-radius: 4px; background: transparent; color: var(--kdss-chip);
  font-family: inherit; font-size: 13px; font-weight: 500; line-height: 13px; white-space: nowrap; cursor: pointer;
}
.kdss-chip:hover, .kdss-chip[aria-pressed="true"] { background: var(--kdss-highlight); color: var(--kdss-text); }
.kdss-chip:focus-visible { outline: 2px solid var(--kdss-ring); outline-offset: -2px; }
.kdss-chip:last-child { margin-left: auto; }
.kdss-list {
  min-height: 0; overflow-y: auto; scrollbar-width: none; padding: 4px;
  border-top: 1px solid var(--kdss-border);
}
.kdss-item {
  display: flex; align-items: center; gap: 16px; padding: 7px 16px; border-radius: 4px;
  cursor: pointer; scroll-margin: 4px;
}
.kdss-item[aria-selected="true"] { background: var(--kdss-highlight); }
.kdss-item[aria-selected="true"] :is(.kdss-age, .kdss-excerpt) { color: var(--kdss-on-highlight); }
.kdss-emoji { flex: none; width: 20px; font-size: 16px; line-height: 24.8px; text-align: center; }
.kdss-body { flex: 1; min-width: 0; }
.kdss-top { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.kdss-title { font-size: 16px; line-height: 24.8px; }
.kdss-age { flex: none; font-size: 12px; line-height: 16.8px; color: var(--kdss-muted); }
.kdss-excerpt {
  display: block; font-size: 12px; line-height: 16.8px; color: var(--kdss-muted);
}
.dark .kdss-excerpt b { color: var(--kdss-text); }
.kdss-empty { height: 66px; margin: 0; display: grid; place-items: center; font-size: 14px; color: var(--kdss-muted); border-top: 1px solid var(--kdss-border); }
`;

/** The text with every word starting with the query in bold. */
function marked(text: string, query: string) {
  if (!query) return text;
  const safe = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  // The capture group puts the matches at the odd positions.
  return (
    text
      .split(new RegExp(`(${safe}\\w*)`, "gi"))
      // biome-ignore lint/suspicious/noArrayIndexKey: fragments of a fixed string
      .map((part, i) => (i % 2 ? <b key={i}>{part}</b> : part))
  );
}

export interface SearchSpotlightProps {
  pages?: SearchPage[];
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  defaultQuery?: string;
  /** Name of the space the search is limited to. */
  space?: string;
  onOpenPage?: (page: SearchPage) => void;
}

export function SearchSpotlight({
  pages = DEFAULT_PAGES,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  defaultQuery = "",
  space = "Operations",
  onOpenPage,
}: SearchSpotlightProps) {
  const [openState, setOpenState] = React.useState(defaultOpen);
  const open = openProp ?? openState;
  const [query, setQuery] = React.useState(defaultQuery);
  const [titleOnly, setTitleOnly] = React.useState(false);
  const [active, setActive] = React.useState(0);
  const trigger = React.useRef<HTMLButtonElement>(null);
  const input = React.useRef<HTMLInputElement>(null);
  const panel = React.useRef<HTMLDivElement>(null);
  const id = React.useId();

  const needle = query.trim().toLowerCase();
  const results = pages.filter((p) =>
    `${p.title} ${titleOnly ? "" : p.excerpt}`.toLowerCase().includes(needle),
  );
  const current = Math.min(active, results.length - 1);
  const currentPage = results[current];
  const optionId = (p: SearchPage) => `${id}-${p.id}`;

  const setOpen = React.useCallback(
    (next: boolean) => {
      if (openProp === undefined) setOpenState(next);
      onOpenChange?.(next);
    },
    [openProp, onOpenChange],
  );
  const close = React.useCallback(() => {
    setOpen(false);
    setActive(0);
    trigger.current?.focus();
  }, [setOpen]);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(true);
      } else if (e.key === "Escape" && open) {
        e.preventDefault();
        close();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, close, setOpen]);

  React.useEffect(() => {
    if (!open) return;
    const el = input.current;
    el?.focus();
    el?.setSelectionRange(el.value.length, el.value.length);
  }, [open]);

  const move = (next: number) => {
    setActive(next);
    const p = results[next];
    if (p) document.getElementById(optionId(p))?.scrollIntoView({ block: "nearest" });
  };

  const run = (p: SearchPage) => {
    close();
    trigger.current?.dispatchEvent(
      new CustomEvent("kesai:run", { bubbles: true, detail: { value: p.id } }),
    );
    onOpenPage?.(p);
  };

  const onInputKeyDown = (e: React.KeyboardEvent) => {
    const n = results.length;
    if (!n) return;
    if (e.key === "ArrowDown") move((current + 1) % n);
    else if (e.key === "ArrowUp") move((current - 1 + n) % n);
    else if (e.key === "Enter" && currentPage) run(currentPage);
    else return;
    e.preventDefault();
  };

  // Tab cycles through the field and the filters.
  const trapTab = (e: React.KeyboardEvent) => {
    if (e.key !== "Tab") return;
    const stops = [...(panel.current?.querySelectorAll<HTMLElement>("input, button") ?? [])];
    const at = stops.indexOf(document.activeElement as HTMLElement);
    e.preventDefault();
    stops[(at + (e.shiftKey ? -1 : 1) + stops.length) % stops.length]?.focus();
  };

  return (
    <>
      <style href="kesai-docmost-search-spotlight" precedence="medium">
        {CSS}
      </style>
      <button
        ref={trigger}
        type="button"
        className="kdss-trigger"
        data-kesai-trigger
        data-kesai-open-key="ControlOrMeta+k"
        onClick={() => setOpen(true)}
      >
        <Search aria-hidden size={14} />
        Search <kbd>⌘K</kbd>
      </button>
      {open && (
        // biome-ignore lint/a11y/noStaticElementInteractions: pressing the backdrop closes
        <div className="kdss" onMouseDown={(e) => e.target === e.currentTarget && close()}>
          <div
            ref={panel}
            className="kdss-panel"
            role="dialog"
            aria-modal="true"
            aria-label="Search"
            data-kesai-part="search-spotlight"
            onKeyDown={trapTab}
          >
            <div className="kdss-field">
              <Search aria-hidden size={20} />
              <input
                ref={input}
                className="kdss-input"
                role="combobox"
                aria-label="Search pages"
                aria-expanded={results.length > 0}
                aria-controls={results.length ? id : undefined}
                aria-autocomplete="list"
                aria-activedescendant={currentPage ? optionId(currentPage) : undefined}
                placeholder="Search..."
                autoComplete="off"
                spellCheck={false}
                data-kesai-input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActive(0);
                }}
                onKeyDown={onInputKeyDown}
              />
            </div>
            <div className="kdss-filters">
              <button type="button" className="kdss-chip">
                <Building2 aria-hidden size={16} />
                Space: {space}
                <ChevronDown aria-hidden size={14} />
              </button>
              <button type="button" className="kdss-chip">
                <FileText aria-hidden size={16} />
                Type: Pages
                <ChevronDown aria-hidden size={14} />
              </button>
              <button
                type="button"
                className="kdss-chip"
                aria-pressed={titleOnly}
                onClick={() => {
                  setTitleOnly(!titleOnly);
                  setActive(0);
                }}
              >
                <CaseSensitive aria-hidden size={16} />
                Title only
              </button>
              <button type="button" className="kdss-chip">
                <Plus aria-hidden size={16} />
                Filter
              </button>
            </div>
            {results.length ? (
              <div id={id} role="listbox" aria-label="Results" tabIndex={-1} className="kdss-list">
                {results.map((p, i) => (
                  // biome-ignore lint/a11y/useKeyWithClickEvents: the field's onKeyDown opens rows
                  <div
                    key={p.id}
                    id={optionId(p)}
                    role="option"
                    tabIndex={-1}
                    aria-selected={i === current}
                    className="kdss-item"
                    data-kesai-item
                    onPointerMove={() => setActive(i)}
                    onClick={() => run(p)}
                  >
                    <span className="kdss-emoji" aria-hidden>
                      {p.emoji}
                    </span>
                    <span className="kdss-body">
                      <span className="kdss-top">
                        <span className="kdss-title">{p.title}</span>
                        <span className="kdss-age">{p.age}</span>
                      </span>
                      <span className="kdss-excerpt">{marked(p.excerpt, needle)}</span>
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="kdss-empty" role="status">
                No results found...
              </p>
            )}
          </div>
        </div>
      )}
    </>
  );
}
