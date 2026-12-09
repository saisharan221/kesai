"use client";

// SPDX-License-Identifier: MIT
// Behaviour modelled on Documenso (AGPL-3.0); no Documenso code
//
// A document's recipients card: who must act on it (email, name, role), in signing order.
// With signing order on, signers, approvers and viewers are numbered groups that act one after
// another and can be reordered by dragging a handle or with the keyboard (Space lifts, arrows
// move, Space drops, Escape cancels). Copy recipients sit in a last "Receives Copy" group.
// Built from a written spec on the shape of shadcn's card, input and select.
//
// Usage — works with no props (fictional recipients):
//
//   import { DocumensoRecipientsEditor } from "@/components/documenso-recipients-editor";
//   <DocumensoRecipientsEditor onChange={(recipients) => save(recipients)} />
//
// Controlled: pass `recipients` and `onChange`. Uncontrolled: `defaultRecipients`.
// Every change dispatches a bubbling `kesai:run` CustomEvent on `document` with
// `detail: { value: recipients.length }`.
//
// Styling ships with the kit as scoped --kre-* variables (light; dark under `.dark` on <html>
// or the system preference), so the host's shadcn tokens don't restyle it. Below 640px of
// width the header buttons move under the title and each row wraps.

import {
  Check,
  ChevronDown,
  CircleCheck,
  CircleHelp,
  Copy,
  Eye,
  GripVertical,
  Info,
  PencilLine,
  Plus,
  Sparkles,
  Trash,
  User,
} from "lucide-react";
import * as React from "react";

export type RecipientRole = "signer" | "approver" | "viewer" | "cc" | "assistant";

export interface Recipient {
  id: string;
  email: string;
  name: string;
  role: RecipientRole;
  /** 1-based position in the signing order (copy recipients come after every group). */
  order: number;
}

export interface RecipientRoleOption {
  value: RecipientRole;
  label: string;
  hint: string;
}

export const recipientRoles: RecipientRoleOption[] = [
  { value: "signer", label: "Needs to sign", hint: "The recipient must sign the document." },
  {
    value: "approver",
    label: "Needs to approve",
    hint: "The recipient must approve the document.",
  },
  { value: "viewer", label: "Needs to view", hint: "The recipient must open the document." },
  {
    value: "cc",
    label: "Receives copy",
    hint: "The recipient gets a copy once everyone has acted.",
  },
  {
    value: "assistant",
    label: "Can prepare",
    hint: "The recipient can fill in fields for the signers after them.",
  },
];

const ROLE_ICONS: Record<RecipientRole, typeof PencilLine> = {
  signer: PencilLine,
  approver: CircleCheck,
  viewer: Eye,
  cc: Copy,
  assistant: User,
};

export const defaultRecipients: Recipient[] = [
  {
    id: "r1",
    email: "jonah@bramwell-events.example",
    name: "Jonah Bramwell",
    role: "signer",
    order: 1,
  },
  {
    id: "r2",
    email: "ines@saltmarsh-hall.example",
    name: "Ines Okafor-Lind",
    role: "signer",
    order: 2,
  },
  { id: "r3", email: "sam@harbourline.example", name: "Sam Whitlock", role: "approver", order: 3 },
  { id: "r4", email: "tess@vargaphoto.example", name: "Tess Varga", role: "cc", order: 4 },
];

export interface DocumensoRecipientsEditorProps {
  /** Controlled list. */
  recipients?: Recipient[];
  /** Uncontrolled starting list (defaults to the fictional example). */
  defaultRecipients?: Recipient[];
  onChange?: (recipients: Recipient[]) => void;
  signingOrder?: boolean;
  defaultSigningOrder?: boolean;
  onSigningOrderChange?: (on: boolean) => void;
  allowDictateNext?: boolean;
  defaultAllowDictateNext?: boolean;
  onAllowDictateNextChange?: (on: boolean) => void;
  /** Who "Add Myself" adds. */
  self?: { email: string; name: string };
  /** The sparkle button. */
  onSuggest?: () => void;
  title?: string;
  description?: string;
  /** Load Inter from Google Fonts (default true). */
  loadFonts?: boolean;
  className?: string;
}

