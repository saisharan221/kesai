import {
  IconApi,
  IconArrowUpRight,
  IconCheck,
  IconChevronDown,
  IconMinus,
  IconPencil,
  IconPlus,
} from "@tabler/icons-react";

// SPDX-License-Identifier: MIT
// Behaviour modelled on Twenty (AGPL-3.0); no Twenty code
//
// A dense, spreadsheet-like table of records: a checkbox column with select-all, one column
// per field (each header with a field-type icon), the record's name as a chip link with a
// letter avatar, typed cells, an Add New row and a footer that aggregates each column.
// Clicking a cell soft-focuses it; the arrow keys then move that focus from cell to cell.
//
// Usage — works with no props at all (shipped example content, no handlers):
//
//   import { RecordTable } from "@/components/twenty-record-table";
//
//   <div style={{ height: 600 }}>
//     <RecordTable
//       columns={columns}          // optional: [{ key: "name", label: "Name", icon, type: "record", width: 180 }, …]
//       rows={rows}                // optional: [{ id: "acme", name: "Acme", … }, …]
//       selected={ids}             // optional, controlled selection
//       onSelectedChange={setIds}
//       onRun={(value, row) => …}  // "open:<id>" from a record chip, "add" from Add New
//     />
//   </div>
//
// Every action also dispatches a bubbling `kesai:run` CustomEvent ({ detail: { value } }) from
// the table root. Semantics: a real <table role="grid"> with column headers; every row's
// checkbox is named after its record; record links and checkboxes stay in the Tab order.
//
// Styling ships with the kit (a scoped <style> keyed on `.krt`), so the table looks the same
// in any host app. Pass theme="host" to map it onto the host's shadcn tokens instead.

import * as React from "react";

import {
  aggregateOf,
  avatarVars,
  defaultRecordTableColumns,
  defaultRecordTableRows,
  type RecordTableColumn,
  type RecordTableRow,
} from "./twenty-record-table-data";

export type {
  RecordAggregate,
  RecordFieldType,
  RecordTableColumn,
  RecordTableIcon,
  RecordTableRow,
} from "./twenty-record-table-data";
export { defaultRecordTableColumns, defaultRecordTableRows } from "./twenty-record-table-data";

export type RecordTableTheme = "twenty" | "host";

export interface RecordTableProps {
  columns?: RecordTableColumn[];
  rows?: RecordTableRow[];
  /** The table's accessible name. */
  label?: string;
  /** Selected row ids (controlled). Leave out to let the table keep its own selection. */
  selected?: string[];
  onSelectedChange?: (ids: string[]) => void;
  /** "open:<id>" when a record chip is clicked, "add" from Add New, "add-column" from "+". */
  onRun?: (value: string, row?: RecordTableRow) => void;
  /**
   * How the Kesai verifier reproduces the captured focus state: a click target and the keys
   * pressed after it, as JSON on the root (`data-kesai-focus-cell`). Defaults to the shipped
   * content's recipe when the shipped rows are used.
   */
  focusCellRecipe?: { click: string; keys: string[] } | null;
  /** "twenty" (default): the measured Twenty look. "host": the host's shadcn tokens. */
  theme?: RecordTableTheme;
  className?: string;
}

type Cell = { row: number; col: number };

const sameCell = (a: Cell | null, b: Cell | null) =>
  !!a && !!b && a.row === b.row && a.col === b.col;

/* -------------------------------------------------------------------------- */
/* Scoped styles                                                              */
/* -------------------------------------------------------------------------- */
// Unlayered CSS, so it outranks Tailwind's layers. Every value reads from a --krt-* variable.
// Deviation from the reference: muted text (header labels, Add New, footer labels) is #6e6e6e
// (dark #8f8f8f) rather than #999999 / #818181, so it meets 4.5:1.

