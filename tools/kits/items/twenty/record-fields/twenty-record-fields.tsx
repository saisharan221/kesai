import "@fontsource-variable/inter";
import {
  IconApi,
  IconBrandLinkedin,
  IconCalendarEvent,
  IconChevronDown,
  IconChevronRight,
  IconCircleOff,
  IconCreativeCommonsSa,
  IconLink,
  IconMap,
  IconMoneybag,
  IconUserCircle,
} from "@tabler/icons-react";

// SPDX-License-Identifier: MIT
// Behaviour modelled on Twenty (AGPL-3.0); no Twenty code
//
// A record page's field list: collapsible groups of label / value rows, every value edited in
// place. Pressing a value (or Enter on it) opens a small floating editor over the row with focus
// in its first input; Enter commits, Escape discards and puts focus back on the value. Empty
// values show their field's name greyed. Address fields open a multi-part editor.
//
// Usage — works with no props at all (shipped example content):
//
//   import { RecordFields } from "@/components/twenty-record-fields";
//
//   <RecordFields
//     groups={groups}                 // optional: [{ id, label, fields: [{ id, label, icon, type, value }] }]
//     onChange={(field, value) => …}  // after a commit; also fires kesai:run "<label>: <text>"
//   />
//
// Semantics: each group's rows are a description list (<dt> label, <dd> value); every value is
// a Tab stop; each editor's input is named after its field; group headers are buttons with
// aria-expanded. Styling ships with the kit (a scoped <style> keyed on `.trf`, every value a
// --trf-* variable); pass theme="host" to use the host's shadcn tokens instead.

import * as React from "react";

type TablerIcon = React.ComponentType<{
  size?: number | string;
  stroke?: number | string;
  className?: string;
  "aria-hidden"?: boolean | "true" | "false";
}>;

export interface RecordAddress {
  street1?: string;
  street2?: string;
  city?: string;
  state?: string;
  postcode?: string;
  country?: string;
}

export type RecordFieldValue = string | RecordAddress | null;

export interface RecordField {
  id: string;
  label: string;
  icon?: TablerIcon;
  /** text (one-line editor), link (a chip; edited as text), address, actor and readonly (no editor). */
  type?: "text" | "link" | "address" | "actor" | "readonly";
  value: RecordFieldValue;
}

export interface RecordFieldGroup {
  id: string;
  label: string;
  fields: RecordField[];
}

export type RecordFieldsTheme = "twenty" | "host";

export interface RecordFieldsProps {
  groups?: RecordFieldGroup[];
  /** Values by field id (controlled). */
  values?: Record<string, RecordFieldValue>;
  /** After an editor commits. */
  onChange?: (field: RecordField, value: RecordFieldValue) => void;
  /** Group ids that start collapsed. */
  defaultCollapsed?: string[];
  /** Countries offered by the address editor. */
  countries?: string[];
  /** The list's accessible name. */
  label?: string;
  /** "twenty" (default): the measured Twenty look. "host": the host's shadcn tokens. */
  theme?: RecordFieldsTheme;
  className?: string;
}

export const defaultRecordFieldGroups: RecordFieldGroup[] = [
  {
    id: "general",
    label: "General",
    fields: [
      {
        id: "domain",
        label: "Domain Name",
        icon: IconLink,
        type: "link",
        value: "lumen-harbor.example",
      },
      { id: "owner", label: "Account Owner", icon: IconUserCircle, value: null },
    ],
  },
  {
    id: "business",
    label: "Business",
    fields: [{ id: "revenue", label: "Annual Revenue", icon: IconMoneybag, value: "€4.3m" }],
  },
  {
    id: "contact",
    label: "Contact",
    fields: [
      {
        id: "address",
        label: "Address",
        icon: IconMap,
        type: "address",
        value: { city: "Luxembourg" },
      },
      { id: "linkedin", label: "Linkedin", icon: IconBrandLinkedin, value: null },
    ],
  },
  {
    id: "system",
    label: "System",
    fields: [
      {
        id: "created",
        label: "Creation date",
        icon: IconCalendarEvent,
        type: "readonly",
        value: "about 12 hours ago",
      },
      {
        id: "created-by",
        label: "Created by",
        icon: IconCreativeCommonsSa,
        type: "actor",
        value: "Kesai seed",
      },
    ],
  },
];

const DEFAULT_COUNTRIES = ["Belgium", "France", "Germany", "Luxembourg", "Netherlands"];

