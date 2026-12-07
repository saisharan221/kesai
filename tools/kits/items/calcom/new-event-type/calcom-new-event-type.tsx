import * as Dialog from "@radix-ui/react-dialog";

// SPDX-License-Identifier: MIT
// Behaviour modelled on Cal.com (AGPL-3.0); no Cal.com code
//
// An "Add a new event type" dialog: Title, a URL slug that follows the title as you type,
// a small Bold/Italic description editor and a duration in minutes, with Close and Continue in a
// grey footer. Built from a written spec.
//
// Usage — works with no props at all (a "New" button that opens the dialog):
//
//   import { NewEventTypeDialog } from "@/components/calcom-new-event-type";
//
//   <NewEventTypeDialog onSubmit={(v) => createEventType(v)} />
//
// Controlled: pass `open` and `onOpenChange`, and `trigger={null}` to open it from your own UI
// (focus then returns to whatever had it when the dialog opened). Continue dispatches a bubbling
// `kesai:run` CustomEvent on `document` whose detail is { title, slug, description, duration },
// calls `onSubmit` with the same object, and closes.
//
// Styling ships with the kit (a scoped <style> keyed on `.kne`): Cal.com's measured look, light
// and `.dark` on <html>. Pass theme="host" to use the host's shadcn tokens instead.

import * as React from "react";

export type NewEventTypeTheme = "calcom" | "host";
/** A captured state the kit's demo can point a checker at. */
export type NewEventTypeTargetState = "focus" | "filled" | "hover";

export interface NewEventTypeValues {
  title: string;
  slug: string;
  /** The editor's HTML (only <b>/<strong>, <i>/<em>, <br> and <div> from Bold, Italic and Enter). */
  description: string;
  /** Minutes. */
  duration: number;
}

export interface NewEventTypeLabels {
  trigger: string;
  title: string;
  subtitle: string;
  titleField: string;
  titlePlaceholder: string;
  /** Shown before the origin: "URL: http://localhost:3050". */
  url: string;
  description: string;
  descriptionPlaceholder: string;
  bold: string;
  italic: string;
  formatting: string;
  duration: string;
  minutes: string;
  close: string;
  continue: string;
}

export interface NewEventTypeDialogProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /**
   * The content of the button that opens the dialog (a dark primary button).
   * Default: a plus icon and "New". null: no button; open it with `open`.
   */
  trigger?: React.ReactNode;
  /** Extra class names for the trigger button. */
  triggerClassName?: string;
  /** The username shown before the slug: "/mara/". */
  ownerSlug?: string;
  /** The origin in the URL label. */
  origin?: string;
  /** Minutes the duration starts at each time the dialog opens. */
  defaultDuration?: number;
  /** Continue: gets the form's values, then the dialog closes. */
  onSubmit?: (values: NewEventTypeValues) => void;
  labels?: Partial<NewEventTypeLabels>;
  /**
   * Demo/verification only: marks controls with `data-kesai-target` so a checker can drive a
   * captured state. `focus` marks the URL field, `filled` the Title field, `hover` Continue. When
   * `filled` is a string, clicking the empty Title types it (the checker clicks, it can't type).
   */
  targets?: { focus?: boolean; hover?: boolean; filled?: string | boolean };
  /** "calcom" (default): the measured Cal.com look. "host": the host's shadcn tokens. */
  theme?: NewEventTypeTheme;
  className?: string;
}

export const defaultNewEventTypeLabels: NewEventTypeLabels = {
  trigger: "New",
  title: "Add a new event type",
  subtitle: "Set up event types to offer different types of meetings.",
  titleField: "Title",
  titlePlaceholder: "Quick chat",
  url: "URL:",
  description: "Description",
  descriptionPlaceholder: "A quick video meeting.",
  bold: "Bold",
  italic: "Italic",
  formatting: "Text formatting",
  duration: "Duration",
  minutes: "minutes",
  close: "Close",
  continue: "Continue",
};

