import * as Dialog from "@radix-ui/react-dialog";

// SPDX-License-Identifier: MIT
// Behaviour modelled on Cal.com (AGPL-3.0); no Cal.com code
//
// A "reject the booking request?" confirmation: the question, a line saying the guest will be
// told, an optional reason, and Close or "Reject the booking". Built from a written spec.
//
// Usage — works with no props at all (a "Reject" button that opens the dialog):
//
//   import { RejectDialog } from "@/components/calcom-reject-dialog";
//
//   <RejectDialog onReject={(reason) => rejectBooking(id, reason)} />
//
// Controlled: pass `open` and `onOpenChange`, and `trigger={null}` to open it from your own UI
// (focus then returns to whatever had it when the dialog opened). Rejecting dispatches a bubbling
// `kesai:run` CustomEvent ({ detail: { value: "reject" } }) on `document`, calls `onReject` with
// the trimmed reason, and closes.
//
// Styling ships with the kit (a scoped <style> keyed on `.krd`): Cal.com's measured look, light
// and `.dark` on <html>. Pass theme="host" to use the host's shadcn tokens instead.

import * as React from "react";

export type RejectDialogTheme = "calcom" | "host";
/** A captured state the kit's demo can point a checker at. */
export type RejectDialogTargetState = "focus" | "filled" | "hover";

export interface RejectDialogLabels {
  trigger: string;
  title: string;
  subtitle: string;
  reason: string;
  optional: string;
  close: string;
  reject: string;
}

export interface RejectDialogProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /**
   * The content of the button that opens the dialog (a bordered secondary button).
   * Default: "Reject". null: no button; open it with `open`.
   */
  trigger?: React.ReactNode;
  /** Extra class names for the trigger button. */
  triggerClassName?: string;
  /** "Reject the booking": gets the trimmed reason (may be ""), then the dialog closes. */
  onReject?: (reason: string) => void;
  /** The reason the field starts with each time the dialog opens. */
  defaultReason?: string;
  labels?: Partial<RejectDialogLabels>;
  /**
   * Demo/verification only: marks controls with `data-kesai-target` so a checker can drive a
   * captured state. `focus` and `filled` mark the reason field, `hover` the Reject button. When
   * `filled` is a string, clicking the empty field types it (the checker clicks, it can't type).
   */
  targets?: { focus?: boolean; hover?: boolean; filled?: string | boolean };
  /** "calcom" (default): the measured Cal.com look. "host": the host's shadcn tokens. */
  theme?: RejectDialogTheme;
  className?: string;
}

export const defaultRejectDialogLabels: RejectDialogLabels = {
  trigger: "Reject",
  title: "Reject the booking request?",
  subtitle:
    "Are you sure you want to reject the booking? We'll let the person who tried to book know. You can provide a reason below.",
  reason: "Reason for rejecting",
  optional: "(Optional)",
  close: "Close",
  reject: "Reject the booking",
};

/* -------------------------------------------------------------------------- */
/* Scoped styles                                                              */
/* -------------------------------------------------------------------------- */
// Unlayered CSS, so it outranks Tailwind's layers. Every colour reads from a --krd-* variable.

const VARS_LIGHT = `
  --krd-bg: #ffffff;
  --krd-edge: #f3f4f6;
  --krd-overlay: rgba(38, 38, 38, 0.7);
  --krd-title: #070a0d;
  --krd-muted: #6b7280;
  --krd-label: #070a0d;
  --krd-field-bg: #ffffff;
  --krd-field-border: #9ca3b0;
  --krd-field-text: #3c3e44;
  --krd-field-focus: #a3a3a3;
  --krd-field-ring: #e5e5e5;
  --krd-footer: #f9fafb;
  --krd-secondary: #ffffff;
  --krd-secondary-border: #d1d5db;
  --krd-secondary-text: #3c3e44;
  --krd-secondary-hover: #f3f4f6;
  --krd-primary: #292929;
  --krd-primary-text: #ffffff;
  --krd-primary-hover: #575757;
  --krd-primary-hover-border: #292929;
  --krd-ring: #6b7280;
  --krd-btn-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
  --krd-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25), 0 8px 16px -8px rgba(0, 0, 0, 0.12);`;

const VARS_DARK = `
  --krd-bg: #0f0f0f;
  --krd-edge: #262626;
  --krd-overlay: rgba(38, 38, 38, 0.8);
  --krd-title: #fafafa;
  --krd-muted: #a3a3a3;
  --krd-label: #fafafa;
  --krd-field-bg: #0f0f0f;
  --krd-field-border: #4d4d4d;
  --krd-field-text: #d4d4d4;
  --krd-field-focus: #5c5c5c;
  --krd-field-ring: transparent;
  --krd-footer: #171717;
  --krd-secondary: #0f0f0f;
  --krd-secondary-border: #4d4d4d;
  --krd-secondary-text: #d4d4d4;
  --krd-secondary-hover: #262626;
  --krd-primary: #fafafa;
  --krd-primary-text: #000000;
  --krd-primary-hover: #e5e5e5;
  --krd-primary-hover-border: #e5e5e5;
  --krd-ring: #a3a3a3;
  --krd-btn-shadow: none;
  --krd-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.6);`;

