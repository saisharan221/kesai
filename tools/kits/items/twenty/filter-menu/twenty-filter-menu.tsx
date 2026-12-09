"use client";
// The directive comes first on purpose: the shadcn CLI drops a comment block that opens a file,
// and the notice below has to reach your copy.
//
// SPDX-License-Identifier: MIT
// Behaviour modelled on Twenty (AGPL-3.0); no Twenty code
//
// A view bar's filter menu: a "Filter" button that drops a searchable list of the object's fields,
// split into the fields the view shows and the ones it hides, with "Search any field" and
// "Advanced filter" at the foot. Built on the Radix popover that shadcn/ui's `popover` wraps.
//
// Usage — works with no props at all (shipped example fields, no handlers):
//
//   import { FilterMenu } from "@/components/twenty-filter-menu";
//
//   <FilterMenu
//     fields={fields}                       // optional: [{ id, label, icon?, hidden? }, …]
//     onSelect={(field) => openValueStep(field)}
//   />
//
// Keyboard: Enter or Space on the button opens it with focus in the search field and the first
// row highlighted. Arrow Up/Down move the highlight (focus stays in the field; the field is a
// combobox whose aria-activedescendant follows the highlighted option). Enter chooses: it
// dispatches a bubbling `kesai:run` CustomEvent ({ detail: { value: field.id } }) on document,
// calls `onSelect`, and closes. Escape, the Close button, choosing and a click outside all close,
// and focus goes back to the Filter button.
//
// Styling ships with the kit (a scoped <style> keyed on `.kfm`), so the menu looks the same in any
// host app. Pass theme="host" to map it onto the host's shadcn tokens instead.

import "@fontsource-variable/inter";
import * as Popover from "@radix-ui/react-popover";
import { IconX } from "@tabler/icons-react";
import * as React from "react";

import {
  defaultFilterActions,
  defaultFilterFields,
  type FilterMenuField,
  filterSections,
  SEARCH_ANY_ID,
} from "./twenty-filter-menu-data";

export type { FilterMenuField, FilterMenuIcon } from "./twenty-filter-menu-data";
export { defaultFilterActions, defaultFilterFields } from "./twenty-filter-menu-data";

export type FilterMenuTheme = "twenty" | "host";

export interface FilterMenuProps {
  /** The fields to filter by. Default: a Companies object's twelve fields. */
  fields?: FilterMenuField[];
  /** The rows at the foot, always shown. Default: Search any field, Advanced filter. */
  actions?: FilterMenuField[];
  /** Called with the chosen field or action, after `kesai:run` is dispatched. */
  onSelect?: (field: FilterMenuField, query: string) => void;
  /** Controlled open state. Leave both out and the menu keeps it itself. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  defaultOpen?: boolean;
  /** The button's text. */
  label?: string;
  /** "twenty" (default): the measured Twenty look. "host": the host's shadcn tokens. */
  theme?: FilterMenuTheme;
  /** Extra classes on the Filter button. */
  className?: string;
}

// Every value reads from a --kfm-* variable defined on the panel and the button.
const VARS_LIGHT = `
  --kfm-bg: rgba(255, 255, 255, 0.5);
  --kfm-backdrop: blur(12px) saturate(2) contrast(0.5) brightness(1.3);
  --kfm-border: #ebebeb;
  --kfm-separator: #f1f1f1;
  --kfm-text-primary: #333333;
  --kfm-text-secondary: #666666;
  --kfm-text-tertiary: #999999;
  /* Section labels, the placeholder and the query after "·" are #999 / #b3b3b3 in the captures
     (2.8:1 and 2.1:1 on white). They use this darker grey instead, for 4.5:1. */
  --kfm-text-muted: #6e6e6e;
  --kfm-tint: rgba(0, 0, 0, 0.039);
  --kfm-tint-strong: rgba(0, 0, 0, 0.078);
  --kfm-accent: #3e63dd;
  --kfm-shadow: 2px 4px 16px 0 rgba(0, 0, 0, 0.161), 0 2px 4px 0 rgba(0, 0, 0, 0.078);`;

