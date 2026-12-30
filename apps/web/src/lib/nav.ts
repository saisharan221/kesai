// The site's navigation model: every destination, in the order the header, the mobile drawer and the
// platform sidebar all show it, so the three can never disagree.
import type { IconName } from "@cc/ui";

export type NavKey =
  | "compare"
  | "components"
  | "libraries"
  | "sites"
  | "sections"
  | "design"
  | "tells"
  | "skill"
  | "mcp"
  | "docs"
  | "changelog"
  | "blog"
  | "methodology"
  | "shortlist"
  | "submit";

export interface NavItem {
  key: NavKey;
  label: string;
  to:
    | "/compare"
    | "/components"
    | "/libraries"
    | "/sites"
    | "/sections"
    | "/design"
    | "/design/tells"
    | "/skill"
    | "/"
    | "/blog"
    | "/docs"
    | "/changelog"
    | "/about/methodology"
    | "/shortlist"
    | "/submit";
  hash?: string;
  /** Active only on this exact path (the design page, whose child /design/tells has its own item). */
  exact?: boolean;
  icon: IconName;
  /** One line of context, shown in the menus and the mobile drawer. */
  hint: string;
}

const ITEMS = {
  compare: {
    key: "compare",
    label: "Compare",
    to: "/compare",
    icon: "layers",
    hint: "One component, every library",
  },
  components: {
    key: "components",
    label: "Components",
    to: "/components",
    icon: "grid",
    hint: "Browse by component type",
  },
  libraries: {
    key: "libraries",
    label: "Libraries",
    to: "/libraries",
    icon: "book",
    hint: "The full library directory",
  },
  sites: {
    key: "sites",
    label: "Teardowns",
    to: "/sites",
    icon: "desktop",
    hint: "Real product UI, part by part",
  },
  sections: {
    key: "sections",
    label: "Sections",
    to: "/sections",
    icon: "menu",
    hint: "Landing pages, traced to source",
  },
  design: {
    key: "design",
    label: "How it works",
    to: "/design",
    exact: true,
    icon: "eye",
    hint: "What your agent does with Kesai",
  },
  tells: {
    key: "tells",
    label: "AI slop signs",
    to: "/design/tells",
    icon: "check",
    hint: "30 of them, each beside its fix",
  },
  skill: {
    key: "skill",
    label: "Skill",
    to: "/skill",
    icon: "book",
    hint: "Teaches your agent the method",
  },
  mcp: {
    key: "mcp",
    label: "Connect",
    to: "/",
    hash: "mcp",
    icon: "terminal",
    hint: "Add Kesai to your agent",
  },
  docs: {
    key: "docs",
    label: "Docs",
    to: "/docs",
    icon: "book",
    hint: "Setup, every tool, troubleshooting",
  },
  changelog: {
    key: "changelog",
    label: "Changelog",
    to: "/changelog",
    icon: "list",
    hint: "What shipped, newest first",
  },
  blog: {
    key: "blog",
    label: "Blog",
    to: "/blog",
    icon: "list",
    hint: "Guides to building good UI",
  },
  methodology: {
    key: "methodology",
    label: "How previews are made",
    to: "/about/methodology",
    icon: "flask",
    hint: "Built from source, then measured",
  },
  submit: {
    key: "submit",
    label: "Submit a library",
    to: "/submit",
    icon: "arrowUpRight",
    hint: "Add, claim or opt out a library",
  },
  shortlist: {
    key: "shortlist",
    label: "Shortlist",
    to: "/shortlist",
    icon: "star",
    hint: "Components you starred",
  },
} as const satisfies Record<NavKey, NavItem>;

export interface NavGroup {
  key: "browse" | "resources";
  label: string;
  items: readonly NavItem[];
}

/** What this deployment has: a blog needs a CMS, and Teardowns needs a published product. */
export interface NavFlags {
  blog: boolean;
  teardowns: boolean;
}

/** The pages with their own link in the bar: what Kesai does, and how to use it. */
export const PAGES: readonly NavItem[] = [ITEMS.design, ITEMS.docs];

/**
 * The two menus: what there is to look through, and reading. A new content hub (guides,
 * comparisons) is one item in Resources; the header, the drawer and the sidebar all pick it up.
 */
export const BROWSE: NavGroup = {
  key: "browse",
  label: "Browse",
  items: [ITEMS.sites, ITEMS.sections, ITEMS.compare, ITEMS.components, ITEMS.libraries],
};
export const RESOURCES: NavGroup = {
  key: "resources",
  label: "Resources",
  items: [ITEMS.skill, ITEMS.tells, ITEMS.blog, ITEMS.changelog, ITEMS.methodology],
};
export const NAV_GROUPS: readonly NavGroup[] = [BROWSE, RESOURCES];

/** The bar's one button: adding Kesai to a coding agent. */
export const CONNECT: NavItem = ITEMS.mcp;
export const SHORTLIST: NavItem = ITEMS.shortlist;
export const SUBMIT: NavItem = ITEMS.submit;

/** Whether this deployment has the page. */
export function hasPage(key: NavKey, flags: NavFlags): boolean {
  if (key === "blog") return flags.blog;
  if (key === "sites") return flags.teardowns;
  return true;
}

/** A group's items for this deployment. */
export function groupItems(group: NavGroup, flags: NavFlags): readonly NavItem[] {
  return group.items.filter((item) => hasPage(item.key, flags));
}

export function isActivePath(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function isActiveItem(item: NavItem, pathname: string, hash: string): boolean {
  if (item.hash) return pathname === item.to && hash === item.hash;
  if (item.exact) return pathname === item.to;
  return isActivePath(pathname, item.to);
}

const PLATFORM_PREFIXES = [
  "/compare",
  "/components",
  "/libraries",
  "/sites",
  "/sections",
  "/c",
  "/shortlist",
  "/submit",
] as const;

/** Whether a path is one of the platform (catalogue) pages, which use the sidebar on desktop. */
export function isPlatformPath(pathname: string): boolean {
  return PLATFORM_PREFIXES.some((p) => isActivePath(pathname, p));
}
