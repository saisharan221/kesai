import { ChevronDown, ChevronUp, Link, Map as MapIcon, MapPin, Phone } from "lucide-react";

// SPDX-License-Identifier: MIT
// Behaviour modelled on Cal.com (AGPL-3.0); no Cal.com code
//
// A meeting-place picker: a full-width select field showing the current place with its icon;
// opening it lists the places in labelled groups under the field. Arrow keys move a highlight,
// Enter picks, Escape closes; focus stays in the field throughout. Built from a written spec.
//
// Usage — works with no props at all (example places, "In Person (Organizer Address)" current):
//
//   import { LocationSelect } from "@/components/calcom-location-select";
//
//   <LocationSelect />
//   <LocationSelect value={place} onValueChange={setPlace} label="Location" />
//   <LocationSelect groups={[{ label: "Online", options: [
//     { value: "video", label: "Video call", icon: "video" },
//   ] }]} />
//
// Picking a place calls `onValueChange(value)` and dispatches a bubbling `kesai:run` CustomEvent
// ({ detail: { value } }) that reaches `document`.
//
// Styling ships with the kit (a scoped <style> keyed on `.kcls`): Cal.com's measured look, light
// and `.dark` on <html>. Pass theme="host" to use the host's shadcn tokens instead.
//
// Accessibility: the field is a select-only combobox (aria-expanded, aria-controls,
// aria-haspopup="listbox"); its aria-activedescendant follows the highlighted option, so a
// screen reader hears each move (a polite live region repeats it as "Label, 3 of 7"). The
// highlighted option carries aria-selected (the select-only combobox pattern); the current place
// is marked by data-current and by "(current)" in the announcement. Groups are role="group", named by their labels. The scrolling
// list is itself a (ringed) Tab stop, so it can be scrolled from the keyboard.

import * as React from "react";

export type LocationIcon = "video" | "pin" | "map" | "link" | "phone";

export interface LocationOption {
  value: string;
  label: string;
  icon?: LocationIcon | React.ReactNode;
}

export interface LocationGroup {
  label: string;
  options: LocationOption[];
}

export type LocationSelectTheme = "calcom" | "host";

/**
 * Demo/checker hooks: the option a captured state acts on gets `data-kesai-target`.
 * Each names an option value. Leave unset in an app.
 */
export interface LocationSelectTargets {
  hover?: string;
  focus?: string;
}

export interface LocationSelectProps {
  groups?: LocationGroup[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** The field's accessible name. */
  label?: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  theme?: LocationSelectTheme;
  targets?: LocationSelectTargets;
  id?: string;
  className?: string;
}

/* -------------------------------------------------------------------------- */
/* Example content                                                            */
/* -------------------------------------------------------------------------- */

export const defaultLocationGroups: LocationGroup[] = [
  {
    label: "Conferencing",
    options: [{ value: "video", label: "Cal Video (Default)", icon: "video" }],
  },
  {
    label: "In person",
    options: [
      { value: "attendeeInPerson", label: "In Person (Attendee Address)", icon: "pin" },
      { value: "inPerson", label: "In Person (Organizer Address)", icon: "pin" },
    ],
  },
  {
    label: "Other",
    options: [
      { value: "somewhereElse", label: "Custom attendee location", icon: "map" },
      { value: "link", label: "Link meeting", icon: "link" },
    ],
  },
  {
    label: "Phone",
    options: [
      { value: "attendeePhone", label: "Attendee phone number", icon: "phone" },
      { value: "userPhone", label: "Phone call", icon: "phone" },
    ],
  },
];

/* -------------------------------------------------------------------------- */
/* Icons                                                                      */
/* -------------------------------------------------------------------------- */

/** A video camera cut out of a filled rounded square. */
function VideoSquare(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden {...props}>
      <rect x="0.5" y="1.5" width="15" height="13" rx="3" fill="currentColor" />
      <rect x="3.5" y="5.5" width="5.5" height="5" rx="1" fill="var(--kcls-bg)" />
      <path d="M9.8 7.4 12.5 6v4l-2.7-1.4z" fill="var(--kcls-bg)" />
    </svg>
  );
}

function PlaceIcon({ icon }: { icon: LocationOption["icon"] }) {
  const p = { className: "kcls-icon", strokeWidth: 2, "aria-hidden": true } as const;
  switch (icon) {
    case undefined:
    case null:
      return null;
    case "video":
      return <VideoSquare className="kcls-icon" />;
    case "pin":
      return <MapPin {...p} />;
    case "map":
      return <MapIcon {...p} />;
    case "link":
      return <Link {...p} />;
    case "phone":
      return <Phone {...p} />;
    default:
      return (
        <span className="kcls-icon" aria-hidden>
          {icon}
        </span>
      );
  }
}

