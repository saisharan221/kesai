import {
  ArrowRight,
  Ellipsis,
  EyeOff,
  FileOutput,
  History,
  Link,
  type LucideIcon,
  MoveHorizontal,
  Paperclip,
  Presentation,
  Printer,
  ShieldCheck,
  SquareM,
  Star,
  Trash2,
} from "lucide-react";

// SPDX-License-Identifier: MIT
// Behaviour modelled on Docmost (AGPL-3.0); no Docmost code
//
// Page actions menu: the "…" button in a page header and its menu (copy, favourite, width,
// history, export, move, trash), with the page's details under it. Built from a written spec on
// the shape of shadcn's dropdown-menu.
//
//   <PageActionsMenu />
//
// Running a row dispatches a bubbling `kesai:run` CustomEvent ({ detail: { value: item.id } })
// and calls `onRun`. "Full width" is a checkbox row; own it with `fullWidth`/`onFullWidthChange`.
//
// Keyboard: Enter, Space or Arrow Down on the button opens on the first row; Arrow Up/Down move
// (wrapping, past disabled rows), Home/End jump, Enter or Space runs, Escape or Tab closes back
// to the button. Styles are scoped to `.kdpa`; dark follows `.dark` on <html>.
import * as React from "react";

export interface PageAction {
  id: string;
  label: string;
  icon: LucideIcon;
  /** Draw a rule above this row. */
  separatorBefore?: boolean;
  disabled?: boolean;
  destructive?: boolean;
  /** A row with a switch. */
  checkbox?: boolean;
}

export const DEFAULT_ACTIONS: PageAction[] = [
  { id: "copy-link", label: "Copy link", icon: Link },
  { id: "copy-markdown", label: "Copy as Markdown", icon: SquareM },
  { id: "favorite", label: "Add to favorites", icon: Star },
  { id: "watch", label: "Stop watching", icon: EyeOff },
  {
    id: "full-width",
    label: "Full width",
    icon: MoveHorizontal,
    separatorBefore: true,
    checkbox: true,
  },
  { id: "history", label: "Page history", icon: History },
  { id: "attachments", label: "Attachments", icon: Paperclip },
  { id: "present", label: "Presentation mode", icon: Presentation },
  { id: "verify", label: "Add verification", icon: ShieldCheck, disabled: true },
  { id: "move", label: "Move", icon: ArrowRight, separatorBefore: true },
  { id: "export", label: "Export", icon: FileOutput },
  { id: "print", label: "Print PDF", icon: Printer },
  { id: "trash", label: "Move to trash", icon: Trash2, separatorBefore: true, destructive: true },
];

const DARK = `
  color-scheme: dark;
  --kdpa-bg: #2e2e2e; --kdpa-border: #424242; --kdpa-text: #c9c9c9; --kdpa-muted: #979797;
  --kdpa-disabled: #828282; --kdpa-danger: #f56e6e; --kdpa-highlight: #3b3b3b; --kdpa-track: #3b3b3b;
  --kdpa-ring: #4dabf7;`;