/** How the user last interacted: the auto-focused Title rings at once only after a key. */
let lastModality: "keyboard" | "pointer" = "pointer";
let modalityListeners = 0;
const onKey = (e: KeyboardEvent) => {
  if (!e.metaKey && !e.altKey && !e.ctrlKey) lastModality = "keyboard";
};
const onPointer = () => {
  lastModality = "pointer";
};
function useModality() {
  React.useEffect(() => {
    if (modalityListeners++ === 0) {
      document.addEventListener("keydown", onKey, true);
      document.addEventListener("pointerdown", onPointer, true);
    }
    return () => {
      if (--modalityListeners === 0) {
        document.removeEventListener("keydown", onKey, true);
        document.removeEventListener("pointerdown", onPointer, true);
      }
    };
  }, []);
}

/** "Portfolio review" → "portfolio-review": lower case, runs of anything else become one hyphen. */
export function slugify(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/* -------------------------------------------------------------------------- */
/* Scoped styles                                                              */
/* -------------------------------------------------------------------------- */
// Unlayered CSS, so it outranks Tailwind's layers. Every colour reads from a --kne-* variable.

const VARS_LIGHT = `
  --kne-bg: #ffffff;
  --kne-overlay: rgba(38, 38, 38, 0.7);
  --kne-title: #070a0d;
  --kne-muted: #6b7280;
  --kne-label: #070a0d;
  --kne-affix: #6b7280;
  --kne-placeholder: #9ca3af;
  --kne-field-bg: #ffffff;
  --kne-field-border: #d1d5db;
  --kne-field-text: #3c3e44;
  --kne-field-shadow: 0 2px 3px rgba(0, 0, 0, 0.03);
  --kne-field-focus: #82858b;
  --kne-field-ring: #e5e7eb;
  --kne-tool: #5f6066;
  --kne-tool-hover: #f3f4f6;
  --kne-tool-on: #e5e7eb;
  --kne-rule: #e5e7eb;
  --kne-footer: #f4f6f8;
  --kne-ghost-hover: #f3f4f6;
  --kne-primary: #292929;
  --kne-primary-text: #ffffff;
  --kne-primary-hover: #696969;
  --kne-ring: #6b7280;
  --kne-btn-shadow: 0 2px 4px rgba(0, 0, 0, 0.14), inset 0 1px 0 rgba(255, 255, 255, 0.1);
  --kne-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1);`;

const VARS_DARK = `
  --kne-bg: #0f0f0f;
  --kne-overlay: rgba(38, 38, 38, 0.8);
  --kne-title: #fafafa;
  --kne-muted: #a3a3a3;
  --kne-label: #fafafa;
  --kne-affix: #a3a3a3;
  --kne-placeholder: #adadad;
  --kne-field-bg: #0f0f0f;
  --kne-field-border: #4d4d4d;
  --kne-field-text: #d4d4d4;
  --kne-field-shadow: none;
  --kne-field-focus: #636363;
  --kne-field-ring: #222222;
  --kne-tool: #a3a3a3;
  --kne-tool-hover: #262626;
  --kne-tool-on: #333333;
  --kne-rule: #262626;
  --kne-footer: #171717;
  --kne-ghost-hover: #262626;
  --kne-primary: #fafafa;
  --kne-primary-text: #000000;
  --kne-primary-hover: #e1e1e1;
  --kne-ring: #a3a3a3;
  --kne-btn-shadow: none;
  --kne-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1);`;

const VARS_HOST = `
  --kne-bg: var(--background, #fff);
  --kne-overlay: rgba(0, 0, 0, 0.5);
  --kne-title: var(--foreground, #0a0a0a);
  --kne-muted: var(--muted-foreground, #737373);
  --kne-label: var(--foreground, #0a0a0a);
  --kne-affix: var(--muted-foreground, #737373);
  --kne-placeholder: var(--muted-foreground, #737373);
  --kne-field-bg: transparent;
  --kne-field-border: var(--input, #e5e5e5);
  --kne-field-text: var(--foreground, #0a0a0a);
  --kne-field-shadow: none;
  --kne-field-focus: var(--ring, #a1a1a1);
  --kne-field-ring: color-mix(in oklab, var(--ring, #a1a1a1) 50%, transparent);
  --kne-tool: var(--foreground, #0a0a0a);
  --kne-tool-hover: var(--accent, #f5f5f5);
  --kne-tool-on: var(--accent, #f5f5f5);
  --kne-rule: var(--border, #e5e5e5);
  --kne-footer: var(--muted, #f5f5f5);
  --kne-ghost-hover: var(--accent, #f5f5f5);
  --kne-primary: var(--primary, #171717);
  --kne-primary-text: var(--primary-foreground, #fafafa);
  --kne-primary-hover: color-mix(in oklab, var(--primary, #171717) 90%, transparent);
  --kne-ring: var(--ring, #a1a1a1);
  --kne-btn-shadow: none;
  --kne-font: var(--font-sans, inherit);
  --kne-display: var(--font-sans, inherit);`;

const KNE = `:is(.kne, .kne-overlay, .kne-trigger)`;
const CALCOM = `${KNE}:not([data-kesai-theme="host"])`;

const KIT_CSS = `
${KNE} {${VARS_LIGHT}
  --kne-font: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --kne-display: "Cal Sans", "Inter Display", Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
}
.dark ${CALCOM} {${VARS_DARK}
}
@media (prefers-color-scheme: dark) {
  :root:not(.light):not(.dark) ${CALCOM} {${VARS_DARK}
  }
}
${KNE}[data-kesai-theme="host"] {${VARS_HOST}
}

.kne-overlay { position: fixed; inset: 0; z-index: 50; background: var(--kne-overlay); }

.kne {
  position: fixed; z-index: 50; left: 50%; top: 50%; transform: translate(-50%, -50%);
  box-sizing: border-box; display: flex; flex-direction: column; width: 560px;
  max-width: calc(100vw - 20px); max-height: calc(100dvh - 20px); overflow-y: auto;
  background: var(--kne-bg); border-radius: 16px; box-shadow: var(--kne-shadow);
  color: var(--kne-field-text); font-family: var(--kne-font); font-size: 14px; line-height: 20px;
  text-align: left; -webkit-font-smoothing: antialiased;
}
.kne:focus { outline: none; }
.kne *, .kne *::before, .kne *::after { box-sizing: border-box; }
.kne button {
  font: inherit; color: inherit; background: none; border: 0; margin: 0; padding: 0;
  cursor: pointer; -webkit-tap-highlight-color: transparent;
}
.kne button:focus { outline: none; }
.kne button:focus-visible { outline: 2px solid var(--kne-ring); outline-offset: 2px; }

.kne .kne-body { padding: 32px 32px 89px; }
.kne .kne-title {
  margin: 0; font-family: var(--kne-display); font-size: 20px; line-height: 28px; font-weight: 700;
  letter-spacing: -0.03em; color: var(--kne-title);
}
.kne .kne-subtitle { margin: 4px 0 0; font-size: 14px; line-height: 20px; color: var(--kne-muted); }
.kne .kne-label {
  display: block; margin: 24px 0 8px; font-size: 14px; line-height: 14px; font-weight: 500;
  color: var(--kne-label);
}
.kne .kne-subtitle + .kne-label { margin-top: 28px; }
.kne .kne-label.kne-after-url { margin-top: 29px; }

.kne .kne-field {
  display: flex; align-items: center; width: 100%; height: 32px; padding: 0 12px;
  border: 1px solid var(--kne-field-border); border-radius: 10px; background: var(--kne-field-bg);
  box-shadow: var(--kne-field-shadow); color: var(--kne-field-text);
  font-size: 14px; line-height: 20px; font-weight: 500;
}
.kne .kne-field:focus-within {
  border-color: var(--kne-field-focus);
  box-shadow: 0 0 0 1px var(--kne-field-focus), 0 0 0 4px var(--kne-field-ring);
}
/* The auto-focused Title after a pointer or script open: no ring until the first key (as
   :focus-visible treats a script-focused control after a click). Keyboard opens ring at once. */
.kne .kne-field[data-quiet]:focus-within { border-color: var(--kne-field-border); box-shadow: var(--kne-field-shadow); }
.kne .kne-input {
  flex: 1 1 auto; min-width: 0; height: 100%; margin: 0; padding: 0; border: 0; outline: none;
  background: transparent; color: inherit; font: inherit;
}
.kne .kne-input::placeholder { color: var(--kne-placeholder); opacity: 1; font-weight: 400; }
.kne .kne-input[type="number"] { -moz-appearance: textfield; appearance: textfield; }
.kne .kne-input[type="number"]::-webkit-inner-spin-button,
.kne .kne-input[type="number"]::-webkit-outer-spin-button { -webkit-appearance: none; margin: 0; }
.kne .kne-prefix { flex: none; color: var(--kne-affix); font-weight: 400; white-space: nowrap; }
.kne .kne-suffix { flex: none; margin-left: 8px; color: var(--kne-affix); font-weight: 400; }

.kne .kne-editor-box {
  border: 1px solid var(--kne-field-border); border-radius: 10px; background: var(--kne-field-bg);
  box-shadow: var(--kne-field-shadow);
}
.kne .kne-editor-box:focus-within {
  border-color: var(--kne-field-focus);
  box-shadow: 0 0 0 1px var(--kne-field-focus), 0 0 0 4px var(--kne-field-ring);
}
.kne .kne-toolbar { display: flex; gap: 4px; height: 40px; padding: 2px 3px; }
.kne .kne-tool {
  display: inline-flex; align-items: center; justify-content: center; width: 36px; height: 36px;
  border-radius: 8px; color: var(--kne-tool);
}
.kne .kne-tool:hover { background: var(--kne-tool-hover); }
.kne .kne-tool[aria-pressed="true"] { background: var(--kne-tool-on); }
.kne .kne-tool svg { width: 16px; height: 16px; }
.kne .kne-editor {
  display: block; min-height: 44px; height: 44px; padding: 11px 13px 13px; overflow: auto;
  resize: vertical; outline: none; color: var(--kne-field-text); font-size: 14px; line-height: 20px;
  border-radius: 0 0 9px 9px; overflow-wrap: anywhere;
}
.kne .kne-editor[data-empty]::before {
  content: attr(data-placeholder); color: var(--kne-placeholder); pointer-events: none;
}

.kne .kne-footer {
  display: flex; justify-content: flex-end; align-items: center; gap: 8px; flex: none;
  height: 66px; padding: 0 32px; background: var(--kne-footer);
  border-top: 1px solid var(--kne-rule); border-radius: 0 0 16px 16px;
}
.kne .kne-btn, .kne-trigger {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 32px;
  padding: 0 12px; border-radius: 10px; font-family: var(--kne-font); font-size: 14px;
  line-height: 20px; font-weight: 500; white-space: nowrap;
}
.kne .kne-ghost { min-width: 60px; padding: 0 10px; color: var(--kne-muted); }
.kne .kne-ghost:hover { background: var(--kne-ghost-hover); }
.kne .kne-primary { padding: 0 11px; }
.kne .kne-primary, .kne-trigger {
  background: var(--kne-primary); color: var(--kne-primary-text);
  border: 1px solid var(--kne-primary); box-shadow: var(--kne-btn-shadow);
}
.kne .kne-primary:hover, .kne-trigger:hover {
  background: var(--kne-primary-hover);
}
.kne-trigger svg { width: 16px; height: 16px; }

.kne-trigger { box-sizing: border-box; cursor: pointer; }
.kne-trigger:focus { outline: none; }
.kne-trigger:focus-visible { outline: 2px solid var(--kne-ring); outline-offset: 2px; }

@media (prefers-reduced-motion: no-preference) {
  .kne .kne-btn, .kne-trigger, .kne .kne-field, .kne .kne-editor-box, .kne .kne-tool {
    transition: background-color 120ms, border-color 120ms, box-shadow 120ms;
  }
}
`;

/** Injected once per document (React 19 hoists and de-duplicates by href). */
function KitStyles() {
  return (
    <style href="kesai-calcom-new-event-type" precedence="medium">
      {KIT_CSS}
    </style>
  );
}

const icon = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

function PlusIcon() {
  return (
    <svg aria-hidden="true" {...icon}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}
function BoldIcon() {
  return (
    <svg aria-hidden="true" {...icon}>
      <path d="M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z" />
    </svg>
  );
}
function ItalicIcon() {
  return (
    <svg aria-hidden="true" {...icon}>
      <path d="M18 5h-8M14 19H6M14.5 5l-5 14" />
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/* Description editor                                                         */
/* -------------------------------------------------------------------------- */

interface EditorProps {
  id: string;
  labelId: string;
  labels: NewEventTypeLabels;
  onChange: (html: string) => void;
}

/** A contenteditable with Bold and Italic. Ctrl/⌘+B and +I work too. */
function DescriptionEditor({ id, labelId, labels, onChange }: EditorProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [empty, setEmpty] = React.useState(true);
  const [marks, setMarks] = React.useState({ bold: false, italic: false });

  const sync = React.useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const isEmpty = (el.textContent ?? "").length === 0;
    if (isEmpty && el.innerHTML !== "") el.innerHTML = "";
    setEmpty(isEmpty);
    onChange(isEmpty ? "" : el.innerHTML);
  }, [onChange]);

  const readMarks = React.useCallback(() => {
    const sel = document.getSelection();
    if (!ref.current || !sel?.anchorNode || !ref.current.contains(sel.anchorNode)) return;
    setMarks({
      bold: document.queryCommandState("bold"),
      italic: document.queryCommandState("italic"),
    });
  }, []);

  React.useEffect(() => {
    document.addEventListener("selectionchange", readMarks);
    return () => document.removeEventListener("selectionchange", readMarks);
  }, [readMarks]);

  const format = (cmd: "bold" | "italic") => {
    ref.current?.focus();
    document.execCommand(cmd);
    readMarks();
    sync();
  };

  return (
    <div className="kne-editor-box">
      <div className="kne-toolbar" role="toolbar" aria-label={labels.formatting} aria-controls={id}>
        <button
          type="button"
          className="kne-tool"
          aria-label={labels.bold}
          aria-pressed={marks.bold}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => format("bold")}
        >
          <BoldIcon />
        </button>
        <button
          type="button"
          className="kne-tool"
          aria-label={labels.italic}
          aria-pressed={marks.italic}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => format("italic")}
        >
          <ItalicIcon />
        </button>
      </div>
      {/* biome-ignore lint/a11y/useSemanticElements: a rich-text editor needs contenteditable. */}
      <div
        ref={ref}
        id={id}
        className="kne-editor"
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        tabIndex={0}
        aria-multiline="true"
        aria-labelledby={labelId}
        data-placeholder={labels.descriptionPlaceholder}
        data-empty={empty ? "" : undefined}
        onInput={sync}
        onKeyDown={(e) => {
          if (!(e.metaKey || e.ctrlKey) || e.altKey) return;
          const k = e.key.toLowerCase();
          if (k === "b" || k === "i") {
            e.preventDefault();
            format(k === "b" ? "bold" : "italic");
          }
        }}
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* NewEventTypeDialog                                                         */
/* -------------------------------------------------------------------------- */

export function NewEventTypeDialog({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  trigger,
  triggerClassName,
  ownerSlug = "mara",
  origin = "http://localhost:3050",
  defaultDuration = 15,
  onSubmit,
  labels: labelsProp,
  targets,
  theme = "calcom",
  className,
}: NewEventTypeDialogProps) {
  const labels = { ...defaultNewEventTypeLabels, ...labelsProp };
  const id = React.useId();
  const ids = {
    title: `${id}-title`,
    subtitle: `${id}-subtitle`,
    name: `${id}-name`,
    slug: `${id}-slug`,
    descLabel: `${id}-desc-label`,
    desc: `${id}-desc`,
    duration: `${id}-duration`,
    minutes: `${id}-minutes`,
  };
  const titleRef = React.useRef<HTMLInputElement>(null);
  useModality();
  // True while the Title holds the focus the dialog gave it on a pointer or script open.
  const [quiet, setQuiet] = React.useState(false);

  const [openState, setOpenState] = React.useState(defaultOpen);
  const open = openProp ?? openState;
  const [title, setTitle] = React.useState("");
  const [slug, setSlug] = React.useState("");
  const [slugTouched, setSlugTouched] = React.useState(false);
  const [description, setDescription] = React.useState("");
  const [duration, setDuration] = React.useState(String(defaultDuration));

  const reset = React.useCallback(() => {
    setTitle("");
    setSlug("");
    setSlugTouched(false);
    setDescription("");
    setDuration(String(defaultDuration));
  }, [defaultDuration]);

  const setOpen = (next: boolean) => {
    if (next) reset();
    if (openProp === undefined) setOpenState(next);
    onOpenChange?.(next);
  };

  // A controlled open (no trigger click) also starts from an empty form.
  const wasOpen = React.useRef(open);
  React.useEffect(() => {
    if (open && !wasOpen.current && openProp !== undefined) reset();
    wasOpen.current = open;
  }, [open, openProp, reset]);

  const changeTitle = (value: string) => {
    setTitle(value);
    if (!slugTouched) setSlug(slugify(value));
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const minutes = Number.parseInt(duration, 10);
    const values: NewEventTypeValues = {
      title: title.trim(),
      slug: slug || slugify(title),
      description,
      duration: Number.isFinite(minutes) ? minutes : defaultDuration,
    };
    document.dispatchEvent(new CustomEvent("kesai:run", { bubbles: true, detail: values }));
    onSubmit?.(values);
    setOpen(false);
  };

  const fillText = typeof targets?.filled === "string" ? targets.filled : "";

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <KitStyles />
      {trigger === null ? null : (
        <Dialog.Trigger
          className={["kne-trigger", triggerClassName].filter(Boolean).join(" ")}
          data-kesai-theme={theme}
          data-kesai-trigger=""
        >
          {trigger ?? (
            <>
              <PlusIcon />
              {labels.trigger}
            </>
          )}
        </Dialog.Trigger>
      )}
      <Dialog.Portal>
        <Dialog.Overlay className="kne-overlay" data-kesai-theme={theme} />
        <Dialog.Content
          className={["kne", className].filter(Boolean).join(" ")}
          data-kesai-part="new-event-type"
          data-kesai-theme={theme}
          aria-labelledby={ids.title}
          aria-describedby={ids.subtitle}
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            setQuiet(lastModality !== "keyboard");
            titleRef.current?.focus();
          }}
          onKeyDown={() => setQuiet(false)}
        >
          <form onSubmit={submit} noValidate style={{ display: "contents" }}>
            <div className="kne-body">
              <Dialog.Title className="kne-title" id={ids.title}>
                {labels.title}
              </Dialog.Title>
              <Dialog.Description className="kne-subtitle" id={ids.subtitle}>
                {labels.subtitle}
              </Dialog.Description>

              <label className="kne-label" htmlFor={ids.name}>
                {labels.titleField}
              </label>
              <div className="kne-field" data-quiet={quiet ? "" : undefined}>
                <input
                  ref={titleRef}
                  id={ids.name}
                  className="kne-input"
                  value={title}
                  placeholder={labels.titlePlaceholder}
                  autoComplete="off"
                  data-kesai-target={targets?.filled ? "filled" : undefined}
                  onChange={(e) => {
                    setQuiet(false);
                    changeTitle(e.target.value);
                  }}
                  onBlur={() => setQuiet(false)}
                  onClick={() => {
                    if (fillText && !title) {
                      setQuiet(false);
                      changeTitle(fillText);
                    }
                  }}
                />
              </div>

              <label className="kne-label" htmlFor={ids.slug}>
                {labels.url} {origin}
              </label>
              <div className="kne-field">
                <span className="kne-prefix">/{ownerSlug}/</span>
                <input
                  id={ids.slug}
                  className="kne-input"
                  value={slug}
                  autoComplete="off"
                  spellCheck={false}
                  data-kesai-target={targets?.focus ? "focus" : undefined}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(slugify(e.target.value) + (/[\s-]$/.test(e.target.value) ? "-" : ""));
                  }}
                />
              </div>

              <span className="kne-label kne-after-url" id={ids.descLabel}>
                {labels.description}
              </span>
              <DescriptionEditor
                id={ids.desc}
                labelId={ids.descLabel}
                labels={labels}
                onChange={setDescription}
              />

              <label className="kne-label" htmlFor={ids.duration}>
                {labels.duration}
              </label>
              <div className="kne-field">
                <input
                  id={ids.duration}
                  className="kne-input"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  value={duration}
                  aria-describedby={ids.minutes}
                  onChange={(e) => setDuration(e.target.value)}
                />
                <span className="kne-suffix" id={ids.minutes}>
                  {labels.minutes}
                </span>
              </div>
            </div>
            <div className="kne-footer">
              <Dialog.Close className="kne-btn kne-ghost">{labels.close}</Dialog.Close>
              <button
                type="submit"
                className="kne-btn kne-primary"
                data-kesai-target={targets?.hover ? "hover" : undefined}
              >
                {labels.continue}
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export default NewEventTypeDialog;