const VARS_LIGHT = `
  --krt-bg: #ffffff;
  --krt-border: #f1f1f1;
  --krt-text: #333333;
  --krt-text-secondary: #666666;
  --krt-text-muted: #6e6e6e;
  --krt-icon-muted: #999999;
  --krt-icon-light: #b3b3b3;
  --krt-tint: color(display-p3 0 0 0 / 0.039);
  --krt-tint-lighter: color(display-p3 0 0 0 / 0.02);
  --krt-pill-border: #d6d6d6;
  --krt-selected: color(display-p3 0.971 0.977 0.998);
  --krt-frame: color(display-p3 0.8 0.8 0.8);
  --krt-focus: color(display-p3 0.569 0.639 0.916);
  --krt-accent: #3e63dd;
  --krt-on-accent: #ffffff;`;

const VARS_DARK = `
  --krt-bg: #171717;
  --krt-border: #1d1d1d;
  --krt-text: #ebebeb;
  --krt-text-secondary: #b3b3b3;
  --krt-text-muted: #8f8f8f;
  --krt-icon-muted: #818181;
  --krt-icon-light: #666666;
  --krt-tint: color(display-p3 1 1 1 / 0.059);
  --krt-tint-lighter: color(display-p3 1 1 1 / 0.031);
  --krt-pill-border: #333333;
  --krt-selected: color(display-p3 0.081 0.089 0.144);
  --krt-frame: color(display-p3 0.298 0.298 0.298);
  --krt-focus: color(display-p3 0.285 0.362 0.674);
  --krt-accent: #3e63dd;
  --krt-on-accent: #ffffff;`;

const VARS_HOST = `
  --krt-bg: var(--background, #ffffff);
  --krt-border: var(--border, #e5e5e5);
  --krt-text: var(--foreground, #0a0a0a);
  --krt-text-secondary: var(--muted-foreground, #737373);
  --krt-text-muted: var(--muted-foreground, #737373);
  --krt-icon-muted: var(--muted-foreground, #737373);
  --krt-icon-light: var(--muted-foreground, #737373);
  --krt-tint: color-mix(in oklab, var(--accent, #f5f5f5) 60%, transparent);
  --krt-tint-lighter: color-mix(in oklab, var(--accent, #f5f5f5) 40%, transparent);
  --krt-pill-border: var(--border, #e5e5e5);
  --krt-selected: var(--accent, #f5f5f5);
  --krt-frame: var(--input, #e5e5e5);
  --krt-focus: var(--ring, #a1a1a1);
  --krt-accent: var(--primary, #171717);
  --krt-on-accent: var(--primary-foreground, #fafafa);
  --krt-font-family: var(--font-sans, inherit);`;

const TWENTY = `.krt:not([data-kesai-theme="host"])`;
const PHONE = "@media (max-width: 767.98px)";

