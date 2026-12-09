import { ChevronDown, ChevronRight, Dot, EllipsisVertical, Plus } from "lucide-react";
import * as React from "react";

// SPDX-License-Identifier: MIT
// Behaviour modelled on Docmost (AGPL-3.0); no Docmost code
//
// Page tree: a space's nested pages. One Tab stop (roving tabindex); Up/Down move between visible
// rows, Right expands or enters a folder, Left collapses or goes to the parent, Enter opens.
//
//   <PageTree />
//   <PageTree pages={pages} currentId={id} onOpen={setId} />

const LIGHT = `--kdt-bg:#f8f9fa;--kdt-text:#495057;--kdt-icon:#696969;--kdt-fill:#dee2e6;--kdt-ring:#1c7ed6;`;
const DARK = `--kdt-bg:#1f1f1f;--kdt-text:#c9c9c9;--kdt-icon:#ced4da;--kdt-fill:#2e2e2e;--kdt-ring:#4dabf7;`;
const CSS = `
.kdt {${LIGHT} font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; -webkit-font-smoothing: antialiased; box-sizing: border-box; }
.kdt *, .kdt *::before { box-sizing: border-box; }
.dark .kdt {${DARK}}
@media (prefers-color-scheme: dark) { :root:not(.light):not(.dark) .kdt {${DARK}} }
.kdt { width: 100%; max-width: 330px; margin: 0; padding: 0; list-style: none; background: var(--kdt-bg); color: var(--kdt-text); }
.kdt-node { display: flow-root; list-style: none; margin: 0; padding: 0; }
.kdt-row { position: relative; display: flex; height: 30px; margin-bottom: 2px; border-radius: 4px; }
.kdt-row:hover, .kdt-row[data-current] { background: var(--kdt-fill); }
.kdt-item { display: flex; flex: 1; min-width: 0; align-items: center; padding: 0 0 2px; border-radius: 4px; color: inherit; text-decoration: none; cursor: pointer; outline: none; }
.kdt-item:focus-visible { outline: 2px solid var(--kdt-ring); outline-offset: -2px; }
.kdt-mark { display: grid; place-items: center; width: 20px; height: 26px; color: var(--kdt-icon); }
.kdt-emoji { width: 26px; margin-right: 5px; text-align: center; font-size: 16px; line-height: 16px; }
.kdt-title { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font-size: 14px; line-height: 21.7px; font-weight: 500; }
.kdt-tools { position: absolute; top: 4px; right: 4px; display: none; gap: 8px; }
.kdt-row:hover .kdt-tools, .kdt-row:focus-within .kdt-tools, .kdt-row[data-current] .kdt-tools { display: flex; }
.kdt-tools button { display: grid; place-items: center; width: 20px; height: 20px; padding: 0; border: 0; background: none; color: var(--kdt-icon); cursor: pointer; border-radius: 4px; }
`;
const KitStyles = () => (
  <style href="kesai-docmost-page-tree" precedence="medium">
    {CSS}
  </style>
);

export interface Page {
  id: string;
  title: string;
  emoji: string;
  children?: Page[];
}

export const DEFAULT_PAGES: Page[] = [
  {
    id: "handbook",
    title: "Harbour handbook",
    emoji: "⚓",
    children: [
      { id: "opening", title: "Opening checklist", emoji: "🌅" },
      { id: "closing", title: "Closing checklist", emoji: "🌙" },
      {
        id: "radio",
        title: "Radio procedure",
        emoji: "📻",
        children: [{ id: "distress", title: "Distress calls", emoji: "🆘" }],
      },
    ],
  },
  {
    id: "maintenance",
    title: "Maintenance log",
    emoji: "🛠️",
    children: [{ id: "crane", title: "Crane inspection", emoji: "🪝" }],
  },
  { id: "season", title: "Season calendar", emoji: "📅" },
  { id: "duty", title: "Duty notes", emoji: "📝" },
  { id: "supplier", title: "Supplier notes", emoji: "🧾" },
];

export interface PageTreeProps {
  pages?: Page[];
  defaultExpanded?: string[];
  currentId?: string;
  onOpen?: (id: string) => void;
  onMenu?: (id: string) => void;
  onAddChild?: (id: string) => void;
  label?: string;
}

