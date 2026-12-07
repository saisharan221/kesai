import { Code, Copy, Ellipsis, ExternalLink, Link, Pencil, Trash } from "lucide-react";

// SPDX-License-Identifier: MIT
// Behaviour modelled on Cal.com (AGPL-3.0); no Cal.com code
//
// Event type actions menu: the "…" button at the end of an event type's row and the menu it
// opens (Edit, Duplicate, Embed, then Delete in red under a rule). Built from a written spec on
// the shape of shadcn's dropdown-menu, as a small self-contained menu button.
//
// Usage: works with no props:
//
//   import { EventTypeActions, EventTypeMenu } from "@/components/calcom-event-type-menu";
//
//   <EventTypeMenu />                                   the "…" button and its menu
//   <EventTypeActions publicUrl="https://example.com/mara/intro-call" />
//                                                      the three-button group around it
//
// Every row dispatches a bubbling `kesai:run` CustomEvent ({ detail: { value: item.id } }) on
// `document`, then calls its `onSelect`. Pass `items` to change the rows, `open`/`onOpenChange`
// to own the open state.
//
// Keyboard: Enter, Space or Arrow Down on the button opens the menu on the first row, Arrow Up on
// the last; Arrow Up/Down move (wrapping), Home/End jump, a letter jumps to the next row starting
// with it, Enter or Space runs a row, Escape closes and returns focus to the button. Tab moves
// through the rows and, past the last one, closes the menu and moves on from the button.
//
// Styling ships with the kit as a scoped <style> keyed on `.ketm`, with Cal.com's measured light
// and dark looks as --ketm-* variables; dark follows `.dark` on <html> (or the system setting when
// <html> has neither `.dark` nor `.light`). One deliberate difference: a keyboard-focused row adds a
// 2px bar on its left edge, so focus shows at 3:1 (the grey fill alone is too faint).
import * as React from "react";
import { createPortal } from "react-dom";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

export interface EventTypeMenuItem {
  id: string;
  label: string;
  /** A 16px icon: an element, or a component that takes `className`. */
  icon?: React.ReactNode | React.ComponentType<{ className?: string }>;
  /** Red text and icon (Delete). */
  destructive?: boolean;
  /** Draw a rule above this row. */
  separatorBefore?: boolean;
  onSelect?: () => void;
}

export interface EventTypeMenuProps {
  items?: EventTypeMenuItem[];
  /** Controlled open state. */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Which edge of the button the menu lines up with. Default "end" (right edges). */
  align?: "end" | "start";
  /** The "…" button's accessible name. */
  triggerLabel?: string;
  /**
   * State targets for a visual check, state → item id: `{ hover: "duplicate" }` marks that row
   * with `data-kesai-target="hover"`. A row named by several states gets them all.
   */
  targets?: Partial<Record<string, string>>;
  /** Classes for the "…" button (e.g. from a group). */
  triggerClassName?: string;
  className?: string;
}

export const DEFAULT_ITEMS: EventTypeMenuItem[] = [
  { id: "edit", label: "Edit", icon: Pencil },
  { id: "duplicate", label: "Duplicate", icon: Copy },
  { id: "embed", label: "Embed", icon: Code },
  { id: "delete", label: "Delete", icon: Trash, destructive: true, separatorBefore: true },
];

/* -------------------------------------------------------------------------- */
/* Scoped styles                                                              */
/* -------------------------------------------------------------------------- */
// Unlayered CSS, so it outranks Tailwind's layers (including `* { border-color }`).

const VARS_LIGHT = `
  color-scheme: light;
  --ketm-bg: #ffffff;
  --ketm-border: #e5e7eb;
  --ketm-text: #3c3e44;
  --ketm-text-strong: #030712;
  --ketm-highlight: #edeff1;
  --ketm-rule: #e5e7eb;
  --ketm-danger: #811d1d;
  --ketm-danger-highlight: #fef2f2;
  --ketm-ring: #6b7280;
  --ketm-shadow: 0 6px 24px rgba(0, 0, 0, 0.1);
  --ketm-btn-bg: #ffffff;
  --ketm-btn-hover: #f3f4f6;
  --ketm-btn-border: #d1d5db;
  --ketm-btn-icon: #3c3e44;`;

