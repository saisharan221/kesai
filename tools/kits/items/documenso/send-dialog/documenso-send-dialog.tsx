"use client";

// SPDX-License-Identifier: MIT
// Behaviour modelled on Documenso (AGPL-3.0); no Documenso code
//
// The last step before a document goes out: a modal that asks how recipients are told (Email,
// or None to share the signing links yourself), with an optional reply-to address, a subject
// and a message, then Cancel or Send. Built from a written spec on Radix Dialog (the primitive
// under shadcn's dialog).
//
// Usage — works with no props (fictional document "Venue hire agreement – Saltmarsh Hall"):
//
//   import { DocumensoSendDialog } from "@/components/documenso-send-dialog";
//   <DocumensoSendDialog onSend={(v) => console.log(v.method, v.subject)} />
//
// or open the dialog from your own button:
//
//   <SendDialog open={open} onOpenChange={setOpen} documentTitle="…" onSend={…} />
//
// Send checks the reply-to address (empty, or a valid email: else "Invalid email" under it),
// then calls `onSend({ method: "email" | "none", replyTo, subject, message })`, dispatches a
// bubbling `kesai:run` CustomEvent on `document` with `detail: { value: "send" }`, and closes.
// Closing (Escape, Cancel, Send) returns focus to the element that opened it.
//
// Styling ships with the kit as scoped --ksd-* variables (light; dark under `.dark` on <html>
// or the system preference), so the host's shadcn tokens don't restyle it.
// Deviation from the measured look, for WCAG 4.5:1: in light the unchosen tab's text is
// #556170 (not #64748b, which is 4.3:1 on the #f1f5f9 track).

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Info, Send } from "lucide-react";
import * as React from "react";

export type SendMethod = "email" | "none";
export interface SendValues {
  method: SendMethod;
  replyTo: string;
  subject: string;
  message: string;
}

export interface SendDialogProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** The document being sent; it names the default subject. */
  documentTitle?: string;
  defaultSubject?: string;
  defaultMessage?: string;
  defaultReplyTo?: string;
  onSend?: (values: SendValues) => void;
  /** Load Inter from Google Fonts (default true). */
  loadFonts?: boolean;
  /** Where focus goes on close when nothing had it at open (say, the dialog opened on load). */
  returnFocus?: React.RefObject<HTMLElement | null>;
}

const DEMO_TITLE = "Venue hire agreement – Saltmarsh Hall";
const DEMO_MESSAGE = "Hi, the agreement is attached for signature. Thanks, Mara";
const PLACEHOLDERS: [string, string][] = [
  ["{signer.name}", "The signer's name"],
  ["{signer.email}", "The signer's email"],
  ["{document.name}", "The document's name"],
];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/* -------------------------------------------------------------------------- */
/* Scoped styles                                                              */
/* -------------------------------------------------------------------------- */

const VARS_LIGHT = `
  --ksd-bg: #ffffff;
  --ksd-border: #e2e8f0;
  --ksd-text: #0f172a;
  --ksd-muted: #64748b;
  --ksd-track: #f1f5f9;
  --ksd-tab-idle: #556170;
  --ksd-cancel-bg: #f1f5f9;
  --ksd-cancel-bg-hover: #e2e8f0;
  --ksd-cancel-fg: #0f172a;
  --ksd-danger: #dc2626;
  --ksd-backdrop: rgba(255, 255, 255, 0.8);
  --ksd-tab-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);`;

const VARS_DARK = `
  --ksd-bg: #262626;
  --ksd-border: #474747;
  --ksd-text: #f7f7f7;
  --ksd-muted: #d9d9d9;
  --ksd-track: #3c3c3c;
  --ksd-tab-idle: #d9d9d9;
  --ksd-cancel-bg: #3c3c3c;
  --ksd-cancel-bg-hover: #474747;
  --ksd-cancel-fg: #a2e771;
  --ksd-danger: #f87171;
  --ksd-backdrop: rgba(38, 38, 38, 0.8);
  --ksd-tab-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.3);`;