/* -------------------------------------------------------------------------- */
/* Scoped styles                                                              */
/* -------------------------------------------------------------------------- */

const VARS_LIGHT = `
  --kre-bg: #ffffff;
  --kre-border: #e2e8f0;
  --kre-text: #0f172a;
  --kre-muted: #64748b;
  --kre-accent: #f1f5f9;
  --kre-band: #f8fafc;
  --kre-input-bg: #ffffff;
  --kre-input-text: #0f172a;
  --kre-placeholder: #64748b;
  --kre-check-border: #cbd5e1;
  --kre-badge-fg: #4b5563;
  --kre-badge-bg: #f9fafb;
  --kre-badge-ring: rgba(107, 114, 128, 0.1);
  --kre-menu-bg: #ffffff;
  --kre-option: #0f172a;
  --kre-option-current: #0f172a;
  --kre-option-current-bg: #f1f5f9;
  --kre-lifted: 0 10px 15px -3px rgba(15, 23, 42, 0.1), 0 4px 6px -4px rgba(15, 23, 42, 0.1);`;

const VARS_DARK = `
  --kre-bg: #262626;
  --kre-border: #474747;
  --kre-text: #f7f7f7;
  --kre-muted: #d9d9d9;
  --kre-accent: #3c3c3c;
  --kre-band: #373737;
  --kre-input-bg: #262626;
  --kre-input-text: #e6e6e6;
  --kre-placeholder: #a3a3a3;
  --kre-check-border: #5c5c5c;
  --kre-badge-fg: #9ca3af;
  --kre-badge-bg: rgba(156, 163, 175, 0.1);
  --kre-badge-ring: rgba(156, 163, 175, 0.2);
  --kre-menu-bg: #262626;
  --kre-option: #e6e6e6;
  --kre-option-current: #a2e771;
  --kre-option-current-bg: #474747;
  --kre-lifted: 0 10px 15px -3px rgba(0, 0, 0, 0.4), 0 4px 6px -4px rgba(0, 0, 0, 0.4);`;