export function PageTree({
  pages = DEFAULT_PAGES,
  defaultExpanded = ["handbook", "radio"],
  currentId,
  onOpen,
  onMenu,
  onAddChild,
  label = "Pages",
}: PageTreeProps) {
  const [open, setOpen] = React.useState(() => new Set(defaultExpanded));
  const [inner, setInner] = React.useState("opening");
  const current = currentId ?? inner;
  const [stop, setStop] = React.useState(current);
  const refs = React.useRef(new Map<string, HTMLElement>());

  const rows: { page: Page; depth: number; parent?: string }[] = [];
  const walk = (list: Page[], depth: number, parent?: string) => {
    for (const page of list) {
      rows.push({ page, depth, parent });
      if (page.children && open.has(page.id)) walk(page.children, depth + 1, page.id);
    }
  };
  walk(pages, 0);
  const tabStop = rows.some((r) => r.page.id === stop) ? stop : rows[0]?.page.id;

  const focus = (id?: string) => {
    if (!id) return;
    setStop(id);
    refs.current.get(id)?.focus();
  };
  const toggle = (id: string, on = !open.has(id)) => {
    const next = new Set(open);
    if (on) next.add(id);
    else next.delete(id);
    setOpen(next);
  };
  const choose = (id: string) => {
    setInner(id);
    setStop(id);
    onOpen?.(id);
  };

  const onKeyDown = (e: React.KeyboardEvent, i: number) => {
    const row = rows[i];
    if (!row) return;
    const { id, children } = row.page;
    if (e.key === "ArrowDown") focus(rows[i + 1]?.page.id);
    else if (e.key === "ArrowUp") focus(rows[i - 1]?.page.id);
    else if (e.key === "Home") focus(rows[0]?.page.id);
    else if (e.key === "End") focus(rows[rows.length - 1]?.page.id);
    else if (e.key === "ArrowRight") {
      if (children && !open.has(id)) toggle(id, true);
      else if (children) focus(children[0]?.id);
    } else if (e.key === "ArrowLeft") {
      if (children && open.has(id)) toggle(id, false);
      else focus(row.parent);
    } else if (e.key === "Enter" || e.key === " ") choose(id);
    else if (e.key === "+") onAddChild?.(id);
    else if (e.key === "ContextMenu" || (e.key === "F10" && e.shiftKey)) onMenu?.(id);
    else return;
    e.preventDefault();
  };

  return (
    <>
      <KitStyles />
      <div role="tree" aria-label={label} data-kesai-part="page-tree" className="kdt">
        {rows.map(({ page, depth }, i) => {
          const folder = !!page.children;
          const expanded = folder ? open.has(page.id) : undefined;
          return (
            <div key={page.id} role="none" className="kdt-node">
              <div
                className="kdt-row"
                data-current={page.id === current ? "" : undefined}
                style={{ marginLeft: depth * 16 }}
              >
                <div
                  ref={(el) => {
                    if (el) refs.current.set(page.id, el);
                    else refs.current.delete(page.id);
                  }}
                  role="treeitem"
                  aria-level={depth + 1}
                  aria-expanded={expanded}
                  aria-selected={page.id === current}
                  aria-current={page.id === current ? "page" : undefined}
                  tabIndex={page.id === tabStop ? 0 : -1}
                  data-kesai-item=""
                  className="kdt-item"
                  onClick={() => choose(page.id)}
                  onFocus={() => setStop(page.id)}
                  aria-keyshortcuts="Shift+F10 +"
                  onKeyDown={(e) => onKeyDown(e, i)}
                  onContextMenu={
                    onMenu
                      ? (e) => {
                          e.preventDefault();
                          onMenu(page.id);
                        }
                      : undefined
                  }
                >
                  {/* Pointer-only toggle: the keyboard uses Right and Left on the row. */}
                  <span
                    aria-hidden="true"
                    className="kdt-mark"
                    onClick={
                      folder
                        ? (e) => {
                            e.stopPropagation();
                            toggle(page.id);
                          }
                        : undefined
                    }
                  >
                    {!folder ? (
                      <Dot size={20} strokeWidth={2.5} />
                    ) : expanded ? (
                      <ChevronDown size={18} />
                    ) : (
                      <ChevronRight size={18} />
                    )}
                  </span>
                  <span aria-hidden="true" className="kdt-emoji">
                    {page.emoji}
                  </span>
                  <span className="kdt-title">{page.title}</span>
                </div>
                {/* Pointer shortcuts: a tree may hold only treeitems, so keys cover them on the row. */}
                <span className="kdt-tools" aria-hidden="true">
                  <button
                    type="button"
                    tabIndex={-1}
                    aria-label={`Menu for ${page.title}`}
                    onClick={() => onMenu?.(page.id)}
                  >
                    <EllipsisVertical size={20} strokeWidth={1.75} />
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    aria-label={`Add a page under ${page.title}`}
                    onClick={() => onAddChild?.(page.id)}
                  >
                    <Plus size={20} strokeWidth={1.75} />
                  </button>
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

export default PageTree;
