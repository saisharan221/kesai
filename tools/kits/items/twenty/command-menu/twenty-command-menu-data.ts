import {
  ArrowUpRight,
  Blocks,
  Bot,
  Building2,
  Calendar,
  CircleUserRound,
  Columns2,
  Command,
  Copy,
  FileInput,
  FileOutput,
  History,
  LayoutDashboard,
  List,
  Mail,
  MessageCircle,
  MessageCirclePlus,
  MessagesSquare,
  Moon,
  PanelLeft,
  Pencil,
  Plus,
  Search,
  Send,
  Settings,
  Sparkles,
  SquareCheck,
  StickyNote,
  Sun,
  Table2,
  Terminal,
  UserRoundPlus,
  Workflow,
} from "lucide-react";

// SPDX-License-Identifier: MIT
// Behaviour modelled on Twenty (AGPL-3.0); no Twenty code
//
// Data model and pure helpers for the docked command menu: filtering,
// collapsed-group previews, display order and the default-highlight rule.

import * as React from "react";

/** A lucide-style icon component, or any ready-made element (e.g. an avatar). */
export type CommandMenuIcon =
  | React.ComponentType<{ className?: string; strokeWidth?: number; "aria-hidden"?: boolean }>
  | React.ReactElement;

export interface CommandMenuGroup {
  /** Stable id, unique within the menu. */
  key: string;
  /** Heading text, e.g. "View", "Go to". */
  title: string;
  /** Optional context, shown as "title: context". */
  context?: string;
  /** Heading icon or a context avatar element. */
  icon?: CommandMenuIcon;
  /** Collapsed by default with an inline preview of its first items. */
  collapsible?: boolean;
  /** Sort key. Groups without one keep the order they were passed in. */
  order?: number;
}

export type CommandMenuItemKind = "command" | "fallback";

export interface CommandMenuItem {
  /** Stable id; also the value reported by `kesai:run`. Must not start with "__". */
  key: string;
  /** Key of the group the item belongs to. */
  group: string;
  /** Row label. */
  title: string;
  /** Secondary text after a middle dot. Also searched. */
  detail?: string;
  /** Label used in a collapsed group's preview (defaults to the title minus the group-title prefix). */
  previewLabel?: string;
  icon?: CommandMenuIcon;
  /** Shortcut as a sequence of steps, e.g. ["G", "C"] → "G then C". Searched as "gc". */
  keys?: string[];
  /** Pinned items come first within their group. */
  pinned?: boolean;
  /** `fallback` rows only show when a query matches no command (and with an empty query). */
  kind?: CommandMenuItemKind;
  /** Shows a right chevron; running it keeps the panel open. */
  opensSubpage?: boolean;
  /** Status row: not runnable, not highlightable, tertiary text. */
  disabled?: boolean;
  /** Close the panel after running (default true, false for sub-pages). */
  closeOnRun?: boolean;
  /**
   * Optional action. Without one the row still runs: it fires the bubbling
   * `kesai:run` event, calls `onRun`, and closes the menu.
   */
  run?: () => void;
}

/** The generated "Ask AI · “query”" row, added whenever a query is present. */
export interface CommandMenuPrompt {
  /** Group key the row is placed in (first row of that group). */
  group: string;
  /** Fallback heading if `group` is not among the groups passed in. */
  groupTitle?: string;
  groupIcon?: CommandMenuIcon;
  label?: string;
  icon?: CommandMenuIcon;
  enabled?: boolean;
  /** Optional: the row still fires `kesai:run` and closes the menu without it. */
  run?: (query: string) => void;
}

export const PROMPT_VALUE = "__prompt";
export const headingValue = (groupKey: string) => `__group:${groupKey}`;

export type CommandMenuEntry =
  | { type: "item"; value: string; item: CommandMenuItem }
  | { type: "prompt"; value: string; query: string };

export interface CommandMenuSection {
  group: CommandMenuGroup;
  collapsible: boolean;
  expanded: boolean;
  /** Preview text for a collapsed group ("" when expanded). */
  preview: string;
  /** Value of the heading option (collapsible groups only). */
  headingValue?: string;
  entries: CommandMenuEntry[];
}

export interface CommandMenuView {
  sections: CommandMenuSection[];
  /** Every highlightable value in display order (rows + collapsible headings). */
  selectable: string[];
  /** First matching runnable command in display order, when a query is present. */
  firstCommand?: string;
  promptValue?: string;
  /** Number of runnable rows shown. */
  resultCount: number;
}