const KIT_CSS = `
.krt {${VARS_LIGHT}
  --krt-font-family: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --krt-font-size: 13px;
  --krt-row: 32px;
  --krt-avatar: 14px;
}
.dark ${TWENTY} {${VARS_DARK}
}
@media (prefers-color-scheme: dark) {
  :root:not(.light):not(.dark) ${TWENTY} {${VARS_DARK}
  }
}
.krt[data-kesai-theme="host"] {${VARS_HOST}
}

.krt {
  position: relative; box-sizing: border-box; width: 100%; height: 100%; overflow: auto;
  background: var(--krt-bg); color: var(--krt-text);
  font-family: var(--krt-font-family); font-size: var(--krt-font-size); font-weight: 400;
  line-height: normal; letter-spacing: normal; text-align: left;
  -webkit-font-smoothing: antialiased;
}
.krt *, .krt *::before, .krt *::after { box-sizing: border-box; }
.krt table {
  table-layout: fixed; border-collapse: separate; border-spacing: 0; margin: 0;
  font: inherit; color: inherit;
}
.krt th, .krt td {
  height: var(--krt-row); padding: 0; margin: 0; vertical-align: middle;
  background-color: var(--krt-bg); font: inherit; color: inherit; text-align: left;
  border: 0 solid var(--krt-border); white-space: nowrap; overflow: hidden;
}
.krt svg { flex: none; display: block; }
.krt .krt-gutter { width: 12px; }
.krt .krt-cb { width: 28px; }
.krt .krt-plus { width: 32px; }
.krt .krt-th-field { width: var(--krt-w); }

/* header + body grid lines */
.krt thead tr > :not(.krt-gutter), .krt tbody tr.krt-row > :not(.krt-gutter) {
  border-bottom-width: 1px; height: calc(var(--krt-row) + 1px);
}
.krt thead .krt-th-field, .krt tbody .krt-field { border-right-width: 1px; }

/* header cells */
.krt .krt-head {
  display: flex; align-items: center; gap: 4px; height: 100%; padding: 0 8px; min-width: 0;
  color: var(--krt-text-muted); font-weight: 500;
}
.krt .krt-head svg { color: var(--krt-icon-muted); }
.krt .krt-head span { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.krt .krt-icon-button {
  display: flex; align-items: center; justify-content: center; width: 100%; height: 100%;
  padding: 0; margin: 0; border: 0; background: transparent; color: var(--krt-icon-muted);
  cursor: pointer; font: inherit;
}

/* checkboxes: a native input drawn as a 14px square in a 24px hit box */
.krt .krt-check { position: relative; display: flex; width: 24px; height: 24px; margin: 0 auto; align-items: center; justify-content: center; }
.krt .krt-check input {
  appearance: none; -webkit-appearance: none; display: block; width: 14px; height: 14px;
  margin: 0; padding: 0; border: 1px solid var(--krt-text-secondary); border-radius: 4px;
  background: transparent; cursor: pointer;
}
.krt .krt-check input:checked, .krt .krt-check input:indeterminate {
  background: var(--krt-accent); border-color: var(--krt-accent);
}
.krt .krt-check input:focus-visible { outline: 2px solid var(--krt-focus); outline-offset: 2px; }
.krt .krt-check svg {
  position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%);
  color: var(--krt-on-accent); pointer-events: none;
}

/* body rows */
.krt tr.krt-row:hover > :not(.krt-gutter) { background-image: linear-gradient(var(--krt-tint), var(--krt-tint)); }
.krt tr.krt-row[data-state="selected"] > :not(.krt-gutter) { background-color: var(--krt-selected); background-image: none; }
.krt .krt-field { position: relative; cursor: default; outline: none; }
.krt .krt-content {
  position: relative; z-index: 1; display: flex; align-items: center; gap: 4px;
  height: 100%; min-width: 0; padding-left: 8px; overflow: hidden;
}
.krt .krt-text { min-width: 0; overflow: hidden; text-overflow: ellipsis; }

/* hover frame (pointer, or the last clicked cell) and soft-focus frame */
.krt .krt-frame {
  position: absolute; inset: 0; z-index: 0; display: none;
  border: 1px solid var(--krt-frame); border-radius: 8px; background: var(--krt-bg);
}
.krt .krt-field:hover > .krt-frame, .krt .krt-field[data-last] > .krt-frame { display: block; }
.krt .krt-field[data-highlighted] > .krt-frame { display: block; border-color: var(--krt-focus); }
.krt .krt-cell-action {
  position: absolute; z-index: 2; right: 6px; top: 50%; transform: translateY(-50%);
  display: none; align-items: center; justify-content: center; width: 20px; height: 20px;
  border: 1px solid transparent; border-radius: 5px; color: var(--krt-text-secondary);
}
.krt .krt-field:hover > .krt-cell-action, .krt .krt-field[data-last] > .krt-cell-action { display: flex; }

/* record chip */
.krt .krt-chip {
  display: inline-flex; align-items: center; gap: 4px; height: 20px; max-width: 100%;
  padding: 4px; border-radius: 4px; background: var(--krt-tint); color: var(--krt-text);
  text-decoration: none; font: inherit;
}
.krt .krt-chip:focus-visible, .krt .krt-pill:focus-visible, .krt .krt-add:focus-visible, .krt .krt-icon-button:focus-visible {
  outline: 2px solid var(--krt-focus); outline-offset: 1px;
}
.krt .krt-avatar {
  display: flex; flex: none; align-items: center; justify-content: center;
  width: var(--krt-avatar); height: var(--krt-avatar); border-radius: 4px;
  background: var(--krt-avatar-bg); color: var(--krt-avatar-fg); font-size: 10px; font-weight: 500;
  line-height: 1;
}
.dark ${TWENTY} .krt-avatar { background: var(--krt-avatar-bg-dark); color: var(--krt-avatar-fg-dark); }
@media (prefers-color-scheme: dark) {
  :root:not(.light):not(.dark) ${TWENTY} .krt-avatar { background: var(--krt-avatar-bg-dark); color: var(--krt-avatar-fg-dark); }
}
.krt[data-kesai-theme="host"] .krt-avatar { background: var(--muted, #f5f5f5); color: var(--foreground, #0a0a0a); }

/* link pill */
.krt .krt-pill {
  display: inline-flex; align-items: center; gap: 4px; height: 20px; min-width: 0; max-width: 100%;
  padding: 4px 8px; border: 1px solid var(--krt-pill-border); border-radius: 999px;
  background: var(--krt-tint-lighter); color: var(--krt-text); text-decoration: none; font: inherit;
}
.krt .krt-pill span { min-width: 0; overflow: hidden; text-overflow: ellipsis; }

/* Add New row and footer */
.krt tr.krt-add-row > * { border-bottom-width: 1px; }
.krt tr.krt-add-row > .krt-gutter { border-bottom-width: 0; }
.krt .krt-add-icon { display: flex; justify-content: center; color: var(--krt-icon-light); }
.krt .krt-add {
  display: flex; align-items: center; width: 100%; height: 100%; padding: 0 8px; margin: 0;
  border: 0; background: transparent; color: var(--krt-text-muted); font: inherit; cursor: pointer;
  text-align: left;
}
.krt .krt-foot {
  display: flex; align-items: center; gap: 4px; height: 100%; padding: 0 8px; min-width: 0;
  font-weight: 500;
}
.krt .krt-foot-label { min-width: 0; overflow: hidden; text-overflow: ellipsis; color: var(--krt-text-muted); }
.krt .krt-foot-value { flex: none; color: var(--krt-text); }
.krt .krt-foot svg { margin-left: auto; color: var(--krt-icon-muted); }
.krt .krt-add .krt-add-icon { display: none; }

/* phone: no checkbox column or footer; a little larger */
${PHONE} {
  .krt { --krt-font-size: 14px; --krt-row: 34.5px; --krt-avatar: 15px; }
  .krt .krt-cb, .krt tfoot { display: none; }
  .krt .krt-th-field { width: var(--krt-pw, var(--krt-w)); }
  .krt .krt-add { padding-left: 7px; gap: 17px; }
  .krt .krt-add .krt-add-icon { display: flex; }
}
`;