/* -------------------------------------------------------------------------- */
/* Scoped styles                                                              */
/* -------------------------------------------------------------------------- */
// Unlayered CSS, so it outranks Tailwind's layers. Deviations from the reference, for 4.5:1:
// labels are #6e6e6e (dark #8f8f8f), not #999999 / #818181; empty values are #737373 (dark
// #8a8a8a), not #b3b3b3 / #666666.

const VARS_LIGHT = `
  --trf-bg: #fcfcfc;
  --trf-bg-phone: #ffffff;
  --trf-text: #333333;
  --trf-label: #6e6e6e;
  --trf-empty: #737373;
  --trf-icon: #999999;
  --trf-border: #ebebeb;
  --trf-chip-border: #d6d6d6;
  --trf-chip-bg: color(display-p3 0 0 0 / 0.02);
  --trf-tint: color(display-p3 0 0 0 / 0.039);
  --trf-ring: #abbdf9;
  --trf-input-bg: color(display-p3 0 0 0 / 0.02);
  --trf-placeholder: #a3a3a3;
  --trf-editor-bg: color(display-p3 1 1 1 / 0.5);
  --trf-editor-filter: blur(12px) saturate(2) contrast(0.5) brightness(1.3);
  --trf-editor-shadow: 2px 4px 16px rgba(0, 0, 0, 0.16), 0 2px 4px rgba(0, 0, 0, 0.08);`;

const VARS_DARK = `
  --trf-bg: #1b1b1b;
  --trf-bg-phone: #171717;
  --trf-text: #ebebeb;
  --trf-label: #8f8f8f;
  --trf-empty: #8a8a8a;
  --trf-icon: #818181;
  --trf-border: #222222;
  --trf-chip-border: #484848;
  --trf-chip-bg: color(display-p3 1 1 1 / 0.031);
  --trf-tint: color(display-p3 1 1 1 / 0.059);
  --trf-ring: #3a4f97;
  --trf-input-bg: color(display-p3 1 1 1 / 0.031);
  --trf-placeholder: #6b6b6b;
  --trf-editor-bg: color(display-p3 0 0 0 / 0.5);
  --trf-editor-filter: blur(12px) saturate(2) brightness(1.3);
  --trf-editor-shadow: 2px 4px 16px rgba(0, 0, 0, 0.32), 0 2px 4px rgba(0, 0, 0, 0.16);`;

const VARS_HOST = `
  --trf-bg: var(--card, var(--background, #ffffff));
  --trf-bg-phone: var(--background, #ffffff);
  --trf-text: var(--card-foreground, var(--foreground, #0a0a0a));
  --trf-label: var(--muted-foreground, #737373);
  --trf-empty: var(--muted-foreground, #737373);
  --trf-icon: var(--muted-foreground, #737373);
  --trf-border: var(--border, #e5e5e5);
  --trf-chip-border: var(--border, #e5e5e5);
  --trf-chip-bg: var(--muted, #f5f5f5);
  --trf-tint: var(--accent, #f5f5f5);
  --trf-ring: var(--ring, #a1a1a1);
  --trf-input-bg: var(--background, #ffffff);
  --trf-placeholder: var(--muted-foreground, #737373);
  --trf-editor-bg: var(--popover, #ffffff);
  --trf-editor-filter: none;
  --trf-editor-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  --trf-font-family: var(--font-sans, inherit);`;

const TWENTY = `.trf:not([data-kesai-theme="host"])`;

