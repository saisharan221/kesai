import { Check, ChevronRight, Funnel, Plus } from "lucide-react";

// SPDX-License-Identifier: MIT
// Behaviour modelled on Formbricks (AGPL-3.0); no Formbricks code
//
// Response filter menu: a funnel button and the menu under it, with Status, Date and Tags submenus
// of checkbox items and an "Advanced filter" row. Built from a written spec, self-contained.
//
// Usage: works with no props:
//
//   import { ResponseFilter } from "@/components/formbricks-response-filter";
//
//   <ResponseFilter />
//
// Choosing a leaf dispatches a bubbling `kesai:run` CustomEvent ({ detail: { value } }) on
// `document`, then calls `onSelect(value)`. Values are "status:completed", "date:today",
// "tags:bug", "advanced-filter" and so on. The kit keeps the ticked set and reports it to
// `onChange`. Pass `filters` to change the submenus.
//
// Keyboard: Enter, Space or Arrow Down on the button opens on the first row; Arrow Up/Down move
// (wrapping), Home/End jump, Tab steps through the rows; Enter or Arrow Right opens a submenu, Arrow Left leaves it; Escape
// closes and returns focus to the button.
//
// Light only, like the product. One deliberate difference: a keyboard-focused row adds a 2px bar
// on its left edge, so focus shows at 3:1.
import * as React from "react";
import { createPortal } from "react-dom";

export interface FilterGroup {
  id: string;
  label: string;
  options: { id: string; label: string }[];
}

const opts = (...labels: string[]) =>
  labels.map((label) => ({ id: label.toLowerCase().replaceAll(" ", "-"), label }));

export const DEFAULT_FILTERS: FilterGroup[] = [
  { id: "status", label: "Status", options: opts("Completed", "Partial") },
  {
    id: "date",
    label: "Date",
    options: opts("Today", "Yesterday", "Last 7 days", "Last 30 days", "Last 90 days"),
  },
  { id: "tags", label: "Tags", options: opts("bug", "feature-request", "praise", "churn-risk") },
];

export interface ResponseFilterProps {
  filters?: FilterGroup[];
  onSelect?: (value: string) => void;
  onChange?: (selected: string[]) => void;
  /** State targets for a visual check, state → row id, set as `data-kesai-target`. */
  targets?: Partial<Record<string, string>>;
  className?: string;
}

// Unlayered CSS, so it outranks Tailwind's layers (including `* { border-color }`).
const KIT_CSS = `
.kfrf-trigger, .kfrf-menu {
  box-sizing: border-box; margin: 0;
  font-family: Inter, system-ui, sans-serif; font-size: 14px; line-height: 20px; font-weight: 400;
  -webkit-font-smoothing: auto; -moz-osx-font-smoothing: auto; color-scheme: light;
}
.kfrf-trigger {
  display: inline-flex; align-items: center; justify-content: center; width: 36px; height: 36px;
  padding: 0; background: transparent; border: 1px solid #e2e8f0; border-radius: 8px;
  color: #0f172a; cursor: pointer;
}
.kfrf-trigger:hover { background: #f1f5f9; }
.kfrf-trigger:focus-visible { outline: 2px solid #62748e; outline-offset: 2px; }
.kfrf-trigger svg { width: 16px; height: 16px; }
.kfrf-menu {
  position: fixed; z-index: 50; width: 208px; padding: 4px; background: #fff;
  border: 1px solid #e2e8f0; border-radius: 8px; box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
  outline: none; text-align: left;
}
.kfrf-menu * { box-sizing: border-box; }
.kfrf-label {
  height: 28px; padding: 6px 8px; font-size: 12px; line-height: 16px; font-weight: 600;
  color: #0f172a;
}
.kfrf-item {
  display: flex; align-items: center; gap: 8px; height: 32px; padding: 6px 8px;
  border-radius: 8px; color: #30353f; white-space: nowrap; cursor: pointer; user-select: none;
  outline: none;
}
.kfrf-item span { flex: 1; overflow: hidden; text-overflow: ellipsis; }
.kfrf-item svg { width: 16px; height: 16px; flex: none; }
.kfrf-item[data-highlighted] { background: #f1f5f9; }
.kfrf-item:focus-visible:not([data-pointer]) { box-shadow: inset 2px 0 0 0 #62748e; }
.kfrf-rule { height: 1px; margin: 4px -4px; background: #e2e8f0; border: 0; }
`;

const ADVANCED = "advanced-filter";

