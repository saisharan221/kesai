import "@fontsource-variable/inter";
import {
  IconBuildingSkyscraper,
  IconCheckbox,
  IconChevronDown,
  IconChevronRight,
  IconHome,
  IconLayoutDashboard,
  IconLayoutSidebarLeftCollapse,
  IconMessageCircle,
  IconNotes,
  IconPencil,
  IconProgress,
  IconRobotFace,
  IconSearch,
  IconSend,
  IconSettings,
  IconSettingsAutomation,
  IconTargetArrow,
  IconUser,
} from "@tabler/icons-react";

// SPDX-License-Identifier: MIT
// Behaviour modelled on Twenty (AGPL-3.0); no Twenty code
//
// A CRM's left navigation drawer: a workspace switcher with its menu, Search and Collapse
// buttons, mode tabs (Home, AI, Settings), then a titled list of page links in which some rows
// are groups that expand in place, and a keyboard-operable resize handle on the right edge.
//
// Usage — works with no props at all (shipped example content):
//
//   import { NavigationDrawer } from "@/components/twenty-navigation-drawer";
//
//   <div style={{ width: 220, height: "100vh" }}>
//     <NavigationDrawer
//       workspace={{ name: "Acme", letter: "A" }}   // optional
//       items={items}                               // optional: links and groups (see NavDrawerItem)
//       current="companies"                         // optional, controlled current page
//       onCurrentChange={setCurrent}
//       onNavigate={(item) => router.push(item.href)} // optional: client-side routing
//       onRun={(value) => …}                        // "search", "collapse", "ai", "settings", …
//     />
//   </div>
//
// Semantics: the drawer is a <nav aria-label="Main"> landmark; page links are real <a href>
// links and the current one carries aria-current="page"; a group is a <button aria-expanded>
// that shows and hides its child links. With onNavigate, a link calls it instead of following
// its href (the host routes). Every activation also dispatches a bubbling `kesai:run`
// CustomEvent ({ detail: { value } }) from the drawer.
//
// A pointer click on a closed group opens it and makes its first child the current page, as the
// reference does; Enter or Space on a group only toggles it.
//
// Styling ships with the kit (a scoped <style> keyed on `.tnd`, every value a --tnd-* variable),
// so the drawer looks the same in any host. Pass theme="host" to use the host's shadcn sidebar
// tokens instead.

import * as React from "react";

type TablerIcon = React.ComponentType<{
  size?: number | string;
  stroke?: number | string;
  className?: string;
  "aria-hidden"?: boolean | "true" | "false";
}>;

export interface NavDrawerLink {
  id: string;
  label: string;
  href?: string;
  icon?: TablerIcon;
  /** The icon's colour, light and dark. Child links leave it out: they use the text colour. */
  color?: { light: string; dark: string };
}

export interface NavDrawerItem extends NavDrawerLink {
  /** A group: its child links, shown when it is open. */
  children?: NavDrawerLink[];
}

export interface NavDrawerWorkspace {
  name: string;
  /** The avatar's letter; defaults to the name's first letter. */
  letter?: string;
}

export type NavDrawerTheme = "twenty" | "host";

export interface NavigationDrawerProps {
  workspace?: NavDrawerWorkspace;
  /** The section title above the links. */
  title?: string;
  items?: NavDrawerItem[];
  /** The current page's id (controlled). */
  current?: string;
  defaultCurrent?: string;
  onCurrentChange?: (id: string) => void;
  /** Open groups' ids (controlled). */
  openGroups?: string[];
  onOpenGroupsChange?: (ids: string[]) => void;
  /** Client-side routing: called instead of following the link's href. */
  onNavigate?: (item: NavDrawerLink) => void;
  /** Buttons: "search", "collapse", "home", "ai", "settings", "edit-navigation", "menu:<id>". */
  onRun?: (value: string) => void;
  /** The workspace menu's rows after the workspace itself. */
  menuItems?: { id: string; label: string }[];
  /** The drawer's width in px (the resize handle changes it between minWidth and maxWidth). */
  defaultWidth?: number;
  minWidth?: number;
  maxWidth?: number;
  onWidthChange?: (width: number) => void;
  /** The drawer's accessible name. */
  label?: string;
  /** "twenty" (default): the measured Twenty look. "host": the host's shadcn tokens. */
  theme?: NavDrawerTheme;
  className?: string;
}

