import { Command as CommandPrimitive, useCommandState } from "cmdk";

// SPDX-License-Identifier: MIT
// Behaviour modelled on Twenty (AGPL-3.0); no Twenty code
//
// A docked, non-modal command menu: a right-hand side panel holding a search
// field above grouped, filterable commands. Built on shadcn/ui `command` (cmdk).
//
// Usage — works with no props at all (shipped example content, no handlers):
//
//   import { CommandMenu, CommandMenuTrigger } from "@/components/twenty-command-menu";
//
//   const [open, setOpen] = useState(false);
//   <CommandMenuTrigger open={open} onClick={() => setOpen((o) => !o)} />
//   <CommandMenu
//     open={open}
//     onOpenChange={setOpen}
//     groups={groups}            // optional: [{ key: "view", title: "View" }, …]
//     items={items}              // optional: [{ key: "export", group: "view", title: "Export View" }, …]
//     onRun={(value, item) => console.log("ran", value, item)}
//   />
//
// Every row runs even without a `run` field: it dispatches a bubbling
// `kesai:run` CustomEvent ({ detail: { value } }) from the panel, calls `onRun`,
// and closes the menu. ⌘K / Ctrl+K toggles it from anywhere.
//
// Styling ships with the kit (a scoped <style> keyed on `.kcm`), so the menu
// looks the same in any host app. Pass theme="host" to map it onto the host's
// shadcn tokens instead.

import {
  ChevronDown,
  ChevronRight,
  ChevronUp,
  EllipsisVertical,
  MessageCirclePlus,
  X,
} from "lucide-react";
import * as React from "react";

import { CommandGroup, CommandItem, CommandList } from "@/components/ui/command";
import { cn } from "@/lib/utils";

import {
  buildView,
  type CommandMenuEntry,
  type CommandMenuGroup,
  type CommandMenuIcon,
  type CommandMenuItem,
  type CommandMenuPrompt,
  type CommandMenuSection,
  defaultCommandMenuGroups,
  defaultCommandMenuItems,
  defaultCommandMenuPrompt,
  defaultHighlight,
  isMacPlatform,
  PROMPT_VALUE,
  spellShortcut,
} from "./twenty-command-menu-data";

export type {
  CommandMenuGroup,
  CommandMenuIcon,
  CommandMenuItem,
  CommandMenuItemKind,
  CommandMenuPrompt,
} from "./twenty-command-menu-data";
export {
  defaultCommandMenuGroups,
  defaultCommandMenuItems,
  defaultCommandMenuPrompt,
} from "./twenty-command-menu-data";

export type CommandMenuTheme = "twenty" | "host";

export interface CommandMenuProps {
  /** Groups in display order. Defaults to the shipped example groups. */
  groups?: CommandMenuGroup[];
  /** Items; `run` is optional on each. Defaults to the shipped example items. */
  items?: CommandMenuItem[];
  /**
   * Adds the "Ask AI · “query”" row while a query is present (⌘↵ runs it).
   * Defaults to the shipped prompt when `groups` and `items` are not passed.
   */
  prompt?: CommandMenuPrompt;
  /** Controlled open state. */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Panel width on desktop, px (default 400, clamped to 320–600). */
  width?: number;
  placeholder?: string;
  /** Accessible name of the panel. */
  label?: string;
  /** Bind ⌘K / Ctrl+K globally to toggle the menu (default true). */
  hotkey?: boolean;
  /**
   * Called after any row runs, with the run value (the item key, or "__prompt"
   * for the Ask AI row), the item (undefined for the Ask AI row) and the query.
   */
  onRun?: (value: string, item: CommandMenuItem | undefined, detail: { query: string }) => void;
  /** "twenty" (default): the measured Twenty look. "host": the host's shadcn tokens. */
  theme?: CommandMenuTheme;
  className?: string;
}

/* -------------------------------------------------------------------------- */
/* Scoped styles                                                              */
/* -------------------------------------------------------------------------- */
// Unlayered CSS, so it outranks Tailwind's base/components/utilities layers
// (including the shadcn wrappers' own classes and `* { border-color }`).
// Every value reads from a --kcm-* variable defined on the panel root.

const VARS_LIGHT = `
  --kcm-bg: #ffffff;
  --kcm-bg-secondary: #fcfcfc;
  --kcm-bg-tertiary: #f1f1f1;
  --kcm-bg-quaternary: #ebebeb;
  --kcm-border: #ebebeb;
  --kcm-text-primary: #333333;
  --kcm-text-secondary: #666666;
  --kcm-text-tertiary: #999999;
  /* --kcm-text-light is the captures' grey (2.09:1 on white); it is kept for icons
     only. Every muted *text* (placeholder, collapsed preview, detail, shortcut
     hint) uses --kcm-text-muted instead, a deliberate departure from the captures
     to meet WCAG 4.5:1 on the panel and on the highlight tint
     (light #6e6e6e: 5.10 / 4.68; dark #8f8f8f: 5.54 / 4.74). */
  --kcm-text-light: #b3b3b3;
  --kcm-text-muted: #6e6e6e;
  --kcm-tint: rgba(0, 0, 0, 0.039);
  --kcm-tint-lighter: rgba(0, 0, 0, 0.02);
  --kcm-accent: #3e63dd;
  --kcm-shadow: 2px 4px 16px rgba(0, 0, 0, 0.161), 0 2px 4px rgba(0, 0, 0, 0.078);
  --kcm-avatar-bg: #fde4e1;
  --kcm-avatar-fg: #b4302a;`;