/** The shipped content's focus recipe: click Aarhus, Escape, Arrow Left → row 2's Linkedin. */
const DEFAULT_FOCUS_RECIPE = { click: "text=Aarhus", keys: ["Escape", "ArrowLeft"] };

function run(root: HTMLElement | null, value: string) {
  root?.dispatchEvent(new CustomEvent("kesai:run", { bubbles: true, detail: { value } }));
}

function FieldContent({ column, row }: { column: RecordTableColumn; row: RecordTableRow }) {
  const value = row[column.key] ?? "";
  if (column.type === "record") return null; // rendered by the row (it needs the run handler)
  if (!value) return null;
  if (column.type === "link") {
    const href = /^https?:\/\//.test(value) ? value : `https://${value}`;
    return (
      <a className="krt-pill" href={href} target="_blank" rel="noreferrer noopener">
        <span>{value}</span>
      </a>
    );
  }
  if (column.type === "actor") {
    return (
      <>
        <IconApi size={14} stroke={2} aria-hidden="true" />
        <span className="krt-text">{value}</span>
      </>
    );
  }
  return <span className="krt-text">{value}</span>;
}

function Checkbox({
  label,
  checked,
  indeterminate = false,
  onChange,
}: {
  label: string;
  checked: boolean;
  indeterminate?: boolean;
  onChange: () => void;
}) {
  const ref = React.useRef<HTMLInputElement>(null);
  React.useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate;
  }, [indeterminate]);
  return (
    <span className="krt-check">
      <input ref={ref} type="checkbox" aria-label={label} checked={checked} onChange={onChange} />
      {indeterminate ? (
        <IconMinus size={10} stroke={2.5} aria-hidden="true" />
      ) : checked ? (
        <IconCheck size={10} stroke={2.5} aria-hidden="true" />
      ) : null}
    </span>
  );
}