/* -------------------------------------------------------------------------- */
/* Shipped content                                                            */
/* -------------------------------------------------------------------------- */

const BLUE = { light: "#3358d4", dark: "#5472e4" };
const RED = { light: "#dd3e42", dark: "#ec5e5e" };
const TEAL = { light: "#0d9b8a", dark: "#0db39e" };
const GREY = { light: "#838383", dark: "#7b7b7b" };
const ORANGE = { light: "#ef5f00", dark: "#ff791b" };
const PURPLE = { light: "#8347b9", dark: "#9a5cd0" };

export const defaultNavDrawerItems: NavDrawerItem[] = [
  {
    id: "companies",
    label: "Companies",
    href: "#companies",
    icon: IconBuildingSkyscraper,
    color: BLUE,
  },
  { id: "people", label: "People", href: "#people", icon: IconUser, color: BLUE },
  {
    id: "opportunities",
    label: "Opportunities",
    href: "#opportunities",
    icon: IconTargetArrow,
    color: RED,
  },
  { id: "tasks", label: "Tasks", href: "#tasks", icon: IconCheckbox, color: TEAL },
  { id: "notes", label: "Notes", href: "#notes", icon: IconNotes, color: TEAL },
  {
    id: "dashboards",
    label: "Dashboards",
    href: "#dashboards",
    icon: IconLayoutDashboard,
    color: GREY,
  },
  {
    id: "automations",
    label: "Automations",
    icon: IconSettingsAutomation,
    color: ORANGE,
    children: [
      { id: "workflows", label: "Workflows", href: "#workflows", icon: IconSettings },
      { id: "workflow-runs", label: "Workflow Runs", href: "#workflow-runs", icon: IconProgress },
      { id: "agents", label: "Agents", href: "#agents", icon: IconRobotFace },
    ],
  },
  {
    id: "campaigns",
    label: "Campaigns",
    icon: IconSend,
    color: PURPLE,
    children: [
      { id: "sequences", label: "Sequences", href: "#sequences", icon: IconSend },
      { id: "templates", label: "Templates", href: "#templates", icon: IconNotes },
    ],
  },
];

const DEFAULT_MENU = [
  { id: "theme", label: "Theme: System" },
  { id: "open-in", label: "Open in: Side panel" },
  { id: "invite", label: "Invite user" },
];

/* -------------------------------------------------------------------------- */
/* Scoped styles                                                              */
/* -------------------------------------------------------------------------- */
// Unlayered CSS, so it outranks Tailwind's layers. Deviation from the reference: the section
// title is #6e6e6e (dark #8f8f8f) rather than #999999 / #818181, so it meets 4.5:1.

const VARS_LIGHT = `
  --tnd-bg: #f9f9f9;
  --tnd-text: #333333;
  --tnd-text-secondary: #666666;
  --tnd-text-muted: #6e6e6e;
  --tnd-icon-muted: #999999;
  --tnd-icon-button: #666666;
  --tnd-border: #ebebeb;
  --tnd-border-light: #f1f1f1;
  --tnd-tint: color(display-p3 0 0 0 / 0.039);
  --tnd-tree: #d6d6d6;
  --tnd-elbow: #999999;
  --tnd-accent: #3e63dd;
  --tnd-ring: #005fcc;
  --tnd-menu-bg: #ffffff;
  --tnd-menu-shadow: 0 2px 4px rgba(0, 0, 0, 0.04), 0 0 4px rgba(0, 0, 0, 0.08);
  --tnd-avatar-bg: #ffdcd3;
  --tnd-avatar-fg: #5c271f;`;

