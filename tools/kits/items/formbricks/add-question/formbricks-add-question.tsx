import {
  ArrowUpFromLine,
  CalendarClock,
  CalendarDays,
  Check,
  Contact,
  Gauge,
  Grid3x3,
  House,
  Image,
  List,
  ListOrdered,
  MessageSquareText,
  MousePointerClick,
  Plus,
  Presentation,
  Rows3,
  Signature,
  Smile,
  Star,
} from "lucide-react";

// SPDX-License-Identifier: MIT
// Behaviour modelled on Formbricks (AGPL-3.0); no Formbricks code
//
// Add question menu: the "+ Add question to block" button and the grouped question type picker it
// opens above itself. Built from a written spec as a small self-contained menu button.
//
// Usage: works with no props:
//
//   import { AddQuestion } from "@/components/formbricks-add-question";
//
//   <AddQuestion />
//
// Every row dispatches a bubbling `kesai:run` CustomEvent ({ detail: { value: item.id } }) on
// `document`, then calls `onSelect(id)`. Pass `groups` to change the question types.
//
// Keyboard: Enter, Space or Arrow Down on the button opens the menu on the first row, Arrow Up on
// the last; Arrow Up/Down move (wrapping), Home/End jump, typing jumps to a matching row, Enter or
// Space runs it, Escape closes and returns focus to the button. Tab moves through
// the rows and, past the last one, closes the menu and moves on from the button.
//
// Light only, like the product. Row and label greys follow the screenshots. One deliberate difference: a keyboard-focused row adds a 2px bar on
// its left edge, so focus shows at 3:1 (the grey fill alone is too faint).
import * as React from "react";
import { createPortal } from "react-dom";

export interface QuestionType {
  id: string;
  label: string;
  icon: React.ComponentType<{ "aria-hidden"?: boolean }>;
}

export interface QuestionGroup {
  label: string;
  items: QuestionType[];
}

export const DEFAULT_GROUPS: QuestionGroup[] = [
  {
    label: "Input",
    items: [
      { id: "free-text", label: "Free text", icon: MessageSquareText },
      { id: "file-upload", label: "File Upload", icon: ArrowUpFromLine },
      { id: "signature", label: "Signature", icon: Signature },
      { id: "date", label: "Date", icon: CalendarDays },
    ],
  },
  {
    label: "Choice",
    items: [
      { id: "single-select", label: "Single-Select", icon: Rows3 },
      { id: "multi-select", label: "Multi-Select", icon: List },
      { id: "picture-selection", label: "Picture Selection", icon: Image },
      { id: "ranking", label: "Ranking", icon: ListOrdered },
      { id: "matrix", label: "Matrix", icon: Grid3x3 },
    ],
  },
  {
    label: "Rating",
    items: [
      { id: "rating", label: "Rating", icon: Star },
      { id: "nps", label: "Net Promoter Score (NPS)", icon: Presentation },
      { id: "csat", label: "Customer Satisfaction Score (CSAT)", icon: Smile },
      { id: "ces", label: "Customer Effort Score (CES)", icon: Gauge },
    ],
  },
  {
    label: "Contact",
    items: [
      { id: "contact-info", label: "Contact Info", icon: Contact },
      { id: "address", label: "Address", icon: House },
    ],
  },
  {
    label: "Other",
    items: [
      { id: "consent", label: "Consent", icon: Check },
      { id: "cta", label: "Statement (Call to Action)", icon: MousePointerClick },
      { id: "meeting", label: "Schedule a meeting", icon: CalendarClock },
    ],
  },
];

export interface AddQuestionProps {
  groups?: QuestionGroup[];
  label?: string;
  onSelect?: (id: string) => void;
  /** State targets for a visual check, state → item id, set as `data-kesai-target`. */
  targets?: Partial<Record<string, string>>;
  className?: string;
}

