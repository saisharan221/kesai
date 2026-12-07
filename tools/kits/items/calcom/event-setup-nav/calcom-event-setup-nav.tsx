import {
  Calendar,
  ChevronRight,
  Clock,
  Grid3x3,
  Link,
  type LucideIcon,
  Repeat,
  SlidersVertical,
  Webhook,
  Zap,
} from "lucide-react";
import * as React from "react";

// SPDX-License-Identifier: MIT
// Behaviour modelled on Cal.com (AGPL-3.0); no Cal.com code
//
// Event setup nav: the column of section links on an event type's settings page. Each link is a
// line icon, a title and a one-line summary; the current one sits on a grey fill with a chevron at
// the right and carries aria-current="page". Built from a written spec as plain links in a named
// <nav> landmark: every link stays in the tab order, top to bottom, and Enter follows it.
//
// Usage: works with no props (Basics current):
//
//   import { EventSetupNav } from "@/components/calcom-event-setup-nav";
//
//   <EventSetupNav />
//   <EventSetupNav value={section} onValueChange={setSection} />
//
// With onValueChange the kit prevents the link's navigation and hands the section to the host;
// without it, each link follows its href ("?tabName=<value>" unless the item gives one).
//
// Styling ships with the kit as a scoped <style> keyed on `.kesn`, with Cal.com's measured light
// and dark looks as --kesn-* variables; dark follows `.dark` on <html> (or the system setting when
// <html> has neither `.dark` nor `.light`).

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

export interface EventSetupNavItem {
  value: string;
  label: string;
  summary?: string;
  icon?: LucideIcon;
  /** Where the link goes. Default "?tabName=<value>". */
  href?: string;
}

export const DEFAULT_ITEMS: EventSetupNavItem[] = [
  { value: "setup", label: "Basics", summary: "15 mins", icon: Link },
  { value: "availability", label: "Availability", summary: "Working hours", icon: Calendar },
  { value: "limits", label: "Limits", summary: "How often you can be booked", icon: Clock },
  {
    value: "advanced",
    label: "Advanced",
    summary: "Calendar settings & more...",
    icon: SlidersVertical,
  },
  { value: "recurring", label: "Recurring", summary: "Set up a repeating schedule", icon: Repeat },
  { value: "apps", label: "Apps", summary: "0 apps, 0 active", icon: Grid3x3 },
  { value: "workflows", label: "Workflows", summary: "0 active", icon: Zap },
  { value: "webhooks", label: "Webhooks", summary: "0 active", icon: Webhook },
];

export interface EventSetupNavProps {
  /** The sections, in order. Default: the eight event type sections. */
  items?: EventSetupNavItem[];
  /** Controlled value: the current section's `value`. */
  value?: string;
  /** Uncontrolled starting value. Default "setup" (else the first item). */
  defaultValue?: string;
  /** Called with the picked section; when given, the link's own navigation is prevented. */
  onValueChange?: (value: string) => void;
  /** The nav's accessible name. Default "Event type settings". */
  label?: string;
  /**
   * State targets for a visual check: `{ hover: "limits" }` marks the Limits link with
   * `data-kesai-target="hover"`. A link named by several states gets them all.
   */
  targets?: Partial<Record<string, string>>;
  className?: string;
  style?: React.CSSProperties;
}

/* -------------------------------------------------------------------------- */
/* Styles                                                                     */
/* -------------------------------------------------------------------------- */

const VARS_LIGHT = `
  --kesn-text: #3c3e44;
  --kesn-text-current: #070a0d;
  --kesn-current: #eeeff2;
  --kesn-hover: #eff1f3;
  --kesn-edge: rgba(0, 0, 0, 0.05);
  --kesn-chevron: #3c3e44;
  --kesn-ring: #8a8d93;`;

const VARS_DARK = `
  --kesn-text: #d4d4d4;
  --kesn-text-current: #fafafa;
  --kesn-current: #262626;
  --kesn-hover: #262626;
  --kesn-edge: rgba(0, 0, 0, 0.4);
  --kesn-chevron: #d4d4d4;
  --kesn-ring: #737373;`;

