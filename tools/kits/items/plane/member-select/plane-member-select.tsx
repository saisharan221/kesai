import * as Popover from "@radix-ui/react-popover";

// SPDX-License-Identifier: MIT
// Behaviour modelled on Plane (AGPL-3.0); no Plane code
//
// A compact assignee picker for a work-item row: a pill of overlapping avatars that opens a small
// popover with a search field over a checkbox list of members. Multi-choice: picking a row toggles
// it and the list stays open. Built on Radix Popover (what shadcn/ui `popover` wraps).
//
// Usage — works with no props at all (shipped example members):
//
//   import { MemberSelect } from "@/components/plane-member-select";
//
//   <MemberSelect
//     members={members}            // optional: [{ id, name, color?, email? }, …]
//     currentUserId="mara"         // optional: that row reads "mara (You)" and sorts after the checked ones
//     value={ids}                  // optional, controlled; or defaultValue
//     onChange={(ids) => save(ids)}
//   />
//
// Every toggle dispatches a bubbling `kesai:run` CustomEvent ({ detail: { value, checked } })
// from the popover and calls `onChange(ids)`.
//
// Keyboard: Enter, Space or ArrowDown on the pill opens it with the highlight on the first checked
// row (else the first row); a pointer open highlights nothing until the first arrow key. Arrows,
// Home and End move the highlight; Enter toggles it (Space too, on the list). While open, Tab and
// Shift+Tab cycle between the search field and the list, each with a visible focus indicator;
// Escape or a click outside closes it and returns focus to the pill. The highlighted row alone
// carries aria-selected="true" (aria-activedescendant points at it); checked rows are aria-checked.
//
// Styling ships with the kit (a scoped <style> keyed on `.kms`), so it looks the same in any host
// app. theme: "auto" (default) follows `.dark` on <html> or the system preference; "light" and
// "dark" force one; "host" maps it onto the host's shadcn tokens.

import * as React from "react";

export interface Member {
  id: string;
  /** Display name; also what the search matches (with `email`). */
  name: string;
  /** Avatar disc colour. Defaults to one picked from the id. */
  color?: string;
  /** Searched too, never shown. */
  email?: string;
}

export type MemberSelectTheme = "auto" | "light" | "dark" | "host";

export interface MemberSelectProps {
  /** Members in any order (the list sorts them). Defaults to the shipped example members. */
  members?: Member[];
  /** The signed-in user: their row reads "<name> (You)" and sorts right after the checked rows. */
  currentUserId?: string;
  /** Controlled assignee ids. */
  value?: string[];
  defaultValue?: string[];
  /** Called after every toggle with the new ids. */
  onChange?: (ids: string[]) => void;
  /** Controlled open state. */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Search placeholder, also the popover's and the search field's accessible name. */
  placeholder?: string;
  /** Pill label prefix: "<label>, <names>". */
  label?: string;
  /** Avatars shown in the pill before "+N" (default 3). */
  maxAvatars?: number;
  theme?: MemberSelectTheme;
  disabled?: boolean;
  className?: string;
}

export const defaultMembers: Member[] = [
  { id: "priya", name: "priya", color: "#a5261d", email: "priya.malik@example.com" },
  { id: "mara", name: "mara", color: "#a5261d", email: "mara@example.com" },
  { id: "ilya", name: "ilya", color: "#5d4cb3", email: "ilya.marin@example.com" },
  { id: "jun", name: "jun", color: "#a5261d", email: "jun@example.com" },
  { id: "sela", name: "sela", color: "#1e4fc2", email: "sela@example.com" },
  { id: "teo", name: "teo", color: "#b3488f", email: "teo@example.com" },
];
export const defaultCurrentUserId = "mara";
export const defaultAssignees = ["priya"];