const VARS_DARK = `
  --kcm-bg: #171717;
  --kcm-bg-secondary: #1b1b1b;
  --kcm-bg-tertiary: #1d1d1d;
  --kcm-bg-quaternary: #222222;
  --kcm-border: #222222;
  --kcm-text-primary: #ebebeb;
  --kcm-text-secondary: #b3b3b3;
  --kcm-text-tertiary: #818181;
  --kcm-text-light: #666666;
  --kcm-text-muted: #8f8f8f;
  --kcm-tint: rgba(255, 255, 255, 0.059);
  --kcm-tint-lighter: rgba(255, 255, 255, 0.031);
  --kcm-accent: #3e63dd;
  --kcm-shadow: 2px 4px 16px rgba(0, 0, 0, 0.16), 0 2px 4px rgba(0, 0, 0, 0.08);
  --kcm-avatar-bg: #4a1714;
  --kcm-avatar-fg: #ff9b8f;`;

const VARS_METRICS = `
  --kcm-font-family: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --kcm-font-size: 13px;
  --kcm-font-size-hint: 11.96px;
  --kcm-font-weight: 400;
  --kcm-font-weight-medium: 500;
  --kcm-line-height: normal;
  --kcm-border-width: 1px;
  --kcm-topbar-height: 48px;
  --kcm-topbar-padding-x: 8px;
  --kcm-topbar-gap: 16px;
  --kcm-button-size: 24px;
  --kcm-list-padding: 8px;
  --kcm-section-gap: 12px;
  --kcm-heading-gap: 8px;
  --kcm-row-gap: 2px;
  --kcm-heading-height: 32px;
  --kcm-heading-padding-left: 4px;
  --kcm-row-height: 32px;
  --kcm-row-padding-x: 4px;
  --kcm-item-gap: 8px;
  --kcm-tile-size: 24px;
  --kcm-icon-size: 16px;
  --kcm-chevron-size: 14px;
  --kcm-detail-gap: 4px;
  --kcm-radius-row: 4px;
  --kcm-radius-tile: 4px;
  --kcm-radius-button: 8px;
  --kcm-focus-width: 2px;
  --kcm-focus-offset: 1px;
  --kcm-duration: 300ms;
  --kcm-row-transition: 75ms;
  --kcm-button-transition: 100ms;`;

// Phone (< 768px): Twenty's phone capture (390×844 CSS at 2x) measures every
// metric at 14/13 of desktop — 14px text, 34px rows, 56px top bar.
const VARS_PHONE = `
  --kcm-font-size: 14px;
  --kcm-font-size-hint: 12.88px;
  --kcm-topbar-height: 56px;
  --kcm-topbar-padding-x: 9px;
  --kcm-topbar-gap: 17px;
  --kcm-button-size: 25px;
  --kcm-list-padding: 9px;
  --kcm-section-gap: 13px;
  --kcm-heading-gap: 9px;
  --kcm-row-gap: 2px;
  --kcm-heading-height: 34px;
  --kcm-heading-padding-left: 4.5px;
  --kcm-row-height: 34px;
  --kcm-row-padding-x: 4.5px;
  --kcm-item-gap: 8.5px;
  --kcm-tile-size: 26px;
  --kcm-icon-size: 17px;
  --kcm-chevron-size: 15px;
  --kcm-detail-gap: 4.5px;
  --kcm-radius-row: 4.5px;
  --kcm-radius-tile: 4.5px;
  --kcm-radius-button: 8.5px;`;

const VARS_HOST = `
  --kcm-bg: var(--background, #fff);
  --kcm-bg-secondary: color-mix(in oklab, var(--muted, #f5f5f5) 40%, var(--background, #fff));
  --kcm-bg-tertiary: var(--accent, #f5f5f5);
  --kcm-bg-quaternary: var(--muted, #f5f5f5);
  --kcm-border: var(--border, #e5e5e5);
  --kcm-text-primary: var(--foreground, #0a0a0a);
  /* nudged toward the foreground so rows keep 4.5:1 on the host's accent tint */
  --kcm-text-secondary: color-mix(in oklab, var(--muted-foreground, #737373) 88%, var(--foreground, #0a0a0a));
  --kcm-text-tertiary: color-mix(in oklab, var(--muted-foreground, #737373) 75%, var(--background, #fff));
  --kcm-text-light: color-mix(in oklab, var(--muted-foreground, #737373) 55%, var(--background, #fff));
  --kcm-text-muted: color-mix(in oklab, var(--muted-foreground, #737373) 85%, var(--foreground, #0a0a0a));
  --kcm-tint: var(--accent, #f5f5f5);
  --kcm-tint-lighter: color-mix(in oklab, var(--accent, #f5f5f5) 50%, transparent);
  --kcm-accent: var(--ring, #a1a1a1);
  --kcm-avatar-bg: var(--muted, #f5f5f5);
  --kcm-avatar-fg: var(--foreground, #0a0a0a);
  --kcm-font-family: var(--font-sans, inherit);`;

const ROOTS = ".kcm, .kcm-trigger";
const TWENTY = `.kcm:not([data-kesai-theme="host"]), .kcm-trigger:not([data-kesai-theme="host"])`;
const PHONE = "@media (max-width: 767.98px)";