const VARS_DARK = `
  --kfm-bg: rgba(0, 0, 0, 0.5);
  --kfm-backdrop: blur(12px) saturate(2) contrast(1) brightness(1.3);
  --kfm-border: #222222;
  --kfm-separator: #1d1d1d;
  --kfm-text-primary: #ebebeb;
  --kfm-text-secondary: #b3b3b3;
  --kfm-text-tertiary: #818181;
  --kfm-text-muted: #8f8f8f;
  --kfm-tint: rgba(255, 255, 255, 0.059);
  --kfm-tint-strong: rgba(255, 255, 255, 0.102);
  --kfm-accent: #3e63dd;
  --kfm-shadow: 2px 4px 16px 0 rgba(0, 0, 0, 0.16), 0 2px 4px 0 rgba(0, 0, 0, 0.08);`;

const VARS_P3 = `
  .kfm:not([data-kesai-theme="host"]) { --kfm-bg: color(display-p3 1 1 1 / 0.5); --kfm-tint: color(display-p3 0 0 0 / 0.039); }
  .kfm-trigger:not([data-kesai-theme="host"]) { --kfm-tint-strong: color(display-p3 0 0 0 / 0.078); }
  .dark .kfm:not([data-kesai-theme="host"]) { --kfm-bg: color(display-p3 0 0 0 / 0.5); --kfm-tint: color(display-p3 1 1 1 / 0.059); }
  .dark .kfm-trigger:not([data-kesai-theme="host"]) { --kfm-tint-strong: color(display-p3 1 1 1 / 0.102); }`;

const VARS_HOST = `
  --kfm-bg: color-mix(in oklab, var(--popover, #fff) 85%, transparent);
  --kfm-backdrop: blur(12px);
  --kfm-border: var(--border, #e5e5e5);
  --kfm-separator: var(--border, #e5e5e5);
  --kfm-text-primary: var(--popover-foreground, #0a0a0a);
  --kfm-text-secondary: color-mix(in oklab, var(--muted-foreground, #737373) 85%, var(--foreground, #0a0a0a));
  --kfm-text-tertiary: var(--muted-foreground, #737373);
  --kfm-text-muted: color-mix(in oklab, var(--muted-foreground, #737373) 85%, var(--foreground, #0a0a0a));
  --kfm-tint: var(--accent, #f5f5f5);
  --kfm-tint-strong: var(--accent, #f5f5f5);
  --kfm-accent: var(--ring, #a1a1a1);
  --kfm-font-family: var(--font-sans, inherit);`;

// Sizes are multiples of --kfm-u. Twenty's phone capture (390×844) measures every metric at
// 14/13 of desktop, so the unit grows on a phone.
const VARS_METRICS = `
  --kfm-u: 1px;
  --kfm-font-family: "Inter Variable", Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;`;

const ROOTS = ".kfm, .kfm-trigger";
const TWENTY = `.kfm:not([data-kesai-theme="host"]), .kfm-trigger:not([data-kesai-theme="host"])`;
const PHONE = "@media (max-width: 767.98px)";
const u = (n: number) => `calc(${n} * var(--kfm-u))`;