const CSS = `
.kre {${VARS_LIGHT}
  --kre-green: #a2e771;
  --kre-green-fg: #162c07;
  --kre-ring: #a2e771;
  --kre-font: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
}
.dark .kre {${VARS_DARK}
}
@media (prefers-color-scheme: dark) {
  :root:not(.light):not(.dark) .kre {${VARS_DARK}
  }
}
.kre, .kre * { box-sizing: border-box; }
.kre {
  container-type: inline-size;
  width: 100%; max-width: 832px;
  background: var(--kre-bg); color: var(--kre-text);
  border: 1px solid var(--kre-border); border-radius: 8px;
  font-family: var(--kre-font); font-size: 14px; line-height: 20px;
  text-align: left;
}
.kre button, .kre input {
  font-family: inherit; font-size: inherit; line-height: inherit; color: inherit; margin: 0;
}
.kre :focus-visible { outline: 2px solid var(--kre-ring); outline-offset: 2px; }
.kre-sr {
  position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden;
  clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0;
}
.kre-head {
  display: flex; justify-content: space-between; align-items: flex-end; gap: 16px;
  padding: 24px 24px 17px;
}
.kre-title { margin: 0; font-size: 18px; line-height: 18px; font-weight: 600; letter-spacing: -0.025em; }
.kre-desc { margin: 4px 0 0; color: var(--kre-muted); }
.kre-actions { display: flex; flex-wrap: wrap; gap: 8px; }
.kre-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  height: 36px; padding: 0 12px; white-space: nowrap; cursor: pointer;
  background: transparent; border: 1px solid var(--kre-border); border-radius: 6px;
  font-weight: 500;
  transition: color 150ms cubic-bezier(0.4, 0, 0.2, 1), background-color 150ms cubic-bezier(0.4, 0, 0.2, 1), border-color 150ms cubic-bezier(0.4, 0, 0.2, 1);
}
.kre-btn:hover { background: var(--kre-accent); }
.kre-btn-icon { width: 42px; padding: 0; }
.kre-btn svg { width: 16px; height: 16px; flex: none; }
.kre-body { padding: 0 24px 29px; }
.kre-options {
  display: flex; flex-direction: column; gap: 16px;
  padding: 16px; border-radius: 6px; background: var(--kre-band);
}
.kre-check-row { display: flex; align-items: center; gap: 8px; min-height: 16px; }
.kre-check {
  display: grid; place-items: center; flex: none;
  width: 16px; height: 16px; padding: 0; cursor: pointer;
  background: transparent; border: 1px solid var(--kre-check-border); border-radius: 4px;
}
.kre-check[aria-checked="true"] {
  background: var(--kre-green); border-color: var(--kre-green); color: var(--kre-green-fg);
}
.kre-check:disabled { cursor: not-allowed; opacity: 0.5; }
.kre-check svg { width: 12px; height: 12px; stroke-width: 3; }
.kre-check-label { font-weight: 500; line-height: 14px; cursor: pointer; }
.kre-check-row[data-disabled] .kre-check-label { opacity: 0.6; cursor: not-allowed; }
.kre-help { display: inline-flex; color: var(--kre-muted); margin-left: -2px; }
.kre-help svg { width: 14px; height: 14px; }
.kre-list { display: flex; flex-direction: column; gap: 24px; margin-top: 32px; }
.kre-list[data-flat] { gap: 8px; margin-top: 24px; }
.kre-group {
  position: relative;
  border: 1px solid var(--kre-border); border-radius: 8px;
  padding: 4px 12px 4px 6px; background: var(--kre-bg);
  transition: box-shadow 150ms cubic-bezier(0.4, 0, 0.2, 1);
}
.kre-group[data-lifted] { box-shadow: var(--kre-lifted); z-index: 2; }
.kre-group[data-copy] { padding: 4px 12px 10px; margin-top: 4px; }
.kre-group-head { display: flex; align-items: center; gap: 4px; height: 28px; }
.kre-group[data-copy] .kre-group-head { height: 30px; }
.kre-handle {
  display: grid; place-items: center; flex: none;
  width: 32px; height: 32px; margin: -2px 0; padding: 0;
  background: transparent; border: 0; border-radius: 6px;
  color: var(--kre-muted); cursor: grab; touch-action: none;
}
.kre-handle:hover { background: var(--kre-accent); }
.kre-handle[aria-pressed="true"] { background: var(--kre-accent); cursor: grabbing; }
.kre-handle svg { width: 16px; height: 16px; }
.kre-row .kre-handle { margin: 0; }
.kre-badge {
  display: inline-flex; align-items: center;
  padding: 2px 6px; border-radius: 6px;
  font-size: 12px; line-height: 16px; font-weight: 500;
  color: var(--kre-badge-fg); background: var(--kre-badge-bg);
  box-shadow: inset 0 0 0 1px var(--kre-badge-ring);
}
.kre-row { display: flex; align-items: center; gap: 8px; padding: 4px 0; }
.kre-list[data-flat] .kre-row { padding: 0; }
.kre-input {
  flex: 1 1 0; min-width: 0; height: 40px; padding: 8px 12px;
  background: var(--kre-input-bg); color: var(--kre-input-text);
  border: 1px solid var(--kre-border); border-radius: 6px;
}
.kre .kre-input { color: var(--kre-input-text); }
.kre-input::placeholder { color: var(--kre-placeholder); opacity: 1; }
.kre-role-wrap { position: relative; flex: none; }
.kre-role {
  display: inline-flex; align-items: center; justify-content: center; gap: 2px;
  width: 50px; height: 40px; padding: 8px; cursor: pointer;
  background: var(--kre-input-bg); border: 1px solid var(--kre-border); border-radius: 6px;
  transition: background-color 150ms cubic-bezier(0.4, 0, 0.2, 1);
}
.kre-role:hover { background: var(--kre-accent); }
.kre-role svg { width: 16px; height: 16px; flex: none; }
.kre-role .kre-chev { width: 12px; height: 12px; opacity: 0.6; }
.kre-remove {
  display: grid; place-items: center; flex: none;
  width: 32px; height: 40px; padding: 0; cursor: pointer;
  background: transparent; border: 0; border-radius: 6px;
}
.kre-remove:hover { background: var(--kre-accent); }
.kre-remove svg { width: 16px; height: 16px; }
.kre-menu {
  position: absolute; z-index: 50; top: calc(100% + 4px); right: 0;
  width: 216px; padding: 4px;
  background: var(--kre-menu-bg); color: var(--kre-option);
  border: 1px solid var(--kre-border); border-radius: 6px;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.1);
}
.kre-menu:focus { outline: none; }
.kre-option {
  position: relative; display: flex; align-items: center; gap: 8px;
  height: 32px; padding: 6px 8px 6px 32px; border-radius: 4px;
  cursor: pointer; user-select: none; outline: none;
}
.kre-option:hover, .kre-option:focus { background: var(--kre-accent); }
.kre-option[aria-selected="true"] { background: var(--kre-option-current-bg); color: var(--kre-option-current); }
.kre-option svg { width: 16px; height: 16px; flex: none; }
.kre-option .kre-tick { position: absolute; left: 8px; }
.kre-option .kre-info { margin-left: auto; }
.kre-empty { margin-top: 24px; color: var(--kre-muted); text-align: center; padding: 16px; border: 1px dashed var(--kre-border); border-radius: 8px; }

@container (max-width: 639px) {
  .kre-head { flex-direction: column; align-items: flex-start; }
  .kre-row { flex-wrap: wrap; }
  .kre-input-email { flex: 1 1 calc(100% - 40px); }
  .kre-row:not([data-has-handle]) .kre-input-email { flex-basis: 100%; }
  .kre-row[data-has-handle] .kre-input-name { margin-left: 40px; }
}
`;