/* -------------------------------------------------------------------------- */
/* Scoped styles                                                              */
/* -------------------------------------------------------------------------- */

const VARS_LIGHT = `
  --kcls-bg: #ffffff;
  --kcls-text: #3c3e44;
  --kcls-field-border: #d1d5db;
  --kcls-field-border-open: #292929;
  --kcls-list-border: #e5e7eb;
  --kcls-highlight: #f3f4f6;
  --kcls-current: #e5e7eb;
  --kcls-ring: #292929;
  --kcls-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.06), 0 10px 24px -6px rgba(0, 0, 0, 0.1);`;

const VARS_DARK = `
  --kcls-bg: #0f0f0f;
  --kcls-text: #d4d4d4;
  --kcls-field-border: #4d4d4d;
  --kcls-field-border-open: #e5e5e5;
  --kcls-list-border: #262626;
  --kcls-highlight: #262626;
  --kcls-current: #404040;
  --kcls-ring: #e5e5e5;
  --kcls-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.4), 0 10px 24px -6px rgba(0, 0, 0, 0.5);`;

const VARS_HOST = `
  --kcls-bg: var(--popover, var(--background, #fff));
  --kcls-text: var(--popover-foreground, var(--foreground, #0a0a0a));
  --kcls-field-border: var(--input, var(--border, #e5e5e5));
  --kcls-field-border-open: var(--ring, #a1a1a1);
  --kcls-list-border: var(--border, #e5e5e5);
  --kcls-highlight: var(--accent, #f5f5f5);
  --kcls-current: color-mix(in oklab, var(--accent, #f5f5f5), var(--foreground, #0a0a0a) 6%);
  --kcls-ring: var(--ring, #a1a1a1);
  --kcls-font: var(--font-sans, inherit);`;

const CALCOM = `.kcls:not([data-kesai-theme="host"])`;

const KIT_CSS = `
.kcls {${VARS_LIGHT}
  --kcls-font: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
}
.dark ${CALCOM} {${VARS_DARK}
}
@media (prefers-color-scheme: dark) {
  :root:not(.light):not(.dark) ${CALCOM} {${VARS_DARK}
  }
}
.kcls[data-kesai-theme="host"] {${VARS_HOST}
}

.kcls {
  position: relative; display: block; width: 100%; min-width: 0;
  font-family: var(--kcls-font); font-size: 14px; line-height: 20px; font-weight: 500;
  color: var(--kcls-text); text-align: left; letter-spacing: normal;
  -webkit-font-smoothing: antialiased;
}
.kcls *, .kcls *::before, .kcls *::after { box-sizing: border-box; }
.kcls .kcls-icon { flex: 0 0 auto; width: 14px; height: 14px; color: var(--kcls-text); }

/* field: 32px, radius 10 */
.kcls .kcls-field {
  display: flex; align-items: center; gap: 12px; width: 100%; height: 32px; margin: 0; padding: 0 12px;
  border: 1px solid var(--kcls-field-border); border-radius: 10px;
  background: var(--kcls-bg); color: var(--kcls-text); cursor: pointer; outline: none;
  user-select: none;
}
.kcls .kcls-field[aria-expanded="true"] { border-color: var(--kcls-field-border-open); }
/* Closed, keyboard focus shows a 2px ring; open, the darkened border marks the field (the list's
   highlight carries the focus), as in the original. */
.kcls .kcls-field:focus-visible:not([aria-expanded="true"]) {
  box-shadow: 0 0 0 2px var(--kcls-bg), 0 0 0 4px var(--kcls-ring);
}
.kcls .kcls-value { flex: 1 1 auto; min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.kcls .kcls-chevron { flex: 0 0 auto; width: 16px; height: 16px; color: var(--kcls-text); }

/* list box: same width as the field, 4px below; 238px of options visible, the rest scrolls */
.kcls .kcls-menu {
  position: absolute; z-index: 50; top: calc(100% + 4px); left: 0; right: 0;
  margin: 0; padding: 4px; border: 1px solid var(--kcls-list-border); border-radius: 10px;
  background: var(--kcls-bg); box-shadow: var(--kcls-shadow);
}
.kcls .kcls-list {
  position: relative; display: flex; flex-direction: column; gap: 4px; max-height: 238px; margin: 0; padding: 0;
  overflow-x: hidden; overflow-y: auto; overscroll-behavior: contain; outline: none;
  border-radius: 6px;
}
.kcls .kcls-list:focus-visible { box-shadow: inset 0 0 0 2px var(--kcls-ring); }
.kcls .kcls-group { display: flex; flex-direction: column; gap: 4px; margin: 0; padding: 0; }
.kcls .kcls-label {
  flex: 0 0 auto; height: 28px; margin: 0; padding: 8px 12px 4px;
  font-size: 12px; line-height: 16px; font-weight: 500; color: var(--kcls-text);
  user-select: none; cursor: default;
}
.kcls .kcls-option {
  display: flex; align-items: center; gap: 12px; flex: 0 0 auto; height: 36px; margin: 0;
  padding: 8px 12px; border-radius: 8px; background: transparent; color: var(--kcls-text);
  cursor: pointer; user-select: none; outline: none;
}
.kcls .kcls-option:hover, .kcls .kcls-option[data-highlighted] { background: var(--kcls-highlight); }
.kcls .kcls-option[data-current] { background: var(--kcls-current); }
.kcls .kcls-sr {
  position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; border: 0;
  overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap;
}
.kcls .kcls-option-label { flex: 1 1 auto; min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
`;