const KIT_CSS = `
.trf {${VARS_LIGHT}
  --trf-font-family: "Inter Variable", Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --trf-label-w: 110px;
}
.dark ${TWENTY} {${VARS_DARK}
}
@media (prefers-color-scheme: dark) {
  :root:not(.light):not(.dark) ${TWENTY} {${VARS_DARK}
  }
}
.trf[data-kesai-theme="host"] {${VARS_HOST}
}

.trf {
  position: relative; box-sizing: border-box; width: 100%; background: var(--trf-bg);
  color: var(--trf-text); font-family: var(--trf-font-family); font-size: 13px; font-weight: 400;
  line-height: 16px; letter-spacing: normal; text-align: left; -webkit-font-smoothing: antialiased;
}
@media (max-width: 767.98px) {
  /* The reference draws its phone layout at 14/13 of desktop, with a wider label column. */
  .trf { --trf-label-w: 114px; background: var(--trf-bg-phone); }
  .trf > .trf-inner { zoom: 1.0769; }
}
.trf *, .trf *::before, .trf *::after { box-sizing: border-box; }
:where(.trf) svg { display: block; flex: none; }
:where(.trf) button, :where(.trf) input, :where(.trf) select {
  font: inherit; color: inherit; background: none; border: 0; margin: 0; padding: 0;
  text-align: inherit; letter-spacing: inherit;
}
:where(.trf) button { cursor: pointer; }
:where(.trf) a { color: inherit; text-decoration: none; }
:where(.trf) :focus { outline: none; }
:where(.trf) dl, :where(.trf) dd { margin: 0; }

.trf .trf-inner { display: flex; flex-direction: column; gap: 20px; padding: 12px 16px 16px; }
.trf .trf-group { display: flex; flex-direction: column; gap: 8px; }
.trf .trf-header {
  display: flex; align-items: center; gap: 4px; width: 100%; height: 24px; border-radius: 8px;
  font-weight: 500;
}
.trf .trf-header svg { color: var(--trf-icon); }
.trf .trf-rows { display: flex; flex-direction: column; gap: 8px; }
.trf .trf-row { display: flex; gap: 4px; height: 24px; }
.trf .trf-label {
  display: flex; align-items: center; gap: 4px; flex: none; width: var(--trf-label-w);
  min-width: 0; color: var(--trf-label); font-size: 12px;
}
.trf .trf-label svg { color: var(--trf-icon); }
.trf .trf-label span { min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.trf .trf-value { position: relative; display: flex; align-items: center; flex: 1 1 auto; min-width: 0; }
.trf .trf-pill {
  display: inline-flex; align-items: center; gap: 4px; max-width: 100%; height: 24px;
  padding: 2px 4px; border-radius: 8px; white-space: nowrap; overflow: hidden;
  transition: background-color 100ms ease;
}
.trf .trf-pill > span { overflow: hidden; text-overflow: ellipsis; }
.trf .trf-value:hover .trf-pill:not([data-readonly]) { background: var(--trf-tint); }
.trf .trf-pill[data-empty] { color: var(--trf-empty); }
.trf .trf-pill[data-readonly] { cursor: default; }
.trf .trf-chip {
  display: inline-flex; align-items: center; height: 20px; padding: 4px 8px; border-radius: 999px;
  border: 1px solid var(--trf-chip-border); background: var(--trf-chip-bg); white-space: nowrap;
}
.trf .trf-chip:hover { text-decoration: underline; }
.trf .trf-header:focus-visible, .trf .trf-pill:focus-visible, .trf .trf-chip:focus-visible {
  outline: 2px solid var(--trf-ring); outline-offset: 2px;
}

/* floating editors */
.trf .trf-editor {
  position: absolute; z-index: 30; top: -5px; left: -5px; display: flex; flex-direction: column;
  border: 1px solid var(--trf-border); border-radius: 8px; background: var(--trf-editor-bg);
  -webkit-backdrop-filter: var(--trf-editor-filter); backdrop-filter: var(--trf-editor-filter);
  box-shadow: var(--trf-editor-shadow);
}
.trf .trf-editor[data-kind="line"] { width: 202px; height: 34px; }
.trf .trf-editor[data-kind="address"] { width: 346px; }
.trf .trf-line {
  width: 100%; height: 32px; padding: 0 8px; line-height: 16px; color: var(--trf-text);
}
.trf .trf-line::placeholder, .trf .trf-input::placeholder { color: var(--trf-placeholder); opacity: 1; }
.trf .trf-divider { height: 1px; background: var(--trf-border); }
.trf .trf-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; padding: 8px; }
.trf .trf-cell { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.trf .trf-cell[data-wide] { grid-column: 1 / -1; }
.trf .trf-cell label {
  height: 16px; font-size: 11px; font-weight: 600; line-height: 16px; color: var(--trf-label);
}
.trf .trf-input, .trf .trf-select {
  width: 100%; height: 32px; padding: 8px; border: 1px solid var(--trf-border); border-radius: 8px;
  background: var(--trf-input-bg); color: var(--trf-text);
}
.trf .trf-input:focus-visible, .trf .trf-select:focus-visible, .trf .trf-line:focus-visible {
  outline: 1px solid var(--trf-ring); outline-offset: -1px;
}
.trf .trf-line:focus-visible { outline: none; }
.trf .trf-select-wrap { position: relative; }
.trf .trf-select { appearance: none; -webkit-appearance: none; padding-left: 28px; cursor: pointer; }
.trf .trf-select-wrap svg {
  position: absolute; left: 8px; top: 8px; color: var(--trf-icon); pointer-events: none;
}
`;

/* -------------------------------------------------------------------------- */

const isAddress = (v: RecordFieldValue): v is RecordAddress => !!v && typeof v === "object";