const CSS = `
.kdpa {
  --kdpa-bg: #fff; --kdpa-border: #e9ecef; --kdpa-text: #000; --kdpa-muted: #4b5563;
  --kdpa-disabled: #4b5563; --kdpa-danger: #d43535; --kdpa-highlight: #f1f3f5; --kdpa-track: #dee2e6;
  --kdpa-ring: #1971c2;
  position: relative; display: inline-block; color: var(--kdpa-text);
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  -webkit-font-smoothing: antialiased;
}
.dark .kdpa {${DARK}}
.kdpa * { box-sizing: border-box; }
.kdpa-trigger {
  display: grid; place-items: center; width: 28px; height: 28px; padding: 0; border: 0;
  border-radius: 4px; background: transparent; color: inherit; cursor: pointer;
}
.kdpa-trigger:hover, .kdpa-trigger[aria-expanded="true"] { background: var(--kdpa-highlight); }
.kdpa-trigger:focus-visible { outline: 2px solid var(--kdpa-ring); outline-offset: 1px; }
.kdpa-panel {
  position: absolute; top: 38px; right: 0; z-index: 50; width: 230px; padding: 4px;
  background: var(--kdpa-bg); border: 1px solid var(--kdpa-border); border-radius: 4px;
  box-shadow: 0 1px 3px rgba(0,0,0,.05), 0 36px 28px -7px rgba(0,0,0,.05), 0 17px 17px -7px rgba(0,0,0,.04);
}
.kdpa-arrow {
  position: absolute; top: -6px; right: 8px; width: 10px; height: 10px; transform: rotate(45deg);
  background: var(--kdpa-bg); border-top: 1px solid var(--kdpa-border); border-left: 1px solid var(--kdpa-border);
}
.kdpa-menu { outline: none; }
.kdpa-item {
  display: flex; align-items: center; gap: 10px; width: 100%; height: 35.08px; padding: 0 12px;
  border-radius: 4px; font-size: 14px; line-height: 21.7px; white-space: nowrap;
  cursor: pointer; user-select: none; outline: none;
}
.kdpa-item svg { flex: none; }
.kdpa-item[role="menuitemcheckbox"] { height: 33px; }
.kdpa-item[data-highlighted] { background: var(--kdpa-highlight); }
.kdpa-item:focus-visible:not([data-pointer]) { box-shadow: inset 2px 0 0 var(--kdpa-ring); }
.kdpa-item[data-destructive] { color: var(--kdpa-danger); }
.kdpa-item[aria-disabled="true"] { color: var(--kdpa-disabled); cursor: default; }
.kdpa-switch {
  position: relative; width: 38px; height: 20px; margin-left: 8px; border-radius: 1000px;
  background: var(--kdpa-track);
}
.kdpa-switch::after {
  content: ""; position: absolute; top: 3px; left: 2px; width: 14px; height: 14px;
  border-radius: 1000px; background: radial-gradient(circle, #adb5bd 2.5px, #fff 3px);
}
[aria-checked="true"] > .kdpa-switch { background: #228be6; }
[aria-checked="true"] > .kdpa-switch::after { left: 22px; }
.kdpa-rule { height: 1px; margin: 4px 0; background: var(--kdpa-border); }
.kdpa-meta { padding: 0 12px; font-size: 12px; line-height: 16.8px; color: var(--kdpa-muted); }
.kdpa-meta p { margin: 0; }
.kdpa-meta b { font-weight: 500; }
`;

export interface PageActionsMenuProps {
  actions?: PageAction[];
  wordCount?: number;
  createdBy?: string;
  createdAt?: string;
  fullWidth?: boolean;
  onFullWidthChange?: (value: boolean) => void;
  onRun?: (action: PageAction) => void;
  defaultOpen?: boolean;
}