const PALETTE = ["#a5261d", "#5d4cb3", "#1e4fc2", "#b3488f", "#0f7a5c", "#9a5b00"];
function colorFor(m: Member): string {
  if (m.color) return m.color;
  let h = 0;
  for (const ch of m.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return PALETTE[h % PALETTE.length] ?? "#a5261d";
}

/* -------------------------------------------------------------------------- */
/* Scoped styles                                                              */
/* -------------------------------------------------------------------------- */
// Unlayered CSS, so it outranks Tailwind's layers. Every value reads from a --kms-* variable set
// on the pill and on the (portalled) popover, the two roots.

const VARS_LIGHT = `
  --kms-bg: #ffffff;
  --kms-border: #eaebec;
  --kms-text: #0f0f10;
  --kms-muted: #494d50;
  --kms-pill-hover-bg: #fcfcfc;
  --kms-pill-hover-border: #d5d7d9;
  --kms-highlight: rgba(9, 11, 11, 0.04);
  --kms-check-ring: #494d50;
  --kms-check-fill: #006399;
  --kms-check-mark: #ffffff;
  --kms-avatar-ring: #eaebec;
  --kms-avatar-text: #ffffff;
  --kms-focus: #006399;`;

const VARS_DARK = `
  --kms-bg: #1d1f20;
  --kms-border: #222425;
  --kms-text: #e4e6e7;
  --kms-muted: #afb3b6;
  --kms-pill-hover-bg: #222425;
  --kms-pill-hover-border: #36393a;
  --kms-highlight: rgba(255, 255, 255, 0.05);
  --kms-check-ring: #afb3b6;
  --kms-check-fill: #2893cc;
  --kms-check-mark: #ffffff;
  --kms-avatar-ring: #222425;
  --kms-avatar-text: #fafafa;
  --kms-focus: #2893cc;`;

const VARS_HOST = `
  --kms-bg: var(--popover, #fff);
  --kms-border: var(--border, #e5e5e5);
  --kms-text: var(--popover-foreground, #0a0a0a);
  --kms-muted: var(--muted-foreground, #737373);
  --kms-pill-hover-bg: var(--accent, #f5f5f5);
  --kms-pill-hover-border: var(--border, #e5e5e5);
  --kms-highlight: var(--accent, #f5f5f5);
  --kms-check-ring: var(--muted-foreground, #737373);
  --kms-check-fill: var(--primary, #171717);
  --kms-check-mark: var(--primary-foreground, #fafafa);
  --kms-avatar-ring: var(--border, #e5e5e5);
  --kms-avatar-text: #ffffff;
  --kms-focus: var(--ring, #a1a1a1);
  --kms-font: var(--font-sans, inherit);`;

const ROOTS = ".kms, .kms-trigger";
const AUTO = `:is(.kms, .kms-trigger)[data-kesai-theme="auto"]`;

const KIT_CSS = `
${ROOTS} {${VARS_LIGHT}
  --kms-font: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --kms-shadow: 0 10px 10px -10px rgba(41, 47, 61, 0.04), 0 30px 60px -12px rgba(41, 47, 61, 0.1);
}
.dark ${AUTO}, :is(.kms, .kms-trigger)[data-kesai-theme="dark"] {${VARS_DARK}
}
@media (prefers-color-scheme: dark) {
  :root:not(.light):not(.dark) ${AUTO} {${VARS_DARK}
  }
}
:is(.kms, .kms-trigger)[data-kesai-theme="host"] {${VARS_HOST}
}

/* pill */
.kms-trigger {
  display: inline-flex; align-items: center; justify-content: center; box-sizing: border-box;
  height: 24px; min-width: 24px; margin: 0; padding: 0;
  border: 1px solid transparent; border-radius: 6px; background: transparent;
  color: var(--kms-muted); font-family: var(--kms-font); cursor: pointer; outline: none;
  transition: background-color 100ms ease, border-color 100ms ease;
}
.kms-trigger:hover, .kms-trigger[data-kesai-hover], .kms-trigger[data-state="open"] {
  background: var(--kms-pill-hover-bg); border-color: var(--kms-pill-hover-border);
}
.kms-trigger:focus-visible { outline: 2px solid var(--kms-focus); outline-offset: 1px; }
.kms-trigger:disabled { cursor: not-allowed; opacity: 0.6; }
.kms-stack { display: inline-flex; align-items: center; }
.kms-stack > * + * { margin-left: -6px; }
.kms-more {
  margin-left: 2px; padding: 0 2px; font-size: 11px; font-weight: 500; line-height: 20px;
  color: var(--kms-muted);
}

/* avatar: a 1px ring around an 18px disc */
.kms-avatar {
  display: inline-flex; flex: 0 0 auto; box-sizing: border-box; width: 20px; height: 20px;
  padding: 1px; border-radius: 9999px; background: var(--kms-avatar-ring);
}
.kms-avatar > span {
  display: flex; align-items: center; justify-content: center; width: 18px; height: 18px;
  border-radius: 9999px; color: var(--kms-avatar-text);
  font-family: var(--kms-font); font-size: 9px; font-weight: 450; line-height: 1;
  text-transform: uppercase; user-select: none;
}
/* The initial is decorative: drawn from data-initial so a row's text is just the member's name. */
.kms-avatar > span::before { content: attr(data-initial); }

/* popover */
.kms {
  box-sizing: border-box; width: 204px; margin: 0; padding: 0; overflow: hidden;
  border: 1px solid var(--kms-border); border-radius: 8px; background: var(--kms-bg);
  color: var(--kms-text); box-shadow: var(--kms-shadow); outline: none; z-index: 50;
  font-family: var(--kms-font); font-size: 13px; font-weight: 450; line-height: 20px;
  text-align: left; -webkit-font-smoothing: antialiased;
  transform-origin: var(--radix-popover-content-transform-origin);
}
.kms[data-state="open"] { animation: kms-in 150ms cubic-bezier(0, 0, 0.2, 1); }
@keyframes kms-in { from { opacity: 0; transform: translateY(-2px) scale(0.98); } }
@media (prefers-reduced-motion: reduce) { .kms[data-state="open"] { animation: none; } }
.kms *, .kms *::before, .kms *::after { box-sizing: border-box; }

.kms .kms-search {
  display: flex; align-items: center; gap: 6px; padding: 8px 12px;
  border-bottom: 1px solid var(--kms-border);
}
/* The original shows no focus indicator in the search row; the kit adds an underline. */
.kms .kms-search:focus-within { box-shadow: inset 0 -1px 0 var(--kms-focus); }
.kms .kms-search svg { flex: 0 0 auto; width: 16px; height: 16px; color: var(--kms-muted); }
.kms .kms-input {
  flex: 1 1 auto; min-width: 0; height: 20px; margin: 0; padding: 0;
  border: 0; border-radius: 0; background: transparent; box-shadow: none; outline: none;
  appearance: none; color: var(--kms-text);
  font: inherit; font-size: 13px; font-weight: 450; line-height: 20px;
}
.kms .kms-input:focus, .kms .kms-input:focus-visible { outline: none; box-shadow: none; }
.kms .kms-input::placeholder { color: var(--kms-muted); opacity: 1; }

.kms .kms-list {
  max-height: 264px; margin: 0; padding: 4px; overflow-y: auto; list-style: none; outline: none;
  border-radius: 0 0 7px 7px;
}
/* The list is the popover's second Tab stop; it shows an inset ring when it has focus. */
.kms .kms-list:focus-visible { box-shadow: inset 0 0 0 2px var(--kms-focus); }
.kms .kms-row {
  display: flex; align-items: center; gap: 6px; height: 32px; padding: 0 8px;
  border-radius: 6px; cursor: pointer; user-select: none;
}
.kms .kms-row[data-highlighted] { background: var(--kms-highlight); }
.kms .kms-name { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.kms .kms-box {
  display: flex; flex: 0 0 auto; align-items: center; justify-content: center;
  width: 16px; height: 16px; border-radius: 4px;
  box-shadow: inset 0 0 0 1px var(--kms-check-ring); color: var(--kms-check-mark);
}
.kms .kms-row[aria-checked="true"] .kms-box { background: var(--kms-check-fill); box-shadow: none; }
.kms .kms-box svg { width: 12px; height: 12px; }
.kms .kms-list:empty { display: none; }
.kms .kms-empty { margin: 4px; padding: 6px 8px; color: var(--kms-muted); }
`;

/* -------------------------------------------------------------------------- */
/* Icons (drawn for the kit)                                                  */
/* -------------------------------------------------------------------------- */

const SearchIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <circle cx="7" cy="7" r="4.75" stroke="currentColor" strokeWidth="1.3" />
    <path d="m10.5 10.5 3 3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
  </svg>
);
const CheckIcon = () => (
  <svg viewBox="0 0 12 12" fill="none" aria-hidden="true">
    <path
      d="m2.5 6.2 2.3 2.3 4.7-5"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
const PersonIcon = () => (
  <svg viewBox="0 0 16 16" width="14" height="14" fill="none" aria-hidden="true">
    <circle cx="8" cy="5.5" r="2.75" stroke="currentColor" strokeWidth="1.2" />
    <path
      d="M2.75 13.5c.6-2.4 2.7-4 5.25-4s4.65 1.6 5.25 4"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
    />
  </svg>
);

export function MemberAvatar({ member }: { member: Member }) {
  return (
    <span className="kms-avatar" aria-hidden="true">
      <span style={{ background: colorFor(member) }} data-initial={member.name.trim().charAt(0)} />
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/* Component                                                                  */
/* -------------------------------------------------------------------------- */

/** Checked first, then the signed-in user, then the rest by name. */
function sortMembers(members: Member[], checked: string[], me: string | undefined): string[] {
  const rank = (m: Member) => (checked.includes(m.id) ? 0 : m.id === me ? 1 : 2);
  return [...members]
    .sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name))
    .map((m) => m.id);
}

const TABBABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** The popover's own Tab stops, in document order (the search field, then the list). */
function tabbablesIn(root: HTMLElement | null): HTMLElement[] {
  if (!root) return [];
  return [...root.querySelectorAll<HTMLElement>(TABBABLE)].filter(
    (el) => el.tabIndex >= 0 && el.getClientRects().length > 0 && !el.closest("[inert]"),
  );
}

export function MemberSelect({
  members: membersProp,
  currentUserId: currentUserProp,
  value,
  defaultValue,
  onChange,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  placeholder = "Search members...",
  label = "Assignees",
  maxAvatars = 3,
  theme = "auto",
  disabled,
  className,
}: MemberSelectProps) {
  const members = membersProp ?? defaultMembers;
  const me = currentUserProp ?? (membersProp ? undefined : defaultCurrentUserId);
  const [inner, setInner] = React.useState<string[]>(
    () => defaultValue ?? (membersProp ? [] : defaultAssignees),
  );
  const selected = value ?? inner;
  const [openInner, setOpenInner] = React.useState(defaultOpen);
  const open = openProp ?? openInner;
  const [query, setQuery] = React.useState("");
  const [highlight, setHighlight] = React.useState<string | null>(null);
  // Row order is fixed when the list opens, so toggling never moves rows under the pointer.
  const [order, setOrder] = React.useState<string[]>(() => sortMembers(members, selected, me));

  const id = React.useId();
  const listId = `${id}-list`;
  const optionId = (memberId: string) => `${id}-opt-${memberId}`;
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const contentRef = React.useRef<HTMLDivElement>(null);
  // Opened from the keyboard (Enter, Space or ArrowDown on the pill)? Then the highlight starts on
  // the first checked row (the ARIA combobox pattern); a pointer open highlights nothing.
  const keyboardOpenRef = React.useRef(false);

  const byId = React.useMemo(() => new Map(members.map((m) => [m.id, m])), [members]);

  const setOpen = (next: boolean) => {
    if (next) {
      const nextOrder = sortMembers(members, selected, me);
      setOrder(nextOrder);
      setQuery("");
      setHighlight(
        keyboardOpenRef.current
          ? (nextOrder.find((i) => selected.includes(i)) ?? nextOrder[0] ?? null)
          : null,
      );
    }
    keyboardOpenRef.current = false;
    if (openProp === undefined) setOpenInner(next);
    onOpenChange?.(next);
  };

  // Members added or removed while open still appear (appended in name order).
  const ordered = React.useMemo(() => {
    const known = order.filter((i) => byId.has(i));
    const extra = members
      .filter((m) => !order.includes(m.id))
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((m) => m.id);
    return [...known, ...extra].map((i) => byId.get(i) as Member);
  }, [order, members, byId]);

  const q = query.trim().toLowerCase();
  const visible = q
    ? ordered.filter(
        (m) => m.name.toLowerCase().includes(q) || (m.email ?? "").toLowerCase().includes(q),
      )
    : ordered;

  const toggle = (memberId: string) => {
    const checked = !selected.includes(memberId);
    const next = checked ? [...selected, memberId] : selected.filter((i) => i !== memberId);
    if (value === undefined) setInner(next);
    contentRef.current?.dispatchEvent(
      new CustomEvent("kesai:run", { bubbles: true, detail: { value: memberId, checked } }),
    );
    onChange?.(next);
  };

  React.useEffect(() => {
    if (!highlight) return;
    document.getElementById(optionId(highlight))?.scrollIntoView({ block: "nearest" });
  });

  const move = (to: "next" | "prev" | "first" | "last") => {
    if (!visible.length) return;
    const at = highlight ? visible.findIndex((m) => m.id === highlight) : -1;
    const last = visible.length - 1;
    const i =
      to === "first"
        ? 0
        : to === "last"
          ? last
          : to === "next"
            ? at < 0 || at >= last
              ? 0
              : at + 1
            : at <= 0
              ? last
              : at - 1;
    setHighlight(visible[i]?.id ?? null);
  };

  // Keys for the whole popover: the search field and the list share them.
  const onContentKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.nativeEvent.isComposing) return;
    const onList = e.target !== inputRef.current;
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        move("next");
        break;
      case "ArrowUp":
        e.preventDefault();
        move("prev");
        break;
      case "Home":
        if (!visible.length) break;
        e.preventDefault();
        move("first");
        break;
      case "End":
        if (!visible.length) break;
        e.preventDefault();
        move("last");
        break;
      case "Enter":
      case " ": {
        if (e.key === " " && !onList) break; // a space in the search field is text
        e.preventDefault();
        if (highlight && visible.some((m) => m.id === highlight)) toggle(highlight);
        break;
      }
      case "Tab": {
        // Focus stays in the popover while it is open: Tab and Shift+Tab cycle over its own stops
        // (the search field and the list). Escape or a click outside closes it.
        e.preventDefault();
        const stops = tabbablesIn(contentRef.current);
        if (!stops.length) break;
        const at = stops.indexOf(document.activeElement as HTMLElement);
        const next = e.shiftKey
          ? (at <= 0 ? stops.length : at) - 1
          : at < 0 || at === stops.length - 1
            ? 0
            : at + 1;
        const target = stops[next];
        // After the event: the popover's own focus handling sees the same Tab after this handler
        // and would otherwise send focus back to the first stop.
        if (target) queueMicrotask(() => target.focus({ preventScroll: true }));
        break;
      }
      default:
        // Typing on the list goes back to the search field, which takes the character.
        if (onList && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
          inputRef.current?.focus({ preventScroll: true });
        }
    }
  };

  const assignees = selected.map((i) => byId.get(i)).filter((m): m is Member => !!m);
  const shown = assignees.slice(0, maxAvatars);
  const more = assignees.length - shown.length;
  const pillName = `${label}, ${assignees.length ? assignees.map((m) => m.name).join(", ") : "none"}`;
  const activeId = highlight && visible.some((m) => m.id === highlight) ? highlight : null;

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <style href="kesai-plane-member-select" precedence="medium">
        {KIT_CSS}
      </style>
      <Popover.Trigger asChild>
        <button
          ref={triggerRef}
          type="button"
          disabled={disabled}
          className={className ? `kms-trigger ${className}` : "kms-trigger"}
          data-kesai-trigger=""
          data-kesai-theme={theme}
          aria-label={pillName}
          onKeyDown={(e) => {
            if (!open && e.key === "ArrowDown") {
              e.preventDefault();
              keyboardOpenRef.current = true;
              setOpen(true);
            }
          }}
          onClick={(e) => {
            // A click with detail 0 came from Enter or Space on the pill.
            keyboardOpenRef.current = !open && e.detail === 0;
          }}
        >
          {assignees.length ? (
            <span className="kms-stack">
              {shown.map((m) => (
                <MemberAvatar key={m.id} member={m} />
              ))}
              {more > 0 ? <span className="kms-more">+{more}</span> : null}
            </span>
          ) : (
            <PersonIcon />
          )}
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          ref={contentRef}
          className="kms"
          data-kesai-part="member-select"
          data-kesai-theme={theme}
          aria-label={placeholder}
          side="bottom"
          align="start"
          sideOffset={4}
          collisionPadding={8}
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            inputRef.current?.focus({ preventScroll: true });
          }}
          onKeyDown={onContentKeyDown}
          onCloseAutoFocus={(e) => {
            // Escape or a click outside: focus goes back to the pill, unless the click outside put
            // it on another control.
            e.preventDefault();
            const active = document.activeElement;
            if (!active || active === document.body || contentRef.current?.contains(active)) {
              triggerRef.current?.focus({ preventScroll: true });
            }
          }}
        >
          <div className="kms-search">
            <SearchIcon />
            <input
              ref={inputRef}
              className="kms-input"
              data-kesai-input=""
              role="combobox"
              aria-label={placeholder}
              aria-expanded="true"
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={activeId ? optionId(activeId) : undefined}
              placeholder={placeholder}
              autoComplete="off"
              spellCheck={false}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setHighlight(null);
              }}
            />
          </div>
          <div
            id={listId}
            className="kms-list"
            role="listbox"
            aria-label={label}
            aria-multiselectable="true"
            aria-activedescendant={activeId ? optionId(activeId) : undefined}
            tabIndex={0}
          >
            {visible.map((m) => {
              const checked = selected.includes(m.id);
              const highlighted = activeId === m.id;
              return (
                // Rows are reached with the arrow keys through aria-activedescendant (the search
                // field or the list keeps focus), and clicked with the pointer.
                // biome-ignore lint/a11y/useKeyWithClickEvents: the keyboard path is Enter in the combobox
                <div
                  key={m.id}
                  id={optionId(m.id)}
                  className="kms-row"
                  role="option"
                  tabIndex={-1}
                  // The ARIA listbox pattern: aria-selected follows the highlight (the row
                  // aria-activedescendant points at); checked members are aria-checked.
                  aria-selected={highlighted}
                  aria-checked={checked}
                  data-kesai-item=""
                  data-value={m.id}
                  data-highlighted={highlighted ? "" : undefined}
                  onPointerMove={() => {
                    if (highlight !== m.id) setHighlight(m.id);
                  }}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => toggle(m.id)}
                >
                  <span className="kms-box" aria-hidden="true">
                    {checked ? <CheckIcon /> : null}
                  </span>
                  <MemberAvatar member={m} />
                  <span className="kms-name">{m.id === me ? `${m.name} (You)` : m.name}</span>
                </div>
              );
            })}
          </div>
          {visible.length ? null : (
            <div className="kms-empty" role="status">
              No results found
            </div>
          )}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

export default MemberSelect;
