import {
  Calendar,
  ChevronDown,
  Clock,
  Copy,
  ExternalLink,
  Grid3x3,
  Link,
  Search,
  Settings,
  Split,
  Users,
  Zap,
} from "lucide-react";
import * as React from "react";

// SPDX-License-Identifier: MIT
// Behaviour modelled on Cal.com (AGPL-3.0); no Cal.com code
//
// App sidebar: the left column of a signed-in scheduling app. The user menu and a search button
// on top, then the main links (one current, Bookings with a count), two groups (Apps, Insights)
// that unfold their sub-links, and a few utility links with a copyright line pinned to the foot.
// Built from a written spec: a named <nav> landmark, aria-current="page" on the current link,
// group toggles as buttons with aria-expanded/aria-controls, and the count inside its link
// (one Tab stop, named "Bookings, 2 unconfirmed") rather than a second link.
//
// Usage: works with no props (Event types current):
//
//   import { ShellSidebar } from "@/components/calcom-shell-sidebar";
//
//   <ShellSidebar />
//   <ShellSidebar value={section} onValueChange={setSection} items={myItems} />
//
// Styling ships with the kit as a scoped <style> keyed on `.kss`, with Cal.com's measured light
// and dark looks as --kss-* variables; dark follows `.dark` on <html> (or the system setting when
// <html> has neither `.dark` nor `.light`).

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

export type ShellSidebarIcon = React.ComponentType<{
  className?: string;
  "aria-hidden"?: boolean | "true" | "false";
}>;

export interface ShellSidebarChild {
  value: string;
  label: string;
  href: string;
}

export interface ShellSidebarItem {
  value: string;
  label: string;
  icon: ShellSidebarIcon;
  href: string;
  /** A count shown at the row's end; `badgeLabel` says what it counts ("unconfirmed"). */
  badge?: number | string;
  badgeLabel?: string;
  /** Sub-links: the item becomes a group toggle that unfolds them. */
  children?: ShellSidebarChild[];
}

export interface ShellSidebarFooterLink {
  label: string;
  icon: ShellSidebarIcon;
  href: string;
  onClick?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
}

export interface ShellSidebarUser {
  name: string;
  avatarUrl?: string;
}

/** Insights: a bar chart on two axes. */
function ChartIcon(props: { className?: string; "aria-hidden"?: boolean | "true" | "false" }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M3 3v16a2 2 0 0 0 2 2h16" />
      <path d="M7 16h8" />
      <path d="M7 11h12" />
      <path d="M7 6h3" />
    </svg>
  );
}

export const DEFAULT_ITEMS: ShellSidebarItem[] = [
  { value: "event-types", label: "Event types", icon: Link, href: "#event-types" },
  {
    value: "bookings",
    label: "Bookings",
    icon: Calendar,
    href: "#bookings",
    badge: 2,
    badgeLabel: "unconfirmed",
  },
  { value: "availability", label: "Availability", icon: Clock, href: "#availability" },
  { value: "teams", label: "Teams", icon: Users, href: "#teams" },
  {
    value: "apps",
    label: "Apps",
    icon: Grid3x3,
    href: "#apps",
    children: [
      { value: "app-store", label: "App store", href: "#apps" },
      { value: "installed-apps", label: "Installed apps", href: "#apps/installed" },
    ],
  },
  { value: "routing", label: "Routing", icon: Split, href: "#routing" },
  { value: "workflows", label: "Workflows", icon: Zap, href: "#workflows" },
  {
    value: "insights",
    label: "Insights",
    icon: ChartIcon,
    href: "#insights",
    children: [
      { value: "insights-bookings", label: "Bookings", href: "#insights" },
      { value: "insights-routing", label: "Routing", href: "#insights/routing" },
      { value: "insights-workflows", label: "Workflows", href: "#insights/workflows" },
    ],
  },
];