const VARS_DARK = `
  --tnd-bg: #191919;
  --tnd-text: #ebebeb;
  --tnd-text-secondary: #b3b3b3;
  --tnd-text-muted: #8f8f8f;
  --tnd-icon-muted: #818181;
  --tnd-icon-button: #b3b3b3;
  --tnd-border: #222222;
  --tnd-border-light: #1d1d1d;
  --tnd-tint: color(display-p3 1 1 1 / 0.059);
  --tnd-tree: #484848;
  --tnd-elbow: #818181;
  --tnd-accent: #3e63dd;
  --tnd-ring: #99c8ff;
  --tnd-menu-bg: #1b1b1b;
  --tnd-menu-shadow: 0 2px 4px rgba(0, 0, 0, 0.16), 0 0 4px rgba(0, 0, 0, 0.32);
  --tnd-avatar-bg: #4e1511;
  --tnd-avatar-fg: #fbd3cb;`;

const VARS_HOST = `
  --tnd-bg: var(--sidebar, var(--background, #fafafa));
  --tnd-text: var(--sidebar-foreground, var(--foreground, #0a0a0a));
  --tnd-text-secondary: var(--muted-foreground, #737373);
  --tnd-text-muted: var(--muted-foreground, #737373);
  --tnd-icon-muted: var(--muted-foreground, #737373);
  --tnd-icon-button: var(--muted-foreground, #737373);
  --tnd-border: var(--sidebar-border, var(--border, #e5e5e5));
  --tnd-border-light: var(--sidebar-border, var(--border, #e5e5e5));
  --tnd-tint: var(--sidebar-accent, var(--accent, #f5f5f5));
  --tnd-tree: var(--border, #e5e5e5);
  --tnd-elbow: var(--muted-foreground, #737373);
  --tnd-accent: var(--sidebar-ring, var(--ring, #a1a1a1));
  --tnd-ring: var(--sidebar-ring, var(--ring, #a1a1a1));
  --tnd-menu-bg: var(--popover, #ffffff);
  --tnd-menu-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  --tnd-avatar-bg: var(--sidebar-primary, var(--primary, #171717));
  --tnd-avatar-fg: var(--sidebar-primary-foreground, var(--primary-foreground, #fafafa));
  --tnd-font-family: var(--font-sans, inherit);`;

const TWENTY = `.tnd:not([data-kesai-theme="host"])`;

