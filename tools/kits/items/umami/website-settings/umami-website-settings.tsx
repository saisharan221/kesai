"use client";

// SPDX-License-Identifier: MIT
// From Umami v3.5.1 (MIT); made standalone by Kesai Teardowns
//
// Copyright (c) 2022 Umami Software, Inc. <hello@umami.is>
//
// Permission is hereby granted, free of charge, to any person obtaining a copy of this software
// and associated documentation files (the "Software"), to deal in the Software without
// restriction, including without limitation the rights to use, copy, modify, merge, publish,
// distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the
// Software is furnished to do so, subject to the following conditions:
//
// The above copyright notice and this permission notice shall be included in all copies or
// substantial portions of the Software.
//
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING
// BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
// NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM,
// DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
// OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
//
// Source: the website settings form, src/app/(main)/websites/[websiteId]/settings/
// WebsiteEditForm.tsx, in the first Panel (src/components/common/Panel.tsx) of WebsiteSettings.tsx,
// with Umami's domain rule (DOMAIN_REGEX, src/lib/constants.ts) and English labels
// (src/components/messages.ts, public/intl/messages/en-US.json). zen's Form, FormField, TextField
// (with allowCopy) and FormSubmitButton (@umami/react-zen 0.255.0, MIT) are plain elements with
// zen's classes. Made standalone: the website comes in as props and Save calls onSave (Umami
// posts to /api/websites/:id and shows a toast), no react-hook-form, no i18n, no react-zen, zen's
// design tokens as --umami-* variables, Inter from Fontsource.
// Fixed, otherwise Umami's own code:
// - required-exposed: Name and Domain carry aria-required. In Umami the rule is only in
//   react-hook-form, so nothing says they must be filled until Save fails.
// - invalid-focus-first: a Save that fails moves focus to the first invalid field. In Umami focus
//   stays on Save.
// - error-text-contrast: the error text is #e7000b on white (4.8:1). In Umami it is #fb2c36 (3.8:1).
// - color-contrast: Save is #155dfc behind #fafafa text (5.0:1). In Umami it is #2b7fff (3.6:1).
// - copy-named: the copy button is named "Copy website ID". In Umami it is "Copy", like the
//   tracking code's copy button below it.
// - copy-announced: a copy is said aloud ("Website ID copied"). In Umami only the icon changes.
//
// Usage:
//
//   import { WebsiteSettings } from "@/components/umami-website-settings";
//   <WebsiteSettings
//     website={{ id: "00000000-…", name: "Tidepool Docs", domain: "docs.tidepool.example" }}
//     onSave={async ({ name, domain }) => { await api.updateWebsite(id, { name, domain }); }}
//   />
//
// Save validates first (Name required; Domain required and a bare host name, as Umami's rule),
// then awaits onSave; a rejection shows its message under the form. Save and copy also dispatch
// a `kesai:run` event.
import "@fontsource-variable/inter";
import { type FormEvent, type ReactNode, useId, useRef, useState } from "react";

export type UmamiTheme = "umami" | "host";

export interface Website {
  id: string;
  name: string;
  domain: string;
}

/**
 * Umami's DOMAIN_REGEX (src/lib/constants.ts): a host name, no scheme or path. Its label's
 * `(-[a-z0-9-_]+)*` tail is left out: it matches nothing more and backtracks exponentially.
 */