const KIT_CSS = `
${ROOTS} {${VARS_LIGHT}${VARS_METRICS}
}
.dark :is(${TWENTY}) {${VARS_DARK}
}
@media (prefers-color-scheme: dark) {
  :root:not(.light):not(.dark) :is(${TWENTY}) {${VARS_DARK}
  }
}
${PHONE} {
  .kcm {${VARS_PHONE}
  }
}
@supports (corner-shape: squircle) {
  ${ROOTS} { --kcm-radius-row: 12px; --kcm-radius-tile: 8px; --kcm-radius-button: 16px; }
  .kcm .kcm-row, .kcm .kcm-tile, .kcm .kcm-close, .kcm .kcm-toggle, .kcm-trigger { corner-shape: squircle; }
  ${PHONE} { .kcm { --kcm-radius-row: 13px; --kcm-radius-tile: 8.5px; --kcm-radius-button: 17px; } }
}
.kcm[data-kesai-theme="host"], .kcm-trigger[data-kesai-theme="host"] {${VARS_HOST}
}

/* dock: docked in the host's flex row; the width animates 0 <-> panel width */
.kcm-dock {
  position: relative; flex: 0 0 auto; height: 100%; width: 0; overflow: hidden;
  transition: width 300ms ease;
}
.kcm-dock[data-state="open"] { width: var(--kcm-panel-width, 400px); }

/* panel root */
.kcm {
  display: flex; flex-direction: column; box-sizing: border-box;
  height: 100%; width: var(--kcm-panel-width, 400px); margin: 0; padding: 0;
  border: 0; border-left: var(--kcm-border-width) solid var(--kcm-border); border-radius: 0;
  background: var(--kcm-bg); color: var(--kcm-text-secondary); box-shadow: none;
  font-family: var(--kcm-font-family); font-size: var(--kcm-font-size);
  font-weight: var(--kcm-font-weight); line-height: var(--kcm-line-height);
  letter-spacing: normal; text-align: left; text-transform: none;
  -webkit-font-smoothing: antialiased;
}
.kcm *, .kcm *::before, .kcm *::after {
  box-sizing: border-box; border-color: var(--kcm-border); outline-color: var(--kcm-accent);
}

${PHONE} {
  .kcm-dock {
    position: fixed; inset: 0; z-index: 50; width: 100%; height: 100%;
    pointer-events: none; transition: none;
  }
  .kcm-dock[data-state="open"] { width: 100%; pointer-events: auto; }
  .kcm {
    width: 100%; transform: translateX(100%); box-shadow: var(--kcm-shadow);
    transition: transform var(--kcm-duration) ease-out;
  }
  .kcm-dock[data-state="open"] > .kcm { transform: none; }
}

.kcm .kcm-cmd {
  display: flex; flex-direction: column; flex: 1 1 auto; min-height: 0; width: 100%;
  margin: 0; padding: 0; border: 0; border-radius: 0; background: transparent;
  color: inherit; outline: none; overflow: hidden;
}

/* top bar */
.kcm .kcm-top {
  display: flex; flex: 0 0 auto; align-items: center; gap: var(--kcm-topbar-gap);
  height: var(--kcm-topbar-height); margin: 0; padding: 0 var(--kcm-topbar-padding-x);
  background: var(--kcm-bg-secondary);
  border: 0; border-bottom: var(--kcm-border-width) solid var(--kcm-border);
}
.kcm .kcm-input {
  flex: 1 1 auto; min-width: 0; height: 100%; margin: 0; padding: 0;
  border: 0; border-radius: 0; background: transparent; box-shadow: none; outline: none;
  appearance: none; color: var(--kcm-text-primary);
  font-family: inherit; font-size: var(--kcm-font-size); font-weight: var(--kcm-font-weight);
  line-height: var(--kcm-line-height); letter-spacing: normal;
}
.kcm .kcm-input::placeholder { color: var(--kcm-text-muted); opacity: 1; }
.kcm .kcm-input:focus, .kcm .kcm-input:focus-visible { outline: none; box-shadow: none; }

.kcm .kcm-close, .kcm-trigger {
  display: inline-flex; flex: 0 0 auto; align-items: center; justify-content: center;
  width: var(--kcm-button-size); height: var(--kcm-button-size); margin: 0; padding: 0;
  border: var(--kcm-border-width) solid var(--kcm-tint); border-radius: var(--kcm-radius-button);
  background: var(--kcm-tint-lighter); color: var(--kcm-text-secondary); box-shadow: none;
  cursor: pointer; font: inherit; line-height: 1;
  transition: background-color var(--kcm-button-transition) ease;
}
.kcm-trigger { border-color: var(--kcm-border); background: var(--kcm-bg); }
.kcm .kcm-close:hover, .kcm-trigger:hover { background: var(--kcm-bg-tertiary); }
.kcm .kcm-close:active, .kcm-trigger:active { background: var(--kcm-bg-quaternary); }

.kcm .kcm-icon, .kcm-trigger .kcm-icon {
  flex: 0 0 auto; width: var(--kcm-icon-size); height: var(--kcm-icon-size);
}

/* list */
.kcm .kcm-list {
  flex: 1 1 auto; min-height: 0; max-height: none; height: auto;
  margin: 0; padding: var(--kcm-list-padding);
  overflow-x: hidden; overflow-y: auto; scroll-padding: 0; outline: none;
}
.kcm .kcm-list > [cmdk-list-sizer] { display: flex; flex-direction: column; gap: var(--kcm-section-gap); }
.kcm .kcm-group { margin: 0; padding: 0; overflow: visible; color: inherit; }
.kcm .kcm-group > [cmdk-group-heading] {
  margin: 0 0 var(--kcm-heading-gap); padding: 0;
  font-size: inherit; font-weight: inherit; color: inherit;
}
.kcm .kcm-group[data-collapsible] > [cmdk-group-heading] { margin: 0; }
.kcm .kcm-group > [cmdk-group-items] { display: flex; flex-direction: column; gap: var(--kcm-row-gap); }

/* section headings */
.kcm .kcm-heading {
  display: flex; align-items: center; gap: var(--kcm-item-gap);
  height: var(--kcm-heading-height); margin: 0; padding: 0 0 0 var(--kcm-heading-padding-left);
  border: 0; border-bottom: var(--kcm-border-width) solid var(--kcm-border); user-select: none;
}
.kcm .kcm-heading-icon {
  display: flex; flex: 0 0 auto; align-items: center; justify-content: center;
  width: var(--kcm-tile-size); color: var(--kcm-text-secondary);
}
.kcm .kcm-heading-text {
  flex: 0 1 auto; min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis;
  font-size: var(--kcm-font-size); font-weight: var(--kcm-font-weight-medium); color: var(--kcm-text-primary);
}
.kcm .kcm-preview {
  flex: 1 1 auto; min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis;
  font-size: var(--kcm-font-size); font-weight: var(--kcm-font-weight);
  /* See --kcm-text-muted: deliberately darker than the captures. */
  color: var(--kcm-text-muted);
}
.kcm .kcm-toggle {
  display: flex; flex: 0 0 auto; align-items: center; justify-content: center;
  width: var(--kcm-button-size); height: var(--kcm-button-size); margin: 0 0 0 auto; padding: 0;
  border: 0; border-radius: var(--kcm-radius-tile); background: transparent; box-shadow: none;
  color: var(--kcm-text-secondary); cursor: pointer;
}
.kcm .kcm-toggle:hover { background: var(--kcm-tint); }
.kcm .kcm-avatar, .kcm-avatar {
  display: inline-flex; align-items: center; justify-content: center;
  width: var(--kcm-icon-size, 16px); height: var(--kcm-icon-size, 16px); border-radius: 4px;
  background: var(--kcm-avatar-bg); color: var(--kcm-avatar-fg);
  font-size: 10px; font-weight: 600; line-height: 1;
}

/* rows */
.kcm .kcm-row {
  position: relative; display: flex; align-items: center; gap: var(--kcm-item-gap);
  width: 100%; min-height: var(--kcm-row-height); margin: 0; padding: 0 var(--kcm-row-padding-x);
  border: 0; border-radius: var(--kcm-radius-row); background: transparent; box-shadow: none;
  color: var(--kcm-text-secondary); opacity: 1;
  font-size: var(--kcm-font-size); font-weight: var(--kcm-font-weight); line-height: var(--kcm-line-height);
  cursor: pointer; user-select: none; outline: none;
  transition: background-color var(--kcm-row-transition) ease;
}
.kcm .kcm-row[data-first] { scroll-margin-top: calc(var(--kcm-heading-height) + 2 * var(--kcm-list-padding)); }
@media (hover: hover) { .kcm .kcm-row:hover { background: var(--kcm-tint); } }
.kcm .kcm-row[data-selected="true"] { background: var(--kcm-tint); color: var(--kcm-text-secondary); }
.kcm .kcm-row[data-disabled="true"] {
  color: var(--kcm-text-tertiary); background: transparent; cursor: default; pointer-events: none;
}
.kcm .kcm-row > svg:last-child { display: none; } /* shadcn's built-in check mark */
.kcm .kcm-row[data-kind="heading"] {
  height: var(--kcm-heading-height); min-height: var(--kcm-heading-height);
  padding: 0 0 0 var(--kcm-heading-padding-left); border-radius: 0;
  border-bottom: var(--kcm-border-width) solid var(--kcm-border); cursor: default;
}
@media (hover: hover) { .kcm .kcm-row[data-kind="heading"]:hover { background: transparent; } }
.kcm .kcm-row[data-kind="heading"][data-selected="true"] {
  background: var(--kcm-tint); border-radius: var(--kcm-radius-tile);
}
.kcm .kcm-row[data-kind="heading"][data-expanded] {
  margin-bottom: calc(var(--kcm-heading-gap) - var(--kcm-row-gap));
}

.kcm .kcm-row:focus-visible, .kcm .kcm-close:focus-visible, .kcm-trigger:focus-visible {
  outline: var(--kcm-focus-width) solid var(--kcm-accent);
  outline-offset: var(--kcm-focus-offset); box-shadow: none;
}
.kcm .kcm-row:focus:not(:focus-visible), .kcm .kcm-close:focus:not(:focus-visible) { outline: none; }

.kcm .kcm-tile {
  display: flex; flex: 0 0 auto; align-items: center; justify-content: center;
  width: var(--kcm-tile-size); height: var(--kcm-tile-size);
  border-radius: var(--kcm-radius-tile); background: var(--kcm-tint); color: var(--kcm-text-secondary);
}
.kcm .kcm-label { display: flex; flex: 1 1 auto; min-width: 0; align-items: center; gap: var(--kcm-detail-gap); }
.kcm .kcm-text, .kcm .kcm-detail { min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.kcm .kcm-text { flex: 0 1 auto; }
.kcm .kcm-detail { flex: 0 1 auto; color: var(--kcm-text-muted); }
.kcm .kcm-dot { flex: 0 0 auto; color: var(--kcm-text-muted); }
.kcm .kcm-hint {
  display: flex; flex: 0 0 auto; align-items: center; gap: var(--kcm-detail-gap);
  margin-left: auto; padding-right: var(--kcm-row-padding-x);
  font-size: var(--kcm-font-size-hint); font-weight: var(--kcm-font-weight);
  color: var(--kcm-text-muted); white-space: nowrap;
}
.kcm .kcm-kbd {
  margin: 0; padding: 0; border: 0; background: none; box-shadow: none;
  font: inherit; color: inherit;
}
.kcm .kcm-sub {
  flex: 0 0 auto; width: var(--kcm-chevron-size); height: var(--kcm-chevron-size);
  color: var(--kcm-text-light);
}
.kcm .kcm-sr {
  position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; border: 0;
  overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap;
}

@media (prefers-reduced-motion: reduce) {
  .kcm-dock, .kcm, .kcm .kcm-row, .kcm .kcm-close, .kcm-trigger { transition: none; }
}
`;