const KIT_CSS = `
.tnd {${VARS_LIGHT}
  --tnd-font-family: "Inter Variable", Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
}
.dark ${TWENTY} {${VARS_DARK}
}
@media (prefers-color-scheme: dark) {
  :root:not(.light):not(.dark) ${TWENTY} {${VARS_DARK}
  }
}
.tnd[data-kesai-theme="host"] {${VARS_HOST}
}

.tnd {
  position: relative; box-sizing: border-box; display: flex; flex-direction: column;
  width: var(--tnd-width, 220px); height: 100%; min-height: 0; flex: none; margin: 0;
  background: var(--tnd-bg); color: var(--tnd-text);
  font-family: var(--tnd-font-family); font-size: 13px; font-weight: 400; line-height: 16px;
  letter-spacing: normal; text-align: left; -webkit-font-smoothing: antialiased;
}
.tnd *, .tnd *::before, .tnd *::after { box-sizing: border-box; }
:where(.tnd) svg { display: block; flex: none; }
:where(.tnd) ul { list-style: none; margin: 0; padding: 0; }
:where(.tnd) button {
  font: inherit; color: inherit; background: none; margin: 0; padding: 0; cursor: pointer;
  text-align: inherit; letter-spacing: inherit;
}
:where(.tnd) a { color: inherit; text-decoration: none; }
:where(.tnd) :focus { outline: none; }

/* rounded (squircle where the browser draws one) */
.tnd .tnd-round { border-radius: 8px; }
@supports (corner-shape: squircle) {
  .tnd .tnd-round { border-radius: 16px; corner-shape: squircle; }
}

/* header */
.tnd-header {
  display: flex; align-items: center; flex: none; height: 48px; padding: 1px 8px 0;
  border-bottom: 1px solid var(--tnd-border);
}
.tnd-switcher {
  display: flex; align-items: center; gap: 8px; flex: 1 1 auto; min-width: 0; height: 28px;
  padding: 3px; border: 1px solid transparent; transition: background-color 100ms ease;
}
.tnd-switcher:hover, .tnd-switcher[aria-expanded="true"] { background: var(--tnd-tint); }
.tnd-avatar {
  display: flex; align-items: center; justify-content: center; flex: none;
  width: 16px; height: 16px; border-radius: 4px; background: var(--tnd-avatar-bg);
  color: var(--tnd-avatar-fg); font-size: 12px; font-weight: 500; line-height: 1;
}
.tnd-name {
  flex: 1 1 auto; min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis;
  font-weight: 500;
}
.tnd-switcher > svg { color: var(--tnd-icon-muted); }
.tnd-icon-button {
  display: flex; align-items: center; justify-content: center; flex: none;
  width: 24px; height: 24px; border: 1px solid transparent; color: var(--tnd-icon-button);
  transition: background-color 100ms ease;
}
.tnd-icon-button:hover { background: var(--tnd-tint); }
.tnd-header .tnd-icon-button + .tnd-icon-button { margin-left: 2px; }

/* mode tabs */
.tnd-tabs {
  display: flex; align-items: flex-start; gap: 2px; flex: none; height: 40px; margin: 0 6px;
  padding-top: 6px; border-bottom: 1px solid var(--tnd-border-light);
}
.tnd-tab {
  display: flex; align-items: center; justify-content: center; gap: 4px; height: 28px;
  min-width: 28px; padding: 0 6px; border-radius: 4px; color: var(--tnd-icon-muted);
  font-weight: 500; transition: background-color 150ms ease, color 150ms ease;
}
.tnd-tab[aria-current="true"], .tnd-tab:hover { background: var(--tnd-tint); color: var(--tnd-text); }
.tnd-tab[aria-current="true"] { padding: 0 6px; }

/* section */
.tnd-scroll { flex: 1 1 auto; min-height: 0; overflow-y: auto; overflow-x: hidden; padding: 8px 6px 12px; }
.tnd-title-row {
  display: flex; align-items: center; height: 28px; padding: 4px 2px 4px 4px; gap: 2px;
}
.tnd-title { font-size: 11px; font-weight: 600; color: var(--tnd-text-muted); line-height: 14px; }
.tnd-title-row > svg { color: var(--tnd-icon-muted); opacity: 0; }
.tnd-edit { margin-left: auto; color: var(--tnd-icon-muted); opacity: 0; }
.tnd-title-row:hover > svg, .tnd-title-row:hover .tnd-edit,
.tnd-title-row:focus-within > svg, .tnd-edit:focus-visible { opacity: 1; }
.tnd-list { display: flex; flex-direction: column; gap: 2px; margin-top: 2px !important; }
.tnd-children { display: flex; flex-direction: column; gap: 2px; margin-top: 2px !important; }

/* rows */
.tnd-row {
  position: relative; display: flex; align-items: center; gap: 8px; width: 100%; height: 28px;
  padding: 4px; border: 1px solid transparent; color: var(--tnd-text-secondary);
  font-weight: 500; transition: background-color 100ms ease, color 100ms ease;
}
.tnd-row:hover, .tnd-row[aria-current="page"] { background: var(--tnd-tint); color: var(--tnd-text); }
.tnd-row-icon { color: var(--tnd-hue, currentColor); }
.dark ${TWENTY} .tnd-row-icon { color: var(--tnd-hue-dark, currentColor); }
@media (prefers-color-scheme: dark) {
  :root:not(.light):not(.dark) ${TWENTY} .tnd-row-icon { color: var(--tnd-hue-dark, currentColor); }
}
.tnd-label { min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.tnd-row > .tnd-chevron { margin-left: -4px; color: inherit; }
.tnd-child { padding-left: 29px; }
.tnd-tree, .tnd-elbow { position: absolute; pointer-events: none; }
.tnd-tree { left: 12px; top: -1px; bottom: -3px; width: 1px; background: var(--tnd-tree); }
.tnd-elbow {
  left: 12px; top: -1px; width: 8px; height: 14px; border: 0 solid var(--tnd-elbow);
  border-left-width: 1px; border-bottom-width: 1px; border-bottom-left-radius: 4px;
}

/* focus rings: links and the switcher get a 2px ring outside the box; buttons and tabs the accent */
.tnd .tnd-row:focus-visible, .tnd .tnd-switcher:focus-visible {
  outline: 1.34px solid var(--tnd-ring); outline-offset: -0.67px;
}
.tnd .tnd-icon-button:focus-visible, .tnd .tnd-tab:focus-visible,
.tnd .tnd-menu-item:focus-visible, .tnd .tnd-resize:focus-visible {
  outline: 2px solid var(--tnd-accent); outline-offset: 0;
}

/* workspace menu */
.tnd-menu {
  position: absolute; z-index: 30; top: 7px; left: 13px; width: 200px; padding: 4px;
  display: flex; flex-direction: column; gap: 2px; border-radius: 8px;
  background: var(--tnd-menu-bg); color: var(--tnd-text); box-shadow: var(--tnd-menu-shadow);
  border: 1px solid var(--tnd-border);
}
.tnd-menu-item {
  display: flex; align-items: center; gap: 8px; height: 32px; padding: 0 8px; width: 100%;
  border-radius: 4px; color: var(--tnd-text-secondary);
}
.tnd-menu-item:hover, .tnd-menu-item:focus-visible { background: var(--tnd-tint); color: var(--tnd-text); }
.tnd-menu-item[data-workspace] { color: var(--tnd-text); font-weight: 500; }
.tnd .tnd-menu-sep { height: 1px; margin: 2px 0; border: 0; background: var(--tnd-border); }

/* resize handle */
.tnd .tnd-resize {
  position: absolute; z-index: 10; top: 0; right: -2px; bottom: 0; width: 4px; height: auto;
  margin: 0; border: 0; cursor: col-resize; background: transparent; color: transparent;
}
.tnd-resize:hover { background: var(--tnd-border); }
`;