/** What a value shows: an address joins its parts; empty is "". */
export function displayOf(value: RecordFieldValue): string {
  if (!value) return "";
  if (isAddress(value))
    return [value.street1, value.street2, value.city, value.state, value.postcode, value.country]
      .filter(Boolean)
      .join(", ");
  return value;
}

const hrefOf = (v: string) => (/^[a-z]+:/i.test(v) ? v : `https://${v}`);

type CommitRef = React.MutableRefObject<(() => void) | null>;

function LineEditor({
  field,
  initial,
  bind,
  onCommit,
  onCancel,
}: {
  field: RecordField;
  initial: string;
  bind: CommitRef;
  onCommit: (v: string) => void;
  onCancel: () => void;
}) {
  const [text, setText] = React.useState(initial);
  React.useEffect(() => {
    bind.current = () => onCommit(text.trim());
  });
  return (
    <div className="trf-editor" data-kind="line">
      <input
        className="trf-line"
        aria-label={field.label}
        placeholder={field.label}
        value={text}
        // biome-ignore lint/a11y/noAutofocus: the editor opens to be typed into
        autoFocus
        onChange={(e) => {
          const el = e.target;
          setText(el.value);
          // Keep the end in view while typing at the end (also when text is set by script).
          if (el.selectionEnd === el.value.length) el.scrollLeft = el.scrollWidth;
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            onCommit(text.trim());
          } else if (e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation();
            onCancel();
          }
        }}
      />
    </div>
  );
}

function AddressEditor({
  field,
  initial,
  countries,
  bind,
  onCommit,
  onCancel,
}: {
  field: RecordField;
  initial: RecordAddress;
  countries: string[];
  bind: CommitRef;
  onCommit: (v: RecordAddress) => void;
  onCancel: () => void;
}) {
  const [a, setA] = React.useState<RecordAddress>(initial);
  React.useEffect(() => {
    bind.current = () => onCommit(a);
  });
  const id = React.useId();
  const set =
    (k: keyof RecordAddress) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setA((x) => ({ ...x, [k]: e.target.value }));
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && (e.target as HTMLElement).tagName === "INPUT") {
      e.preventDefault();
      onCommit(a);
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      onCancel();
    }
  };
  const cell = (k: keyof RecordAddress, label: string, wide?: boolean) => (
    <div className="trf-cell" data-wide={wide ? "" : undefined}>
      <label htmlFor={`${id}-${k}`}>{label}</label>
      <input id={`${id}-${k}`} className="trf-input" value={a[k] ?? ""} onChange={set(k)} />
    </div>
  );
  return (
    // biome-ignore lint/a11y/useSemanticElements: a floating editor, not a form fieldset
    <div
      className="trf-editor"
      data-kind="address"
      role="group"
      aria-label={field.label}
      onKeyDown={onKeyDown}
    >
      <input
        className="trf-line"
        aria-label="Address 1"
        placeholder="Address 1"
        value={a.street1 ?? ""}
        // biome-ignore lint/a11y/noAutofocus: the editor opens to be typed into
        autoFocus
        onChange={set("street1")}
      />
      <div className="trf-divider" />
      <div className="trf-grid">
        {cell("street2", "Address 2", true)}
        {cell("city", "City")}
        {cell("state", "State")}
        {cell("postcode", "Post Code")}
        <div className="trf-cell">
          <label htmlFor={`${id}-country`}>Country</label>
          <div className="trf-select-wrap">
            <IconCircleOff size={14} stroke={1.6} aria-hidden="true" />
            <select
              id={`${id}-country`}
              className="trf-select"
              value={a.country ?? ""}
              onChange={set("country")}
            >
              <option value="">No country</option>
              {countries.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </div>
  );
}