const KIT_CSS = `
${ROOTS} {${VARS_LIGHT}${VARS_METRICS}
}
.dark :is(${TWENTY}) {${VARS_DARK}
}
@media (prefers-color-scheme: dark) {
  :root:not(.light):not(.dark) :is(${TWENTY}) {${VARS_DARK}
  }
}
@supports (color: color(display-p3 1 1 1)) {${VARS_P3}
}
${PHONE} {
  ${ROOTS} { --kfm-u: calc(1px * 14 / 13); }
}
.kfm[data-kesai-theme="host"], .kfm-trigger[data-kesai-theme="host"] {${VARS_HOST}
}

/* the Filter button */
.kfm-trigger {
  display: inline-flex; align-items: center; justify-content: center; box-sizing: border-box;
  height: ${u(24)}; margin: 0; padding: 0 ${u(8)};
  border: 1px solid transparent; border-radius: ${u(16)};
  background: transparent; color: var(--kfm-text-secondary); box-shadow: none;
  font-family: var(--kfm-font-family); font-size: ${u(13)}; font-weight: 400; line-height: 1;
  white-space: nowrap; cursor: pointer; -webkit-font-smoothing: antialiased;
  transition: background-color 100ms ease;
}
.kfm-trigger:hover, .kfm-trigger[data-state="open"] { background: var(--kfm-tint-strong); }
.kfm-trigger:focus-visible { outline: 2px solid var(--kfm-accent); outline-offset: 1px; }

/* the panel */
.kfm {
  display: flex; flex-direction: column; box-sizing: border-box; z-index: 50;
  max-height: var(--radix-popover-content-available-height, 100vh); margin: 0; padding: 0;
  border: 0; border-radius: ${u(16)};
  background: var(--kfm-bg); color: var(--kfm-text-secondary);
  -webkit-backdrop-filter: var(--kfm-backdrop); backdrop-filter: var(--kfm-backdrop);
  /* the 1px border sits outside the 320px box (outer 322×606), drawn as a ring */
  box-shadow: 0 0 0 1px var(--kfm-border), var(--kfm-shadow); overflow: hidden; outline: none;
  font-family: var(--kfm-font-family); font-size: ${u(13)}; font-weight: 400;
  line-height: normal; letter-spacing: normal; text-align: left;
}
.kfm *, .kfm *::before, .kfm *::after { box-sizing: border-box; }

.kfm .kfm-header {
  display: flex; flex: 0 0 auto; align-items: center; gap: ${u(3)};
  padding: ${u(4)}; border-bottom: 1px solid var(--kfm-separator);
}
.kfm .kfm-close {
  display: inline-flex; flex: 0 0 auto; align-items: center; justify-content: center;
  width: ${u(24)}; height: ${u(24)}; margin: 0; padding: 0;
  border: 1px solid transparent; border-radius: ${u(16)};
  background: transparent; color: var(--kfm-text-tertiary); cursor: pointer;
  transition: background-color 100ms ease;
}
.kfm .kfm-close:hover { background: var(--kfm-tint); }
.kfm .kfm-close:focus-visible { outline: 2px solid var(--kfm-accent); outline-offset: -1px; }
.kfm .kfm-close svg { width: ${u(14)}; height: ${u(14)}; }
.kfm .kfm-title {
  margin: 0; color: var(--kfm-text-primary); font-size: ${u(13)}; font-weight: 500;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}

.kfm .kfm-search { flex: 0 0 auto; padding: ${u(8)} 0; }
.kfm .kfm-input {
  display: block; width: 100%; height: ${u(20)}; margin: 0; padding: 0 ${u(8)};
  border: 0; border-radius: 0; background: transparent; box-shadow: none; outline: none;
  appearance: none; color: var(--kfm-text-primary);
  font-family: inherit; font-size: ${u(13)}; font-weight: 400; line-height: ${u(20)};
}
.kfm .kfm-input::placeholder { color: var(--kfm-text-muted); opacity: 1; }
.kfm .kfm-input:focus, .kfm .kfm-input:focus-visible { outline: none; box-shadow: none; }

.kfm .kfm-listbox { display: flex; flex: 1 1 auto; flex-direction: column; min-height: 0; }
.kfm .kfm-scroll { flex: 1 1 auto; min-height: 0; overflow-y: auto; }
.kfm .kfm-sep { height: 1px; flex: 0 0 auto; background: var(--kfm-separator); }
.kfm .kfm-label {
  padding: ${u(8)} ${u(8)} 0; color: var(--kfm-text-muted);
  font-size: ${u(11.05)}; font-weight: 600; line-height: ${u(12.155)};
}
.kfm .kfm-rows { display: flex; flex-direction: column; gap: ${u(2)}; padding: ${u(4)}; }
.kfm .kfm-footer { flex: 0 0 auto; display: flex; flex-direction: column; padding: ${u(4)}; }

.kfm .kfm-row {
  display: flex; align-items: center; gap: ${u(8)}; height: ${u(32)}; min-width: 0;
  padding: 0 ${u(4)}; border-radius: ${u(12)};
  color: var(--kfm-text-secondary); cursor: pointer; user-select: none;
  transition: background-color 75ms ease;
}
.kfm .kfm-row:hover, .kfm .kfm-row[data-highlighted="true"] { background: var(--kfm-tint); }
.kfm .kfm-row svg { flex: 0 0 auto; width: ${u(16)}; height: ${u(16)}; }
.kfm .kfm-row-label { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.kfm .kfm-query { color: var(--kfm-text-muted); }

@supports (corner-shape: squircle) {
  .kfm, .kfm .kfm-row, .kfm .kfm-close, .kfm-trigger { corner-shape: squircle; }
}
@media (prefers-reduced-motion: reduce) {
  .kfm .kfm-row, .kfm .kfm-close, .kfm-trigger { transition: none; }
}
`;