export const DOMAIN_REGEX =
  /^(localhost(:[1-9]\d{0,4})?|[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?|((?=[a-z0-9-_]{1,63}\.)(xn--)?[a-z0-9-_]+\.)+(xn--)?[a-z0-9-_]{2,63})$/;

const LABELS = {
  websiteId: "Website ID",
  name: "Name",
  domain: "Domain",
  save: "Save",
  required: "Required",
  invalidDomain: "Invalid domain. Do not include http/https.",
  copy: "Copy website ID",
  copied: "Website ID copied",
  saved: "Saved.",
};

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

/** The --umami-* tokens. "umami": Umami's own colours (light, and dark under `.dark`). */
const umamiTheme = (theme: UmamiTheme) =>
  theme === "host"
    ? cx(
        "[--umami-surface:var(--card)] [--umami-raised:var(--muted)] [--umami-fg:var(--foreground)]",
        "[--umami-edge:var(--border)] [--umami-fg-muted:var(--muted-foreground)]",
        "[--umami-focus-ring:var(--ring)] [--umami-error:var(--destructive)]",
        "[--umami-primary:var(--primary)] [--umami-primary-fg:var(--primary-foreground)]",
        "[--umami-font:inherit]",
      )
    : cx(
        "[--umami-surface:#ffffff] [--umami-raised:#fafafa] [--umami-fg:#171717] [--umami-edge:#d4d4d4]",
        "[--umami-fg-muted:#737373] [--umami-focus-ring:#a1a1a1] [--umami-error:#e7000b]",
        "[--umami-primary:#155dfc] [--umami-primary-fg:#fafafa]",
        "dark:[--umami-surface:#171717] dark:[--umami-raised:#262626] dark:[--umami-fg:#f5f5f5]",
        "dark:[--umami-edge:#404040] dark:[--umami-fg-muted:#a1a1a1] dark:[--umami-focus-ring:#737373]",
        "dark:[--umami-error:#fb2c36]",
        "[--umami-font:'Inter_Variable',Inter,ui-sans-serif,system-ui,sans-serif]",
      );

const run = (value: string) =>
  document.dispatchEvent(new CustomEvent("kesai:run", { detail: { value } }));

const Icon = ({ children }: { children: ReactNode }) => (
  <svg
    aria-hidden="true"
    className="size-4 shrink-0"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth={2}
    viewBox="0 0 24 24"
  >
    {children}
  </svg>
);

/** zen's input group: the bordered box around an input (and its copy addon). */
const group = (invalid: boolean, readOnly: boolean) =>
  cx(
    "relative flex h-9 w-full min-w-0 items-center rounded border shadow-xs transition-[color,box-shadow,border-color]",
    "text-base text-(--umami-fg) md:text-sm",
    readOnly ? "bg-(--umami-raised)" : "bg-(--umami-surface)",
    invalid
      ? "border-(--umami-error) focus-within:ring-[3px] focus-within:ring-(--umami-error)/20"
      : "border-(--umami-edge) focus-within:border-(--umami-focus-ring) focus-within:ring-[3px] focus-within:ring-(--umami-focus-ring)/50",
  );

const INPUT =
  "h-auto w-full min-w-0 flex-1 rounded-none border-0 bg-transparent px-3 py-1 text-inherit shadow-none outline-none placeholder:text-(--umami-fg-muted)";

/** zen's FormField: a label over its control, the rule's message under it. */
function Field({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label
        htmlFor={id}
        className="flex select-none items-center gap-2 text-sm/none font-semibold"
      >
        {label}
      </label>
      {children}
      {error && (
        <span id={`${id}-error`} role="alert" className="text-sm/5 text-(--umami-error)">
          {error}
        </span>
      )}
    </div>
  );
}

type Errors = Partial<Record<"name" | "domain", string>>;

const validate = (v: { name: string; domain: string }): Errors => {
  const e: Errors = {};
  if (!v.name.trim()) e.name = LABELS.required;
  if (!v.domain.trim()) e.domain = LABELS.required;
  else if (!DOMAIN_REGEX.test(v.domain)) e.domain = LABELS.invalidDomain;
  return e;
};

/** Copy without a permission prompt: the async clipboard, else the selection and execCommand. */
async function copyText(text: string, fallback: HTMLInputElement | null): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    if (!fallback) return false;
    const active = document.activeElement as HTMLElement | null;
    fallback.select();
    const ok = document.execCommand("copy");
    fallback.setSelectionRange(0, 0);
    active?.focus();
    return ok;
  }
}

export interface WebsiteSettingsProps {
  website: Website;
  /** Save: called with the edited name and domain once they pass Umami's rules. */
  onSave?: (values: { name: string; domain: string }) => Promise<void> | void;
  /** "umami": Umami's own colours. "host": your shadcn tokens. */
  theme?: UmamiTheme;
  className?: string;
}