// Unlayered CSS, so it outranks Tailwind's layers (including `* { border-color }`).
const KIT_CSS = `
.kfaq-trigger, .kfaq-menu {
  box-sizing: border-box; margin: 0;
  font-family: Inter, system-ui, sans-serif; font-size: 14px; line-height: 20px; font-weight: 500;
  -webkit-font-smoothing: auto; -moz-osx-font-smoothing: auto; color-scheme: light;
}
.kfaq-trigger {
  display: inline-flex; align-items: center; gap: 8px; height: 36px; padding: 0 16px;
  background: #f1f5f9; border: 1px solid #e2e8f0; border-radius: 6px; color: #0f172a;
  white-space: nowrap; cursor: pointer;
}
.kfaq-trigger:hover { background: #e2e8f0; }
.kfaq-trigger:focus-visible { outline: 2px solid #62748e; outline-offset: 2px; }
.kfaq-trigger svg { width: 16px; height: 16px; flex: none; }
.kfaq-menu {
  position: fixed; z-index: 50; width: 255.5px; height: 320px; padding: 4px;
  overflow-x: hidden; overflow-y: auto; scrollbar-width: none; overscroll-behavior: contain;
  background: #fff; border: 1px solid #e2e8f0; border-radius: 8px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05); outline: none; text-align: left;
}
.kfaq-menu * { box-sizing: border-box; }
.kfaq-label {
  height: 30px; padding: 8px 8px 6px; font-size: 12px; line-height: 16px; font-weight: 600;
  text-transform: uppercase; letter-spacing: 0.025em; color: #616877;
}
.kfaq-item {
  display: flex; align-items: center; gap: 8px; height: 32px; padding: 6px 8px;
  border-radius: 8px; color: #30353f; white-space: nowrap; cursor: pointer; user-select: none;
  outline: none; scroll-margin: 4px;
}
.kfaq-item svg { width: 16px; height: 16px; margin-right: 8px; flex: none; }
.kfaq-item span { overflow: hidden; text-overflow: ellipsis; }
.kfaq-item[data-highlighted], .kfaq-item:hover { background: #f1f5f9; }
.kfaq-menu:has(.kfaq-item:hover) .kfaq-item[data-highlighted]:not(:hover) { background: transparent; }
.kfaq-item:focus-visible:not([data-pointer]) { box-shadow: inset 2px 0 0 0 #62748e; }
.kfaq-rule { height: 1px; margin: 4px -4px; background: #f1f5f9; border: 0; }
`;