export function PageActionsMenu({
  actions = DEFAULT_ACTIONS,
  wordCount = 87,
  createdBy = "Mara Quillon",
  createdAt = "Today, 1:56PM",
  fullWidth,
  onFullWidthChange,
  onRun,
  defaultOpen = false,
}: PageActionsMenuProps) {
  const [open, setOpen] = React.useState(defaultOpen);
  const [highlight, setHighlight] = React.useState(-1);
  const [byPointer, setByPointer] = React.useState(false);
  const [wide, setWide] = React.useState(false);
  const checked = fullWidth ?? wide;
  const trigger = React.useRef<HTMLButtonElement>(null);
  const menu = React.useRef<HTMLDivElement>(null);
  const root = React.useRef<HTMLDivElement>(null);
  const items = React.useRef<(HTMLDivElement | null)[]>([]);
  const id = React.useId();
  const enabled = actions.flatMap((a, i) => (a.disabled ? [] : [i]));

  const close = React.useCallback((refocus: boolean) => {
    setOpen(false);
    setHighlight(-1);
    if (refocus) trigger.current?.focus();
  }, []);

  // Focus follows the highlight; opened by pointer, the menu itself has it.
  React.useEffect(() => {
    if (!open) return;
    (highlight < 0 ? menu.current : items.current[highlight])?.focus({ preventScroll: true });
  }, [open, highlight]);

  React.useEffect(() => {
    if (!open) return;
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

  const openAt = (index: number) => {
    setByPointer(false);
    setHighlight(index);
    setOpen(true);
  };

  const run = (action: PageAction) => {
    if (action.disabled) return;
    if (action.checkbox) {
      setWide(!checked);
      onFullWidthChange?.(!checked);
    } else close(true);
    trigger.current?.dispatchEvent(
      new CustomEvent("kesai:run", { bubbles: true, detail: { value: action.id } }),
    );
    onRun?.(action);
  };

  const onMenuKeyDown = (e: React.KeyboardEvent) => {
    const at = enabled.indexOf(highlight);
    const n = enabled.length;
    const go = (i: number) => {
      setByPointer(false);
      setHighlight(enabled[(i + n) % n] ?? -1);
    };
    if (e.key === "ArrowDown") go(at + 1);
    else if (e.key === "ArrowUp") go(at < 0 ? n - 1 : at - 1);
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(n - 1);
    else if (e.key === "Enter" || e.key === " ") {
      const action = actions[highlight];
      if (action) run(action);
    } else if (e.key === "Tab") {
      close(true);
      return;
    } else return;
    e.preventDefault();
  };

  return (
    <div ref={root} className="kdpa">
      <style href="kesai-docmost-page-actions-menu" precedence="medium">
        {CSS}
      </style>
      <button
        ref={trigger}
        type="button"
        id={`${id}-trigger`}
        className="kdpa-trigger"
        aria-label="Page actions"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        data-kesai-trigger
        // Enter and Space arrive as a click with detail 0.
        onClick={(e) => (open ? close(true) : openAt(e.detail === 0 ? 0 : -1))}
        onKeyDown={(e) => {
          if (e.key !== "ArrowDown") return;
          e.preventDefault();
          openAt(0);
        }}
      >
        <Ellipsis aria-hidden size={18} />
      </button>
      {open && (
        <div className="kdpa-panel" data-kesai-part="page-actions-menu">
          <div className="kdpa-arrow" />
          <div
            ref={menu}
            id={id}
            role="menu"
            aria-labelledby={`${id}-trigger`}
            tabIndex={-1}
            className="kdpa-menu"
            onKeyDown={onMenuKeyDown}
          >
            {actions.map((action, i) => (
              <React.Fragment key={action.id}>
                {/* biome-ignore lint/a11y/useFocusableInteractive: a separator, not a control */}
                {/* biome-ignore lint/a11y/useSemanticElements: an hr cannot be a menu child here */}
                {action.separatorBefore && <div role="separator" className="kdpa-rule" />}
                {/* biome-ignore lint/a11y/useKeyWithClickEvents: the menu's onKeyDown runs rows */}
                {/* biome-ignore lint/a11y/noStaticElementInteractions: role is menuitem or menuitemcheckbox */}
                {/* biome-ignore lint/a11y/useAriaPropsSupportedByRole: aria-checked only on the checkbox row */}
                <div
                  ref={(el) => {
                    items.current[i] = el;
                  }}
                  // biome-ignore lint/a11y/useSemanticElements: a menu row that is a checkbox
                  role={action.checkbox ? "menuitemcheckbox" : "menuitem"}
                  aria-checked={action.checkbox ? checked : undefined}
                  aria-disabled={action.disabled || undefined}
                  tabIndex={-1}
                  className="kdpa-item"
                  data-kesai-item
                  data-highlighted={i === highlight ? "" : undefined}
                  data-pointer={byPointer ? "" : undefined}
                  data-destructive={action.destructive ? "" : undefined}
                  onPointerMove={() => {
                    if (action.disabled) return;
                    setByPointer(true);
                    setHighlight(i);
                  }}
                  onClick={() => run(action)}
                >
                  <action.icon aria-hidden size={16} />
                  {action.label}
                  {action.checkbox && <span className="kdpa-switch" aria-hidden />}
                </div>
              </React.Fragment>
            ))}
          </div>
          <div className="kdpa-rule" />
          <div className="kdpa-meta">
            <p>Word count: {wordCount}</p>
            <p>
              Created by: <b>{createdBy}</b>
            </p>
            <p>Created at: {createdAt}</p>
          </div>
        </div>
      )}
    </div>
  );
}