const CSS = `
.ksd {${VARS_LIGHT}
  --ksd-accent: #a2e771;
  --ksd-accent-hover: #8fd95b;
  --ksd-accent-fg: #162c07;
  --ksd-ring: #a2e771;
  --ksd-font: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
}
.dark .ksd {${VARS_DARK}
}
@media (prefers-color-scheme: dark) {
  :root:not(.light):not(.dark) .ksd {${VARS_DARK}
  }
}
.ksd, .ksd * { box-sizing: border-box; font-feature-settings: "calt", "rlig"; }
.ksd-overlay {
  position: fixed; inset: 0; z-index: 50;
  background: var(--ksd-backdrop);
  backdrop-filter: blur(4px); -webkit-backdrop-filter: blur(4px);
}
.ksd-dialog {
  position: fixed; z-index: 50; left: 50%; top: 50%; transform: translate(-50%, -50%);
  width: 100%; max-width: 512px; max-height: calc(100dvh - 16px); overflow-y: auto;
  display: flex; flex-direction: column; padding: 24px;
  background: var(--ksd-bg); color: var(--ksd-text);
  border: 1px solid var(--ksd-border); border-radius: 8px;
  box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -4px rgba(0, 0, 0, 0.1);
  font-family: var(--ksd-font); font-size: 14px; line-height: 20px;
  -webkit-font-smoothing: antialiased;
}
@media (max-width: 639.98px) {
  .ksd-dialog { width: calc(100% - 32px); }
  .ksd-head { text-align: center; }
  .ksd-footer { flex-direction: column-reverse; }
  .ksd-footer .ksd-btn { width: 100%; }
}
@media (prefers-reduced-motion: no-preference) {
  .ksd-overlay[data-state="open"] { animation: ksd-fade 150ms ease-out; }
  .ksd-overlay[data-state="closed"] { animation: ksd-fade 150ms ease-in reverse; }
  .ksd-dialog[data-state="open"] { animation: ksd-zoom 150ms ease-out; }
  .ksd-dialog[data-state="closed"] { animation: ksd-zoom 150ms ease-in reverse; }
}
@keyframes ksd-fade { from { opacity: 0; } to { opacity: 1; } }
@keyframes ksd-zoom {
  from { opacity: 0; transform: translate(-50%, -50%) scale(0.95); }
  to { opacity: 1; transform: translate(-50%, -50%) scale(1); }
}
.ksd-head { display: flex; flex-direction: column; gap: 6px; margin-bottom: 16px; }
.ksd-title { margin: 0; font-size: 18px; line-height: 28px; font-weight: 600; letter-spacing: -0.025em; }
.ksd-desc { margin: 0; color: var(--ksd-muted); }
.ksd :focus { outline: none; }
.ksd :focus-visible { outline: none; box-shadow: 0 0 0 2px var(--ksd-bg), 0 0 0 4px var(--ksd-ring); }
.ksd [data-quiet]:focus-visible { box-shadow: var(--ksd-quiet-shadow, none); }
.ksd-dialog:focus-visible { box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -4px rgba(0, 0, 0, 0.1); }
.ksd-tablist {
  display: grid; grid-template-columns: 1fr 1fr; height: 40px; padding: 4px;
  background: var(--ksd-track); border-radius: 6px;
}
.ksd-tab {
  height: 32px; padding: 6px 12px; border: 0; border-radius: 4px; background: transparent;
  cursor: pointer; font: inherit; font-weight: 500; color: var(--ksd-tab-idle);
  white-space: nowrap; transition: background-color 150ms, color 150ms, box-shadow 150ms;
}
.ksd-tab[aria-selected="true"] {
  --ksd-quiet-shadow: var(--ksd-tab-shadow);
  background: var(--ksd-bg); color: var(--ksd-text); box-shadow: var(--ksd-tab-shadow);
}
.ksd-tab:focus-visible:not([data-quiet]) {
  box-shadow: 0 0 0 2px var(--ksd-bg), 0 0 0 4px var(--ksd-ring);
}
.ksd-tab:hover { color: var(--ksd-text); }
.ksd-panel { display: flex; flex-direction: column; gap: 16px; margin-top: 16px; border-radius: 4px; }
.ksd-field { display: flex; flex-direction: column; }
.ksd-field-reply { min-height: 72px; }
.ksd-label {
  display: inline-flex; align-items: center; min-height: 14px;
  font-size: 14px; line-height: 14px; font-weight: 500; margin-bottom: 12px;
}
.ksd-label-row { display: flex; align-items: center; gap: 8px; height: 14px; margin-bottom: 9px; }
.ksd-label-row .ksd-label { margin-bottom: 0; }
.ksd-opt { color: var(--ksd-muted); white-space: pre; }
.ksd-input {
  width: 100%; height: 40px; padding: 8px 12px; margin: 0;
  background: var(--ksd-bg); color: var(--ksd-text);
  border: 1px solid var(--ksd-border); border-radius: 6px;
  font: inherit; font-size: 14px; line-height: 20px;
}
.ksd-input::placeholder { color: var(--ksd-muted); }
.ksd-input[aria-invalid="true"] { border-color: var(--ksd-danger); }
textarea.ksd-input { height: 64px; min-height: 64px; resize: none; display: block; }
.ksd-error { margin: 8px 0 0; color: var(--ksd-danger); font-size: 14px; line-height: 20px; font-weight: 500; }
.ksd-info {
  position: relative; width: 16px; height: 16px; padding: 0; flex: none;
  display: grid; place-items: center; border: 0; border-radius: 9999px;
  background: transparent; color: var(--ksd-text); cursor: help;
}
.ksd-info svg { width: 16px; height: 16px; }
.ksd-tip {
  position: absolute; z-index: 60; left: 50%; bottom: calc(100% + 8px); transform: translateX(-50%);
  width: 300px; padding: 12px 14px; text-align: left; cursor: default;
  background: var(--ksd-bg); color: var(--ksd-text);
  border: 1px solid var(--ksd-border); border-radius: 6px;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.1);
  font-size: 14px; line-height: 20px; font-weight: 400;
}
.ksd-tip p { margin: 0 0 6px; }
.ksd-tip ul { margin: 0; padding: 0; list-style: none; display: grid; gap: 4px; }
.ksd-tip code {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px;
  padding: 1px 4px; border-radius: 4px; background: var(--ksd-track);
}
.ksd-tip span { color: var(--ksd-muted); }
.ksd-none { margin: 0; padding: 12px 14px; border-radius: 6px; background: var(--ksd-track); color: var(--ksd-text); }
.ksd-footer { display: flex; justify-content: flex-end; gap: 8px; margin-top: 24px; }
.ksd-btn {
  display: inline-flex; align-items: center; justify-content: center; height: 40px;
  padding: 8px 16px; border: 0; border-radius: 6px; cursor: pointer;
  font: inherit; font-size: 14px; line-height: 20px; font-weight: 500;
  transition: background-color 150ms, color 150ms;
}
.ksd-cancel { background: var(--ksd-cancel-bg); color: var(--ksd-cancel-fg); }
.ksd-cancel:hover { background: var(--ksd-cancel-bg-hover); }
.ksd-send { background: var(--ksd-accent); color: var(--ksd-accent-fg); }
.ksd-send:hover { background: var(--ksd-accent-hover); }
.ksd-trigger {
  display: inline-flex; align-items: center; gap: 8px; height: 40px; padding: 8px 16px;
  border: 0; border-radius: 6px; cursor: pointer;
  background: #a2e771; color: #162c07;
  font-family: Inter, ui-sans-serif, system-ui, sans-serif; font-size: 14px; line-height: 20px; font-weight: 500;
}
.ksd-trigger:hover { background: #8fd95b; }
.ksd-trigger svg { width: 16px; height: 16px; }
.ksd-trigger:focus-visible { outline: 2px solid #3f7a14; outline-offset: 2px; }
`;