export function RecordFields({
  groups = defaultRecordFieldGroups,
  values: valuesProp,
  onChange,
  defaultCollapsed = [],
  countries = DEFAULT_COUNTRIES,
  label = "Fields",
  theme = "twenty",
  className,
}: RecordFieldsProps) {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const uid = React.useId().replace(/:/g, "");
  const [own, setOwn] = React.useState<Record<string, RecordFieldValue>>(() =>
    Object.fromEntries(groups.flatMap((g) => g.fields.map((f) => [f.id, f.value]))),
  );
  const values = valuesProp ?? own;
  const [collapsed, setCollapsed] = React.useState<string[]>(defaultCollapsed);
  const [editing, setEditing] = React.useState<string | null>(null);

  // A press outside the open editor commits what it holds, as leaving a cell does.
  const pending: CommitRef = React.useRef(null);

  const valueId = (f: RecordField) => `${uid}-value-${f.id}`;
  const focusValue = (f: RecordField) =>
    requestAnimationFrame(() => {
      const dd = document.getElementById(valueId(f));
      dd?.querySelector<HTMLElement>("button, a[href]")?.focus();
    });

  const commit = (f: RecordField, v: RecordFieldValue) => {
    const empty = !displayOf(v);
    const next = empty ? null : v;
    if (!valuesProp) setOwn((o) => ({ ...o, [f.id]: next }));
    onChange?.(f, next);
    const value = `${f.label}: ${displayOf(next)}`;
    rootRef.current?.dispatchEvent(
      new CustomEvent("kesai:run", { bubbles: true, detail: { value } }),
    );
    pending.current = null;
    setEditing(null);
    focusValue(f);
  };
  const cancel = (f: RecordField) => {
    pending.current = null;
    setEditing(null);
    focusValue(f);
  };

  React.useEffect(() => {
    if (!editing) return;
    const onDown = (e: PointerEvent) => {
      const dd = document.getElementById(`${uid}-value-${editing}`);
      if (dd && !dd.contains(e.target as Node)) pending.current?.();
    };
    document.addEventListener("pointerdown", onDown, true);
    return () => document.removeEventListener("pointerdown", onDown, true);
  }, [editing, uid]);

  const open = (f: RecordField) => {
    if (f.type === "readonly" || f.type === "actor") return;
    setEditing(f.id);
  };

  return (
    <div
      ref={rootRef}
      className={`trf${className ? ` ${className}` : ""}`}
      data-kesai-part="record-fields"
      data-kesai-theme={theme}
    >
      <style href="kesai-twenty-record-fields" precedence="medium">
        {KIT_CSS}
      </style>
      <section className="trf-inner" aria-label={label}>
        {groups.map((g) => {
          const isOpen = !collapsed.includes(g.id);
          const Chevron = isOpen ? IconChevronDown : IconChevronRight;
          return (
            <div key={g.id} className="trf-group">
              <button
                type="button"
                className="trf-header"
                data-kesai-expand=""
                aria-expanded={isOpen}
                aria-controls={`${uid}-group-${g.id}`}
                onClick={() =>
                  setCollapsed((c) => (isOpen ? [...c, g.id] : c.filter((x) => x !== g.id)))
                }
              >
                {g.label}
                <Chevron size={12} stroke={2} aria-hidden="true" />
              </button>
              {isOpen && (
                <dl className="trf-rows" id={`${uid}-group-${g.id}`}>
                  {g.fields.map((f) => {
                    const Icon = f.icon;
                    const v = values[f.id] ?? null;
                    const text = displayOf(v);
                    const empty = !text;
                    const isEditing = editing === f.id;
                    return (
                      <div key={f.id} className="trf-row">
                        <dt className="trf-label">
                          {Icon && <Icon size={16} stroke={1.6} aria-hidden="true" />}
                          <span>{f.label}</span>
                        </dt>
                        <dd
                          id={valueId(f)}
                          className="trf-value"
                          data-kesai-item=""
                          data-kesai-empty={empty ? "" : undefined}
                        >
                          {f.type === "link" && !empty ? (
                            <span className="trf-pill">
                              <a
                                className="trf-chip"
                                href={hrefOf(text)}
                                target="_blank"
                                rel="noreferrer noopener"
                              >
                                {text}
                              </a>
                            </span>
                          ) : (
                            <button
                              type="button"
                              className="trf-pill"
                              data-empty={empty ? "" : undefined}
                              data-readonly={
                                f.type === "readonly" || f.type === "actor" ? "" : undefined
                              }
                              onClick={() => open(f)}
                            >
                              {f.type === "actor" && (
                                <IconApi size={14} stroke={1.6} aria-hidden="true" />
                              )}
                              <span>{empty ? f.label : text}</span>
                            </button>
                          )}
                          {isEditing &&
                            (f.type === "address" ? (
                              <AddressEditor
                                field={f}
                                initial={isAddress(v) ? v : {}}
                                countries={countries}
                                bind={pending}
                                onCommit={(a) => commit(f, a)}
                                onCancel={() => cancel(f)}
                              />
                            ) : (
                              <LineEditor
                                field={f}
                                initial={typeof v === "string" ? v : ""}
                                bind={pending}
                                onCommit={(t) => commit(f, t)}
                                onCancel={() => cancel(f)}
                              />
                            ))}
                        </dd>
                      </div>
                    );
                  })}
                </dl>
              )}
            </div>
          );
        })}
      </section>
    </div>
  );
}

export default RecordFields;
