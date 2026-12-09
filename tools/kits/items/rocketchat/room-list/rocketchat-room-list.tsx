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
// Source: Sidebar and RoomList. Made standalone: rooms come in as props, no virtual list.
// Fixed: focus-visible. Rocket.Chat's group header takes keyboard focus with no ring.

import "@fontsource-variable/inter";
import { type ReactNode, useState } from "react";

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

/** Glyphs from Rocket.Chat's own icon set (packages/icons). */
const ICONS: Record<string, [string, string]> = {
  "chevron-down": [
    "0 0 32 32",
    "M8.79289 12.2929C9.18342 11.9024 9.81658 11.9024 10.2071 12.2929L16 18.0858L21.7929 12.2929C22.1834 11.9024 22.8166 11.9024 23.2071 12.2929C23.5976 12.6834 23.5976 13.3166 23.2071 13.7071L16.7071 20.2071C16.3166 20.5976 15.6834 20.5976 15.2929 20.2071L8.79289 13.7071C8.40237 13.3166 8.40237 12.6834 8.79289 12.2929Z",
  ],
  hash: [
    "0 0 32 32",
    "M21 4C21.5523 4 22 4.44772 22 5V10H27C27.5523 10 28 10.4477 28 11C28 11.5523 27.5523 12 27 12H22V20H27C27.5523 20 28 20.4477 28 21C28 21.5523 27.5523 22 27 22H22V27C22 27.5523 21.5523 28 21 28C20.4477 28 20 27.5523 20 27V22H12V27C12 27.5523 11.5523 28 11 28C10.4477 28 10 27.5523 10 27V22H5C4.44772 22 4 21.5523 4 21C4 20.4477 4.44772 20 5 20H10V12H5C4.44772 12 4 11.5523 4 11C4 10.4477 4.44772 10 5 10H10V5C10 4.44772 10.4477 4 11 4C11.5523 4 12 4.44772 12 5V10H20V5C20 4.44772 20.4477 4 21 4ZM12 20H20V12H12V20Z",
  ],
  "hashtag-lock": [
    "0 0 32 32",
    "M11 4C11.5523 4 12 4.44772 12 5V10H16V12H12V20H20V16H22V20H27C27.5523 20 28 20.4477 28 21C28 21.5523 27.5523 22 27 22H22V27C22 27.5523 21.5523 28 21 28C20.4477 28 20 27.5523 20 27V22H12V27C12 27.5523 11.5523 28 11 28C10.4477 28 10 27.5523 10 27V22H5C4.44772 22 4 21.5523 4 21C4 20.4477 4.44772 20 5 20H10V12H5C4.44772 12 4 11.5523 4 11C4 10.4477 4.44772 10 5 10H10V5C10 4.44772 10.4477 4 11 4Z M23 2C24.6569 2 26 3.34315 26 5V7C27.1046 7 28 7.89543 28 9V12C28 13.1046 27.1046 14 26 14H20C18.8954 14 18 13.1046 18 12V9C18 7.89543 18.8954 7 20 7V5C20 3.34315 21.3431 2 23 2ZM23 4C22.4477 4 22 4.44772 22 5V7H24V5C24 4.44772 23.5523 4 23 4Z",
  ],
  kebab: [
    "0 0 32 32",
    "M18 8C18 9.10457 17.1046 10 16 10C14.8954 10 14 9.10457 14 8C14 6.89543 14.8954 6 16 6C17.1046 6 18 6.89543 18 8Z M18 16C18 17.1046 17.1046 18 16 18C14.8954 18 14 17.1046 14 16C14 14.8954 14.8954 14 16 14C17.1046 14 18 14.8954 18 16Z M18 24C18 25.1046 17.1046 26 16 26C14.8954 26 14 25.1046 14 24C14 22.8954 14.8954 22 16 22C17.1046 22 18 22.8954 18 24Z",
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

export interface Room {
  id: string;
  name: string;
  type: "channel" | "private" | "direct";
  unread?: number;
  /** Index into the avatar colours. */
  colour?: number;
}
export interface RoomGroup {
  title: string;
  rooms: Room[];
}

export function RoomList({
  groups,
  activeId,
  onOpen,
  onRoomMenu,
  footer,
  theme = "rocketchat",
}: {
  groups: RoomGroup[];
  activeId?: string;
  onOpen?: (id: string) => void;
  onRoomMenu?: (id: string) => void;
  footer?: ReactNode;
  theme?: RocketTheme;
}) {
  const [closed, setClosed] = useState<Record<string, boolean>>({});
  return (
    <nav
      aria-label="Sidebar"
      data-kesai-part="room-list"
      className={cx(
        rcTheme(theme),
        rcFont,
        "flex h-full w-[280px] flex-col overflow-hidden text-[14px] [font-feature-settings:'calt'_0]",
        theme === "host" ? "bg-sidebar text-sidebar-foreground" : "bg-[#2f343d] text-[#c1c7d0]",
      )}
    >
      <div className="min-h-0 flex-1 overflow-y-auto">
        {groups.map((group, g) => (
          <section key={group.title}>
            <h4 className="m-0 h-[30px] px-3 pt-1 font-normal">
              <button
                type="button"
                aria-expanded={!closed[group.title]}
                onClick={() => setClosed({ ...closed, [group.title]: !closed[group.title] })}
                className={cx(
                  "flex h-[22px] w-full items-center gap-1 rounded-[4px] border-0 bg-transparent px-px text-[12px] leading-4 text-[#9ea2a8]",
                  rcRing,
                )}
              >
                {group.title}
                <Icon name="chevron-down" className={cx(closed[group.title] && "-rotate-90")} />
              </button>
            </h4>
            {!closed[group.title] && (
              <ul className="m-0 list-none p-0">
                {group.rooms.map((room, i) => (
                  <li
                    key={room.id}
                    data-kesai-target={g === 0 && i === 2 ? "hover" : undefined}
                    className={cx(
                      "group relative flex h-9 max-sm:h-11 items-center rounded-[2px] px-3 hover:bg-[#1f2329]",
                      room.id === activeId && "bg-[#4c5362]!",
                      !!room.unread && "font-medium text-[#f2f3f5]",
                    )}
                  >
                    <a
                      href={`#${room.id}`}
                      data-kesai-item=""
                      aria-current={room.id === activeId ? "page" : undefined}
                      onClick={(e) => {
                        if (onOpen) {
                          e.preventDefault();
                          onOpen(room.id);
                        }
                      }}
                      className={cx(
                        "flex min-w-0 flex-1 items-center gap-1 rounded-[4px] text-inherit no-underline",
                        rcRing,
                      )}
                    >
                      <span className="mr-0 flex">
                        <Avatar name={room.name} size={28} colour={room.colour} />
                      </span>
                      <span className="flex size-5 items-center justify-center">
                        {room.type === "direct" ? (
                          <span className="size-3 rounded-full border-[2.5px] border-[#9ea2a8]" />
                        ) : (
                          <Icon name={room.type === "private" ? "hashtag-lock" : "hash"} />
                        )}
                      </span>
                      <span className="truncate">{room.name}</span>
                    </a>
                    <span
                      aria-hidden="true"
                      className="rounded-[4px] bg-[#2f343d] text-white whitespace-nowrap pointer-events-none absolute left-1/2 z-10 hidden -translate-x-1/2 items-center px-3 after:absolute after:top-full after:left-1/2 after:-ml-1.5 after:border-6 after:border-solid after:border-transparent after:border-t-[#2f343d] after:content-[''] dark:bg-[#e4e7ea] dark:text-[#2f343d] dark:after:border-t-[#e4e7ea] bottom-[46px] h-8 text-[14px] max-sm:!hidden group-hover:flex"
                    >
                      {room.name}
                    </span>
                    {room.unread ? (
                      <span className="max-sm:mr-6 flex size-4 items-center justify-center rounded-full bg-[#6c737a] text-[10px] font-bold text-white">
                        <span className="sr-only">unread: </span>
                        {room.unread}
                      </span>
                    ) : null}
                    {onRoomMenu && (
                      <button
                        type="button"
                        aria-label={`Options for ${room.name}`}
                        onClick={() => onRoomMenu(room.id)}
                        className={cx(
                          "absolute right-1 size-5 rounded-[4px] border-0 bg-transparent p-0 text-[#e4e7ea] opacity-0 group-hover:opacity-100 max-sm:right-4 max-sm:opacity-100 focus-visible:opacity-100",
                          rcRing,
                        )}
                      >
                        <Icon name="kebab" size={12} />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
      {footer}
    </nav>
  );
}
