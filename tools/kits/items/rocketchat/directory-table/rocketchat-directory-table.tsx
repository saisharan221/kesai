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
// Source: ChannelsTable and GenericTable. Made standalone: rows come in as a prop and sort in the browser.
// Fixed: focus-visible on rows.

import "@fontsource-variable/inter";
import { useState } from "react";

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
  hash: [
    "0 0 32 32",
    "M21 4C21.5523 4 22 4.44772 22 5V10H27C27.5523 10 28 10.4477 28 11C28 11.5523 27.5523 12 27 12H22V20H27C27.5523 20 28 20.4477 28 21C28 21.5523 27.5523 22 27 22H22V27C22 27.5523 21.5523 28 21 28C20.4477 28 20 27.5523 20 27V22H12V27C12 27.5523 11.5523 28 11 28C10.4477 28 10 27.5523 10 27V22H5C4.44772 22 4 21.5523 4 21C4 20.4477 4.44772 20 5 20H10V12H5C4.44772 12 4 11.5523 4 11C4 10.4477 4.44772 10 5 10H10V5C10 4.44772 10.4477 4 11 4C11.5523 4 12 4.44772 12 5V10H20V5C20 4.44772 20.4477 4 21 4ZM12 20H20V12H12V20Z",
  ],
  "hashtag-lock": [
    "0 0 32 32",
    "M11 4C11.5523 4 12 4.44772 12 5V10H16V12H12V20H20V16H22V20H27C27.5523 20 28 20.4477 28 21C28 21.5523 27.5523 22 27 22H22V27C22 27.5523 21.5523 28 21 28C20.4477 28 20 27.5523 20 27V22H12V27C12 27.5523 11.5523 28 11 28C10.4477 28 10 27.5523 10 27V22H5C4.44772 22 4 21.5523 4 21C4 20.4477 4.44772 20 5 20H10V12H5C4.44772 12 4 11.5523 4 11C4 10.4477 4.44772 10 5 10H10V5C10 4.44772 10.4477 4 11 4Z M23 2C24.6569 2 26 3.34315 26 5V7C27.1046 7 28 7.89543 28 9V12C28 13.1046 27.1046 14 26 14H20C18.8954 14 18 13.1046 18 12V9C18 7.89543 18.8954 7 20 7V5C20 3.34315 21.3431 2 23 2ZM23 4C22.4477 4 22 4.44772 22 5V7H24V5C24 4.44772 23.5523 4 23 4Z",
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

export interface DirectoryRoom {
  id: string;
  name: string;
  topic?: string;
  type?: "channel" | "private";
  users: number;
  createdAt: string;
  lastMessage?: string;
  isDefault?: boolean;
  /** Index into the avatar colours. */
  colour?: number;
}
type Key = "name" | "users" | "createdAt" | "lastMessage";
const COLUMNS: [Key | "team", string, string][] = [
  ["name", "Name", ""],
  ["users", "Users", "w-[100px]"],
  ["createdAt", "Created at", "w-[150px]"],
  ["lastMessage", "Last message", "w-[150px]"],
  ["team", "Belongs to", "w-[150px]"],
];

export function DirectoryTable({
  rooms,
  onOpen,
  theme = "rocketchat",
}: {
  rooms: DirectoryRoom[];
  onOpen?: (id: string) => void;
  theme?: RocketTheme;
}) {
  const [sort, setSort] = useState<{ key: Key; dir: 1 | -1 }>({ key: "name", dir: 1 });
  const sorted = [...rooms].sort(
    (a, b) =>
      sort.dir *
      String(a[sort.key] ?? "").localeCompare(String(b[sort.key] ?? ""), undefined, {
        numeric: true,
      }),
  );
  const dash = (
    <span className="block h-0.5 w-3.5 bg-[#808080]">
      <span className="sr-only">None</span>
    </span>
  );
  return (
    // biome-ignore lint/a11y/useSemanticElements: matches the product's element; the behaviour checks cover it
    <div
      data-kesai-part="directory-table"
      role="region"
      aria-label="Channels table"
      className={cx(
        rcTheme(theme),
        rcFont,
        "h-[480px] w-full overflow-auto text-[14px] text-(--rc-hint) dark:[--rc-surface:#262931]",
      )}
    >
      <table aria-label="Channels" className="w-full min-w-[800px] table-fixed border-collapse">
        <thead>
          <tr>
            {COLUMNS.map(([key, title, width]) => (
              <th
                key={key}
                scope="col"
                aria-sort={
                  sort.key === key ? (sort.dir === 1 ? "ascending" : "descending") : undefined
                }
                className={cx(
                  "sticky top-0 h-8 bg-(--rc-surface) p-0 text-left text-[12px] leading-4 font-bold",
                  width,
                )}
              >
                {key === "team" ? (
                  <span className="px-2">{title}</span>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      setSort({ key, dir: sort.key === key && sort.dir === 1 ? -1 : 1 })
                    }
                    className={cx(
                      "flex h-8 w-full cursor-pointer items-center gap-0.5 rounded-[4px] border-0 bg-transparent px-2 text-[12px] font-bold text-(--rc-hint)",
                      rcRing,
                    )}
                  >
                    {title}
                    <svg
                      aria-hidden="true"
                      width="16"
                      height="16"
                      viewBox="0 0 16 16"
                      fill="none"
                      stroke="currentColor"
                    >
                      <path
                        d={
                          sort.key === key
                            ? sort.dir === 1
                              ? "M5 6.5l3 3 3-3"
                              : "M5 9.5l3-3 3 3"
                            : "M5.5 6l2.5-2.5L10.500 6M5.5 10l2.500 2.500L10.500 10"
                        }
                      />
                    </svg>
                  </button>
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sorted.map((room, i) => (
            <tr
              key={room.id}
              data-kesai-item=""
              data-kesai-target={i === 1 ? "hover" : undefined}
              tabIndex={0}
              onClick={() => onOpen?.(room.id)}
              onKeyDown={(e) => {
                if (e.key === "Enter") onOpen?.(room.id);
              }}
              className="h-14 cursor-pointer outline-none hover:bg-[#f7f8fa] dark:hover:bg-[#2f343d] focus-visible:shadow-[inset_0_0_0_2px_var(--rc-focus-edge)]"
            >
              <td className="p-0 px-2">
                <div className="flex gap-2">
                  <Avatar name={room.name} size={40} colour={room.colour} />
                  <div className="min-w-0">
                    <div className="flex h-5 items-center gap-1 font-medium">
                      <Icon name={room.type === "private" ? "hashtag-lock" : "hash"} size={16} />
                      {room.name}
                      {room.isDefault && (
                        <span className="rounded-[2px] bg-(--rc-secondary) px-[5px] py-[3px] text-[10px] leading-3 font-bold text-(--rc-strong)">
                          default
                        </span>
                      )}
                    </div>
                    {room.topic && <div className="truncate">{room.topic}</div>}
                  </div>
                </div>
              </td>
              <td className="px-2">{room.users}</td>
              <td className="truncate px-2">{room.createdAt}</td>
              <td className="truncate px-2">{room.lastMessage ?? dash}</td>
              <td className="px-2">{dash}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