const STYLE_ID = "kesai-twenty-filter-menu";

/** The kit's styles, once per document (also rendered inline so SSR has them). */
function KitStyle() {
  return (
    <style href={STYLE_ID} precedence="medium">
      {KIT_CSS}
    </style>
  );
}

/** Whatever `onSelect` gets is also announced to the page as `kesai:run`. */
function dispatchRun(value: string) {
  document.dispatchEvent(new CustomEvent("kesai:run", { bubbles: true, detail: { value } }));
}

/** The panel's outer width: 320px (the captured box), or less when the button is near the left edge. */
const PANEL_WIDTH = 320;
const EDGE = 34;

export function FilterMenu({
  fields = defaultFilterFields,
  actions = defaultFilterActions,
  onSelect,
  open: openProp,
  onOpenChange,
  defaultOpen = false,
  label = "Filter",
  theme = "twenty",
  className,
}: FilterMenuProps) {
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
  const [highlight, setHighlight] = React.useState(0);
  const [width, setWidth] = React.useState(PANEL_WIDTH);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const baseId = React.useId().replace(/:/g, "");
  const listboxId = `${baseId}-listbox`;
  const titleId = `${baseId}-title`;
  const optionId = (row: FilterMenuField) => `${baseId}-option-${row.id}`;

  const sections = React.useMemo(() => filterSections(fields, query), [fields, query]);
  const rows = React.useMemo(
    () => [...sections.flatMap((s) => s.rows), ...actions],
    [sections, actions],
  );
  const active = rows[Math.min(highlight, rows.length - 1)];

  // Every opening starts fresh: empty search, first row highlighted, width fitted to the button.
  React.useLayoutEffect(() => {
    if (!open) return;
    setQuery("");
    setHighlight(0);
    const right = triggerRef.current?.getBoundingClientRect().right;
    setWidth(right ? Math.max(160, Math.min(PANEL_WIDTH, Math.round(right - EDGE))) : PANEL_WIDTH);
  }, [open]);

  // Keep the highlighted row in view.
  React.useEffect(() => {
    if (!open || !active) return;
    document.getElementById(optionId(active))?.scrollIntoView({ block: "nearest" });
  });

  const choose = (row: FilterMenuField | undefined) => {
    if (!row) return;
    dispatchRun(row.id);
    onSelect?.(row, query);
    setOpen(false);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const step = e.key === "ArrowDown" ? 1 : -1;
      setHighlight((h) => Math.max(0, Math.min(rows.length - 1, h + step)));
    } else if (e.key === "Home" && e.ctrlKey) {
      e.preventDefault();
      setHighlight(0);
    } else if (e.key === "End" && e.ctrlKey) {
      e.preventDefault();
      setHighlight(rows.length - 1);
    } else if (e.key === "Enter") {
      e.preventDefault();
      choose(active);
    }
  };

  const renderRow = (row: FilterMenuField) => {
    const Icon = row.icon;
    const on = row === active;
    return (
      // biome-ignore lint/a11y/useFocusableInteractive: a combobox option; focus stays in the search field
      // biome-ignore lint/a11y/useKeyWithClickEvents: the search field's keydown chooses (Enter)
      <div
        key={row.id}
        id={optionId(row)}
        role="option"
        aria-selected={on}
        data-kesai-item=""
        data-highlighted={on ? "true" : undefined}
        className="kfm-row"
        // Keep focus in the search field.
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => choose(row)}
      >
        {Icon ? <Icon size={16} stroke={1.6} aria-hidden /> : null}
        <span className="kfm-row-label">
          {row.label}
          {row.id === SEARCH_ANY_ID && query ? <span className="kfm-query"> · {query}</span> : null}
        </span>
      </div>
    );
  };

  const themeAttr = theme === "host" ? "host" : undefined;

  return (
    <>
      <KitStyle />
      <Popover.Root open={open} onOpenChange={setOpen}>
        {/* No asChild: the shadcn CLI rewrites it for Base UI projects. Trigger is the button. */}
        <Popover.Trigger
          ref={triggerRef}
          type="button"
          className={className ? `kfm-trigger ${className}` : "kfm-trigger"}
          data-kesai-trigger=""
          data-kesai-theme={themeAttr}
        >
          {label}
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            side="bottom"
            align="end"
            sideOffset={8}
            collisionPadding={8}
            aria-labelledby={titleId}
            className="kfm"
            data-kesai-part="filter-menu"
            data-kesai-theme={themeAttr}
            style={{ width }}
            onOpenAutoFocus={(e) => {
              e.preventDefault();
              inputRef.current?.focus();
            }}
          >
            <div className="kfm-header">
              <Popover.Close className="kfm-close" aria-label="Close">
                <IconX aria-hidden stroke={1.6} />
              </Popover.Close>
              <h2 id={titleId} className="kfm-title">
                {label}
              </h2>
            </div>
            <div className="kfm-search">
              <input
                ref={inputRef}
                className="kfm-input"
                data-kesai-input=""
                type="text"
                role="combobox"
                aria-label="Search fields"
                aria-expanded="true"
                aria-controls={listboxId}
                aria-autocomplete="list"
                aria-activedescendant={active ? optionId(active) : undefined}
                autoComplete="off"
                spellCheck={false}
                placeholder="Search fields"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setHighlight(0);
                }}
                onKeyDown={onKeyDown}
              />
            </div>
            <div className="kfm-sep" aria-hidden="true" />
            <div id={listboxId} role="listbox" aria-label="Fields" className="kfm-listbox">
              <div className="kfm-scroll">
                {sections.map((s) => (
                  <React.Fragment key={s.key}>
                    {/* biome-ignore lint/a11y/useSemanticElements: an option group inside a listbox; a fieldset is not allowed there */}
                    <div role="group" aria-labelledby={`${baseId}-${s.key}`}>
                      <div id={`${baseId}-${s.key}`} className="kfm-label">
                        {s.title}
                      </div>
                      <div className="kfm-rows">{s.rows.map(renderRow)}</div>
                    </div>
                    <div className="kfm-sep" aria-hidden="true" />
                  </React.Fragment>
                ))}
              </div>
              {/* biome-ignore lint/a11y/useSemanticElements: an option group inside a listbox; a fieldset is not allowed there */}
              <div role="group" aria-label="More options" className="kfm-footer">
                {actions.map(renderRow)}
              </div>
            </div>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </>
  );
}

export default FilterMenu;