const VARS_DARK = `
  color-scheme: dark;
  --ketm-bg: #0f0f0f;
  --ketm-border: #262626;
  --ketm-text: #d4d4d4;
  --ketm-text-strong: #ffffff;
  --ketm-highlight: #262626;
  --ketm-rule: #404040;
  --ketm-danger: #f9e3e1;
  --ketm-danger-highlight: #3b1414;
  --ketm-ring: #a3a3a3;
  --ketm-shadow: 0 4px 12px rgba(0, 0, 0, 0.4);
  --ketm-btn-bg: #0f0f0f;
  --ketm-btn-hover: #262626;
  --ketm-btn-border: #4d4d4d;
  --ketm-btn-icon: #d4d4d4;`;

const ROOTS = ".ketm, .ketm-btn, .ketm-menu";

const KIT_CSS = `
${ROOTS} {${VARS_LIGHT}
  --ketm-font: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
}
.dark :is(${ROOTS}) {${VARS_DARK}
}
@media (prefers-color-scheme: dark) {
  :root:not(.light):not(.dark) :is(${ROOTS}) {${VARS_DARK}
  }
}
.ketm { display: inline-flex; font-family: var(--ketm-font); }
.ketm *, .ketm-menu * { box-sizing: border-box; }
.ketm-btn {
  display: inline-flex; align-items: center; justify-content: center;
  width: 36px; height: 36px; padding: 0; margin: 0;
  background: var(--ketm-btn-bg); color: var(--ketm-btn-icon);
  border: 1px solid var(--ketm-btn-border); border-radius: 8px;
  cursor: pointer; text-decoration: none; position: relative;
}
.ketm-btn:hover { background: var(--ketm-btn-hover); }
.ketm-btn:focus-visible { outline: 2px solid var(--ketm-ring); outline-offset: 1px; z-index: 1; }
.ketm-btn svg { width: 16px; height: 16px; flex: none; }
.ketm-group > .ketm-btn { border-radius: 0; }
.ketm-group > .ketm-btn + .ketm-btn { margin-left: -1px; }
.ketm-group > .ketm-btn:first-child { border-radius: 8px 0 0 8px; }
.ketm-group > .ketm-btn:last-child { border-radius: 0 8px 8px 0; }
.ketm-menu {
  position: fixed; z-index: 50; width: 220px; padding: 4px; margin: 0;
  background: var(--ketm-bg); color: var(--ketm-text);
  border: 1px solid var(--ketm-border); border-radius: 14px;
  box-shadow: var(--ketm-shadow);
  font-family: var(--ketm-font); font-size: 14px; line-height: 20px;
  -webkit-font-smoothing: antialiased;
  outline: none;
}
.ketm-item {
  display: flex; align-items: center; gap: 4px;
  width: 100%; height: 32px; padding: 8px;
  border-radius: 6px; color: var(--ketm-text);
  font-weight: 400; white-space: nowrap; cursor: pointer; user-select: none;
  outline: none;
}
.ketm-item svg { width: 16px; height: 16px; flex: none; }
.ketm-item[data-highlighted], .ketm-item:hover { background: var(--ketm-highlight); color: var(--ketm-text-strong); }
.ketm-menu:has(.ketm-item:hover) .ketm-item[data-highlighted]:not(:hover) { background: transparent; }
.ketm-item:focus-visible:not([data-pointer]) { box-shadow: inset 2px 0 0 0 var(--ketm-ring); }
.ketm-item[data-destructive] { color: var(--ketm-danger); }
.ketm-item[data-destructive][data-highlighted], .ketm-item[data-destructive]:hover { background: var(--ketm-danger-highlight); }
.ketm-rule { height: 1px; margin: 4px -4px; background: var(--ketm-rule); border: 0; }
`;

function KitStyles() {
  return (
    <style href="kesai-calcom-event-type-menu" precedence="medium">
      {KIT_CSS}
    </style>
  );
}

/* -------------------------------------------------------------------------- */
/* Menu                                                                       */
/* -------------------------------------------------------------------------- */