const VARS_HOST = `
  --krd-bg: var(--background, #fff);
  --krd-edge: var(--border, #e5e5e5);
  --krd-overlay: rgba(0, 0, 0, 0.5);
  --krd-title: var(--foreground, #0a0a0a);
  --krd-muted: var(--muted-foreground, #737373);
  --krd-label: var(--foreground, #0a0a0a);
  --krd-field-bg: transparent;
  --krd-field-border: var(--input, #e5e5e5);
  --krd-field-text: var(--foreground, #0a0a0a);
  --krd-field-focus: var(--ring, #a1a1a1);
  --krd-field-ring: color-mix(in oklab, var(--ring, #a1a1a1) 50%, transparent);
  --krd-footer: var(--muted, #f5f5f5);
  --krd-secondary: var(--background, #fff);
  --krd-secondary-border: var(--input, #e5e5e5);
  --krd-secondary-text: var(--foreground, #0a0a0a);
  --krd-secondary-hover: var(--accent, #f5f5f5);
  --krd-primary: var(--primary, #171717);
  --krd-primary-text: var(--primary-foreground, #fafafa);
  --krd-primary-hover: color-mix(in oklab, var(--primary, #171717) 90%, transparent);
  --krd-primary-hover-border: transparent;
  --krd-ring: var(--ring, #a1a1a1);
  --krd-font: var(--font-sans, inherit);
  --krd-display: var(--font-sans, inherit);`;

const KRD = `:is(.krd, .krd-overlay, .krd-trigger)`;
const CALCOM = `${KRD}:not([data-kesai-theme="host"])`;

const KIT_CSS = `
${KRD} {${VARS_LIGHT}
  --krd-font: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --krd-display: "Cal Sans", "Inter Display", Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
}
.dark ${CALCOM} {${VARS_DARK}
}
@media (prefers-color-scheme: dark) {
  :root:not(.light):not(.dark) ${CALCOM} {${VARS_DARK}
  }
}
${KRD}[data-kesai-theme="host"] {${VARS_HOST}
}

.krd-overlay { position: fixed; inset: 0; z-index: 50; background: var(--krd-overlay); }

.krd {
  position: fixed; z-index: 50; left: 50%; top: 50%; transform: translate(-50%, -50%);
  box-sizing: border-box; display: flex; flex-direction: column; width: 560px;
  max-width: calc(100vw - 20px); max-height: calc(100dvh - 20px); overflow-y: auto;
  background: var(--krd-bg); border: 1px solid var(--krd-edge); border-radius: 16px;
  box-shadow: var(--krd-shadow); color: var(--krd-field-text);
  font-family: var(--krd-font); font-size: 14px; line-height: 20px; text-align: left;
  -webkit-font-smoothing: antialiased;
}
.krd:focus { outline: none; }
.krd *, .krd *::before, .krd *::after { box-sizing: border-box; }
.krd button {
  font: inherit; color: inherit; background: none; border: 0; margin: 0; padding: 0;
  cursor: pointer; -webkit-tap-highlight-color: transparent;
}
.krd button:focus { outline: none; }
.krd button:focus-visible { outline: 2px solid var(--krd-ring); outline-offset: 2px; }

.krd .krd-body { padding: 31px 31px 0; }
.krd .krd-title {
  margin: 0; font-family: var(--krd-display); font-size: 20px; line-height: 28px; font-weight: 700;
  letter-spacing: -0.025em; color: var(--krd-title);
}
.krd .krd-subtitle { margin: 4px 0 0; font-size: 14px; line-height: 20px; color: var(--krd-muted); }
.krd .krd-label {
  display: block; margin-top: 16px; font-size: 14px; line-height: 14px; font-weight: 500;
  color: var(--krd-label);
}
.krd .krd-optional { font-weight: 400; color: var(--krd-muted); }
.krd .krd-reason {
  display: block; width: 100%; height: 80px; min-height: 60px; margin: 8px 0 47px; padding: 8px 12px;
  resize: vertical; border: 1px solid var(--krd-field-border); border-radius: 10px;
  background: var(--krd-field-bg); color: var(--krd-field-text);
  font: inherit; font-size: 14px; line-height: 20px;
}
.krd .krd-reason::placeholder { color: var(--krd-muted); }
.krd .krd-reason:focus {
  outline: none; border-color: var(--krd-field-focus);
  box-shadow: 0 0 0 1px var(--krd-field-focus), 0 0 0 3px var(--krd-field-ring);
}

.krd .krd-footer {
  display: flex; justify-content: flex-end; align-items: center; gap: 8px; height: 64px;
  padding: 16px 31px; background: var(--krd-footer);
  border-radius: 0 0 15px 15px;
}
.krd .krd-btn, .krd-trigger {
  display: inline-flex; align-items: center; justify-content: center; height: 32px; padding: 0 12px;
  border-radius: 10px; font-family: var(--krd-font); font-size: 14px; line-height: 20px;
  font-weight: 500; white-space: nowrap; box-shadow: var(--krd-btn-shadow);
}
.krd .krd-secondary, .krd-trigger {
  background: var(--krd-secondary); color: var(--krd-secondary-text);
  border: 1px solid var(--krd-secondary-border);
}
.krd .krd-secondary:hover, .krd-trigger:hover { background: var(--krd-secondary-hover); }
.krd .krd-primary {
  background: var(--krd-primary); color: var(--krd-primary-text); border: 1px solid var(--krd-primary);
}
.krd .krd-primary:hover {
  background: var(--krd-primary-hover); border-color: var(--krd-primary-hover-border);
}

.krd-trigger { box-sizing: border-box; cursor: pointer; }
.krd-trigger:focus { outline: none; }
.krd-trigger:focus-visible { outline: 2px solid var(--krd-ring); outline-offset: 2px; }

@media (prefers-reduced-motion: no-preference) {
  .krd .krd-btn, .krd-trigger, .krd .krd-reason { transition: background-color 120ms, border-color 120ms, box-shadow 120ms; }
}
`;