const FONTS_HREF = "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap";

function useKitStyles(loadFonts: boolean) {
  React.useInsertionEffect(() => {
    if (!document.getElementById("ksd-styles")) {
      const style = document.createElement("style");
      style.id = "ksd-styles";
      style.textContent = CSS;
      document.head.appendChild(style);
    }
    if (loadFonts && !document.getElementById("ksd-fonts")) {
      const link = document.createElement("link");
      link.id = "ksd-fonts";
      link.rel = "stylesheet";
      link.href = FONTS_HREF;
      document.head.appendChild(link);
    }
  }, [loadFonts]);
}

// Whether the last input was a key press, so a dialog opened with the pointer (or on load)
// doesn't paint a ring on the tab it focuses; one opened with Enter does.
let lastKeyboard = false;
if (typeof document !== "undefined") {
  document.addEventListener("keydown", () => (lastKeyboard = true), true);
  document.addEventListener("pointerdown", () => (lastKeyboard = false), true);
}

/* -------------------------------------------------------------------------- */
/* Email / None                                                               */
/* -------------------------------------------------------------------------- */

const METHODS: { value: SendMethod; label: string }[] = [
  { value: "email", label: "Email" },
  { value: "none", label: "None" },
];

/**
 * Email / None as a WAI-ARIA tablist: one Tab stop (the chosen tab), arrows and Home/End move
 * focus, Enter or Space (a click) chooses the focused tab.
 */
