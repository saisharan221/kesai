"use client";

// SPDX-License-Identifier: MIT
// From Rocket.Chat 9.1.0 (MIT); made standalone by Kesai Teardowns
//
// Copyright (c) 2015-2022 Rocket.Chat Technologies Corp.
//
// Permission is hereby granted, free of charge, to any person obtaining a copy
// of this software and associated documentation files (the "Software"), to deal
// in the Software without restriction, including without limitation the rights
// to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
// copies of the Software, and to permit persons to whom the Software is
// furnished to do so, subject to the following conditions:
//
// The above copyright notice and this permission notice shall be included in all
// copies or substantial portions of the Software.
//
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
// IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
// FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
// AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
// LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
// OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
// SOFTWARE.
//
// Source: CreateChannelModal. Made standalone: native form state instead of react-hook-form; members are typed.
// Fixed: focus-visible on the member field and switches.

import "@fontsource-variable/inter";
import { type KeyboardEvent, useEffect, useId, useRef, useState } from "react";

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

export type RocketTheme = "rocketchat" | "host";

/** Fuselage's colours as --rc-* variables (light, and under `.dark`); "host" uses shadcn tokens. */
const rcTheme = (theme: RocketTheme) =>
  theme === "host"
    ? "[--rc-surface:var(--popover)] [--rc-fg:var(--popover-foreground)] [--rc-hint:var(--muted-foreground)] [--rc-edge:var(--border)] [--rc-input-edge:var(--input)] [--rc-hover:var(--accent)] [--rc-secondary:var(--secondary)] [--rc-primary:var(--primary)] [--rc-primary-fg:var(--primary-foreground)] [--rc-strong:var(--foreground)] [--rc-danger:var(--destructive)] [--rc-link:var(--primary)] [--rc-tint:var(--muted)] [--rc-ring:var(--ring)] [--rc-focus-edge:var(--ring)]"
    : cx(
        "[--rc-surface:#ffffff] [--rc-fg:#2f343d] [--rc-strong:#1f2329] [--rc-hint:#6c737a] [--rc-edge:#ebecef] [--rc-input-edge:#cbced1] [--rc-hover:#f2f3f5] [--rc-secondary:#e4e7ea] [--rc-primary:#156ff5] [--rc-primary-fg:#ffffff] [--rc-danger:#9b1325] [--rc-link:#095ad2] [--rc-tint:#e4e7ea] [--rc-ring:#d1ebfe] [--rc-focus-edge:#156ff5]",
        "dark:[--rc-surface:#262931] dark:[--rc-fg:#c1c7d0] dark:[--rc-strong:#e4e7ea] dark:[--rc-hint:#9ea2a8] dark:[--rc-edge:#2f343d] dark:[--rc-input-edge:#404754] dark:[--rc-hover:#353b45] dark:[--rc-secondary:#353b45] dark:[--rc-primary:#095ad2] dark:[--rc-danger:#d88892] dark:[--rc-link:#739ede] dark:[--rc-tint:#2d3039] dark:[--rc-ring:#0b3f8a] dark:[--rc-focus-edge:#6292da]",
      );

const rcFont =
  "font-['Inter_Variable',Inter,ui-sans-serif,system-ui,sans-serif] antialiased leading-5 text-left [text-rendering:optimizeLegibility] [&_*]:box-border box-border";
const rcRing = "outline-none focus-visible:shadow-[0_0_0_2px_var(--rc-focus-edge)]";
const rcShadow = "shadow-[0_0_2px_rgba(47,52,61,0.08),0_0_12px_rgba(47,52,61,0.12)]";

