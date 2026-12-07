import * as Menu from "@radix-ui/react-dropdown-menu";
import {
  Archive,
  ArrowRightLeft,
  ChevronLeft,
  Copy,
  EllipsisVertical,
  Eye,
  Link,
  Pencil,
  SquarePen,
  Trash,
} from "lucide-react";

// SPDX-License-Identifier: MIT
// Behaviour modelled on Formbricks (AGPL-3.0); no Formbricks code
//
// Survey options menu: the kebab button at the end of a survey row and its menu with two submenus,
// built from a written spec on Radix dropdown-menu.
//
//   import { SurveyActions } from "@/components/formbricks-survey-actions";
//
//   <SurveyActions onSelect={(id) => run(id)} />
//
// Every command dispatches a bubbling `kesai:run` CustomEvent ({ detail: { value: id } }) on
// `document`, then calls `onSelect(id)`.
//
// Arrows, or Tab, move between rows; Enter runs one; Escape closes and returns to the button.
//
// Light only, like the product. One deliberate difference: a keyboard-focused row adds a 2px bar on
// its left edge, so focus shows at 3:1.
import * as React from "react";

export interface SurveyAction {
  id: string;
  label: string;
  icon?: React.ComponentType<{ "aria-hidden"?: boolean }>;
  /** Makes the row open a submenu. */
  children?: SurveyAction[];
  destructive?: boolean;
}

export const DEFAULT_ACTIONS: SurveyAction[] = [
  { id: "edit", label: "Edit", icon: SquarePen },
  { id: "rename", label: "Rename", icon: Pencil },
  { id: "preview", label: "Preview", icon: Eye },
  { id: "duplicate", label: "Duplicate", icon: Copy },
  {
    id: "status",
    label: "Change status",
    children: [
      { id: "status-in-progress", label: "In progress" },
      { id: "status-paused", label: "Paused" },
      { id: "status-completed", label: "Completed" },
    ],
  },
  { id: "copy-to", label: "Copy to...", icon: ArrowRightLeft },
  { id: "copy-link", label: "Copy Link", icon: Link },
  {
    id: "export",
    label: "Export",
    children: [
      { id: "export-csv", label: "CSV" },
      { id: "export-xlsx", label: "Excel" },
    ],
  },
  { id: "delete", label: "Delete", icon: Trash },
  { id: "archive", label: "Archive", icon: Archive, destructive: true },
];

export interface SurveyActionsProps {
  actions?: SurveyAction[];
  label?: string;
  onSelect?: (id: string) => void;
  /** State targets for a visual check, state → action id, set as `data-kesai-target`. */
  targets?: Partial<Record<string, string>>;
  className?: string;
  /** Shift of the menu from the button's right edge, in px (negative: further right). */
  alignOffset?: number;
}

// Unlayered CSS, so it outranks Tailwind's layers.
const KIT_CSS = `
.kfsa-trigger, .kfsa-menu {
  box-sizing: border-box; margin: 0;
  font-family: Inter, system-ui, sans-serif; font-size: 14px; line-height: 20px; font-weight: 500;
  -webkit-font-smoothing: auto; -moz-osx-font-smoothing: auto; color-scheme: light; color: #314158;
}
.kfsa-trigger {
  display: inline-flex; align-items: center; justify-content: center; width: 34px; height: 34px;
  padding: 8px; background: #fff; border: 1px solid #e5e7eb; border-radius: 8px; cursor: pointer;
}
.kfsa-trigger:hover { background: #f8fafc; }
.kfsa-trigger:focus-visible { outline: 2px solid #0059b3; outline-offset: -1px; }
.kfsa-trigger svg { width: 16px; height: 16px; flex: none; }
.kfsa-menu {
  z-index: 50; width: 145.5px; padding: 4px; background: #fff; border: 1px solid #e2e8f0;
  border-radius: 8px; box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05); outline: none; text-align: left;
}
.kfsa-menu * { box-sizing: border-box; }
.kfsa-item {
  display: flex; align-items: center; gap: 8px; height: 32px; padding: 6px 8px;
  border-radius: 8px; white-space: nowrap; cursor: pointer; user-select: none; outline: none;
}
.kfsa-item svg { width: 16px; height: 16px; flex: none; }
.kfsa-item[data-highlighted], .kfsa-item[data-state="open"] { background: #f1f5f9; }
.kfsa-item[data-destructive] { color: #e7000b; }
.kfsa-menu:not([data-pointer]) .kfsa-item:focus-visible { box-shadow: inset 2px 0 0 0 #62748e; }
`;

export function SurveyActions({
  actions = DEFAULT_ACTIONS,
  label = "Open options",
  onSelect,
  targets,
  className,
  alignOffset,
}: SurveyActionsProps) {
  // The last input was the pointer: no focus bar then, only the grey row.
  const [pointer, setPointer] = React.useState(false);
  const input = {
    "data-pointer": pointer ? "" : undefined,
    onPointerMove: () => setPointer(true),
    onKeyDownCapture: () => setPointer(false),
  };

  const run = (id: string) => {
    document.dispatchEvent(new CustomEvent("kesai:run", { bubbles: true, detail: { value: id } }));
    onSelect?.(id);
  };

  const hooks = (id: string) => ({
    "data-kesai-item": "",
    tabIndex: 0,
    "data-kesai-target":
      Object.entries(targets ?? {})
        .filter(([, v]) => v === id)
        .map(([k]) => k)
        .join(" ") || undefined,
  });

  const render = (action: SurveyAction) => {
    const Icon = action.children ? ChevronLeft : action.icon;
    const body = (
      <>
        {Icon ? <Icon aria-hidden /> : null}
        <span>{action.label}</span>
      </>
    );
    return action.children ? (
      <Menu.Sub key={action.id}>
        <Menu.SubTrigger className="kfsa-item" {...hooks(action.id)}>
          {body}
        </Menu.SubTrigger>
        <Menu.Portal>
          <Menu.SubContent className="kfsa-menu" sideOffset={6} collisionPadding={8} {...input}>
            {action.children.map(render)}
          </Menu.SubContent>
        </Menu.Portal>
      </Menu.Sub>
    ) : (
      <Menu.Item
        key={action.id}
        className="kfsa-item"
        data-destructive={action.destructive ? "" : undefined}
        onSelect={() => run(action.id)}
        {...hooks(action.id)}
      >
        {body}
      </Menu.Item>
    );
  };

  return (
    <Menu.Root modal={false}>
      <style href="kesai-formbricks-survey-actions" precedence="medium">
        {KIT_CSS}
      </style>
      <Menu.Trigger
        className={`kfsa-trigger${className ? ` ${className}` : ""}`}
        aria-label={label}
        data-kesai-trigger=""
        onPointerDown={() => setPointer(true)}
        onKeyDown={() => setPointer(false)}
      >
        <EllipsisVertical aria-hidden />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content
          className="kfsa-menu"
          align="end"
          alignOffset={alignOffset}
          sideOffset={4}
          data-kesai-part="survey-actions"
          {...input}
          // Radix swallows Tab; here it steps through the rows, so every row is a Tab stop.
          onKeyDown={(e) => {
            if (e.key !== "Tab") return;
            const rows = [...e.currentTarget.querySelectorAll<HTMLElement>('[role="menuitem"]')];
            const at = rows.indexOf(document.activeElement as HTMLElement);
            rows[at + (e.shiftKey ? -1 : 1)]?.focus();
          }}
        >
          {actions.map(render)}
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