/** Injected once per document (React 19 hoists and de-duplicates by href). */
function KitStyles() {
  return (
    <style href="kesai-twenty-command-menu" precedence="medium">
      {KIT_CSS}
    </style>
  );
}

function renderIcon(icon: CommandMenuIcon | undefined) {
  if (!icon) return null;
  if (React.isValidElement(icon)) return icon;
  const Icon = icon as React.ComponentType<{
    className?: string;
    strokeWidth?: number;
    "aria-hidden"?: boolean;
  }>;
  return <Icon className="kcm-icon" strokeWidth={1.6} aria-hidden />;
}

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  );
}

/* -------------------------------------------------------------------------- */
/* Small parts                                                                */
/* -------------------------------------------------------------------------- */

function ShortcutHint({ steps }: { steps: string[] }) {
  return (
    <span role="img" aria-label={spellShortcut(steps)} className="kcm-hint">
      {steps.map((step, i) => (
        <React.Fragment key={i}>
          {i > 0 && <span>then</span>}
          <kbd className="kcm-kbd">{step}</kbd>
        </React.Fragment>
      ))}
    </span>
  );
}

function IconTile({ icon }: { icon?: CommandMenuIcon }) {
  return (
    <span aria-hidden className="kcm-tile">
      {renderIcon(icon)}
    </span>
  );
}

