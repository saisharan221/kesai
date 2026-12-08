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
// Source: UserMenu, useStatusItems and GenericMenu. Made standalone: name and status come in as props.

import "@fontsource-variable/inter";
import { type KeyboardEvent, useEffect, useRef, useState } from "react";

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
  edit: [
    "0 0 32 32",
    "M24.841 4.0706L28.0554 7.47976C28.8023 8.2719 28.7783 9.51592 28.0016 10.2788L11.1961 26.7825C10.8868 27.0862 10.4872 27.2812 10.0576 27.3382L6.56885 27.8007C5.18073 27.9847 4.03809 26.7221 4.35934 25.3592L5.27696 21.4663C5.3607 21.111 5.54005 20.7854 5.79559 20.5248L21.9578 4.04235C22.7527 3.23172 24.0622 3.24455 24.841 4.0706ZM20.1534 8.73912L23.4045 11.9902L26.6002 8.85179L23.3859 5.44263L20.1534 8.73912ZM18.7531 10.1672L7.22361 21.9251L6.306 25.818L9.79471 25.3555L21.9774 13.3916L18.7531 10.1672Z",
  ],
  user: [
    "0 0 32 32",
    "M19 10.5C19 8.84315 17.6569 7.5 16 7.5C14.3431 7.5 13 8.84315 13 10.5C13 12.1569 14.3431 13.5 16 13.5C17.6569 13.5 19 12.1569 19 10.5ZM21 10.5C21 13.2614 18.7614 15.5 16 15.5C13.2386 15.5 11 13.2614 11 10.5C11 7.73858 13.2386 5.5 16 5.5C18.7614 5.5 21 7.73858 21 10.5ZM12.8891 17.2438L15.0061 17.7399C15.6479 17.8904 16.317 17.8798 16.9538 17.7093L18.5046 17.2939C19.3006 17.0807 20.1369 17.0675 20.9392 17.2555L21.141 17.3028C23.4016 17.8326 25 19.849 25 22.1709V24C25 25.6569 23.6569 27 22 27H10C8.34315 27 7 25.6569 7 24V21.9122C7 19.7419 8.45785 17.8421 10.5543 17.2806C11.3177 17.0761 12.1197 17.0635 12.8891 17.2438ZM11.0718 19.2125C9.84977 19.5398 9 20.6471 9 21.9122V24C9 24.5523 9.44772 25 10 25H22C22.5523 25 23 24.5523 23 24V22.1709C23 20.7778 22.0409 19.5679 20.6846 19.25L20.4828 19.2028C20.0015 19.0899 19.4997 19.0978 19.0221 19.2258L17.4712 19.6412C16.5161 19.897 15.5124 19.9128 14.5497 19.6872L12.4327 19.191C11.9842 19.0859 11.5167 19.0933 11.0718 19.2125Z",
  ],
  customize: [
    "0 0 32 32",
    "M13.1667 8C13.1667 6.61929 12.0474 5.5 10.6667 5.5C9.28598 5.5 8.16669 6.61929 8.16669 8C8.16669 9.38071 9.28598 10.5 10.6667 10.5C12.0474 10.5 13.1667 9.38071 13.1667 8ZM14.5407 9C14.0966 10.7252 12.5305 12 10.6667 12C8.80285 12 7.23675 10.7252 6.7927 9H4C3.44772 9 3 8.55228 3 8C3 7.44772 3.44772 7 4 7H6.7927C7.23675 5.27477 8.80285 4 10.6667 4C12.5305 4 14.0966 5.27477 14.5407 7L28 7C28.5523 7 29 7.44771 29 8C29 8.55228 28.5523 9 28 9L14.5407 9ZM3 24C3 23.4477 3.44772 23 4 23H6.7927C7.23675 21.2748 8.80285 20 10.6667 20C12.5661 20 14.1564 21.3239 14.5649 23.0994C14.6964 23.0357 14.844 23 15 23H28C28.5523 23 29 23.4477 29 24C29 24.5523 28.5523 25 28 25H15C14.844 25 14.6964 24.9643 14.5649 24.9006C14.1564 26.6761 12.5661 28 10.6667 28C8.80285 28 7.23675 26.7252 6.7927 25H4C3.44772 25 3 24.5523 3 24ZM10.6667 26.5C12.0474 26.5 13.1667 25.3807 13.1667 24C13.1667 22.6193 12.0474 21.5 10.6667 21.5C9.28598 21.5 8.16669 22.6193 8.16669 24C8.16669 25.3807 9.28598 26.5 10.6667 26.5ZM24.8759 16.9924C24.4345 18.7215 22.8666 20 21 20C19.1334 20 17.5655 18.7215 17.1241 16.9924C17.0834 16.9974 17.042 17 17 17H4C3.44772 17 3 16.5523 3 16C3 15.4477 3.44772 15 4 15H17C17.042 15 17.0834 15.0026 17.1241 15.0076C17.5655 13.2785 19.1334 12 21 12C22.8666 12 24.4345 13.2785 24.8759 15.0076C24.9166 15.0026 24.958 15 25 15H28C28.5523 15 29 15.4477 29 16C29 16.5523 28.5523 17 28 17H25C24.958 17 24.9166 16.9974 24.8759 16.9924ZM23.5 16C23.5 14.6193 22.3807 13.5 21 13.5C19.6193 13.5 18.5 14.6193 18.5 16C18.5 17.3807 19.6193 18.5 21 18.5C22.3807 18.5 23.5 17.3807 23.5 16Z",
  ],
  "person-arms-spread": [
    "0 0 32 32",
    "M15.9999 8C17.1045 8 17.9999 7.10457 17.9999 6C17.9999 4.89543 17.1045 4 15.9999 4C14.8954 4 13.9999 4.89543 13.9999 6C13.9999 7.10457 14.8954 8 15.9999 8ZM19.9999 6C19.9999 8.20914 18.2091 10 15.9999 10C13.7908 10 11.9999 8.20914 11.9999 6C11.9999 3.79086 13.7908 2 15.9999 2C18.2091 2 19.9999 3.79086 19.9999 6Z M6.02683 13.4889C6.04774 13.5341 6.09237 13.5979 6.21299 13.6524C6.7858 13.9109 8.32004 14.3416 9.81852 14.7271C10.5449 14.914 11.2306 15.0823 11.735 15.204C11.9871 15.2648 12.1935 15.3139 12.3368 15.3477L12.5019 15.3866L12.558 15.3997C12.558 15.3997 12.5588 15.3998 12.5512 15.4324L12.558 15.3997C12.8183 15.4601 13.0443 15.6223 13.1843 15.8499C13.3243 16.0774 13.3674 16.3516 13.3041 16.6111L10.6836 27.3435C10.6685 27.4055 10.6475 27.4658 10.6209 27.5238C10.5848 27.6022 10.5821 27.6895 10.6124 27.7692C10.6431 27.8496 10.7078 27.9221 10.8001 27.9641C10.8931 28.0065 11.0013 28.0117 11.0991 27.9777C11.1964 27.9439 11.2691 27.8765 11.3081 27.7979C11.3194 27.7751 11.3315 27.7528 11.3445 27.7309L15.1393 21.3415C15.3195 21.0382 15.6463 20.8522 15.9991 20.8522C16.352 20.8522 16.6787 21.0382 16.8589 21.3415L20.6538 27.7309C20.6667 27.7528 20.6789 27.7751 20.6902 27.7979C20.7291 27.8765 20.8018 27.9439 20.8991 27.9777C20.9969 28.0117 21.1051 28.0065 21.1981 27.9641C21.2905 27.9221 21.3552 27.8496 21.3858 27.7692C21.4161 27.6895 21.4134 27.6022 21.3774 27.5238C21.3507 27.4658 21.3297 27.4055 21.3146 27.3435L18.6942 16.6111C18.6308 16.3516 18.6739 16.0775 18.8139 15.8499C18.9539 15.6224 19.1791 15.4603 19.4393 15.3999L19.4476 15.4355C19.4394 15.3999 19.4393 15.3999 19.4393 15.3999L19.4962 15.3866L19.6613 15.3477C19.8045 15.3139 20.0108 15.2648 20.2628 15.204C20.7671 15.0823 21.4526 14.914 22.1788 14.7271C23.6768 14.3417 25.2115 13.9109 25.7858 13.6521C25.9073 13.5974 25.9521 13.5333 25.9731 13.4881C25.9985 13.433 26.0092 13.3575 25.9905 13.2737C25.9717 13.19 25.9288 13.1219 25.8771 13.0781C25.8333 13.041 25.7596 13 25.6237 13H6.37449C6.23963 13 6.16648 13.0407 6.12285 13.0777C6.07138 13.1215 6.02829 13.1896 6.00946 13.2737C5.99062 13.3578 6.00135 13.4337 6.02683 13.4889ZM5.39019 15.4753C3.02127 14.406 3.87795 11 6.37449 11H25.6237C28.1208 11 28.9812 14.4059 26.6074 15.4755C25.8401 15.8213 24.1093 16.2955 22.6772 16.664C22.0055 16.8369 21.3694 16.9938 20.8756 17.1135L23.238 26.789C23.4563 27.3298 23.4635 27.9332 23.2548 28.4811C23.0334 29.0623 22.5897 29.528 22.0272 29.7842C21.4654 30.0401 20.8249 30.0694 20.2421 29.8667C19.6723 29.6685 19.1962 29.2617 18.9174 28.724L15.9991 23.8105L13.0808 28.724C12.8021 29.2617 12.3259 29.6685 11.7562 29.8667C11.1733 30.0694 10.5329 30.0401 9.971 29.7842C9.40851 29.528 8.96481 29.0623 8.74343 28.4811C8.53475 27.9332 8.5419 27.3298 8.76026 26.789L11.1226 17.1136C10.6286 16.9939 9.99222 16.8369 9.32023 16.664C7.88807 16.2956 6.15681 15.8213 5.39019 15.4753Z",
  ],
  keyboard: [
    "0 0 32 32",
    "M5 7H27C28.1046 7 29 7.89543 29 9V23C29 24.1046 28.1046 25 27 25H5C3.89543 25 3 24.1046 3 23V9C3 7.89543 3.89543 7 5 7ZM5 9V23H27V9H5ZM8 11H10C10.5523 11 11 11.4477 11 12C11 12.5523 10.5523 13 10 13H8C7.44772 13 7 12.5523 7 12C7 11.4477 7.44772 11 8 11ZM8 16C8 15.4477 8.44772 15 9 15H11C11.5523 15 12 15.4477 12 16C12 16.5523 11.5523 17 11 17H9C8.44772 17 8 16.5523 8 16ZM15 15H17C17.5523 15 18 15.4477 18 16C18 16.5523 17.5523 17 17 17H15C14.4477 17 14 16.5523 14 16C14 15.4477 14.4477 15 15 15ZM20 16C20 15.4477 20.4477 15 21 15H23C23.5523 15 24 15.4477 24 16C24 16.5523 23.5523 17 23 17H21C20.4477 17 20 16.5523 20 16ZM15 11H17C17.5523 11 18 11.4477 18 12C18 12.5523 17.5523 13 17 13H15C14.4477 13 14 12.5523 14 12C14 11.4477 14.4477 11 15 11ZM10 20C10 19.4477 10.4477 19 11 19H21C21.5523 19 22 19.4477 22 20C22 20.5523 21.5523 21 21 21H11C10.4477 21 10 20.5523 10 20ZM22 11H24C24.5523 11 25 11.4477 25 12C25 12.5523 24.5523 13 24 13H22C21.4477 13 21 12.5523 21 12C21 11.4477 21.4477 11 22 11Z",
  ],
  "sign-out": [
    "0 0 32 32",
    "M23 4C24.1046 4 25 4.89543 25 6H9V26H25C25 27.0357 24.2128 27.887 23.2041 27.9893L23 28H9L8.7959 27.9893C7.85435 27.8938 7.1062 27.1457 7.01074 26.2041L7 26V6C7 4.89543 7.89543 4 9 4H23ZM21.4883 10.2803C21.886 9.89706 22.5191 9.90798 22.9023 10.3057L27.7197 15.3057C28.093 15.693 28.093 16.307 27.7197 16.6943L22.9023 21.6943C22.5191 22.092 21.886 22.1029 21.4883 21.7197C21.0906 21.3365 21.0787 20.7034 21.4619 20.3057L24.6475 17H13C12.4477 17 12 16.5523 12 16C12 15.4477 12.4477 15 13 15H24.6475L21.4619 11.6943C21.0787 11.2966 21.0906 10.6635 21.4883 10.2803Z",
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

const AVATAR_COLOURS = ["#b68d00", "#7f1b9f", "#158d65", "#10529e", "#6c737a"];

const Avatar = ({ name, size, colour }: { name: string; size: number; colour?: number }) => (
  <span
    aria-hidden="true"
    className="flex shrink-0 items-center justify-center rounded-[4px] font-normal text-white"
    style={{
      width: size,
      height: size,
      fontSize: size * 0.55,
      lineHeight: 1,
      background: AVATAR_COLOURS[(colour ?? name.charCodeAt(0)) % AVATAR_COLOURS.length],
    }}
  >
    {name.charAt(0).toUpperCase()}
  </span>
);

/** A menu button and its Fuselage popover: arrows move, Enter runs, Escape returns focus. */
function useMenu(initialOpen: boolean) {
  const [open, setOpen] = useState(initialOpen);
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const items = () => [...(menu.current?.querySelectorAll<HTMLElement>("[data-kesai-item]") ?? [])];
  const startedOpen = useRef(initialOpen);
  const byPointer = useRef(false);
  useEffect(() => {
    // Focus moves on a user's open; a menu that starts open leaves the page's focus alone.
    if (!open) startedOpen.current = false;
    else if (!startedOpen.current)
      (byPointer.current ? menu.current : items()[0])?.focus({ preventScroll: true });
  }, [open]);
  const close = () => {
    setOpen(false);
    requestAnimationFrame(() => trigger.current?.focus());
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const list = items();
    const at = list.indexOf(document.activeElement as HTMLElement);
    const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: list.length - 1 }[event.key];
    if (to !== undefined) {
      event.preventDefault();
      list[(to + list.length) % list.length]?.focus();
    } else if (event.key === "Escape" || event.key === "Tab") {
      event.preventDefault();
      close();
    }
  };
  const highlight = {
    onFocus: (e: { target: HTMLElement }) => e.target.setAttribute("data-highlighted", ""),
    onBlur: (e: { target: HTMLElement }) => e.target.removeAttribute("data-highlighted"),
  };
  return { byPointer, open, setOpen, close, trigger, menu, onKeyDown, highlight };
}