export const DEFAULT_FOOTER_LINKS: ShellSidebarFooterLink[] = [
  { label: "View public page", icon: ExternalLink, href: "#public" },
  { label: "Copy public page link", icon: Copy, href: "#copy-link" },
  { label: "Settings", icon: Settings, href: "#settings" },
];

export interface ShellSidebarProps {
  user?: ShellSidebarUser;
  /** The main links, in order. Default: the eight sections of the app. */
  items?: ShellSidebarItem[];
  footerLinks?: ShellSidebarFooterLink[];
  /** The grey line at the foot. */
  footnote?: React.ReactNode;
  /** Controlled value: the current item's (or sub-link's) `value`. */
  value?: string;
  /** Uncontrolled starting value. Default "event-types". */
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Groups open at the start (their `value`s). Default: none. */
  defaultOpen?: string[];
  /** The <nav>'s accessible name. Default "Main". */
  label?: string;
  onUserMenuClick?: () => void;
  onSearchClick?: () => void;
  /**
   * State targets for a visual check: `{ hover: "availability" }` marks that item with
   * `data-kesai-target="hover"`. An item named by several states gets them all.
   */
  targets?: Partial<Record<string, string>>;
  className?: string;
  style?: React.CSSProperties;
}

/* -------------------------------------------------------------------------- */
/* Styles                                                                     */
/* -------------------------------------------------------------------------- */

const VARS_LIGHT = `
  --kss-column: #f6f7f9;
  --kss-text: #3c3e44;
  --kss-strong: #000000;
  --kss-current: #e5e7eb;
  --kss-current-text: #070a0d;
  --kss-hover: #eceef0;
  --kss-muted: #6b6e76;
  --kss-chevron: #9ea0a6;
  --kss-badge: #ffedd5;
  --kss-badge-text: #7c2d12;
  --kss-avatar: #e3e7eb;
  --kss-avatar-fg: #1d242d;
  --kss-ring: #8a8d94;
  --kss-ring-gap: #ffffff;
  --kss-edge: #e9ebef;`;

const VARS_DARK = `
  --kss-column: #171717;
  --kss-text: #d4d4d4;
  --kss-strong: #ffffff;
  --kss-current: #404040;
  --kss-current-text: #fafafa;
  --kss-hover: #262626;
  --kss-muted: #8a8a8a;
  --kss-chevron: #a3a3a3;
  --kss-badge: #6f3220;
  --kss-badge-text: #ffedd5;
  --kss-avatar: #e5e5e5;
  --kss-avatar-fg: #262626;
  --kss-ring: #737373;
  --kss-ring-gap: #0f0f0f;
  --kss-edge: #171717;`;