/**
 * cmdk keeps `aria-activedescendant` in sync for its own navigation; when the
 * highlight is set from outside (filter defaults, focus, toggles) its cached id
 * can lag one step. This child re-derives it from the DOM after every commit so
 * the input and listbox always point at the row carrying aria-selected="true".
 */
function ActiveDescendantSync({
  inputRef,
  listRef,
}: {
  inputRef: React.RefObject<HTMLInputElement | null>;
  listRef: React.RefObject<HTMLDivElement | null>;
}) {
  const value = useCommandState((s) => s.value);
  const selectedItemId = useCommandState((s) => s.selectedItemId);
  const lastScrolled = React.useRef<string | null>(null);

  const sync = React.useCallback(() => {
    const list = listRef.current;
    const active = list?.querySelector<HTMLElement>('[cmdk-item][aria-selected="true"]') ?? null;
    for (const node of [inputRef.current, list]) {
      if (!node) continue;
      const current = node.getAttribute("aria-activedescendant");
      if (active && current !== active.id) node.setAttribute("aria-activedescendant", active.id);
      else if (!active && current !== null) node.removeAttribute("aria-activedescendant");
    }
    if (active && lastScrolled.current !== active.id) {
      active.scrollIntoView({ block: "nearest", behavior: "auto" });
    }
    lastScrolled.current = active?.id ?? null;
  }, [inputRef, listRef]);

  // After every commit…
  React.useLayoutEffect(sync);

  // …and whenever the DOM changes underneath us (cmdk writes its own cached id
  // on later renders; rows mount and unmount while filtering).
  React.useEffect(() => {
    const list = listRef.current;
    const input = inputRef.current;
    if (!list) return;
    const observer = new MutationObserver(sync);
    observer.observe(list, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["aria-selected", "aria-activedescendant"],
    });
    if (input)
      observer.observe(input, { attributes: true, attributeFilter: ["aria-activedescendant"] });
    sync();
    return () => observer.disconnect();
  }, [sync, inputRef, listRef]);

  // Re-render on store changes so the effect above runs.
  void value;
  void selectedItemId;
  return null;
}

/* -------------------------------------------------------------------------- */
/* CommandMenu                                                                */
/* -------------------------------------------------------------------------- */