const popover = cx(
  "absolute z-50 rounded-[4px] border border-(--rc-edge) bg-(--rc-surface) py-[11px] max-sm:fixed max-sm:inset-x-0 max-sm:bottom-0 max-sm:top-auto max-sm:max-h-[90vh] max-sm:w-auto max-sm:overflow-auto max-sm:rounded-b-none max-sm:border-x-0 max-sm:py-0",
  rcShadow,
);
const row =
  "flex h-7 w-full cursor-pointer items-center gap-1 border-0 bg-transparent px-3 text-left text-[14px] leading-5 whitespace-nowrap outline-none hover:bg-(--rc-hover) focus-visible:bg-(--rc-hover) focus-visible:shadow-[inset_0_0_0_2px_var(--rc-focus-edge)] max-sm:h-9 max-sm:px-4";
const rule = <hr className="mx-0 my-1 h-px border-0 bg-(--rc-edge)" />;
const STATUSES = [
  ["online", "#158d65"],
  ["away", "#ac892f"],
  ["busy", "#d40c26"],
  ["offline", "#6c737a"],
] as const;
export type Presence = (typeof STATUSES)[number][0];
const LINKS = [
  ["user", "Profile"],
  ["customize", "Preferences"],
  ["person-arms-spread", "Accessibility & appearance"],
] as const;