const KIT_CSS = `
.kss {${VARS_LIGHT}
  --kss-font: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
}
.dark .kss {${VARS_DARK}
}
@media (prefers-color-scheme: dark) {
  :root:not(.light):not(.dark) .kss {${VARS_DARK}
  }
}
.kss {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  width: 224px;
  height: 100%;
  min-height: 0;
  padding: 0 12px 6px;
  border-right: 1px solid var(--kss-edge);
  overflow-y: auto;
  background: var(--kss-column);
  color: var(--kss-text);
  font-family: var(--kss-font);
  font-size: 14px;
  line-height: 20px;
  -webkit-font-smoothing: antialiased;
}
.kss *, .kss *::before, .kss *::after { box-sizing: border-box; }
.kss-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 16px;
}
.kss-user, .kss-search, .kss-link {
  margin: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  text-decoration: none;
  cursor: pointer;
  outline: none;
  transition: background-color 120ms ease;
}
.kss-user {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 164px;
  height: 37px;
  padding: 6px 8px;
  border-radius: 10px;
  text-align: left;
}
.kss-user:hover, .kss-search:hover { background: var(--kss-hover); }
.kss-avatar {
  position: relative;
  flex: none;
  width: 20px;
  height: 20px;
  border-radius: 9999px;
  background: var(--kss-avatar);
  color: var(--kss-avatar-fg);
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.06);
}
.kss-avatar > svg, .kss-avatar > img {
  display: block;
  width: 20px;
  height: 20px;
  border-radius: 9999px;
  object-fit: cover;
}
.kss-presence {
  position: absolute;
  right: -1px;
  bottom: -1px;
  width: 6px;
  height: 6px;
  border-radius: 9999px;
  background: #22c55e;
  box-shadow: 0 0 0 1.5px var(--kss-column);
}
.kss-name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--kss-strong);
  font-weight: 500;
}
.kss-user .kss-chev { margin-left: auto; }
.kss-chev { flex: none; width: 16px; height: 16px; color: var(--kss-chevron); transition: transform 150ms ease; }
.kss-search {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 8px;
  border-radius: 8px;
  color: var(--kss-text);
}
.kss-search svg { width: 16px; height: 16px; }
.kss-nav { margin-top: 18px; }
.kss-list, .kss-sub {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.kss-sub { gap: 4px; margin-top: 1px; }
.kss-sub[hidden] { display: none; }
.kss-link {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  height: 32px;
  padding: 6px 8px;
  border-radius: 8px;
  color: var(--kss-text);
  font-weight: 500;
  text-align: left;
  white-space: nowrap;
}
.kss-link:hover { background: var(--kss-hover); color: var(--kss-current-text); }
.kss-link[aria-current="page"] {
  background: var(--kss-current);
  color: var(--kss-current-text);
}
.kss-link:focus-visible, .kss-user:focus-visible, .kss-search:focus-visible {
  box-shadow: 0 0 0 1px var(--kss-ring-gap), 0 0 0 3px var(--kss-ring);
}
.kss-icon { flex: none; width: 16px; height: 16px; }
.kss-label { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.kss-link > .kss-chev { margin-left: auto; color: var(--kss-text); }
.kss-link[aria-expanded="true"] > .kss-chev { transform: rotate(180deg); }
.kss-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 20px;
  height: 21px;
  margin-left: auto;
  padding: 0 6px;
  border-radius: 9999px;
  background: var(--kss-badge);
  color: var(--kss-badge-text);
  font-size: 12px;
  line-height: 16px;
  font-weight: 500;
}
.kss-sub .kss-link { padding-left: 44px; }
.kss-foot {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin-top: auto;
  padding-top: 16px;
}
.kss-note {
  margin: 4px 0 0;
  padding: 0 12px;
  color: var(--kss-muted);
  font-size: 9px;
  line-height: 12px;
  font-weight: 400;
  white-space: nowrap;
}
@media (prefers-reduced-motion: reduce) {
  .kss-link, .kss-user, .kss-search, .kss-chev { transition: none; }
}
`;

/** Injected once per document (React 19 hoists and de-duplicates by href). */
function KitStyles() {
  return (
    <style href="kesai-calcom-shell-sidebar" precedence="medium">
      {KIT_CSS}
    </style>
  );
}

/** A plain head-and-shoulders avatar for a user with no picture. */
function DefaultAvatar() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <circle cx="10" cy="8" r="4.4" fill="currentColor" />
      <path
        d="M2.6 18.2c.6-3.9 3.6-6 7.4-6s6.8 2.1 7.4 6A9.9 9.9 0 0 1 10 20a9.9 9.9 0 0 1-7.4-1.8Z"
        fill="currentColor"
      />
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/* Component                                                                  */
/* -------------------------------------------------------------------------- */