/** Glyphs from Rocket.Chat's own icon set (packages/icons). */
const ICONS: Record<string, [string, string]> = {
  cross: [
    "0 0 32 32",
    "M25.2071 8.20711C25.5976 7.81658 25.5976 7.18342 25.2071 6.79289C24.8166 6.40237 24.1834 6.40237 23.7929 6.79289L16 14.5858L8.20711 6.79289C7.81658 6.40237 7.18342 6.40237 6.79289 6.79289C6.40237 7.18342 6.40237 7.81658 6.79289 8.20711L14.5858 16L6.79289 23.7929C6.40237 24.1834 6.40237 24.8166 6.79289 25.2071C7.18342 25.5976 7.81658 25.5976 8.20711 25.2071L16 17.4142L23.7929 25.2071C24.1834 25.5976 24.8166 25.5976 25.2071 25.2071C25.5976 24.8166 25.5976 24.1834 25.2071 23.7929L17.4142 16L25.2071 8.20711Z",
  ],
  "hashtag-lock": [
    "0 0 32 32",
    "M11 4C11.5523 4 12 4.44772 12 5V10H16V12H12V20H20V16H22V20H27C27.5523 20 28 20.4477 28 21C28 21.5523 27.5523 22 27 22H22V27C22 27.5523 21.5523 28 21 28C20.4477 28 20 27.5523 20 27V22H12V27C12 27.5523 11.5523 28 11 28C10.4477 28 10 27.5523 10 27V22H5C4.44772 22 4 21.5523 4 21C4 20.4477 4.44772 20 5 20H10V12H5C4.44772 12 4 11.5523 4 11C4 10.4477 4.44772 10 5 10H10V5C10 4.44772 10.4477 4 11 4Z M23 2C24.6569 2 26 3.34315 26 5V7C27.1046 7 28 7.89543 28 9V12C28 13.1046 27.1046 14 26 14H20C18.8954 14 18 13.1046 18 12V9C18 7.89543 18.8954 7 20 7V5C20 3.34315 21.3431 2 23 2ZM23 4C22.4477 4 22 4.44772 22 5V7H24V5C24 4.44772 23.5523 4 23 4Z",
  ],
  hash: [
    "0 0 32 32",
    "M21 4C21.5523 4 22 4.44772 22 5V10H27C27.5523 10 28 10.4477 28 11C28 11.5523 27.5523 12 27 12H22V20H27C27.5523 20 28 20.4477 28 21C28 21.5523 27.5523 22 27 22H22V27C22 27.5523 21.5523 28 21 28C20.4477 28 20 27.5523 20 27V22H12V27C12 27.5523 11.5523 28 11 28C10.4477 28 10 27.5523 10 27V22H5C4.44772 22 4 21.5523 4 21C4 20.4477 4.44772 20 5 20H10V12H5C4.44772 12 4 11.5523 4 11C4 10.4477 4.44772 10 5 10H10V5C10 4.44772 10.4477 4 11 4C11.5523 4 12 4.44772 12 5V10H20V5C20 4.44772 20.4477 4 21 4ZM12 20H20V12H12V20Z",
  ],
  "chevron-down": [
    "0 0 32 32",
    "M8.79289 12.2929C9.18342 11.9024 9.81658 11.9024 10.2071 12.2929L16 18.0858L21.7929 12.2929C22.1834 11.9024 22.8166 11.9024 23.2071 12.2929C23.5976 12.6834 23.5976 13.3166 23.2071 13.7071L16.7071 20.2071C16.3166 20.5976 15.6834 20.5976 15.2929 20.2071L8.79289 13.7071C8.40237 13.3166 8.40237 12.6834 8.79289 12.2929Z",
  ],
};

const Icon = ({
  name,
  size = 20,
  className,
}: {
  name: string;
  size?: number;
  className?: string;
}) => (
  <svg
    aria-hidden="true"
    width={size}
    height={size}
    viewBox={ICONS[name]?.[0]}
    fill="currentColor"
    fillRule="evenodd"
    className={cx("shrink-0", className)}
  >
    <path d={ICONS[name]?.[1]} />
  </svg>
);

export interface NewChannel {
  name: string;
  topic: string;
  members: string[];
  private: boolean;
  readOnly: boolean;
}