const FONTS_HREF = "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap";

function useKitStyles(loadFonts: boolean) {
  React.useInsertionEffect(() => {
    if (!document.getElementById("kre-styles")) {
      const style = document.createElement("style");
      style.id = "kre-styles";
      style.textContent = CSS;
      document.head.appendChild(style);
    }
    if (loadFonts && !document.getElementById("kre-fonts")) {
      const link = document.createElement("link");
      link.id = "kre-fonts";
      link.rel = "stylesheet";
      link.href = FONTS_HREF;
      document.head.appendChild(link);
    }
  }, [loadFonts]);
}

/* -------------------------------------------------------------------------- */
/* List helpers                                                               */
/* -------------------------------------------------------------------------- */

/** Numbered recipients first (in order), copy recipients last; `order` renumbered 1..n. */
function normalise(list: Recipient[]): Recipient[] {
  const numbered = list.filter((r) => r.role !== "cc");
  const copies = list.filter((r) => r.role === "cc");
  return [...numbered, ...copies].map((r, i) => (r.order === i + 1 ? r : { ...r, order: i + 1 }));
}

function sortByOrder(list: Recipient[]): Recipient[] {
  return normalise([...list].sort((a, b) => a.order - b.order));
}

const label = (r: Recipient, fallback: string) => r.name.trim() || r.email.trim() || fallback;

let idSeq = 0;
const newId = () => `kre-${Date.now().toString(36)}-${(idSeq++).toString(36)}`;

/* -------------------------------------------------------------------------- */
/* Role select (a combobox button with a listbox popover)                     */
/* -------------------------------------------------------------------------- */

interface RoleSelectProps {
  value: RecipientRole;
  onChange: (role: RecipientRole) => void;
  who: string;
  target?: string;
}