export function CommandMenu({
  groups: groupsProp,
  items: itemsProp,
  prompt: promptProp,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  width = 400,
  placeholder = "Type anything...",
  label = "Command menu",
  hotkey = true,
  onRun,
  theme = "twenty",
  className,
}: CommandMenuProps) {
  const usingDefaults = groupsProp === undefined && itemsProp === undefined;
  const groups = groupsProp ?? defaultCommandMenuGroups;
  const items = itemsProp ?? defaultCommandMenuItems;
  const prompt = promptProp ?? (usingDefaults ? defaultCommandMenuPrompt : undefined);

  const panelWidth = Math.min(600, Math.max(320, width));
  const isMac = React.useMemo(isMacPlatform, []);

  /* ---- open state (controlled or not) ---- */
  const [openState, setOpenState] = React.useState(defaultOpen);
  const isOpen = openProp ?? openState;
  const openRef = React.useRef(isOpen);
  openRef.current = isOpen;
  const setOpen = React.useCallback(
    (next: boolean) => {
      if (openProp === undefined) setOpenState(next);
      onOpenChange?.(next);
    },
    [openProp, onOpenChange],
  );

  /* ---- query, per-query toggles, highlight ---- */
  const [query, setQuery] = React.useState("");
  const [toggles, setToggles] = React.useState<{ query: string; map: Record<string, boolean> }>({
    query: "",
    map: {},
  });
  const toggled = toggles.query === query ? toggles.map : undefined;

  const view = React.useMemo(
    () => buildView({ groups, items, query, toggled, prompt }),
    [groups, items, query, toggled, prompt],
  );
  const viewRef = React.useRef(view);
  viewRef.current = view;

  const [highlight, setHighlightState] = React.useState(() => defaultHighlight(view, ""));
  const highlightRef = React.useRef(highlight);
  const setHighlight = React.useCallback((value: string) => {
    highlightRef.current = value;
    setHighlightState(value);
  }, []);
  // Bumped to make cmdk re-read the controlled value when it drifted on its own.
  const [nonce, setNonce] = React.useState(0);
  const userNavRef = React.useRef(false);

  const applyQuery = React.useCallback(
    (next: string) => {
      setQuery(next);
      const nextView = buildView({ groups, items, query: next, prompt });
      setHighlight(defaultHighlight(nextView, next));
    },
    [groups, items, prompt, setHighlight],
  );

  const applyQueryRef = React.useRef(applyQuery);
  applyQueryRef.current = applyQuery;

  /* ---- mount / animation ---- */
  const [mounted, setMounted] = React.useState(isOpen);
  const [shown, setShown] = React.useState(isOpen);
  const panelRef = React.useRef<HTMLElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const listRef = React.useRef<HTMLDivElement>(null);
  const returnFocusRef = React.useRef<HTMLElement | null>(null);
  const prevOpen = React.useRef(isOpen);

  React.useLayoutEffect(() => {
    if (prevOpen.current === isOpen) return;
    prevOpen.current = isOpen;
    if (isOpen) {
      // Remember where focus was (trigger, or wherever ⌘K was pressed).
      const active = document.activeElement as HTMLElement | null;
      returnFocusRef.current = active && active !== document.body ? active : null;
      applyQueryRef.current("");
      setToggles({ query: "", map: {} });
      setMounted(true);
      if (prefersReducedMotion()) {
        setShown(true);
        return;
      }
      let raf2 = 0;
      const raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => setShown(true));
      });
      return () => {
        cancelAnimationFrame(raf1);
        cancelAnimationFrame(raf2);
      };
    }

    // Closing: hand focus back before the panel goes away.
    const panel = panelRef.current;
    const active = document.activeElement;
    const focusWasInside = !active || active === document.body || !!panel?.contains(active);
    if (focusWasInside) {
      const target = returnFocusRef.current;
      const fallback = document.querySelector<HTMLElement>("[data-kesai-trigger]");
      const destination = target?.isConnected && !panel?.contains(target) ? target : fallback;
      destination?.focus({ preventScroll: true });
    }
    returnFocusRef.current = null;
    setShown(false);
    if (prefersReducedMotion()) {
      setMounted(false);
      return;
    }
    const timer = window.setTimeout(() => setMounted(false), 320);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only open/close transitions matter
  }, [isOpen]);

  // Focus the field once the panel is in the DOM.
  React.useEffect(() => {
    if (isOpen && mounted) inputRef.current?.focus({ preventScroll: true });
  }, [isOpen, mounted]);

  /* ---- global ⌘K / Ctrl+K ---- */
  React.useEffect(() => {
    if (!hotkey) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key?.toLowerCase() !== "k" || !(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey)
        return;
      e.preventDefault();
      setOpen(!openRef.current);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [hotkey, setOpen]);

  /* ---- running ---- */
  const close = React.useCallback(() => setOpen(false), [setOpen]);

  const toggleGroup = React.useCallback(
    (section: CommandMenuSection) => {
      const q = query;
      setToggles((prev) => ({
        query: q,
        map: { ...(prev.query === q ? prev.map : {}), [section.group.key]: !section.expanded },
      }));
      if (section.headingValue) setHighlight(section.headingValue);
    },
    [query, setHighlight],
  );

  const dispatchRun = React.useCallback(
    (value: string, item: CommandMenuItem | undefined) => {
      const q = query.trim();
      panelRef.current?.dispatchEvent(
        new CustomEvent("kesai:run", { bubbles: true, detail: { value, query: q } }),
      );
      onRun?.(value, item, { query: q });
    },
    [onRun, query],
  );

  const runEntry = React.useCallback(
    (entry: CommandMenuEntry) => {
      if (entry.type === "prompt") {
        dispatchRun(PROMPT_VALUE, undefined);
        prompt?.run?.(entry.query);
        close();
        return;
      }
      const { item } = entry;
      if (item.disabled) return;
      // No handler is fine: the event and onRun are the contract.
      dispatchRun(item.key, item);
      item.run?.();
      if (!item.opensSubpage && item.closeOnRun !== false) close();
    },
    [prompt, dispatchRun, close],
  );

  const runPrompt = React.useCallback(() => {
    if (!view.promptValue) return;
    runEntry({ type: "prompt", value: PROMPT_VALUE, query: query.trim() });
  }, [view.promptValue, runEntry, query]);

  /* ---- cmdk highlight bridge ---- */
  const handleValueChange = React.useCallback(
    (value: string) => {
      if (userNavRef.current) {
        userNavRef.current = false;
        setHighlight(value);
        return;
      }
      // cmdk auto-picked a row (after a search change or a remount). Keep ours
      // if it is still on screen; otherwise follow cmdk.
      const desired = highlightRef.current;
      if (value === desired) return;
      if (desired === "" || viewRef.current.selectable.includes(desired)) setNonce((n) => n + 1);
      else setHighlight(value);
    },
    [setHighlight],
  );

  const markUserNav = () => {
    userNavRef.current = true;
    window.setTimeout(() => {
      userNavRef.current = false;
    }, 0);
  };

  const onCommandKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    const inField = target === inputRef.current;

    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      if (query.trim() && view.promptValue) {
        e.preventDefault();
        runPrompt();
      }
      return;
    }

    if (["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) {
      // Keep DOM focus in the field (combobox pattern).
      if (!inField && target.hasAttribute("cmdk-item"))
        inputRef.current?.focus({ preventScroll: true });
      if (!highlightRef.current && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
        e.preventDefault();
        const first = viewRef.current.selectable[0];
        if (first) setHighlight(first);
        return;
      }
      markUserNav();
      return;
    }

    if (e.key === " " && !inField && target.hasAttribute("cmdk-item")) {
      e.preventDefault();
      target.click();
    }
  };

  // Two-stage Escape, ahead of other listeners.
  const onPanelKeyDownCapture = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key !== "Escape" || e.nativeEvent.isComposing) return;
    e.preventDefault();
    e.stopPropagation();
    if (query !== "") {
      applyQuery("");
      inputRef.current?.focus({ preventScroll: true });
    } else {
      close();
    }
  };

  if (!mounted) return <KitStyles />;

  const cmdkValue = highlight + (nonce % 2 ? " " : "");
  const submitHint = isMac ? "⌘↵" : "Ctrl↵";

  return (
    <>
      <KitStyles />
      <div
        data-state={shown ? "open" : "closed"}
        style={{ "--kcm-panel-width": `${panelWidth}px` } as React.CSSProperties}
        className={cn("kcm-dock", className)}
      >
        <aside
          ref={panelRef}
          aria-label={label}
          data-kesai-part={isOpen ? "command-menu" : undefined}
          data-kesai-cm=""
          data-kesai-theme={theme}
          onKeyDownCapture={onPanelKeyDownCapture}
          className="kcm"
        >
          <CommandPrimitive
            shouldFilter={false}
            loop={false}
            vimBindings={false}
            disablePointerSelection
            value={cmdkValue}
            onValueChange={handleValueChange}
            onKeyDown={onCommandKeyDown}
            label="Search"
            className="kcm-cmd"
          >
            {/* Top bar */}
            <div className="kcm-top">
              <CommandPrimitive.Input
                ref={inputRef}
                value={query}
                onValueChange={applyQuery}
                placeholder={placeholder}
                aria-label="Search"
                data-kesai-input=""
                className="kcm-input"
              />
              <button
                type="button"
                onClick={close}
                aria-label="Close side panel"
                title="Close side panel"
                className="kcm-close"
              >
                <X className="kcm-icon" strokeWidth={1.6} aria-hidden />
              </button>
            </div>

            {/* List */}
            <CommandList
              ref={listRef}
              label="Commands"
              onClickCapture={markUserNav}
              className="kcm-list"
            >
              {view.sections.map((section) => (
                <Section
                  key={section.group.key}
                  section={section}
                  submitHint={submitHint}
                  promptLabel={prompt?.label ?? "Ask AI"}
                  promptIcon={prompt?.icon ?? MessageCirclePlus}
                  onRun={runEntry}
                  onToggle={toggleGroup}
                  onRowFocus={setHighlight}
                />
              ))}
            </CommandList>
            <ActiveDescendantSync inputRef={inputRef} listRef={listRef} />
          </CommandPrimitive>
          <div aria-live="polite" className="kcm-sr">
            {query.trim()
              ? `${view.resultCount} ${view.resultCount === 1 ? "result" : "results"}`
              : ""}
          </div>
        </aside>
      </div>
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* Sections and rows                                                          */
/* -------------------------------------------------------------------------- */

function HeadingContent({ group }: { group: CommandMenuGroup }) {
  return (
    <>
      <span aria-hidden className="kcm-heading-icon">
        {renderIcon(group.icon)}
      </span>
      <span className="kcm-heading-text" title={headingText(group)}>
        {headingText(group)}
      </span>
    </>
  );
}

const headingText = (group: CommandMenuGroup) =>
  group.context ? `${group.title}: ${group.context}` : group.title;

function Section({
  section,
  submitHint,
  promptLabel,
  promptIcon,
  onRun,
  onToggle,
  onRowFocus,
}: {
  section: CommandMenuSection;
  submitHint: string;
  promptLabel: string;
  promptIcon: CommandMenuIcon;
  onRun: (entry: CommandMenuEntry) => void;
  onToggle: (section: CommandMenuSection) => void;
  onRowFocus: (value: string) => void;
}) {
  const { group, collapsible, expanded } = section;
  const text = headingText(group);
  const toggleLabel = `${expanded ? "Collapse" : "Expand"} ${group.title}`;

  return (
    <CommandGroup
      value={group.key}
      data-collapsible={collapsible ? "" : undefined}
      heading={
        collapsible ? (
          <span className="kcm-sr">{text}</span>
        ) : (
          <div className="kcm-heading">
            <HeadingContent group={group} />
          </div>
        )
      }
      className="kcm-group"
    >
      {collapsible && (
        <CommandItem
          value={section.headingValue}
          onSelect={() => onToggle(section)}
          // Visible text first (label-in-name), then the state.
          aria-label={expanded ? `${text}, expanded` : `${text} ${section.preview}, collapsed`}
          tabIndex={-1}
          data-kesai-group={group.key}
          data-kind="heading"
          data-expanded={expanded ? "" : undefined}
          className="kcm-row"
        >
          <HeadingContent group={group} />
          {/* the space keeps title and preview apart in the text content (label-in-name);
              flex drops whitespace-only text, so the layout is unchanged */}
          {section.preview && " "}
          {section.preview && <span className="kcm-preview">{section.preview}</span>}
          {/* Pointer-only chevron. Not focusable and aria-hidden, so the option has no
              interactive descendant; the row itself (Enter / click) is the control and
              announces its state through aria-label. role="button" only makes
              aria-expanded a permitted attribute for the test hook. */}
          {/* biome-ignore lint/a11y/useSemanticElements: decorative and aria-hidden; a <button> would be the nested interactive control axe rejects */}
          {/* biome-ignore lint/a11y/useFocusableInteractive: deliberately not focusable (see above) */}
          <span
            role="button"
            aria-hidden="true"
            data-kesai-expand=""
            aria-expanded={expanded}
            title={toggleLabel}
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => {
              e.stopPropagation();
              onToggle(section);
            }}
            className="kcm-toggle"
          >
            {expanded ? (
              <ChevronUp className="kcm-icon" strokeWidth={1.6} aria-hidden />
            ) : (
              <ChevronDown className="kcm-icon" strokeWidth={1.6} aria-hidden />
            )}
          </span>
        </CommandItem>
      )}

      {expanded &&
        section.entries.map((entry, index) => (
          <Row
            key={entry.value}
            entry={entry}
            first={index === 0}
            submitHint={submitHint}
            promptLabel={promptLabel}
            promptIcon={promptIcon}
            onRun={onRun}
            onRowFocus={onRowFocus}
          />
        ))}
    </CommandGroup>
  );
}