export function AddQuestion({
  groups = DEFAULT_GROUPS,
  label = "Add question to block",
  onSelect,
  targets,
  className,
}: AddQuestionProps) {
  const items = groups.flatMap((g) => g.items);
  const [open, setOpen] = React.useState(false);
  const [highlight, setHighlight] = React.useState(-1);
  // The highlight came from the pointer: no focus bar then, only the grey row.
  const [byPointer, setByPointer] = React.useState(false);
  const [pos, setPos] = React.useState<{ top: number; left: number; height: number } | null>(null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const menuRef = React.useRef<HTMLDivElement>(null);
  const itemRefs = React.useRef<(HTMLDivElement | null)[]>([]);
  const typed = React.useRef({ text: "", at: 0 });
  const id = React.useId();

  const close = React.useCallback((refocus: boolean) => {
    setOpen(false);
    setHighlight(-1);
    setPos(null);
    if (refocus) triggerRef.current?.focus();
  }, []);

  const openAt = (index: number) => {
    setByPointer(false);
    setHighlight(index);
    setOpen(true);
  };

  // Above the button, left edges aligned, 4px apart; below it only when there is more room there.
  React.useLayoutEffect(() => {
    if (!open) return;
    const place = (e?: Event) => {
      if (e && menuRef.current?.contains(e.target as Node)) return;
      const t = triggerRef.current?.getBoundingClientRect();
      const m = menuRef.current;
      if (!t || !m) return;
      const above = t.top - 12;
      const below = window.innerHeight - t.bottom - 12;
      const up = above >= 320 || above >= below;
      const height = Math.min(320, Math.max(up ? above : below, 96));
      setPos({
        top: up ? t.top - 4 - height : t.bottom + 4,
        left: Math.max(8, Math.min(t.left, window.innerWidth - m.offsetWidth - 8)),
        height,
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

  // Focus follows the highlight; no highlight (opened by pointer) focuses the menu itself.
  const placed = pos !== null;
  React.useEffect(() => {
    if (!open || !placed) return;
    const el = highlight >= 0 ? itemRefs.current[highlight] : menuRef.current;
    if (!el || document.activeElement === el) return;
    el.focus({ preventScroll: true });
    if (highlight === 0 && menuRef.current) menuRef.current.scrollTop = 0;
    else if (highlight > 0) el.scrollIntoView({ block: "nearest" });
  }, [open, highlight, placed]);

  React.useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (menuRef.current?.contains(t) || triggerRef.current?.contains(t)) return;
      close(false);
    };
    document.addEventListener("pointerdown", onDown, true);
    return () => document.removeEventListener("pointerdown", onDown, true);
  }, [open, close]);

  const run = (item: QuestionType) => {
    close(true);
    document.dispatchEvent(
      new CustomEvent("kesai:run", { bubbles: true, detail: { value: item.id } }),
    );
    onSelect?.(item.id);
  };

  const typeahead = (key: string) => {
    const now = Date.now();
    const text = (now - typed.current.at < 700 ? typed.current.text : "") + key.toLowerCase();
    typed.current = { text, at: now };
    // A new letter starts after the current row; a longer prefix may keep it.
    const start = text.length === 1 ? highlight + 1 : Math.max(highlight, 0);
    for (let i = 0; i < items.length; i++) {
      const j = (start + i) % items.length;
      if (items[j]?.label.toLowerCase().startsWith(text)) return j;
    }
    return -1;
  };

  const onMenuKeyDown = (e: React.KeyboardEvent) => {
    const n = items.length;
    setByPointer(false);
    if (e.key === "ArrowDown") setHighlight((h) => (h + 1) % n);
    else if (e.key === "ArrowUp") setHighlight((h) => (h <= 0 ? n - 1 : h - 1));
    else if (e.key === "Home") setHighlight(0);
    else if (e.key === "End") setHighlight(n - 1);
    else if (e.key === "Escape") close(true);
    else if (e.key === "Enter" || e.key === " ") {
      const item = items[highlight];
      if (item) run(item);
    } else if (e.key === "Tab") {
      // Inside the rows Tab moves on natively; past either end the menu closes and Tab carries on
      // from the button (focus moves there first).
      const at = itemRefs.current.indexOf(document.activeElement as HTMLDivElement);
      if (at < 0 || (e.shiftKey ? at === 0 : at === n - 1)) close(true);
      return;
    } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const j = typeahead(e.key);
      if (j >= 0) setHighlight(j);
    } else return;
    e.preventDefault();
  };

  const targetsOf = (itemId: string) =>
    Object.entries(targets ?? {})
      .filter(([, v]) => v === itemId)
      .map(([k]) => k)
      .join(" ") || undefined;

  let index = 0;
  const menu = open ? (
    <div
      ref={menuRef}
      id={`${id}menu`}
      role="menu"
      aria-labelledby={`${id}trigger`}
      tabIndex={-1}
      data-kesai-part="add-question"
      className="kfaq-menu"
      style={pos ?? { top: 0, left: 0, visibility: "hidden" }}
      onKeyDown={onMenuKeyDown}
      onPointerLeave={() => {
        if (highlight >= 0) {
          setHighlight(-1);
          menuRef.current?.focus({ preventScroll: true });
        }
      }}
    >
      {groups.map((group, g) => (
        <React.Fragment key={group.label}>
          {g > 0 ? <hr className="kfaq-rule" /> : null}
          {/* biome-ignore lint/a11y/useSemanticElements: a menu group, not a form fieldset */}
          <div role="group" aria-labelledby={`${id}group${g}`}>
            <div id={`${id}group${g}`} className="kfaq-label">
              {group.label}
            </div>
            {group.items.map((item) => {
              const i = index++;
              const Icon = item.icon;
              return (
                // biome-ignore lint/a11y/useKeyWithClickEvents: the menu's onKeyDown runs rows
                <div
                  key={item.id}
                  ref={(el) => {
                    itemRefs.current[i] = el;
                  }}
                  role="menuitem"
                  tabIndex={0}
                  data-kesai-item=""
                  data-kesai-target={targetsOf(item.id)}
                  data-highlighted={highlight === i ? "" : undefined}
                  data-pointer={byPointer && highlight === i ? "" : undefined}
                  className="kfaq-item"
                  onFocus={() => setHighlight(i)}
                  onPointerMove={() => {
                    if (highlight !== i || !byPointer) {
                      setByPointer(true);
                      setHighlight(i);
                    }
                  }}
                  onClick={() => run(item)}
                >
                  <Icon aria-hidden />
                  <span>{item.label}</span>
                </div>
              );
            })}
          </div>
        </React.Fragment>
      ))}
    </div>
  ) : null;

  return (
    <>
      <style href="kesai-formbricks-add-question" precedence="medium">
        {KIT_CSS}
      </style>
      <button
        ref={triggerRef}
        id={`${id}trigger`}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? `${id}menu` : undefined}
        data-kesai-trigger=""
        className={`kfaq-trigger${className ? ` ${className}` : ""}`}
        onKeyDown={(e) => {
          if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
          e.preventDefault();
          openAt(e.key === "ArrowDown" ? 0 : items.length - 1);
        }}
        // Enter and Space arrive as a click with detail 0: open on the first row.
        onClick={(e) => {
          if (open) close(e.detail === 0);
          else openAt(e.detail === 0 ? 0 : -1);
        }}
      >
        <Plus aria-hidden />
        {label}
      </button>
      {menu && typeof document !== "undefined" ? createPortal(menu, document.body) : null}
    </>
  );
}