/* -------------------------------------------------------------------------- */

const run = (el: HTMLElement | null, value: string) =>
  el?.dispatchEvent(new CustomEvent("kesai:run", { bubbles: true, detail: { value } }));

function useControlled<T>(value: T | undefined, initial: T, onChange?: (v: T) => void) {
  const [own, setOwn] = React.useState(initial);
  const current = value === undefined ? own : value;
  const set = React.useCallback(
    (v: T) => {
      if (value === undefined) setOwn(v);
      onChange?.(v);
    },
    [value, onChange],
  );
  return [current, set] as const;
}

export function NavigationDrawer({
  workspace = { name: "Northstar Demo", letter: "N" },
  title = "Workspace",
  items = defaultNavDrawerItems,
  current,
  defaultCurrent,
  onCurrentChange,
  openGroups,
  onOpenGroupsChange,
  onNavigate,
  onRun,
  menuItems = DEFAULT_MENU,
  defaultWidth = 220,
  minWidth = 180,
  maxWidth = 400,
  onWidthChange,
  label = "Main",
  theme = "twenty",
  className,
}: NavigationDrawerProps) {
  const rootRef = React.useRef<HTMLElement>(null);
  const switcherRef = React.useRef<HTMLButtonElement>(null);
  const menuRef = React.useRef<HTMLDivElement>(null);
  const [cur, setCur] = useControlled(
    current,
    defaultCurrent ?? items[0]?.id ?? "",
    onCurrentChange,
  );
  const [open, setOpen] = useControlled<string[]>(openGroups, [], onOpenGroupsChange);
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [width, setWidthState] = React.useState(defaultWidth);
  const menuId = React.useId();

  const setWidth = (w: number) => {
    const next = Math.round(Math.min(maxWidth, Math.max(minWidth, w)));
    setWidthState(next);
    onWidthChange?.(next);
  };

  const fire = (value: string) => {
    run(rootRef.current, value);
    onRun?.(value);
  };

  const follow = (item: NavDrawerLink, e?: React.MouseEvent) => {
    setCur(item.id);
    run(rootRef.current, item.label);
    if (onNavigate) {
      e?.preventDefault();
      onNavigate(item);
    }
  };

  // Enter or Space on a group only toggles it; any other click also goes to its first child.
  const byKey = React.useRef(false);
  const toggleGroup = (group: NavDrawerItem) => {
    const isOpen = open.includes(group.id);
    setOpen(isOpen ? open.filter((id) => id !== group.id) : [...open, group.id]);
    const first = group.children?.[0];
    if (!isOpen && !byKey.current && first) follow(first);
    byKey.current = false;
  };

  // The workspace menu: focus its first row on open; Escape, Tab or a click outside closes it.
  React.useEffect(() => {
    if (!menuOpen) return;
    menuRef.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!menuRef.current?.contains(t) && !switcherRef.current?.contains(t)) setMenuOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [menuOpen]);

  const closeMenu = (refocus: boolean) => {
    setMenuOpen(false);
    if (refocus) switcherRef.current?.focus();
  };

  const onMenuKey = (e: React.KeyboardEvent) => {
    const rows = [...(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])];
    const at = rows.indexOf(document.activeElement as HTMLElement);
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      closeMenu(true);
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const step = e.key === "ArrowDown" ? 1 : -1;
      rows[(at + step + rows.length) % rows.length]?.focus();
    } else if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      (e.key === "Home" ? rows[0] : rows[rows.length - 1])?.focus();
    } else if (e.key === "Tab") {
      setMenuOpen(false);
    }
  };

  const onResizeKey = (e: React.KeyboardEvent) => {
    const step = e.shiftKey ? 40 : 10;
    if (e.key === "ArrowLeft") setWidth(width - step);
    else if (e.key === "ArrowRight") setWidth(width + step);
    else if (e.key === "Home") setWidth(minWidth);
    else if (e.key === "End") setWidth(maxWidth);
    else return;
    e.preventDefault();
  };

  const onResizePointer = (e: React.PointerEvent<HTMLHRElement>) => {
    e.preventDefault();
    const startX = e.clientX;
    const startW = width;
    const target = e.currentTarget;
    target.setPointerCapture(e.pointerId);
    const move = (ev: PointerEvent) => setWidth(startW + ev.clientX - startX);
    const up = () => {
      target.removeEventListener("pointermove", move);
      target.removeEventListener("pointerup", up);
    };
    target.addEventListener("pointermove", move);
    target.addEventListener("pointerup", up);
  };

  const hue = (item: NavDrawerLink) =>
    item.color
      ? ({
          "--tnd-hue": item.color.light,
          "--tnd-hue-dark": item.color.dark,
        } as React.CSSProperties)
      : undefined;

  const letter = (workspace.letter ?? workspace.name.slice(0, 1)).toUpperCase();

  return (
    <nav
      ref={rootRef}
      aria-label={label}
      className={`tnd${className ? ` ${className}` : ""}`}
      data-kesai-part="navigation-drawer"
      data-kesai-theme={theme}
      style={{ "--tnd-width": `${width}px` } as React.CSSProperties}
    >
      <style href="kesai-twenty-navigation-drawer" precedence="medium">
        {KIT_CSS}
      </style>

      <div className="tnd-header">
        <button
          ref={switcherRef}
          type="button"
          className="tnd-switcher tnd-round"
          data-kesai-switcher=""
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          aria-controls={menuOpen ? menuId : undefined}
          onClick={() => setMenuOpen((o) => !o)}
        >
          <span className="tnd-avatar" aria-hidden="true">
            {letter}
          </span>
          <span className="tnd-name">{workspace.name}</span>
          <IconChevronDown size={16} stroke={1.6} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="tnd-icon-button tnd-round"
          aria-label="Search"
          onClick={() => fire("search")}
        >
          <IconSearch size={14} stroke={2} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="tnd-icon-button tnd-round"
          aria-label="Collapse sidebar"
          onClick={() => fire("collapse")}
        >
          <IconLayoutSidebarLeftCollapse size={14} stroke={2} aria-hidden="true" />
        </button>
      </div>

      {menuOpen && (
        <div
          ref={menuRef}
          id={menuId}
          role="menu"
          aria-label={`${workspace.name} workspace`}
          className="tnd-menu"
          tabIndex={-1}
          onKeyDown={onMenuKey}
        >
          <button
            type="button"
            role="menuitem"
            tabIndex={-1}
            className="tnd-menu-item"
            data-workspace=""
            onClick={() => {
              fire("menu:workspace");
              closeMenu(true);
            }}
          >
            <span className="tnd-avatar" aria-hidden="true">
              {letter}
            </span>
            <span className="tnd-name">{workspace.name}</span>
          </button>
          <hr className="tnd-menu-sep" />
          {menuItems.map((m) => (
            <button
              key={m.id}
              type="button"
              role="menuitem"
              tabIndex={-1}
              className="tnd-menu-item"
              onClick={() => {
                fire(`menu:${m.id}`);
                closeMenu(true);
              }}
            >
              {m.label}
            </button>
          ))}
        </div>
      )}

      {/* biome-ignore lint/a11y/useSemanticElements: a group of buttons, not a form's fieldset */}
      <div className="tnd-tabs" role="group" aria-label="Navigation modes">
        <button type="button" className="tnd-tab" aria-current="true" onClick={() => fire("home")}>
          <IconHome size={16} stroke={1.6} aria-hidden="true" />
          Home
        </button>
        <button type="button" className="tnd-tab" aria-label="AI" onClick={() => fire("ai")}>
          <IconMessageCircle size={16} stroke={1.6} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="tnd-tab"
          aria-label="Settings"
          onClick={() => fire("settings")}
        >
          <IconSettings size={16} stroke={1.6} aria-hidden="true" />
        </button>
      </div>

      <div className="tnd-scroll">
        <div className="tnd-title-row">
          <span className="tnd-title">{title}</span>
          <IconChevronDown size={12} stroke={2} aria-hidden="true" />
          <button
            type="button"
            className="tnd-icon-button tnd-edit tnd-round"
            aria-label="Edit navigation"
            onClick={() => fire("edit-navigation")}
          >
            <IconPencil size={14} stroke={2} aria-hidden="true" />
          </button>
        </div>
        <ul className="tnd-list">
          {items.map((item) => {
            const Icon = item.icon;
            if (item.children) {
              const isOpen = open.includes(item.id);
              const Chevron = isOpen ? IconChevronDown : IconChevronRight;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    className="tnd-row tnd-round"
                    data-kesai-item=""
                    data-kesai-expand=""
                    aria-expanded={isOpen}
                    onKeyDown={(e) => {
                      byKey.current = e.key === "Enter" || e.key === " ";
                    }}
                    onClick={() => toggleGroup(item)}
                    style={hue(item)}
                  >
                    {Icon && (
                      <Icon className="tnd-row-icon" size={16} stroke={2} aria-hidden="true" />
                    )}
                    <span className="tnd-label">{item.label}</span>
                    <Chevron className="tnd-chevron" size={14} stroke={2} aria-hidden="true" />
                  </button>
                  {isOpen && (
                    <ul className="tnd-children">
                      {item.children.map((child, i, all) => {
                        const ChildIcon = child.icon;
                        return (
                          <li key={child.id}>
                            <a
                              href={child.href ?? `#${child.id}`}
                              className="tnd-row tnd-child tnd-round"
                              data-kesai-item=""
                              aria-current={cur === child.id ? "page" : undefined}
                              onClick={(e) => follow(child, e)}
                              style={hue(child)}
                            >
                              {i < all.length - 1 && (
                                <span className="tnd-tree" aria-hidden="true" />
                              )}
                              <span className="tnd-elbow" aria-hidden="true" />
                              {ChildIcon && (
                                <ChildIcon
                                  className="tnd-row-icon"
                                  size={16}
                                  stroke={2}
                                  aria-hidden="true"
                                />
                              )}
                              <span className="tnd-label">{child.label}</span>
                            </a>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </li>
              );
            }
            return (
              <li key={item.id}>
                <a
                  href={item.href ?? `#${item.id}`}
                  className="tnd-row tnd-round"
                  data-kesai-item=""
                  aria-current={cur === item.id ? "page" : undefined}
                  onClick={(e) => follow(item, e)}
                  style={hue(item)}
                >
                  {Icon && (
                    <Icon className="tnd-row-icon" size={16} stroke={2} aria-hidden="true" />
                  )}
                  <span className="tnd-label">{item.label}</span>
                </a>
              </li>
            );
          })}
        </ul>
      </div>

      <hr
        className="tnd-resize"
        aria-orientation="vertical"
        aria-label="Resize navigation drawer"
        aria-valuenow={width}
        aria-valuemin={minWidth}
        aria-valuemax={maxWidth}
        tabIndex={0}
        onKeyDown={onResizeKey}
        onPointerDown={onResizePointer}
      />
    </nav>
  );
}

export default NavigationDrawer;