function Row({
  entry,
  first,
  submitHint,
  promptLabel,
  promptIcon,
  onRun,
  onRowFocus,
}: {
  entry: CommandMenuEntry;
  first: boolean;
  submitHint: string;
  promptLabel: string;
  promptIcon: CommandMenuIcon;
  onRun: (entry: CommandMenuEntry) => void;
  onRowFocus: (value: string) => void;
}) {
  const isPrompt = entry.type === "prompt";
  const item = isPrompt ? undefined : entry.item;
  const runnable = isPrompt || (!!item && !item.disabled);
  const title = isPrompt ? promptLabel : item?.title;
  const detail = isPrompt ? `“${entry.query}”` : item?.detail;
  const icon = isPrompt ? promptIcon : item?.icon;
  const keys = isPrompt ? [submitHint] : item?.keys;

  return (
    <CommandItem
      value={entry.value}
      disabled={!runnable}
      onSelect={() => onRun(entry)}
      onFocus={runnable ? () => onRowFocus(entry.value) : undefined}
      tabIndex={runnable ? 0 : undefined}
      data-kesai-item={runnable ? "" : undefined}
      data-first={first ? "" : undefined}
      className="kcm-row"
    >
      <IconTile icon={icon} />
      <span className="kcm-label">
        <span className="kcm-text" title={title}>
          {title}
        </span>
        {detail && (
          <>
            <span aria-hidden className="kcm-dot">
              ·
            </span>
            <span className="kcm-detail">{detail}</span>
          </>
        )}
      </span>
      {keys && keys.length > 0 && <ShortcutHint steps={keys} />}
      {item?.opensSubpage && <ChevronRight aria-hidden className="kcm-sub" strokeWidth={1.6} />}
    </CommandItem>
  );
}