/** Injected once per document (React 19 hoists and de-duplicates by href). */
function KitStyles() {
  return (
    <style href="kesai-calcom-location-select" precedence="medium">
      {KIT_CSS}
    </style>
  );
}

/** Extra room kept under (or over) the highlighted row when the list scrolls to it. */
const SCROLL_MARGIN = 12;

/* -------------------------------------------------------------------------- */
/* LocationSelect                                                             */
/* -------------------------------------------------------------------------- */

export function LocationSelect({
  groups = defaultLocationGroups,
  value: valueProp,
  defaultValue = "inPerson",
  onValueChange,
  label = "Location",
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  theme = "calcom",
  targets,
  id,
  className,
}: LocationSelectProps) {
  const reactId = React.useId();
  const uid = (id ?? reactId).replace(/[^a-zA-Z0-9_-]/g, "");
  const [valueState, setValueState] = React.useState(defaultValue);
  const value = valueProp ?? valueState;
  const [openState, setOpenState] = React.useState(defaultOpen);
  const isOpen = openProp ?? openState;

  const flat = React.useMemo(() => groups.flatMap((g) => g.options), [groups]);
  const current = flat.find((o) => o.value === value);
  const [activeValue, setActiveValue] = React.useState<string | null>(null);
  const active = flat.find((o) => o.value === activeValue) ?? current ?? flat[0];

  const fieldRef = React.useRef<HTMLDivElement>(null);
  const listRef = React.useRef<HTMLDivElement>(null);
  const scrollTo = React.useRef<string | null>(null);

  const optionId = (v: string) => `${uid}-opt-${v.replace(/[^a-zA-Z0-9_-]/g, "_")}`;
  const listId = `${uid}-list`;

  const setOpen = (next: boolean) => {
    if (openProp === undefined) setOpenState(next);
    if (next) setActiveValue(null); // the current place
    onOpenChange?.(next);
  };

  /** Scroll the list (not the page) so `v`'s row shows, with a little room past it. */
  const reveal = React.useCallback((v: string, fromTop = false) => {
    const list = listRef.current;
    const el = document.getElementById(optionId(v));
    if (!list || !el) return;
    if (fromTop) list.scrollTop = 0;
    const top = el.offsetTop; // the list is the option's offsetParent
    const bottom = top + el.offsetHeight;
    const h = list.clientHeight;
    if (bottom + SCROLL_MARGIN > list.scrollTop + h) list.scrollTop = bottom + SCROLL_MARGIN - h;
    else if (top - SCROLL_MARGIN < list.scrollTop)
      list.scrollTop = Math.max(0, top - SCROLL_MARGIN);
  }, []);

  React.useLayoutEffect(() => {
    if (!isOpen) return;
    const v = scrollTo.current;
    scrollTo.current = null;
    if (v) reveal(v);
  });

  // On open, show the current place.
  React.useLayoutEffect(() => {
    if (isOpen && current) reveal(current.value, true);
  }, [isOpen]);

  // A pointer press outside closes it.
  React.useEffect(() => {
    if (!isOpen) return;
    const onDown = (e: PointerEvent) => {
      const root = fieldRef.current?.closest(".kcls");
      if (root && !root.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  });

  const pick = (option: LocationOption) => {
    if (valueProp === undefined) setValueState(option.value);
    onValueChange?.(option.value);
    (fieldRef.current ?? document).dispatchEvent(
      new CustomEvent("kesai:run", { bubbles: true, detail: { value: option.value } }),
    );
    setOpen(false);
    fieldRef.current?.focus({ preventScroll: true });
  };

  const move = (to: number | "first" | "last") => {
    if (!flat.length) return;
    const i = active ? flat.indexOf(active) : -1;
    const next =
      to === "first"
        ? 0
        : to === "last"
          ? flat.length - 1
          : Math.min(flat.length - 1, Math.max(0, i + to));
    const v = flat[next]?.value ?? null;
    scrollTo.current = v;
    setActiveValue(v);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.nativeEvent.isComposing || e.metaKey || e.ctrlKey) return;
    if (!isOpen) {
      if (e.target !== fieldRef.current) return;
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        setOpen(true);
      }
      return;
    }
    switch (e.key) {
      case "Escape":
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
        fieldRef.current?.focus({ preventScroll: true });
        return;
      case "ArrowDown":
      case "ArrowUp":
        e.preventDefault();
        if (e.altKey && e.key === "ArrowUp" && active) return pick(active);
        move(e.key === "ArrowDown" ? 1 : -1);
        return;
      case "Home":
      case "End":
      case "PageUp":
      case "PageDown":
        e.preventDefault();
        move(e.key === "Home" ? "first" : e.key === "End" ? "last" : e.key === "PageUp" ? -5 : 5);
        return;
      case "Enter":
      case " ":
        e.preventDefault();
        if (active) pick(active);
        return;
      case "Tab":
        // Field → list stays open; leaving both closes (onBlur).
        return;
    }
  };

  const onBlur = (e: React.FocusEvent<HTMLDivElement>) => {
    if (!isOpen) return;
    const to = e.relatedTarget as Node | null;
    if (to && e.currentTarget.contains(to)) return;
    setOpen(false);
  };

  const tgt = (v: string) =>
    [targets?.hover === v && "hover", targets?.focus === v && "focus"].filter(Boolean).join(" ") ||
    undefined;

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: keys from the field and the list meet here
    <div
      className={`kcls${className ? ` ${className}` : ""}`}
      data-kesai-theme={theme}
      onKeyDown={onKeyDown}
      onBlur={onBlur}
    >
      <KitStyles />
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: its keys are handled on the root (onKeyDown) */}
      <div
        ref={fieldRef}
        role="combobox"
        tabIndex={0}
        aria-label={label}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-controls={listId}
        aria-activedescendant={isOpen && active ? optionId(active.value) : undefined}
        data-kesai-trigger=""
        data-kesai-open-key="ArrowDown"
        // The field is the search field only while the list is open (focus stays here).
        data-kesai-input={isOpen ? "" : undefined}
        className="kcls-field"
        onMouseDown={(e) => {
          e.preventDefault();
          fieldRef.current?.focus({ preventScroll: true });
        }}
        onClick={() => setOpen(!isOpen)}
      >
        <PlaceIcon icon={current?.icon} />
        <span className="kcls-value">{current?.label ?? ""}</span>
        {isOpen ? (
          <ChevronUp className="kcls-chevron" strokeWidth={2} aria-hidden />
        ) : (
          <ChevronDown className="kcls-chevron" strokeWidth={2} aria-hidden />
        )}
      </div>

      <div aria-live="polite" className="kcls-sr">
        {isOpen && active
          ? `${active.label}${active.value === value ? " (current)" : ""}, ${flat.indexOf(active) + 1} of ${flat.length}`
          : ""}
      </div>

      {isOpen && (
        <div className="kcls-menu" data-kesai-part="location-select">
          <div
            ref={listRef}
            id={listId}
            role="listbox"
            aria-label={label}
            tabIndex={0}
            aria-activedescendant={active ? optionId(active.value) : undefined}
            className="kcls-list"
          >
            {groups.map((group, gi) => (
              // biome-ignore lint/a11y/useSemanticElements: a listbox owns role=group, not <fieldset>
              <div
                key={group.label}
                role="group"
                aria-labelledby={`${uid}-g${gi}`}
                className="kcls-group"
              >
                <div id={`${uid}-g${gi}`} role="presentation" className="kcls-label">
                  {group.label}
                </div>
                {group.options.map((option) => {
                  const highlighted = option === active;
                  return (
                    // biome-ignore lint/a11y/useKeyWithClickEvents: keyboard picks through the combobox (Enter)
                    <div
                      key={option.value}
                      id={optionId(option.value)}
                      role="option"
                      aria-selected={highlighted}
                      data-current={option.value === value ? "" : undefined}
                      tabIndex={-1}
                      data-kesai-item=""
                      data-highlighted={highlighted ? "" : undefined}
                      data-kesai-target={tgt(option.value)}
                      className="kcls-option"
                      onPointerMove={() => {
                        if (activeValue !== option.value) setActiveValue(option.value);
                      }}
                      onMouseDown={(e) => e.preventDefault()}
                      onFocus={() => {
                        // Focus stays in the field: a focused option just takes the highlight.
                        setActiveValue(option.value);
                        reveal(option.value, true);
                        fieldRef.current?.focus({ preventScroll: true });
                      }}
                      onClick={() => pick(option)}
                    >
                      <PlaceIcon icon={option.icon} />
                      <span className="kcls-option-label">{option.label}</span>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