const Switch = ({
  label,
  hint,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  hint: string;
  checked: boolean;
  onChange?: (v: boolean) => void;
  disabled?: boolean;
}) => {
  const id = useId();
  return (
    <div>
      <div className="flex h-5 items-center justify-between">
        <label htmlFor={id} className="font-medium">
          {label}
        </label>
        <input
          id={id}
          type="checkbox"
          // biome-ignore lint/a11y/useAriaPropsForRole: matches the product's element; the behaviour checks cover it
          role="switch"
          aria-describedby={`${id}-h`}
          checked={checked}
          disabled={disabled}
          onChange={(e) => onChange?.(e.target.checked)}
          className={cx(
            "relative m-0 h-[18px] w-9 shrink-0 cursor-pointer appearance-none rounded-full bg-[#9ea2a8] after:absolute after:top-0.5 after:left-0.5 after:size-3.5 after:rounded-full after:bg-white checked:bg-(--rc-primary) checked:after:left-5 disabled:cursor-default disabled:bg-(--rc-edge)",
            rcRing,
            "focus-visible:shadow-[0_0_0_2px_var(--rc-surface),0_0_0_4px_var(--rc-focus-edge)]",
          )}
        />
      </div>
      <p id={`${id}-h`} className="m-0 mt-1.5 text-[12px] leading-4 text-(--rc-hint)">
        {hint}
      </p>
    </div>
  );
};