export function WebsiteSettings({
  website,
  onSave,
  theme = "umami",
  className,
}: WebsiteSettingsProps) {
  const uid = useId();
  const ids = { id: `${uid}id`, name: `${uid}name`, domain: `${uid}domain` };
  const [values, setValues] = useState({ name: website.name, domain: website.domain });
  const [errors, setErrors] = useState<Errors>({});
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [failure, setFailure] = useState("");
  const [copied, setCopied] = useState(false);
  const idRef = useRef<HTMLInputElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const domainRef = useRef<HTMLInputElement>(null);

  const change = (key: "name" | "domain", value: string) => {
    const next = { ...values, [key]: value };
    setValues(next);
    setStatus("");
    // As react-hook-form after a failed submit: each change re-checks the rules.
    if (submitted) setErrors(validate(next));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setFailure("");
    const found = validate(values);
    setErrors(found);
    if (found.name) return nameRef.current?.focus();
    if (found.domain) return domainRef.current?.focus();
    run("save");
    setBusy(true);
    try {
      await onSave?.(values);
      setStatus(LABELS.saved);
    } catch (err) {
      setFailure(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    run("copy");
    const ok = await copyText(website.id, idRef.current);
    if (!ok) return;
    setCopied(true);
    setStatus(LABELS.copied);
    setTimeout(() => setCopied(false), 2000);
  };

  const field = (key: "name" | "domain", ref: typeof nameRef) => (
    <Field id={ids[key]} label={LABELS[key]} error={errors[key]}>
      <div className={group(!!errors[key], false)}>
        <input
          ref={ref}
          id={ids[key]}
          name={key}
          value={values[key]}
          onChange={(e) => change(key, e.target.value)}
          aria-required="true"
          aria-invalid={errors[key] ? "true" : undefined}
          aria-describedby={errors[key] ? `${ids[key]}-error` : undefined}
          autoComplete="off"
          className={INPUT}
        />
      </div>
    </Field>
  );

  return (
    <div
      data-kesai-part="website-settings"
      className={cx(
        umamiTheme(theme),
        "relative flex flex-col gap-3 rounded-md border border-(--umami-edge) bg-(--umami-surface) px-3 py-6 md:px-6",
        "font-(family-name:--umami-font) text-sm/[1.5] text-(--umami-fg) antialiased",
        className,
      )}
    >
      <form noValidate onSubmit={submit} className="relative flex flex-col gap-3 text-sm">
        <Field id={ids.id} label={LABELS.websiteId}>
          <div className={group(false, true)}>
            <input
              ref={idRef}
              id={ids.id}
              name="id"
              value={website.id}
              readOnly
              className={INPUT}
            />
            <div className="-me-1.5 flex shrink-0 items-center justify-center pe-3">
              <button
                type="button"
                data-kesai-copy=""
                aria-label={LABELS.copy}
                onClick={copy}
                className="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded border border-transparent bg-transparent p-0 text-(--umami-fg-muted) outline-none transition-all hover:text-(--umami-fg) focus-visible:border-(--umami-focus-ring) focus-visible:ring-[3px] focus-visible:ring-(--umami-focus-ring)/50"
              >
                <Icon>
                  {copied ? (
                    <path d="M20 6 9 17l-5-5" />
                  ) : (
                    <>
                      <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
                      <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
                    </>
                  )}
                </Icon>
              </button>
            </div>
          </div>
        </Field>
        {field("name", nameRef)}
        {field("domain", domainRef)}
        {failure && (
          <span role="alert" className="text-sm/5 text-(--umami-error)">
            {failure}
          </span>
        )}
        <div className="flex flex-row items-center justify-end gap-3 pt-3">
          <span role="status" className="text-sm/5 text-(--umami-fg-muted)">
            {status === LABELS.saved ? status : ""}
            <span className="sr-only">{status === LABELS.copied ? status : ""}</span>
          </span>
          <button
            type="submit"
            data-kesai-save=""
            aria-busy={busy}
            className="relative inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded border border-transparent bg-(--umami-primary) px-4 py-2 text-sm font-medium text-(--umami-primary-fg) outline-none transition-all hover:opacity-90 focus-visible:border-(--umami-focus-ring) focus-visible:ring-[3px] focus-visible:ring-(--umami-focus-ring)/50 active:opacity-80"
          >
            {LABELS.save}
          </button>
        </div>
      </form>
    </div>
  );
}