function MethodTabs({
  id,
  method,
  onMethod,
  firstTab,
}: {
  id: string;
  method: SendMethod;
  onMethod: (m: SendMethod) => void;
  firstTab: React.RefObject<HTMLButtonElement | null>;
}) {
  const refs = React.useRef<(HTMLButtonElement | null)[]>([]);
  const chosen = METHODS.findIndex((m) => m.value === method);
  const [focusIndex, setFocusIndex] = React.useState(chosen);
  React.useEffect(() => setFocusIndex(chosen), [chosen]);
  return (
    <div
      role="tablist"
      aria-label="Send method"
      className="ksd-tablist"
      onKeyDown={(e) => {
        const at = refs.current.indexOf(document.activeElement as HTMLButtonElement);
        if (at < 0) return;
        const n = METHODS.length;
        const to =
          e.key === "ArrowRight"
            ? (at + 1) % n
            : e.key === "ArrowLeft"
              ? (at - 1 + n) % n
              : e.key === "Home"
                ? 0
                : e.key === "End"
                  ? n - 1
                  : null;
        if (to === null) return;
        e.preventDefault();
        setFocusIndex(to);
        refs.current[to]?.focus();
      }}
    >
      {METHODS.map(({ value, label }, i) => (
        <button
          key={value}
          ref={(el) => {
            refs.current[i] = el;
            if (value === method) firstTab.current = el;
          }}
          type="button"
          role="tab"
          id={`${id}-tab-${value}`}
          aria-selected={method === value}
          aria-controls={method === value ? `${id}-panel` : undefined}
          tabIndex={i === focusIndex ? 0 : -1}
          className="ksd-tab"
          data-kesai-item=""
          onFocus={() => setFocusIndex(i)}
          onBlur={(e) => e.currentTarget.removeAttribute("data-quiet")}
          onKeyDown={(e) => e.currentTarget.removeAttribute("data-quiet")}
          onClick={() => onMethod(value)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function PlaceholderInfo({
  id,
  open,
  setOpen,
}: {
  id: string;
  open: boolean;
  setOpen: React.Dispatch<React.SetStateAction<boolean>>;
}) {
  const tipId = `${id}-tip`;
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: hover wrapper; the button inside is the keyboard path
    <span
      style={{ position: "relative", display: "inline-flex" }}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        className="ksd-info"
        aria-label="Message placeholders"
        aria-describedby={open ? tipId : undefined}
        aria-expanded={open}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onClick={() => setOpen(true)}
      >
        <Info aria-hidden="true" strokeWidth={1.75} />
      </button>
      {open && (
        <span role="tooltip" id={tipId} className="ksd-tip">
          <p>You can use these placeholders in the subject and message:</p>
          <ul>
            {PLACEHOLDERS.map(([token, what]) => (
              <li key={token}>
                <code>{token}</code> <span>{what}</span>
              </li>
            ))}
          </ul>
        </span>
      )}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/* Dialog                                                                     */
/* -------------------------------------------------------------------------- */

export function SendDialog({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  documentTitle = DEMO_TITLE,
  defaultSubject,
  defaultMessage = DEMO_MESSAGE,
  defaultReplyTo = "",
  onSend,
  loadFonts = true,
  returnFocus,
}: SendDialogProps) {
  useKitStyles(loadFonts);
  const [openState, setOpenState] = React.useState(defaultOpen);
  const open = openProp ?? openState;
  const setOpen = (next: boolean) => {
    if (openProp === undefined) setOpenState(next);
    onOpenChange?.(next);
  };

  const subject0 = defaultSubject ?? `Please sign: ${documentTitle}`;
  const [method, setMethod] = React.useState<SendMethod>("email");
  const [replyTo, setReplyTo] = React.useState(defaultReplyTo);
  const [subject, setSubject] = React.useState(subject0);
  const [message, setMessage] = React.useState(defaultMessage);
  const [error, setError] = React.useState<string | null>(null);
  const [tipOpen, setTipOpen] = React.useState(false);
  const id = React.useId();
  const returnTo = React.useRef<HTMLElement | null>(null);
  const firstTab = React.useRef<HTMLButtonElement | null>(null);
  const replyRef = React.useRef<HTMLInputElement>(null);

  // A fresh form each time it opens.
  React.useEffect(() => {
    if (!open) return;
    setMethod("email");
    setReplyTo(defaultReplyTo);
    setSubject(subject0);
    setMessage(defaultMessage);
    setError(null);
    setTipOpen(false);
  }, [open, defaultReplyTo, subject0, defaultMessage]);

  const send = () => {
    const reply = replyTo.trim();
    if (method === "email" && reply && !EMAIL.test(reply)) {
      setError("Invalid email");
      replyRef.current?.focus();
      return;
    }
    onSend?.({
      method,
      replyTo: method === "email" ? reply : "",
      subject: method === "email" ? subject : "",
      message: method === "email" ? message : "",
    });
    document.dispatchEvent(
      new CustomEvent("kesai:run", { bubbles: true, detail: { value: "send" } }),
    );
    setOpen(false);
  };

  const replyId = `${id}-reply`;
  const subjectId = `${id}-subject`;
  const messageId = `${id}-message`;

  return (
    <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="ksd ksd-overlay" />
        <DialogPrimitive.Content
          className="ksd ksd-dialog"
          data-kesai-part="send-dialog"
          onEscapeKeyDown={(e) => {
            // Escape closes the placeholder tooltip first, then the dialog.
            if (tipOpen) {
              e.preventDefault();
              setTipOpen(false);
            }
          }}
          onOpenAutoFocus={(e) => {
            const active = document.activeElement;
            returnTo.current =
              active instanceof HTMLElement && active !== document.body ? active : null;
            // Focus the chosen tab; no ring unless the dialog was opened from the keyboard.
            e.preventDefault();
            const tab = firstTab.current;
            if (!tab) return;
            if (!lastKeyboard) tab.setAttribute("data-quiet", "");
            tab.focus();
          }}
          onCloseAutoFocus={(e) => {
            // Back to whatever opened it (Radix only does this for its own Trigger).
            const target = returnTo.current?.isConnected ? returnTo.current : returnFocus?.current;
            if (target) {
              e.preventDefault();
              target.focus();
            }
          }}
        >
          <div className="ksd-head">
            <DialogPrimitive.Title className="ksd-title">Send Document</DialogPrimitive.Title>
            <DialogPrimitive.Description className="ksd-desc">
              Recipients will be able to sign the document once sent
            </DialogPrimitive.Description>
          </div>
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
          >
            <MethodTabs
              id={id}
              method={method}
              onMethod={(m) => {
                setMethod(m);
                setError(null);
              }}
              firstTab={firstTab}
            />
            <div
              role="tabpanel"
              id={`${id}-panel`}
              aria-labelledby={`${id}-tab-${method}`}
              tabIndex={method === "none" ? 0 : undefined}
              className="ksd-panel"
            >
              {method === "email" ? (
                <>
                  <div className="ksd-field ksd-field-reply">
                    <label className="ksd-label" htmlFor={replyId}>
                      Reply To Email<span className="ksd-opt"> (Optional)</span>
                    </label>
                    <input
                      ref={replyRef}
                      id={replyId}
                      className="ksd-input"
                      type="email"
                      autoComplete="email"
                      value={replyTo}
                      aria-invalid={error ? true : undefined}
                      aria-describedby={error ? `${replyId}-error` : undefined}
                      onChange={(e) => {
                        setReplyTo(e.target.value);
                        if (error) setError(null);
                      }}
                    />
                    {error && (
                      <p id={`${replyId}-error`} className="ksd-error">
                        {error}
                      </p>
                    )}
                  </div>
                  <div className="ksd-field">
                    <label className="ksd-label" htmlFor={subjectId}>
                      Subject<span className="ksd-opt"> (Optional)</span>
                    </label>
                    <input
                      id={subjectId}
                      className="ksd-input"
                      data-kesai-target="focus"
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                    />
                  </div>
                  <div className="ksd-field">
                    <div className="ksd-label-row">
                      <label className="ksd-label" htmlFor={messageId}>
                        Message<span className="ksd-opt">(Optional)</span>
                      </label>
                      <PlaceholderInfo id={id} open={tipOpen} setOpen={setTipOpen} />
                    </div>
                    <textarea
                      id={messageId}
                      className="ksd-input"
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                    />
                  </div>
                </>
              ) : (
                <p className="ksd-none">
                  Recipients will not be notified. You can share the signing links yourself.
                </p>
              )}
            </div>
            <div className="ksd-footer">
              <DialogPrimitive.Close type="button" className="ksd-btn ksd-cancel">
                Cancel
              </DialogPrimitive.Close>
              <button type="submit" className="ksd-btn ksd-send" data-kesai-confirm="">
                Send
              </button>
            </div>
          </form>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

/* -------------------------------------------------------------------------- */
/* Trigger and the all-in-one                                                 */
/* -------------------------------------------------------------------------- */

export function SendDocumentButton({
  className,
  children,
  ...props
}: React.ComponentProps<"button">) {
  useKitStyles(true);
  return (
    <button
      type="button"
      data-kesai-trigger=""
      className={["ksd-trigger", className].filter(Boolean).join(" ")}
      {...props}
    >
      <Send aria-hidden="true" strokeWidth={1.75} />
      {children ?? "Send Document"}
    </button>
  );
}

export interface DocumensoSendDialogProps extends Omit<SendDialogProps, "open"> {
  className?: string;
}

/** The "Send Document" button and its dialog, unwired: click or press Enter to open it. */
export function DocumensoSendDialog({
  defaultOpen = false,
  onOpenChange,
  className,
  ...rest
}: DocumensoSendDialogProps) {
  const [open, setOpen] = React.useState(defaultOpen);
  const trigger = React.useRef<HTMLButtonElement>(null);
  const change = (next: boolean) => {
    setOpen(next);
    onOpenChange?.(next);
  };
  return (
    <>
      <SendDocumentButton
        ref={trigger}
        className={className}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => change(true)}
      />
      <SendDialog returnFocus={trigger} {...rest} open={open} onOpenChange={change} />
    </>
  );
}

export default DocumensoSendDialog;