/* -------------------------------------------------------------------------- */
/* Trigger                                                                    */
/* -------------------------------------------------------------------------- */

export interface CommandMenuTriggerProps extends React.ComponentProps<"button"> {
  /** Current open state, reflected as aria-expanded. */
  open?: boolean;
  /** Same as CommandMenu's `theme`. */
  theme?: CommandMenuTheme;
}

/** 24×24 outline icon button marked with `data-kesai-trigger`. Focus returns here on close. */
export function CommandMenuTrigger({
  open,
  theme = "twenty",
  className,
  children,
  ...props
}: CommandMenuTriggerProps) {
  const shortcut = isMacPlatform() ? "⌘K" : "Ctrl+K";
  return (
    <>
      <KitStyles />
      <button
        type="button"
        data-kesai-trigger=""
        data-kesai-open-key="ControlOrMeta+k"
        data-kesai-theme={theme}
        aria-label="Command Menu"
        aria-expanded={open}
        aria-keyshortcuts={isMacPlatform() ? "Meta+K" : "Control+K"}
        title={`Command menu (${shortcut})`}
        className={cn("kcm-trigger", className)}
        {...props}
      >
        {children ?? <EllipsisVertical className="kcm-icon" strokeWidth={1.6} aria-hidden />}
      </button>
    </>
  );
}