export function RecordTable({
  columns = defaultRecordTableColumns,
  rows = defaultRecordTableRows,
  label = "Records",
  selected: selectedProp,
  onSelectedChange,
  onRun,
  focusCellRecipe,
  theme = "twenty",
  className,
}: RecordTableProps) {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const [ownSelected, setOwnSelected] = React.useState<string[]>([]);
  const selected = selectedProp ?? ownSelected;
  const selectedSet = React.useMemo(() => new Set(selected), [selected]);
  const [focus, setFocus] = React.useState<Cell | null>(null);
  const [last, setLast] = React.useState<Cell | null>(null);

  const setSelected = (ids: string[]) => {
    if (selectedProp === undefined) setOwnSelected(ids);
    onSelectedChange?.(ids);
  };
  const toggleRow = (id: string) =>
    setSelected(selectedSet.has(id) ? selected.filter((s) => s !== id) : [...selected, id]);
  const allSelected = rows.length > 0 && rows.every((r) => selectedSet.has(r.id));
  const someSelected = !allSelected && rows.some((r) => selectedSet.has(r.id));
  const toggleAll = () => setSelected(allSelected ? [] : rows.map((r) => r.id));

  const fire = (value: string, row?: RecordTableRow) => {
    run(rootRef.current, value);
    onRun?.(value, row);
  };

  const cellEl = (c: Cell) =>
    rootRef.current?.querySelector<HTMLElement>(`[data-krt-cell="${c.row}:${c.col}"]`) ?? null;

  const focusCell = (c: Cell) => {
    setFocus(c);
    cellEl(c)?.focus({ preventScroll: false });
  };

  // A click outside the table clears the soft focus and the last-clicked frame.
  React.useEffect(() => {
    const onDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setFocus(null);
        setLast(null);
      }
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, []);

  const onKeyDown = (e: React.KeyboardEvent<HTMLTableElement>) => {
    const target = (e.target as HTMLElement).closest<HTMLElement>("[data-krt-cell]");
    if (!target || !focus) return;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [0, -1],
      ArrowRight: [0, 1],
      ArrowUp: [-1, 0],
      ArrowDown: [1, 0],
    };
    if (e.key === "Escape") {
      // Leaves editing (none here) and keeps the cell soft-focused.
      e.preventDefault();
      return;
    }
    const d = moves[e.key];
    if (!d) return;
    e.preventDefault();
    const next = {
      row: Math.min(rows.length - 1, Math.max(0, focus.row + d[0])),
      col: Math.min(columns.length - 1, Math.max(0, focus.col + d[1])),
    };
    focusCell(next);
  };

  const widthSum = columns.reduce((n, c) => n + c.width, 12 + 28 + 32);
  const recipe =
    focusCellRecipe === undefined
      ? rows === defaultRecordTableRows
        ? DEFAULT_FOCUS_RECIPE
        : null
      : focusCellRecipe;

  return (
    <div
      ref={rootRef}
      className={className ? `krt ${className}` : "krt"}
      data-kesai-part="record-table"
      data-kesai-theme={theme}
      data-kesai-focus-cell={recipe ? JSON.stringify(recipe) : undefined}
    >
      <style href="kesai-twenty-record-table" precedence="medium">
        {KIT_CSS}
      </style>
      <table
        // biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: an interactive data grid (arrow keys move between cells)
        role="grid"
        aria-label={label}
        style={{ width: `max(100%, ${widthSum}px)` }}
        onKeyDown={onKeyDown}
      >
        <thead>
          <tr>
            <td className="krt-gutter" />
            <td className="krt-cb">
              <Checkbox
                label="Select all rows"
                checked={allSelected}
                indeterminate={someSelected}
                onChange={toggleAll}
              />
            </td>
            {columns.map((c) => {
              const Icon = c.icon;
              return (
                <th
                  key={c.key}
                  scope="col"
                  className="krt-th-field"
                  style={
                    {
                      "--krt-w": `${c.width}px`,
                      ...(c.phoneWidth ? { "--krt-pw": `${c.phoneWidth}px` } : {}),
                    } as React.CSSProperties
                  }
                >
                  <div className="krt-head" title={c.label}>
                    <Icon size={16} stroke={1.6} aria-hidden="true" />
                    <span>{c.label}</span>
                  </div>
                </th>
              );
            })}
            <td className="krt-plus">
              <button
                type="button"
                className="krt-icon-button"
                aria-label="Add a column"
                onClick={() => fire("add-column")}
              >
                <IconPlus size={16} stroke={1.6} aria-hidden="true" />
              </button>
            </td>
            <td />
          </tr>
        </thead>
        <tbody>
          {rows.map((row, ri) => {
            const name = String(row[columns.find((c) => c.type === "record")?.key ?? "name"] ?? "");
            const isSelected = selectedSet.has(row.id);
            return (
              <tr key={row.id} className="krt-row" data-state={isSelected ? "selected" : undefined}>
                <td className="krt-gutter" />
                <td className="krt-cb">
                  <Checkbox
                    label={`Select ${name || row.id}`}
                    checked={isSelected}
                    onChange={() => toggleRow(row.id)}
                  />
                </td>
                {columns.map((c, ci) => {
                  const cell = { row: ri, col: ci };
                  const highlighted = sameCell(focus, cell);
                  return (
                    // biome-ignore lint/a11y/useKeyWithClickEvents: the grid's own keydown handler moves focus between cells
                    <td
                      key={c.key}
                      className="krt-field"
                      tabIndex={-1}
                      data-kesai-item=""
                      data-krt-cell={`${ri}:${ci}`}
                      data-col={c.key}
                      data-highlighted={highlighted ? "" : undefined}
                      data-last={sameCell(last, cell) ? "" : undefined}
                      onClick={() => {
                        setLast(c.editable ? cell : null);
                        focusCell(cell);
                      }}
                    >
                      <div className="krt-frame" />
                      <div className="krt-content">
                        {c.type === "record" ? (
                          <a
                            className="krt-chip"
                            href={`#${row.id}`}
                            onClick={(e) => {
                              e.preventDefault();
                              fire(`open:${row.id}`, row);
                            }}
                          >
                            <span
                              className="krt-avatar"
                              aria-hidden="true"
                              style={avatarVars(name) as React.CSSProperties}
                            >
                              {(name.trim()[0] ?? "?").toUpperCase()}
                            </span>
                            <span className="krt-text">{name}</span>
                          </a>
                        ) : (
                          <FieldContent column={c} row={row} />
                        )}
                      </div>
                      {c.type === "record" ? (
                        <span className="krt-cell-action" aria-hidden="true">
                          <IconArrowUpRight size={14} stroke={1.6} />
                        </span>
                      ) : c.editable ? (
                        <span className="krt-cell-action" aria-hidden="true">
                          <IconPencil size={14} stroke={1.6} />
                        </span>
                      ) : null}
                    </td>
                  );
                })}
                <td />
                <td />
              </tr>
            );
          })}
          <tr className="krt-add-row">
            <td className="krt-gutter" />
            <td className="krt-cb">
              <span className="krt-add-icon">
                <IconPlus size={16} stroke={1.6} aria-hidden="true" />
              </span>
            </td>
            <td colSpan={columns.length + 2}>
              <button
                type="button"
                className="krt-add"
                style={{ width: columns[0]?.width ?? 180 }}
                onClick={() => fire("add")}
              >
                <span className="krt-add-icon">
                  <IconPlus size={16} stroke={1.6} aria-hidden="true" />
                </span>
                Add New
              </button>
            </td>
          </tr>
        </tbody>
        <tfoot>
          <tr>
            <td className="krt-gutter" />
            <td className="krt-cb" />
            {columns.map((c, ci) => {
              const agg = aggregateOf(c, rows);
              return (
                <td key={c.key}>
                  {ci === 0 && !agg ? (
                    <div className="krt-foot">
                      <span className="krt-foot-label">Calculate</span>
                      <IconChevronDown size={16} stroke={1.6} aria-hidden="true" />
                    </div>
                  ) : agg ? (
                    <div className="krt-foot">
                      <span className="krt-foot-label">{agg[0]}</span>
                      <span className="krt-foot-value">{agg[1]}</span>
                    </div>
                  ) : null}
                </td>
              );
            })}
            <td />
            <td />
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

export default RecordTable;