/** Injected once per document (React 19 hoists and de-duplicates by href). */
function KitStyles() {
  return (
    <style href="kesai-calcom-reject-dialog" precedence="medium">
      {KIT_CSS}
    </style>
  );
}

/* -------------------------------------------------------------------------- */
/* RejectDialog                                                               */
/* -------------------------------------------------------------------------- */

export function RejectDialog({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  trigger,
  triggerClassName,
  onReject,
  defaultReason = "",
  labels: labelsProp,
  targets,
  theme = "calcom",
  className,
}: RejectDialogProps) {
  const labels = { ...defaultRejectDialogLabels, ...labelsProp };
  const id = React.useId();
  const titleId = `${id}-title`;
  const subtitleId = `${id}-subtitle`;
  const reasonId = `${id}-reason`;
  const reasonRef = React.useRef<HTMLTextAreaElement>(null);

  const [openState, setOpenState] = React.useState(defaultOpen);
  const open = openProp ?? openState;
  const [reason, setReason] = React.useState(defaultReason);

  const setOpen = (next: boolean) => {
    if (next) setReason(defaultReason);
    if (openProp === undefined) setOpenState(next);
    onOpenChange?.(next);
  };

  // A controlled open (no trigger click) also starts from the default reason.
  const wasOpen = React.useRef(open);
  React.useEffect(() => {
    if (open && !wasOpen.current && openProp !== undefined) setReason(defaultReason);
    wasOpen.current = open;
  }, [open, openProp, defaultReason]);

  const reject = () => {
    const value = reason.trim();
    document.dispatchEvent(
      new CustomEvent("kesai:run", { bubbles: true, detail: { value: "reject" } }),
    );
    onReject?.(value);
    setOpen(false);
  };

  const fieldTargets =
    [targets?.focus ? "focus" : "", targets?.filled ? "filled" : ""].filter(Boolean).join(" ") ||
    undefined;
  const fillText = typeof targets?.filled === "string" ? targets.filled : "";

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <KitStyles />
      {trigger === null ? null : (
        <Dialog.Trigger
          className={["krd-trigger", triggerClassName].filter(Boolean).join(" ")}
          data-kesai-theme={theme}
          data-kesai-trigger=""
        >
          {trigger ?? labels.trigger}
        </Dialog.Trigger>
      )}
      <Dialog.Portal>
        <Dialog.Overlay className="krd-overlay" data-kesai-theme={theme} />
        <Dialog.Content
          className={["krd", className].filter(Boolean).join(" ")}
          data-kesai-part="reject-dialog"
          data-kesai-theme={theme}
          aria-labelledby={titleId}
          aria-describedby={subtitleId}
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            reasonRef.current?.focus();
          }}
        >
          <div className="krd-body">
            <Dialog.Title className="krd-title" id={titleId}>
              {labels.title}
            </Dialog.Title>
            <Dialog.Description className="krd-subtitle" id={subtitleId}>
              {labels.subtitle}
            </Dialog.Description>
            <label className="krd-label" htmlFor={reasonId}>
              {labels.reason} <span className="krd-optional">{labels.optional}</span>
            </label>
            <textarea
              ref={reasonRef}
              id={reasonId}
              className="krd-reason"
              value={reason}
              data-kesai-target={fieldTargets}
              onChange={(e) => setReason(e.target.value)}
              onClick={() => {
                if (fillText && !reason) setReason(fillText);
              }}
            />
          </div>
          <div className="krd-footer">
            <Dialog.Close className="krd-btn krd-secondary">{labels.close}</Dialog.Close>
            <button
              type="button"
              className="krd-btn krd-primary"
              data-kesai-target={targets?.hover ? "hover" : undefined}
              onClick={reject}
            >
              {labels.reject}
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export default RejectDialog;