const KIT_CSS = `
.kesn {${VARS_LIGHT}
  --kesn-font: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
}
.dark .kesn {${VARS_DARK}
}
@media (prefers-color-scheme: dark) {
  :root:not(.light):not(.dark) .kesn {${VARS_DARK}
  }
}
.kesn {
  box-sizing: border-box;
  width: 256px;
  max-width: 100%;
  font-family: var(--kesn-font);
  -webkit-font-smoothing: antialiased;
}
.kesn-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.kesn-link {
  box-sizing: border-box;
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: 8px;
  width: 100%;
  height: 50px;
  padding: 8px;
  border-radius: 8px;
  background: transparent;
  color: var(--kesn-text);
  text-decoration: none;
  outline: none;
  transition: color 150ms cubic-bezier(0.4, 0, 0.2, 1),
    background-color 150ms cubic-bezier(0.4, 0, 0.2, 1),
    box-shadow 150ms cubic-bezier(0.4, 0, 0.2, 1);
}
.kesn-link:hover { background: var(--kesn-hover); }
.kesn-link[aria-current="page"] {
  background: var(--kesn-current);
  color: var(--kesn-text-current);
  box-shadow: 0 1px 2px var(--kesn-edge);
}
.kesn-link:focus-visible {
  box-shadow: 0 0 0 2px var(--kesn-ring);
}
.kesn-icon {
  flex: none;
  width: 16px;
  height: 16px;
  margin-top: 0;
}
.kesn-text {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  flex: 1;
}
.kesn-title {
  font-size: 14px;
  line-height: 14px;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.kesn-summary {
  font-size: 12px;
  line-height: 16px;
  font-weight: 400;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.kesn-chevron {
  flex: none;
  align-self: center;
  width: 20px;
  height: 20px;
  color: var(--kesn-chevron);
}
@media (prefers-reduced-motion: reduce) {
  .kesn-link { transition: none; }
}
`;

/** Injected once per document (React 19 hoists and de-duplicates by href). */
function KitStyles() {
  return (
    <style href="kesai-calcom-event-setup-nav" precedence="medium">
      {KIT_CSS}
    </style>
  );
}

/* -------------------------------------------------------------------------- */
/* Component                                                                  */
/* -------------------------------------------------------------------------- */

export function EventSetupNav({
  items = DEFAULT_ITEMS,
  value: valueProp,
  defaultValue,
  onValueChange,
  label = "Event type settings",
  targets,
  className,
  style,
}: EventSetupNavProps) {
  const [inner, setInner] = React.useState(
    () =>
      defaultValue ?? (items.some((i) => i.value === "setup") ? "setup" : (items[0]?.value ?? "")),
  );
  const value = valueProp ?? inner;

  const targetsOf = (v: string) => {
    if (!targets) return undefined;
    const states = Object.entries(targets)
      .filter(([, t]) => t === v)
      .map(([s]) => s);
    return states.length ? states.join(" ") : undefined;
  };

  const onClick = (e: React.MouseEvent<HTMLAnchorElement>, next: string) => {
    // Let modified clicks (new tab, new window) through to the browser.
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    if (onValueChange) e.preventDefault();
    if (valueProp === undefined) setInner(next);
    if (next !== value) onValueChange?.(next);
  };

  return (
    <>
      <KitStyles />
      <nav
        aria-label={label}
        data-kesai-part="event-setup-nav"
        className={className ? `kesn ${className}` : "kesn"}
        style={style}
      >
        <ul className="kesn-list">
          {items.map((item) => {
            const on = item.value === value;
            const Icon = item.icon;
            return (
              <li key={item.value}>
                <a
                  href={item.href ?? `?tabName=${encodeURIComponent(item.value)}`}
                  aria-current={on ? "page" : undefined}
                  data-kesai-item=""
                  data-kesai-target={targetsOf(item.value)}
                  data-value={item.value}
                  className="kesn-link"
                  onClick={(e) => onClick(e, item.value)}
                >
                  {Icon ? <Icon aria-hidden className="kesn-icon" strokeWidth={1.75} /> : null}
                  <span className="kesn-text">
                    <span className="kesn-title">{item.label}</span>{" "}
                    {item.summary ? <span className="kesn-summary">{item.summary}</span> : null}
                  </span>
                  {on ? (
                    <ChevronRight aria-hidden className="kesn-chevron" strokeWidth={2} />
                  ) : null}
                </a>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}

export default EventSetupNav;