export function ShellSidebar({
  user = { name: "Mara Quillon" },
  items = DEFAULT_ITEMS,
  footerLinks = DEFAULT_FOOTER_LINKS,
  footnote = "© 2026 Cal.com, Inc. v.6.2.0-sh",
  value: valueProp,
  defaultValue = "event-types",
  onValueChange,
  defaultOpen = [],
  label = "Main",
  onUserMenuClick,
  onSearchClick,
  targets,
  className,
  style,
}: ShellSidebarProps) {
  const [inner, setInner] = React.useState(defaultValue);
  const value = valueProp ?? inner;
  const [open, setOpen] = React.useState<Set<string>>(() => new Set(defaultOpen));
  const id = React.useId();

  const pick = (next: string) => {
    if (next === value) return;
    if (valueProp === undefined) setInner(next);
    onValueChange?.(next);
  };

  const toggle = (v: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(v)) next.delete(v);
      else next.add(v);
      return next;
    });

  const targetsOf = (v: string) => {
    if (!targets) return undefined;
    const states = Object.entries(targets)
      .filter(([, t]) => t === v)
      .map(([s]) => s);
    return states.length ? states.join(" ") : undefined;
  };

  return (
    <>
      <KitStyles />
      <aside
        data-kesai-part="shell-sidebar"
        className={className ? `kss ${className}` : "kss"}
        style={style}
      >
        <div className="kss-top">
          <button
            type="button"
            className="kss-user"
            aria-label={`${user.name}, account menu`}
            onClick={onUserMenuClick}
          >
            <span className="kss-avatar">
              {user.avatarUrl ? <img src={user.avatarUrl} alt="" /> : <DefaultAvatar />}
              <span className="kss-presence" />
            </span>
            <span className="kss-name">{user.name}</span>
            <ChevronDown className="kss-chev" aria-hidden="true" />
          </button>
          <button type="button" className="kss-search" aria-label="Search" onClick={onSearchClick}>
            <Search aria-hidden="true" />
          </button>
        </div>

        <nav aria-label={label} className="kss-nav">
          <ul className="kss-list">
            {items.map((item) => {
              const Icon = item.icon;
              const subId = `${id}-${item.value}`;
              if (item.children?.length) {
                const expanded = open.has(item.value);
                return (
                  <li key={item.value}>
                    <button
                      type="button"
                      className="kss-link"
                      aria-expanded={expanded}
                      aria-controls={subId}
                      data-kesai-item=""
                      data-kesai-target={targetsOf(item.value)}
                      data-value={item.value}
                      onClick={() => toggle(item.value)}
                    >
                      <Icon className="kss-icon" aria-hidden="true" />
                      <span className="kss-label">{item.label}</span>
                      <ChevronDown className="kss-chev" aria-hidden="true" />
                    </button>
                    <ul id={subId} className="kss-sub" hidden={!expanded}>
                      {item.children.map((c) => (
                        <li key={c.value}>
                          <a
                            href={c.href}
                            className="kss-link"
                            aria-current={c.value === value ? "page" : undefined}
                            data-value={c.value}
                            onClick={() => pick(c.value)}
                          >
                            <span className="kss-label">{c.label}</span>
                          </a>
                        </li>
                      ))}
                    </ul>
                  </li>
                );
              }
              const hasBadge = item.badge !== undefined && item.badge !== "";
              return (
                <li key={item.value}>
                  <a
                    href={item.href}
                    className="kss-link"
                    aria-current={item.value === value ? "page" : undefined}
                    aria-label={
                      hasBadge
                        ? `${item.label}, ${item.badge}${item.badgeLabel ? ` ${item.badgeLabel}` : ""}`
                        : undefined
                    }
                    data-kesai-item=""
                    data-kesai-target={targetsOf(item.value)}
                    data-value={item.value}
                    onClick={() => pick(item.value)}
                  >
                    <Icon className="kss-icon" aria-hidden="true" />
                    <span className="kss-label">{item.label}</span>
                    {hasBadge ? (
                      <span className="kss-badge" aria-hidden="true">
                        {item.badge}
                      </span>
                    ) : null}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="kss-foot">
          {footerLinks.map((f) => {
            const Icon = f.icon;
            return (
              <a key={f.label} href={f.href} className="kss-link" onClick={f.onClick}>
                <Icon className="kss-icon" aria-hidden="true" />
                <span className="kss-label">{f.label}</span>
              </a>
            );
          })}
          {footnote ? <p className="kss-note">{footnote}</p> : null}
        </div>
      </aside>
    </>
  );
}

export default ShellSidebar;