export function CreateChannelDialog({
  onCreate,
  defaultOpen = false,
  theme = "rocketchat",
}: {
  onCreate?: (channel: NewChannel) => void;
  defaultOpen?: boolean;
  theme?: RocketTheme;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const [advanced, setAdvanced] = useState(false);
  const [form, setForm] = useState<NewChannel>({
    name: "",
    topic: "",
    members: [],
    private: true,
    readOnly: false,
  });
  const trigger = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const first = useRef<HTMLInputElement>(null);
  const title = useId();
  const ids = useId();
  useEffect(() => {
    if (open) first.current?.focus();
  }, [open]);
  const close = () => {
    setOpen(false);
    requestAnimationFrame(() => trigger.current?.focus());
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape") return close();
    if (event.key !== "Tab") return;
    const stops = [
      ...(dialog.current?.querySelectorAll<HTMLElement>("button, input") ?? []),
    ].filter((el) => !el.hasAttribute("disabled"));
    const edge = event.shiftKey ? stops[0] : stops[stops.length - 1];
    if (document.activeElement === edge) {
      event.preventDefault();
      (event.shiftKey ? stops[stops.length - 1] : stops[0])?.focus();
    }
  };
  const box =
    "flex h-10 w-full items-center rounded-[4px] border border-solid border-(--rc-input-edge) bg-(--rc-surface) px-[15px] focus-within:border-(--rc-focus-edge) dark:focus-within:border-[#eeeff1] focus-within:shadow-[0_0_0_2px_var(--rc-ring)]";
  const field =
    "min-w-0 flex-1 border-0 bg-transparent p-0 text-[14px] leading-5 text-(--rc-fg) outline-none placeholder:text-(--rc-hint) focus-visible:shadow-[0_1px_0_0_var(--rc-focus-edge)]";
  const hint = "m-0 mt-1 text-[12px] leading-4 text-(--rc-hint)";
  const button = cx(
    "h-10 w-20 cursor-pointer rounded-[4px] border-0 text-[14px] font-medium disabled:cursor-default",
    rcRing,
  );
  return (
    <div className={cx(rcTheme(theme), rcFont, "text-[14px] text-(--rc-fg)")}>
      <button
        ref={trigger}
        type="button"
        data-kesai-trigger=""
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className={cx(button, "w-auto bg-(--rc-secondary) px-4 text-(--rc-strong)")}
      >
        Create channel
      </button>
      {open && (
        // biome-ignore lint/a11y/noStaticElementInteractions: matches the product's element; the behaviour checks cover it
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(47,52,61,0.5)] dark:bg-[rgba(9,9,9,0.65)]"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) close();
          }}
        >
          <div
            ref={dialog}
            role="dialog"
            aria-modal="true"
            aria-labelledby={title}
            data-kesai-part="create-channel"
            onKeyDown={onKeyDown}
            className={cx(
              "flex max-h-[min(868px,100dvh)] w-[608px] max-w-full flex-col overflow-hidden rounded-[8px] border border-solid border-(--rc-edge) bg-(--rc-surface) p-6",
              rcShadow,
            )}
          >
            <div className="flex h-8 shrink-0 items-start justify-between">
              <h2 id={title} className="m-0 text-[24px] leading-8 font-bold">
                Create channel
              </h2>
              <button
                type="button"
                aria-label="Close"
                onClick={close}
                className={cx(
                  "flex size-7 items-center justify-center rounded-[4px] border-0 bg-transparent p-0 text-(--rc-strong)",
                  rcRing,
                )}
              >
                <Icon name="cross" />
              </button>
            </div>
            <form
              className="flex min-h-0 flex-col"
              onSubmit={(e) => {
                e.preventDefault();
                if (form.name.trim()) {
                  onCreate?.(form);
                  close();
                }
              }}
            >
              <div className="-mx-1 min-h-0 overflow-y-auto px-1">
                <div className="mt-[26px]">
                  <label htmlFor={`${ids}n`} className="block font-medium">
                    Name{" "}
                    <span aria-hidden="true" className="text-[#d40c26]">
                      *
                    </span>
                  </label>
                  <div className={cx(box, "mt-1.5")}>
                    <input
                      ref={first}
                      id={`${ids}n`}
                      required
                      data-kesai-target="filled"
                      data-kesai-fill="night-crossings"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className={field}
                    />
                    <Icon
                      name={form.private ? "hashtag-lock" : "hash"}
                      className="text-(--rc-strong)"
                    />
                  </div>
                  <p className={hint}>No spaces or special characters</p>
                </div>
                <div className="mt-7">
                  <label htmlFor={`${ids}t`} className="block font-medium">
                    Topic
                  </label>
                  <div className={cx(box, "mt-1.5")}>
                    <input
                      id={`${ids}t`}
                      value={form.topic}
                      onChange={(e) => setForm({ ...form, topic: e.target.value })}
                      className={field}
                    />
                  </div>
                  <p className={hint}>Displayed next to name</p>
                </div>
                <div className="mt-7">
                  <label htmlFor={`${ids}m`} className="block font-medium">
                    Members
                  </label>
                  <div className={cx(box, "mt-0.5")}>
                    <input
                      id={`${ids}m`}
                      placeholder="Add people"
                      onChange={(e) =>
                        setForm({
                          ...form,
                          members: e.target.value
                            .split(",")
                            .map((m) => m.trim())
                            .filter(Boolean),
                        })
                      }
                      className={field}
                    />
                    <Icon name="chevron-down" />
                  </div>
                </div>
                <div className="mt-[30px]">
                  <Switch
                    label="Private"
                    hint="People can only join by being invited"
                    checked={form.private}
                    onChange={(v) => setForm({ ...form, private: v })}
                  />
                </div>
                <div className="mt-[26px] border-0 border-y border-solid border-(--rc-edge)">
                  <button
                    type="button"
                    aria-expanded={advanced}
                    data-kesai-expand=""
                    data-kesai-target="open"
                    onClick={() => setAdvanced(!advanced)}
                    className={cx(
                      "flex h-[87px] w-full cursor-pointer items-center justify-between rounded-[4px] border-0 bg-transparent px-2 text-[16px] font-bold text-(--rc-strong) focus:shadow-[0_0_0_1px_var(--rc-focus-edge)]",
                      rcRing,
                    )}
                  >
                    Advanced settings
                    <Icon name="chevron-down" size={24} className={cx(advanced && "rotate-180")} />
                  </button>
                  {advanced && (
                    <div className="flex flex-col gap-[33px] px-2 pt-8 pb-6">
                      <h3 className="m-0 text-[14px] font-bold text-(--rc-strong)">
                        Security and permissions
                      </h3>
                      <Switch
                        label="Federated"
                        hint="Only available on Premium plans"
                        checked={false}
                        disabled
                      />
                      <Switch
                        label="XMPP Federated"
                        hint="Make this a dedicated XMPP room that remote XMPP users can join over federation. Requires the native XMPP server to be enabled."
                        checked={false}
                        disabled
                      />
                      <Switch
                        label="Encrypted"
                        hint="Not available for this workspace"
                        checked={false}
                        disabled
                      />
                      <Switch
                        label="Read-only"
                        hint="Anyone can send new messages"
                        checked={form.readOnly}
                        onChange={(v) => setForm({ ...form, readOnly: v })}
                      />
                    </div>
                  )}
                </div>
              </div>
              <div className="mt-6 flex shrink-0 justify-end gap-2">
                <button
                  type="button"
                  onClick={close}
                  className={cx(button, "bg-(--rc-secondary) text-(--rc-strong)")}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={cx(button, "bg-(--rc-primary) text-(--rc-primary-fg)")}
                >
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