const Dot = ({ colour, hollow }: { colour: string; hollow?: boolean }) => (
  <span aria-hidden="true" className="flex size-5 items-center justify-center">
    <span
      className="size-3 rounded-full border-[2.5px]"
      style={{ borderColor: colour, background: hollow ? "transparent" : colour }}
    />
  </span>
);
const Radio = ({ on }: { on: boolean }) => (
  <span
    aria-hidden="true"
    className={cx(
      "ml-auto size-5 shrink-0 rounded-full border",
      on
        ? "border-(--rc-primary) bg-(--rc-primary) shadow-[inset_0_0_0_6px_var(--rc-primary)] after:m-auto after:mt-[6px] after:block after:size-1.5 after:rounded-full after:bg-white"
        : "border-(--rc-hint) bg-(--rc-surface)",
    )}
  />
);

export function StatusMenu({
  name = "You",
  initial,
  statusText,
  status,
  onStatusChange,
  onSelect,
  defaultOpen = false,
  theme = "rocketchat",
}: {
  name?: string /** Letter on the avatar, when it differs from the name's. */;
  initial?: string;
  statusText?: string;
  status?: Presence | "custom";
  onStatusChange?: (status: Presence | "custom") => void;
  onSelect?: (id: string) => void;
  defaultOpen?: boolean;
  theme?: RocketTheme;
}) {
  const m = useMenu(defaultOpen);
  const [own, setOwn] = useState<Presence | "custom">(statusText ? "custom" : "online");
  const current = status ?? own;
  const choose = (next: Presence | "custom") => {
    setOwn(next);
    onStatusChange?.(next);
  };
  const item = (id: string, label: string, icon: string) => (
    <button
      key={id}
      type="button"
      role="menuitem"
      tabIndex={-1}
      data-kesai-item=""
      onClick={() => {
        onSelect?.(id);
        m.close();
      }}
      className={row}
    >
      <Icon name={icon} />
      {label}
    </button>
  );
  const radio = (id: Presence | "custom", label: string, colour: string) => (
    <button
      key={id}
      type="button"
      role="menuitemradio"
      aria-checked={current === id}
      tabIndex={id === "custom" ? 0 : -1}
      data-kesai-item=""
      data-kesai-target={id === "away" ? "hover" : undefined}
      onClick={() => choose(id)}
      className={row}
    >
      <Dot colour={colour} hollow={id === "offline"} />
      <span className="min-w-0 truncate">{label}</span>
      <Radio on={current === id} />
    </button>
  );
  const heading = (text: string) => (
    <div
      role="presentation"
      className="px-3 pt-1.5 pb-1.5 text-[12px] leading-4 font-bold text-(--rc-hint) max-sm:px-4"
    >
      {text}
    </div>
  );
  return (
    <div className={cx(rcTheme(theme), rcFont, "relative inline-block text-(--rc-fg)")}>
      <button
        ref={m.trigger}
        type="button"
        data-kesai-trigger=""
        aria-haspopup="menu"
        aria-expanded={m.open}
        aria-label="User menu"
        onClick={(e) => {
          m.byPointer.current = e.detail > 0;
          m.setOpen(!m.open);
        }}
        className={cx("rounded-[4px] border-0 bg-transparent p-0", rcRing)}
      >
        <Avatar name={name} size={28} colour={4} />
      </button>
      {m.open && (
        <div className={cx(popover, "top-8 right-0")}>
          <div
            ref={m.menu}
            tabIndex={-1}
            role="menu"
            aria-label="User menu"
            data-kesai-part="status-menu"
            onKeyDown={m.onKeyDown}
            {...m.highlight}
            className="w-[248px] outline-none max-sm:w-full"
          >
            <div
              role="presentation"
              className="flex h-11 items-start gap-2 px-3 pt-1 max-sm:h-11 max-sm:px-4"
            >
              <Avatar name={initial ?? name} size={36} colour={4} />
              <span className="mt-2 truncate text-[14px] font-bold text-(--rc-hint)">{name}</span>
            </div>
            {rule}
            {/* biome-ignore lint/a11y/useSemanticElements: matches the product's element; the behaviour checks cover it */}
            <div role="group" aria-label="Status" className="">
              {heading("Status")}
              {statusText && radio("custom", statusText, "#158d65")}
              <button
                type="button"
                role="menuitem"
                tabIndex={-1}
                data-kesai-item=""
                onClick={() => {
                  onSelect?.("custom-status");
                  m.close();
                }}
                className={row}
              >
                <Icon name="edit" />
                Custom...
              </button>
              {STATUSES.map(([id, colour]) => radio(id, id, colour))}
            </div>
            {rule}
            {/* biome-ignore lint/a11y/useSemanticElements: matches the product's element; the behaviour checks cover it */}
            <div role="group" aria-label="Account" className="">
              {heading("Account")}
              {LINKS.map(([icon, label]) => item(icon, label, icon))}
              {rule}
              {item("shortcuts", "Keyboard shortcuts", "keyboard")}
              {rule}
              {item("logout", "Logout", "sign-out")}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