export function ResponseFilter({
  filters = DEFAULT_FILTERS,
  onSelect,
  onChange,
  targets,
  className,
}: ResponseFilterProps) {
  const [open, setOpen] = React.useState(false);
  // The highlighted root row, the open submenu and the highlighted submenu row (-1: none).
  const [row, setRow] = React.useState(-1);
  const [sub, setSub] = React.useState(-1);
  const [leaf, setLeaf] = React.useState(-1);
  const [byPointer, setByPointer] = React.useState(false);
  const [selected, setSelected] = React.useState<string[]>([]);
  const [pos, setPos] = React.useState<{ top: number; left: number } | null>(null);
  const [subPos, setSubPos] = React.useState<{ top: number; left: number } | null>(null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const menuRef = React.useRef<HTMLDivElement>(null);
  const subRef = React.useRef<HTMLDivElement>(null);
  const rowRefs = React.useRef<(HTMLDivElement | null)[]>([]);
  const leafRefs = React.useRef<(HTMLDivElement | null)[]>([]);
  const id = React.useId();
  const count = filters.length + 1;
  const group = filters[sub];

  const close = (refocus: boolean) => {
    setOpen(false);
    setRow(-1);
    setSub(-1);
    setLeaf(-1);
    setPos(null);
    setSubPos(null);
    if (refocus) triggerRef.current?.focus();
  };
  const closeRef = React.useRef(close);
  closeRef.current = close;

  const openAt = (index: number) => {
    setByPointer(false);
    setRow(index);
    setOpen(true);
  };

  // Below the button with left edges aligned; the submenu beside its row, flipped when cramped.
  React.useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const t = triggerRef.current?.getBoundingClientRect();
      const m = menuRef.current;
      if (!t || !m) return;
      const h = m.offsetHeight;
      const up = t.bottom + 4 + h > window.innerHeight && t.top - 4 - h > 0;
      setPos({
        top: up ? t.top - 4 - h : t.bottom + 4,
        left: Math.max(8, Math.min(t.left, window.innerWidth - m.offsetWidth - 8)),
      });
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open]);

  React.useLayoutEffect(() => {
    const anchor = rowRefs.current[sub]?.getBoundingClientRect();
    const m = menuRef.current?.getBoundingClientRect();
    const s = subRef.current;
    if (!pos || !anchor || !m || !s) {
      setSubPos(null);
      return;
    }
    const right = m.right - 3;
    const fits = right + s.offsetWidth <= window.innerWidth - 8;
    setSubPos({
      left: fits ? right : Math.max(8, m.left - s.offsetWidth + 3),
      top: Math.max(8, Math.min(anchor.top + 2, window.innerHeight - s.offsetHeight - 8)),
    });
  }, [sub, pos]);

  // Focus follows the highlight; no highlight (opened by pointer) focuses the menu itself.
  const placed = pos !== null;
  const subPlaced = subPos !== null;
  React.useEffect(() => {
    if (!placed) return;
    const el =
      leaf >= 0
        ? subPlaced
          ? leafRefs.current[leaf]
          : null
        : row >= 0
          ? rowRefs.current[row]
          : menuRef.current;
    el?.focus({ preventScroll: true });
  }, [placed, subPlaced, row, leaf]);

  React.useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if ([menuRef, subRef, triggerRef].some((r) => r.current?.contains(t))) return;
      closeRef.current(false);
    };
    document.addEventListener("pointerdown", onDown, true);
    return () => document.removeEventListener("pointerdown", onDown, true);
  }, [open]);

  const run = (value: string) => {
    if (value !== ADVANCED) {
      const next = selected.includes(value)
        ? selected.filter((v) => v !== value)
        : [...selected, value];
      setSelected(next);
      onChange?.(next);
    }
    close(true);
    document.dispatchEvent(new CustomEvent("kesai:run", { bubbles: true, detail: { value } }));
    onSelect?.(value);
  };

  const enter = (index: number) => {
    if (index >= filters.length) return run(ADVANCED);
    setSub(index);
    setLeaf(0);
  };

  const step = (key: string, at: number, n: number) => {
    if (key === "ArrowDown") return (at + 1) % n;
    if (key === "ArrowUp") return at <= 0 ? n - 1 : at - 1;
    if (key === "Home") return 0;
    if (key === "End") return n - 1;
    return null;
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    setByPointer(false);
    const inSub = leaf >= 0 && group !== undefined;
    const next = step(e.key, inSub ? leaf : row, inSub ? group.options.length : count);
    if (e.key === "Tab") {
      // Between the root rows Tab moves natively; past either end the menu closes and Tab carries
      // on from the button.
      const at = rowRefs.current.indexOf(document.activeElement as HTMLDivElement);
      if (inSub || at < 0 || at === (e.shiftKey ? 0 : count - 1)) close(true);
      return;
    }
    if (e.key === "Escape") close(true);
    else if (next !== null) {
      if (inSub) setLeaf(next);
      else {
        setSub(-1);
        setRow(next);
      }
    } else if (inSub && e.key === "ArrowLeft") {
      setLeaf(-1);
      setSub(-1);
    } else if (inSub && (e.key === "Enter" || e.key === " ")) {
      const option = group.options[leaf];
      if (option) run(`${group.id}:${option.id}`);
    } else if (!inSub && row >= 0 && (e.key === "Enter" || e.key === " ")) enter(row);
    else if (!inSub && e.key === "ArrowRight" && row >= 0 && row < filters.length) enter(row);
    else return;
    e.preventDefault();
  };

  const targetsOf = (rowId: string) =>
    Object.entries(targets ?? {})
      .filter(([, v]) => v === rowId)
      .map(([k]) => k)
      .join(" ") || undefined;

  const point = (index: number) => {
    setByPointer(true);
    setRow(index);
    setLeaf(-1);
    setSub(index < filters.length ? index : -1);
  };

  const rowProps = (index: number, rowId: string) => ({
    ref: (el: HTMLDivElement | null) => {
      rowRefs.current[index] = el;
    },
    className: "kfrf-item",
    "data-kesai-item": "",
    "data-kesai-target": targetsOf(rowId),
    "data-highlighted": row === index ? "" : undefined,
    "data-pointer": byPointer ? "" : undefined,
    onFocus: () => {
      if (row !== index) {
        setRow(index);
        setSub(-1);
        setLeaf(-1);
      }
    },
    onPointerMove: () => {
      if (row !== index || !byPointer || leaf >= 0) point(index);
    },
  });

  const portal = open ? (
    <>
      <div
        ref={menuRef}
        id={`${id}menu`}
        role="menu"
        aria-labelledby={`${id}trigger`}
        tabIndex={-1}
        data-kesai-part="response-filter"
        className="kfrf-menu"
        style={pos ?? { top: 0, left: 0, visibility: "hidden" }}
        onKeyDown={onKeyDown}
      >
        {/* biome-ignore lint/a11y/useSemanticElements: a menu group, not a form fieldset */}
        <div role="group" aria-labelledby={`${id}label`}>
          <div id={`${id}label`} className="kfrf-label">
            Filter
          </div>
          {filters.map((f, i) => (
            // biome-ignore lint/a11y/useKeyWithClickEvents: the menu's onKeyDown runs rows
            <div
              key={f.id}
              {...rowProps(i, f.id)}
              role="menuitem"
              tabIndex={0}
              aria-haspopup="menu"
              aria-expanded={sub === i}
              onClick={(e) => {
                if (e.detail === 0) enter(i);
                else point(i);
              }}
            >
              <span>{f.label}</span>
              <ChevronRight aria-hidden />
            </div>
          ))}
        </div>
        <hr className="kfrf-rule" />
        {/* biome-ignore lint/a11y/useKeyWithClickEvents: the menu's onKeyDown runs rows */}
        <div
          {...rowProps(filters.length, ADVANCED)}
          role="menuitem"
          tabIndex={0}
          onClick={() => run(ADVANCED)}
        >
          <Plus aria-hidden />
          <span>Advanced filter</span>
        </div>
      </div>
      {group ? (
        <div
          ref={subRef}
          role="menu"
          aria-label={group.label}
          tabIndex={-1}
          className="kfrf-menu"
          style={subPos ?? { top: 0, left: 0, visibility: "hidden" }}
          onKeyDown={onKeyDown}
        >
          {group.options.map((option, i) => {
            const value = `${group.id}:${option.id}`;
            const checked = selected.includes(value);
            return (
              // biome-ignore lint/a11y/useKeyWithClickEvents: the menu's onKeyDown runs rows
              <div
                key={option.id}
                ref={(el) => {
                  leafRefs.current[i] = el;
                }}
                role="menuitemcheckbox"
                aria-checked={checked}
                tabIndex={-1}
                className="kfrf-item"
                data-highlighted={leaf === i ? "" : undefined}
                data-pointer={byPointer ? "" : undefined}
                onPointerMove={() => {
                  setByPointer(true);
                  setLeaf(i);
                }}
                onClick={() => run(value)}
              >
                <span>{option.label}</span>
                {checked ? <Check aria-hidden /> : null}
              </div>
            );
          })}
        </div>
      ) : null}
    </>
  ) : null;

  return (
    <>
      <style href="kesai-formbricks-response-filter" precedence="medium">
        {KIT_CSS}
      </style>
      <button
        ref={triggerRef}
        id={`${id}trigger`}
        type="button"
        aria-label="Filter"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? `${id}menu` : undefined}
        data-kesai-trigger=""
        className={`kfrf-trigger${className ? ` ${className}` : ""}`}
        onKeyDown={(e) => {
          if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
          e.preventDefault();
          openAt(e.key === "ArrowDown" ? 0 : count - 1);
        }}
        // Enter and Space arrive as a click with detail 0: open on the first row.
        onClick={(e) => {
          if (open) close(e.detail === 0);
          else openAt(e.detail === 0 ? 0 : -1);
        }}
      >
        <Funnel aria-hidden />
      </button>
      {portal && typeof document !== "undefined"
        ? createPortal(portal, triggerRef.current?.closest("main") ?? document.body)
        : null}
    </>
  );
}