function renderIcon(icon: EventTypeMenuItem["icon"]) {
  if (!icon) return null;
  if (React.isValidElement(icon)) return icon;
  if (
    typeof icon === "function" ||
    (typeof icon === "object" && icon !== null && "$$typeof" in icon)
  ) {
    const Icon = icon as React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
    return <Icon aria-hidden />;
  }
  return icon as React.ReactNode;
}

/** The "…" button and the menu it opens. */
export function EventTypeMenu({
  items = DEFAULT_ITEMS,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  align = "end",
  triggerLabel = "Options for Intro call",
  targets,
  triggerClassName,
  className,
}: EventTypeMenuProps) {
  const [openState, setOpenState] = React.useState(defaultOpen);
  const open = openProp ?? openState;
  const [highlight, setHighlight] = React.useState(-1);
  // The highlight came from the pointer: no focus ring then, only the grey row.
  const [byPointer, setByPointer] = React.useState(false);
  const [pos, setPos] = React.useState<{ top: number; left: number } | null>(null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const menuRef = React.useRef<HTMLDivElement>(null);
  const itemRefs = React.useRef<(HTMLDivElement | null)[]>([]);
  const menuId = React.useId();
  const triggerId = React.useId();

  const setOpen = React.useCallback(
    (next: boolean) => {
      if (openProp === undefined) setOpenState(next);
      onOpenChange?.(next);
    },
    [openProp, onOpenChange],
  );

  const close = React.useCallback(
    (refocus: boolean) => {
      setOpen(false);
      setHighlight(-1);
      if (refocus) triggerRef.current?.focus();
    },
    [setOpen],
  );

  const openAt = (index: number) => {
    setHighlight(index);
    setOpen(true);
  };

  // Position just under the button (1px below, where the capture has it); right edges aligned
  // (align="end") or left edges.
  React.useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const t = triggerRef.current?.getBoundingClientRect();
      const m = menuRef.current;
      if (!t || !m) return;
      const w = m.offsetWidth;
      const left = align === "end" ? t.right - w : t.left;
      setPos({ top: t.bottom + 1, left: Math.max(8, Math.min(left, window.innerWidth - w - 8)) });
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open, align]);

  // Focus follows the highlight; no highlight (opened by pointer) focuses the menu itself.
  React.useEffect(() => {
    if (!open || !pos) return;
    const el = highlight >= 0 ? itemRefs.current[highlight] : menuRef.current;
    if (el && document.activeElement !== el) el.focus({ preventScroll: true });
  }, [open, highlight, pos]);

  // A press outside the button and the menu closes it.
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

  React.useEffect(() => {
    if (!open) setPos(null);
  }, [open]);

  const run = (index: number) => {
    const item = items[index];
    if (!item) return;
    close(true);
    document.dispatchEvent(
      new CustomEvent("kesai:run", { bubbles: true, detail: { value: item.id } }),
    );
    item.onSelect?.();
  };

  const onTriggerKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      openAt(0);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      openAt(items.length - 1);
    }
  };

  // Enter and Space arrive as a click with detail 0: open on the first row. A pointer click opens
  // with nothing highlighted.
  const onTriggerClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (open) close(e.detail === 0);
    else openAt(e.detail === 0 ? 0 : -1);
  };

  const typeahead = (key: string) => {
    const k = key.toLowerCase();
    const n = items.length;
    for (let i = 1; i <= n; i++) {
      const j = (Math.max(highlight, 0) + (highlight < 0 ? i - 1 : i)) % n;
      if (items[j]?.label.toLowerCase().startsWith(k)) return j;
    }
    return -1;
  };

  const onMenuKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const n = items.length;
    setByPointer(false);
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setHighlight((h) => (h + 1) % n);
        return;
      case "ArrowUp":
        e.preventDefault();
        setHighlight((h) => (h <= 0 ? n - 1 : h - 1));
        return;
      case "Home":
        e.preventDefault();
        setHighlight(0);
        return;
      case "End":
        e.preventDefault();
        setHighlight(n - 1);
        return;
      case "Enter":
      case " ":
        e.preventDefault();
        if (highlight >= 0) run(highlight);
        return;
      case "Escape":
        e.preventDefault();
        close(true);
        return;
      case "Tab": {
        // Inside the rows Tab moves on natively; past either end the menu closes and Tab carries
        // on from the button (focus moves there first, the browser moves it on).
        const at = items.findIndex((_, i) => itemRefs.current[i] === document.activeElement);
        if (at < 0 || (e.shiftKey ? at === 0 : at === n - 1)) close(true);
        return;
      }
      default:
        if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey && /\S/.test(e.key)) {
          const j = typeahead(e.key);
          if (j >= 0) setHighlight(j);
        }
    }
  };

  const targetsOf = (id: string) => {
    const states = Object.entries(targets ?? {})
      .filter(([, v]) => v === id)
      .map(([k]) => k);
    return states.length ? states.join(" ") : undefined;
  };

  const menu = open ? (
    <div
      ref={menuRef}
      id={menuId}
      role="menu"
      aria-labelledby={triggerId}
      aria-orientation="vertical"
      tabIndex={-1}
      data-kesai-part="event-type-menu"
      data-state="open"
      className={`ketm-menu${className ? ` ${className}` : ""}`}
      style={pos ? { top: pos.top, left: pos.left } : { top: 0, left: 0, visibility: "hidden" }}
      onKeyDown={onMenuKeyDown}
      onPointerLeave={() => {
        if (highlight >= 0) {
          setHighlight(-1);
          menuRef.current?.focus({ preventScroll: true });
        }
      }}
    >
      {items.map((item, i) => (
        <React.Fragment key={item.id}>
          {item.separatorBefore && i > 0 ? <hr className="ketm-rule" /> : null}
          {/* biome-ignore lint/a11y/useKeyWithClickEvents: the menu's onKeyDown runs rows (Enter, Space) */}
          <div
            ref={(el) => {
              itemRefs.current[i] = el;
            }}
            role="menuitem"
            tabIndex={0}
            data-kesai-item=""
            data-kesai-target={targetsOf(item.id)}
            data-highlighted={highlight === i ? "" : undefined}
            data-destructive={item.destructive ? "" : undefined}
            data-pointer={byPointer && highlight === i ? "" : undefined}
            className="ketm-item"
            onFocus={() => setHighlight(i)}
            onPointerMove={() => {
              if (highlight !== i || !byPointer) {
                setByPointer(true);
                setHighlight(i);
              }
            }}
            onClick={() => run(i)}
          >
            {renderIcon(item.icon)}
            <span>{item.label}</span>
          </div>
        </React.Fragment>
      ))}
    </div>
  ) : null;

  return (
    <>
      <KitStyles />
      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        aria-label={triggerLabel}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        data-kesai-trigger=""
        data-state={open ? "open" : "closed"}
        className={`ketm-btn${triggerClassName ? ` ${triggerClassName}` : ""}`}
        onKeyDown={onTriggerKeyDown}
        onClick={onTriggerClick}
      >
        <Ellipsis aria-hidden />
      </button>
      {menu && typeof document !== "undefined" ? createPortal(menu, document.body) : null}
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* The row's button group                                                     */
/* -------------------------------------------------------------------------- */

export interface EventTypeActionsProps extends EventTypeMenuProps {
  /** The event type's public page, opened in a new tab by the first button. */
  publicUrl?: string;
  /** Called by the link button after the URL is copied. */
  onCopyLink?: (url: string) => void;
  /** The event type's name, used in the buttons' accessible names. */
  name?: string;
}

/** Open the public page, copy its link, and the "…" menu: three 36px buttons joined. */
export function EventTypeActions({
  publicUrl = "https://example.com/mara/intro-call",
  onCopyLink,
  name = "Intro call",
  triggerLabel,
  ...menu
}: EventTypeActionsProps) {
  return (
    <div className="ketm ketm-group">
      <KitStyles />
      <a
        className="ketm-btn"
        href={publicUrl}
        target="_blank"
        rel="noreferrer"
        aria-label={`Preview ${name}`}
      >
        <ExternalLink aria-hidden />
      </a>
      <button
        type="button"
        className="ketm-btn"
        aria-label={`Copy link to ${name}`}
        onClick={() => {
          void navigator.clipboard?.writeText(publicUrl).catch(() => {});
          onCopyLink?.(publicUrl);
        }}
      >
        <Link aria-hidden />
      </button>
      <EventTypeMenu {...menu} triggerLabel={triggerLabel ?? `Options for ${name}`} />
    </div>
  );
}