/** Lower-case and strip diacritics ("É" → "e"). */
export function normalize(text: string): string {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

export function matchesQuery(item: CommandMenuItem, normalizedQuery: string): boolean {
  if (!normalizedQuery) return true;
  const haystack = normalize(item.detail ? `${item.title} ${item.detail}` : item.title);
  if (haystack.includes(normalizedQuery)) return true;
  if (item.keys?.length && normalize(item.keys.join("")).includes(normalizedQuery)) return true;
  return false;
}

/** Ends with "?" or has four or more words. */
export function isQuestionLike(query: string): boolean {
  const q = query.trim();
  if (!q) return false;
  return q.endsWith("?") || q.split(/\s+/).length >= 4;
}

export function previewLabel(item: CommandMenuItem, groupTitle: string): string {
  if (item.previewLabel) return item.previewLabel;
  const prefix = `${groupTitle} `;
  return item.title.toLowerCase().startsWith(prefix.toLowerCase())
    ? item.title.slice(prefix.length)
    : item.title;
}

export function buildPreview(items: CommandMenuItem[], groupTitle: string, max = 3): string {
  const labels = items.slice(0, max).map((item) => previewLabel(item, groupTitle));
  return labels.join(", ") + (items.length > max ? "…" : "");
}

/** Every row runs unless it is a disabled status row; `run` is optional. */
const isRunnable = (item: CommandMenuItem) => !item.disabled;

export interface BuildViewOptions {
  groups: CommandMenuGroup[];
  items: CommandMenuItem[];
  query: string;
  /** Per-query expand/collapse overrides for collapsible groups. */
  toggled?: Record<string, boolean>;
  prompt?: CommandMenuPrompt;
}

export function buildView({
  groups,
  items,
  query,
  toggled = {},
  prompt,
}: BuildViewOptions): CommandMenuView {
  const q = normalize(query.trim());
  const hasQuery = q.length > 0;

  const orderedGroups = groups
    .map((group, index) => ({ group, index }))
    .sort((a, b) => (a.group.order ?? a.index) - (b.group.order ?? b.index) || a.index - b.index)
    .map(({ group }) => group);

  const promptOn = hasQuery && !!prompt && prompt.enabled !== false;
  if (promptOn && !orderedGroups.some((g) => g.key === prompt.group)) {
    orderedGroups.push({
      key: prompt.group,
      title: prompt.groupTitle ?? "Ask AI",
      icon: prompt.groupIcon,
    });
  }

  const commandMatches = items.filter((item) => item.kind !== "fallback" && matchesQuery(item, q));
  const anyCommandMatch = commandMatches.length > 0;
  const showFallbacks = !hasQuery || !anyCommandMatch;
  const visible = new Set<CommandMenuItem>(commandMatches);
  if (showFallbacks) for (const item of items) if (item.kind === "fallback") visible.add(item);

  const sections: CommandMenuSection[] = [];
  const selectable: string[] = [];
  let firstCommand: string | undefined;
  let resultCount = 0;

  for (const group of orderedGroups) {
    const groupItems = items
      .map((item, index) => ({ item, index }))
      .filter(({ item }) => item.group === group.key && visible.has(item))
      .sort((a, b) => Number(!!b.item.pinned) - Number(!!a.item.pinned) || a.index - b.index)
      .map(({ item }) => item);

    const entries: CommandMenuEntry[] = [];
    if (promptOn && prompt.group === group.key)
      entries.push({ type: "prompt", value: PROMPT_VALUE, query: query.trim() });
    for (const item of groupItems) entries.push({ type: "item", value: item.key, item });
    if (entries.length === 0) continue;

    const collapsible = !!group.collapsible;
    const expanded = collapsible ? (toggled[group.key] ?? hasQuery) : true;
    const section: CommandMenuSection = {
      group,
      collapsible,
      expanded,
      preview: collapsible && !expanded ? buildPreview(groupItems, group.title) : "",
      headingValue: collapsible ? headingValue(group.key) : undefined,
      entries,
    };
    sections.push(section);

    if (section.headingValue) selectable.push(section.headingValue);
    if (!expanded) continue;
    for (const entry of entries) {
      const runnable = entry.type === "prompt" || isRunnable(entry.item);
      if (!runnable) continue;
      selectable.push(entry.value);
      resultCount++;
      if (hasQuery && !firstCommand && entry.type === "item" && entry.item.kind !== "fallback") {
        firstCommand = entry.value;
      }
    }
  }

  return {
    sections,
    selectable,
    firstCommand,
    promptValue: promptOn ? PROMPT_VALUE : undefined,
    resultCount,
  };
}

/**
 * Highlight applied after every query change:
 * empty query → first row; else first matching command; else the prompt row
 * when the query reads as a question; else nothing.
 */
export function defaultHighlight(view: CommandMenuView, query: string): string {
  if (!query.trim()) return view.selectable[0] ?? "";
  if (view.firstCommand) return view.firstCommand;
  if (view.promptValue && isQuestionLike(query)) return view.promptValue;
  return "";
}

const KEY_NAMES: Record<string, string> = {
  "⌘": "Command",
  "⌃": "Control",
  "⌥": "Option",
  "⇧": "Shift",
  "↵": "Enter",
  "/": "Slash",
  "@": "At sign",
};

/** "G then C", "Command Enter" — the spoken label for a shortcut hint. */
export function spellShortcut(steps: string[]): string {
  return steps
    .map((step) =>
      Array.from(step)
        .map((ch) => (KEY_NAMES[ch] ? ` ${KEY_NAMES[ch]} ` : ch))
        .join("")
        .replace(/\s+/g, " ")
        .trim(),
    )
    .join(" then ");
}

export function isMacPlatform(): boolean {
  if (typeof navigator === "undefined") return false;
  const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
  return /mac|iphone|ipad|ipod/i.test(nav.userAgentData?.platform ?? nav.platform ?? nav.userAgent);
}

/* -------------------------------------------------------------------------- */
/* Default content: the menu works out of the box with no props and no `run`.  */
/* Labels follow the spec's example page; replace them with your own.          */
/* -------------------------------------------------------------------------- */

const WorkspaceAvatar = React.createElement(
  "span",
  { className: "kcm-avatar", "aria-hidden": true },
  "W",
);

export const defaultCommandMenuGroups: CommandMenuGroup[] = [
  { key: "view", title: "View", context: "All Records", icon: Table2 },
  { key: "object", title: "Object", context: "Records", icon: Building2 },
  { key: "workspace", title: "Workspace", icon: WorkspaceAvatar },
  { key: "goto", title: "Go to", icon: ArrowUpRight, collapsible: true },
  { key: "create", title: "Create record", icon: Plus, collapsible: true },
  { key: "developer", title: "Developer", icon: Command },
  { key: "ask-ai", title: "Ask AI", icon: Sparkles },
  { key: "search", title: "Search", icon: Search },
];

export const defaultCommandMenuItems: CommandMenuItem[] = [
  { key: "export-view", group: "view", title: "Export View", icon: FileOutput },
  { key: "see-deleted", group: "view", title: "See deleted Records", icon: History },
  { key: "create-record", group: "object", title: "Create Record", icon: Plus },
  { key: "import-records", group: "object", title: "Import Records", icon: FileInput },
  { key: "create-view", group: "object", title: "Create View", icon: Columns2 },
  { key: "edit-layout", group: "object", title: "Edit Layout", icon: Pencil },
  { key: "compose-email", group: "workspace", title: "Compose Email", icon: Mail },
  { key: "compose-campaign", group: "workspace", title: "Compose Campaign", icon: Send },
  { key: "quick-lead", group: "workspace", title: "Quick Lead", icon: UserRoundPlus },
  { key: "collapse-sidebar", group: "workspace", title: "Collapse sidebar", icon: PanelLeft },
  { key: "copy-link", group: "workspace", title: "Copy link to page", icon: Copy },
  { key: "theme-dark", group: "workspace", title: "Change theme to dark", icon: Moon },
  { key: "theme-light", group: "workspace", title: "Change theme to light", icon: Sun },
  {
    key: "go-workflows",
    group: "goto",
    title: "Go to Workflows",
    icon: Workflow,
    keys: ["G", "W"],
  },
  { key: "go-agents", group: "goto", title: "Go to Agents", icon: Bot, keys: ["G", "A"] },
  { key: "go-settings", group: "goto", title: "Go to Settings", icon: Settings, keys: ["G", "S"] },
  { key: "go-records", group: "goto", title: "Go to Records", icon: Building2, keys: ["G", "R"] },
  {
    key: "go-experience",
    group: "goto",
    title: "Go to Experience",
    detail: "Settings",
    icon: CircleUserRound,
  },
  {
    key: "go-apps",
    group: "goto",
    title: "Go to Apps preferences",
    detail: "Settings",
    icon: Blocks,
  },
  {
    key: "create-dashboard",
    group: "create",
    title: "Create Dashboard",
    previewLabel: "Dashboard",
    icon: LayoutDashboard,
  },
  { key: "create-list", group: "create", title: "Create List", previewLabel: "List", icon: List },
  {
    key: "create-note",
    group: "create",
    title: "Create Note",
    previewLabel: "Note",
    icon: StickyNote,
  },
  {
    key: "create-task",
    group: "create",
    title: "Create Task",
    previewLabel: "Task",
    icon: SquareCheck,
  },
  {
    key: "create-event",
    group: "create",
    title: "Create Event",
    previewLabel: "Event",
    icon: Calendar,
  },
  { key: "show-logs", group: "developer", title: "Show logs", icon: Terminal },
  {
    key: "ask-ai",
    group: "ask-ai",
    title: "Ask AI",
    icon: MessageCirclePlus,
    keys: ["@"],
    opensSubpage: true,
  },
  { key: "new-chat", group: "ask-ai", title: "New chat", icon: MessageCircle },
  { key: "open-chat", group: "ask-ai", title: "Open chat", icon: MessagesSquare },
  { key: "search", group: "search", title: "Search", icon: Search, keys: ["/"], kind: "fallback" },
];

/** Adds the "Ask AI · “query”" row to the Ask AI group; no handler needed. */
export const defaultCommandMenuPrompt: CommandMenuPrompt = { group: "ask-ai" };