function RoleSelect({ value, onChange, who, target }: RoleSelectProps) {
  const [open, setOpen] = React.useState(false);
  const buttonRef = React.useRef<HTMLButtonElement>(null);
  const listRef = React.useRef<HTMLDivElement>(null);
  const wrapRef = React.useRef<HTMLDivElement>(null);
  const listId = React.useId();
  const current = recipientRoles.find((r) => r.value === value) ?? recipientRoles[0];
  const Icon = ROLE_ICONS[current.value];

  const options = () => [
    ...(listRef.current?.querySelectorAll<HTMLElement>('[role="option"]') ?? []),
  ];
  const focusOption = (i: number) => {
    const all = options();
    all[(i + all.length) % all.length]?.focus();
  };
  const close = (refocus = true) => {
    setOpen(false);
    if (refocus) buttonRef.current?.focus();
  };

  // On open, focus the current option.
  React.useLayoutEffect(() => {
    if (!open) return;
    const i = recipientRoles.findIndex((r) => r.value === value);
    focusOption(Math.max(i, 0));
  }, [open, value]);

  // Close on a pointer press outside.
  React.useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  const pick = (role: RecipientRole) => {
    onChange(role);
    close();
  };

  const onListKey = (e: React.KeyboardEvent) => {
    const all = options();
    const i = all.indexOf(document.activeElement as HTMLElement);
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        focusOption(i + 1);
        break;
      case "ArrowUp":
        e.preventDefault();
        focusOption(i - 1);
        break;
      case "Home":
        e.preventDefault();
        focusOption(0);
        break;
      case "End":
        e.preventDefault();
        focusOption(all.length - 1);
        break;
      case "Enter":
      case " ": {
        e.preventDefault();
        const v = all[i]?.dataset.value as RecipientRole | undefined;
        if (v) pick(v);
        break;
      }
      case "Escape":
        e.preventDefault();
        e.stopPropagation();
        close();
        break;
      case "Tab":
        close(false);
        break;
    }
  };

  return (
    <div className="kre-role-wrap" ref={wrapRef}>
      <button
        ref={buttonRef}
        type="button"
        className="kre-role"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={`Role: ${current.label}${who ? `, ${who}` : ""}`}
        data-kesai-role=""
        data-kesai-target={target}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            setOpen(true);
          }
        }}
      >
        <Icon aria-hidden="true" />
        <ChevronDown className="kre-chev" aria-hidden="true" />
      </button>
      {open && (
        <div
          ref={listRef}
          id={listId}
          className="kre-menu"
          role="listbox"
          aria-label={`Role${who ? ` for ${who}` : ""}`}
          onKeyDown={onListKey}
        >
          {recipientRoles.map((r) => {
            const OptIcon = ROLE_ICONS[r.value];
            const selected = r.value === value;
            return (
              <div
                key={r.value}
                className="kre-option"
                role="option"
                aria-selected={selected}
                tabIndex={-1}
                data-value={r.value}
                title={r.hint}
                onClick={() => pick(r.value)}
                onKeyDown={() => {}}
              >
                {selected && <Check className="kre-tick" aria-hidden="true" />}
                <OptIcon aria-hidden="true" />
                <span>{r.label}</span>
                <Info className="kre-info" aria-hidden="true" />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Checkbox row                                                               */
/* -------------------------------------------------------------------------- */

function CheckRow(props: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  help: string;
  disabled?: boolean;
  hook?: boolean;
}) {
  const id = React.useId();
  return (
    <div className="kre-check-row" data-disabled={props.disabled ? "" : undefined}>
      {/* biome-ignore lint/a11y/useSemanticElements: a styled button with role=checkbox, as shadcn's checkbox is; Space toggles it */}
      <button
        type="button"
        role="checkbox"
        className="kre-check"
        aria-checked={props.checked}
        id={`${id}-c`}
        aria-label={props.label}
        aria-describedby={`${id}-h`}
        disabled={props.disabled}
        data-kesai-order={props.hook ? "" : undefined}
        onClick={() => props.onChange(!props.checked)}
      >
        {props.checked && <Check aria-hidden="true" />}
      </button>
      <label htmlFor={`${id}-c`} className="kre-check-label">
        {props.label}
      </label>
      <span className="kre-help" title={props.help} aria-hidden="true">
        <CircleHelp />
      </span>
      <span id={`${id}-h`} className="kre-sr">
        {props.help}
      </span>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* The editor                                                                 */
/* -------------------------------------------------------------------------- */

export function DocumensoRecipientsEditor({
  recipients: controlled,
  defaultRecipients: initial = defaultRecipients,
  onChange,
  signingOrder: signingOrderProp,
  defaultSigningOrder = true,
  onSigningOrderChange,
  allowDictateNext: dictateProp,
  defaultAllowDictateNext = false,
  onAllowDictateNextChange,
  self = { email: "alex@fernhill-press.example", name: "Alex Moreno" },
  onSuggest,
  title = "Recipients",
  description = "Add recipients to your document",
  loadFonts = true,
  className,
}: DocumensoRecipientsEditorProps) {
  useKitStyles(loadFonts);
  const [inner, setInner] = React.useState(() => sortByOrder(initial));
  const list = controlled ? sortByOrder(controlled) : inner;
  const [orderInner, setOrderInner] = React.useState(defaultSigningOrder);
  const signingOrder = signingOrderProp ?? orderInner;
  const [dictateInner, setDictateInner] = React.useState(defaultAllowDictateNext);
  const dictate = dictateProp ?? dictateInner;
  const [announcement, setAnnouncement] = React.useState("");
  const [lifted, setLifted] = React.useState<{ id: string; from: Recipient[] } | null>(null);
  const [dragging, setDragging] = React.useState<string | null>(null);
  const rootRef = React.useRef<HTMLDivElement>(null);
  const pendingFocus = React.useRef<string | null>(null);
  const titleId = React.useId();

  const commit = React.useCallback(
    (next: Recipient[]) => {
      const n = normalise(next);
      if (!controlled) setInner(n);
      onChange?.(n);
      document.dispatchEvent(
        new CustomEvent("kesai:run", { bubbles: true, detail: { value: n.length } }),
      );
    },
    [controlled, onChange],
  );

  // Move focus where the last action asked (a new row's email, a moved handle, …).
  React.useLayoutEffect(() => {
    const sel = pendingFocus.current;
    if (!sel) return;
    pendingFocus.current = null;
    rootRef.current?.querySelector<HTMLElement>(sel)?.focus();
  });

  const numbered = list.filter((r) => r.role !== "cc");
  const copies = list.filter((r) => r.role === "cc");

  const update = (id: string, patch: Partial<Recipient>) => {
    const r = list.find((x) => x.id === id);
    if (!r) return;
    const nextR = { ...r, ...patch };
    let next = list.map((x) => (x.id === id ? nextR : x));
    if (patch.role && patch.role !== r.role) {
      // Only a move into or out of the copy group changes the order: copies go last, a former
      // copy becomes the last group. Switching between the other roles keeps the place.
      if ((patch.role === "cc") !== (r.role === "cc")) {
        next = next.filter((x) => x.id !== id);
        const at = patch.role === "cc" ? next.length : next.filter((x) => x.role !== "cc").length;
        next.splice(at, 0, nextR);
      }
      setAnnouncement(
        `${label(r, "Recipient")}: ${recipientRoles.find((o) => o.value === patch.role)?.label}`,
      );
    }
    commit(next);
  };

  const add = (email = "", name = "") => {
    const id = newId();
    const next = [...list];
    next.splice(numbered.length, 0, { id, email, name, role: "signer", order: 0 });
    pendingFocus.current = `[data-email-for="${id}"]`;
    commit(next);
    setAnnouncement(email ? `Added ${name || email}` : "Added a signer");
  };

  const remove = (id: string) => {
    const i = list.findIndex((r) => r.id === id);
    const r = list[i];
    const next = list.filter((x) => x.id !== id);
    const neighbour = next[i] ?? next[i - 1];
    pendingFocus.current = neighbour ? `[data-remove-for="${neighbour.id}"]` : "[data-kesai-add]";
    commit(next);
    setAnnouncement(`Removed ${label(r, "recipient")}`);
  };

  /** Move the numbered recipient `id` to index `to` among the numbered ones. */
  const moveTo = (id: string, to: number, announce = true) => {
    const from = numbered.findIndex((r) => r.id === id);
    if (from < 0 || to < 0 || to >= numbered.length || to === from) return false;
    const nums = [...numbered];
    const [r] = nums.splice(from, 1);
    nums.splice(to, 0, r);
    commit([...nums, ...copies]);
    if (announce)
      setAnnouncement(`${label(r, "Recipient")} moved to position ${to + 1} of ${nums.length}`);
    return true;
  };

  const handleKey = (e: React.KeyboardEvent<HTMLButtonElement>, r: Recipient, kind: string) => {
    const refocus = `[data-handle-for="${r.id}"][data-handle-kind="${kind}"]`;
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      if (lifted) {
        const pos = numbered.findIndex((x) => x.id === r.id);
        setLifted(null);
        setAnnouncement(
          `${label(r, "Recipient")} dropped at position ${pos + 1} of ${numbered.length}`,
        );
      } else {
        setLifted({ id: r.id, from: list });
        const pos = numbered.findIndex((x) => x.id === r.id);
        setAnnouncement(
          `Picked up ${label(r, "recipient")}, position ${pos + 1} of ${numbered.length}. Arrow keys move it, Space drops it, Escape cancels.`,
        );
      }
      pendingFocus.current = refocus;
      return;
    }
    if (!lifted || lifted.id !== r.id) return;
    const pos = numbered.findIndex((x) => x.id === r.id);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      pendingFocus.current = refocus;
      moveTo(r.id, pos + (e.key === "ArrowDown" ? 1 : -1));
    } else if (e.key === "Escape") {
      e.preventDefault();
      pendingFocus.current = refocus;
      commit(lifted.from);
      setLifted(null);
      setAnnouncement(`Reorder cancelled. ${label(r, "Recipient")} is back where it was.`);
    }
  };

  // Pointer drag: the lifted group follows the pointer past its neighbours' midpoints.
  const onHandlePointerDown = (e: React.PointerEvent<HTMLButtonElement>, r: Recipient) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const handle = e.currentTarget;
    handle.focus();
    setDragging(r.id);
    let latest = list;
    const onMove = (ev: PointerEvent) => {
      const boxes = [...(rootRef.current?.querySelectorAll<HTMLElement>("[data-group-for]") ?? [])];
      const nums = latest.filter((x) => x.role !== "cc");
      const from = nums.findIndex((x) => x.id === r.id);
      let to = 0;
      boxes.forEach((b, i) => {
        if (b.dataset.groupFor === r.id) return;
        const rect = b.getBoundingClientRect();
        if (ev.clientY > rect.top + rect.height / 2) to = i < from ? i + 1 : i;
      });
      if (to !== from) {
        const next = [...nums];
        const [x] = next.splice(from, 1);
        next.splice(Math.min(to, next.length), 0, x);
        latest = [...next, ...latest.filter((y) => y.role === "cc")];
        commit(latest);
      }
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      setDragging(null);
      const nums = latest.filter((x) => x.role !== "cc");
      const pos = nums.findIndex((x) => x.id === r.id);
      setAnnouncement(`${label(r, "Recipient")} moved to position ${pos + 1} of ${nums.length}`);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };

  const handle = (r: Recipient, kind: "group" | "row", group: number) => (
    <button
      type="button"
      className="kre-handle"
      aria-label={
        kind === "row" ? `Reorder ${label(r, `Group ${group}`)}` : `Reorder Group ${group}`
      }
      aria-pressed={lifted?.id === r.id}
      aria-roledescription="sortable"
      data-kesai-handle={kind === "row" ? "" : undefined}
      data-handle-for={r.id}
      data-handle-kind={kind}
      onKeyDown={(e) => handleKey(e, r, kind)}
      onBlur={() => {
        if (lifted?.id === r.id && !pendingFocus.current) {
          setLifted(null);
        }
      }}
      onPointerDown={(e) => onHandlePointerDown(e, r)}
    >
      <GripVertical aria-hidden="true" />
    </button>
  );

  const row = (r: Recipient, i: number, withHandle: boolean, group: number) => {
    const who = label(r, `recipient ${i + 1}`);
    const first = list[0]?.id === r.id;
    return (
      <div className="kre-row" data-kesai-item="" data-has-handle={withHandle ? "" : undefined}>
        {withHandle && handle(r, "row", group)}
        <input
          className="kre-input kre-input-email"
          type="email"
          aria-label="Email"
          placeholder="Email"
          autoComplete="off"
          value={r.email}
          data-email-for={r.id}
          data-kesai-target={first ? "focus" : undefined}
          onChange={(e) => update(r.id, { email: e.target.value })}
        />
        <input
          className="kre-input kre-input-name"
          type="text"
          aria-label="Name"
          placeholder="Name"
          autoComplete="off"
          value={r.name}
          onChange={(e) => update(r.id, { name: e.target.value })}
        />
        <RoleSelect
          value={r.role}
          who={r.name || r.email}
          target={first ? "hover open" : undefined}
          onChange={(role) => update(r.id, { role })}
        />
        <button
          type="button"
          className="kre-remove"
          aria-label={`Remove ${who}`}
          data-remove-for={r.id}
          onClick={() => remove(r.id)}
        >
          <Trash aria-hidden="true" />
        </button>
      </div>
    );
  };

  return (
    <section
      ref={rootRef}
      className={`kre${className ? ` ${className}` : ""}`}
      aria-labelledby={titleId}
      data-kesai-part="recipients-editor"
    >
      <div className="kre-head">
        <div>
          <h2 id={titleId} className="kre-title">
            {title}
          </h2>
          <p className="kre-desc">{description}</p>
        </div>
        <div className="kre-actions">
          <button
            type="button"
            className="kre-btn kre-btn-icon"
            aria-label="Suggest recipients"
            title="Suggest recipients"
            onClick={() => onSuggest?.()}
          >
            <Sparkles aria-hidden="true" />
          </button>
          <button
            type="button"
            className="kre-btn"
            disabled={list.some((r) => r.email.toLowerCase() === self.email.toLowerCase())}
            onClick={() => add(self.email, self.name)}
          >
            Add Myself
          </button>
          <button
            type="button"
            className="kre-btn"
            data-kesai-add=""
            data-kesai-target="filled"
            data-kesai-fill="rui@achterberg.example|Rui Achterberg"
            onClick={() => add()}
          >
            <Plus aria-hidden="true" />
            Add Signer
          </button>
        </div>
      </div>

      <div className="kre-body">
        <div className="kre-options">
          <CheckRow
            hook
            checked={signingOrder}
            label="Enable signing order"
            help="Recipients act one group at a time, in the order shown."
            onChange={(v) => {
              setLifted(null);
              if (signingOrderProp === undefined) setOrderInner(v);
              onSigningOrderChange?.(v);
              setAnnouncement(v ? "Signing order on" : "Signing order off");
            }}
          />
          <CheckRow
            checked={dictate && signingOrder}
            disabled={!signingOrder}
            label="Allow signers to dictate next signer"
            help="Each signer can choose who signs after them."
            onChange={(v) => {
              if (dictateProp === undefined) setDictateInner(v);
              onAllowDictateNextChange?.(v);
            }}
          />
        </div>

        {list.length === 0 ? (
          <p className="kre-empty">No recipients yet. Add a signer to start.</p>
        ) : signingOrder ? (
          <div className="kre-list">
            {numbered.map((r, i) => (
              <div
                key={r.id}
                className="kre-group"
                data-group-for={r.id}
                data-lifted={lifted?.id === r.id || dragging === r.id ? "" : undefined}
              >
                <div className="kre-group-head">
                  {handle(r, "group", i + 1)}
                  <span className="kre-badge" role="status">
                    Group {i + 1}
                  </span>
                </div>
                {row(r, i, true, i + 1)}
              </div>
            ))}
            {copies.length > 0 && (
              <div className="kre-group" data-copy="">
                <div className="kre-group-head">
                  <span className="kre-badge" role="status">
                    Receives Copy
                  </span>
                </div>
                {copies.map((r, i) => (
                  <React.Fragment key={r.id}>
                    {row(r, numbered.length + i, false, 0)}
                  </React.Fragment>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="kre-list" data-flat="">
            {list.map((r, i) => (
              <React.Fragment key={r.id}>{row(r, i, false, 0)}</React.Fragment>
            ))}
          </div>
        )}
      </div>
      <div className="kre-sr" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>
    </section>
  );
}

export default DocumensoRecipientsEditor;
