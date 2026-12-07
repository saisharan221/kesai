"use client";

// SPDX-License-Identifier: MIT
// From Novu v3.21.0 (MIT); made standalone by Kesai Teardowns
//
// MIT License
//
// Copyright (c) 2019 Noti-fire Apps Ltd.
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
// Source: the subscribers list (subscriber-list.tsx, subscriber-row.tsx).
// Changed: made standalone with the dashboard's colours inline; accessible names added and muted
// text darkened to 4.5:1.
import {
  RiArrowDownSFill,
  RiArrowDownSLine,
  RiArrowLeftSLine,
  RiArrowRightSLine,
  RiExpandUpDownLine,
  RiMore2Fill,
} from "react-icons/ri";
import { cn, RING } from "@/components/novu-ui";

export interface Subscriber {
  id: string;
  name: string;
  email: string;
  phone?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SubscribersTableProps {
  subscribers: Subscriber[];
  total?: number;
  onOpen?: (subscriber: Subscriber) => void;
  onMenu?: (subscriber: Subscriber) => void;
  onSort?: (column: string) => void;
}

/** The footer both tables share: the count, the pager and the page size. */
function Footer({ total, pages, columns }: { total: number; pages: boolean; columns: number }) {
  const arrow = cn(
    "flex h-7 w-8 cursor-pointer items-center justify-center p-1.5 text-[#525866] disabled:cursor-default disabled:text-[#cacfd8]",
    RING,
  );
  return (
    <tfoot>
      <tr>
        <td colSpan={columns} className="p-0">
          <div className="flex w-full items-center bg-white px-3 py-2 text-xs font-medium">
            <div className="flex flex-1 items-center gap-1">
              <span className="text-[#525866]">{total}</span>
              <span className="text-[#6b7180]">results</span>
            </div>
            <div className="flex flex-1 items-center justify-center">
              <div className="flex items-center overflow-hidden rounded-lg border border-[#e1e4ea]">
                <button
                  type="button"
                  aria-label="Previous page"
                  disabled
                  className={cn(arrow, "border-[#e1e4ea] border-r")}
                >
                  <RiArrowLeftSLine className="size-5" />
                </button>
                <button type="button" aria-label="Next page" disabled={!pages} className={arrow}>
                  <RiArrowRightSLine className="size-5" />
                </button>
              </div>
            </div>
            <div className="flex flex-1 items-center justify-end">
              <button
                type="button"
                className={cn(
                  "flex h-7 min-w-20 cursor-pointer items-center justify-between whitespace-nowrap rounded-lg border border-[#e1e4ea] px-2.5 shadow-xs",
                  RING,
                )}
              >
                <span>
                  <span className="text-[#525866]">10</span>
                  <span className="ml-1 text-[#6b7180]">/ page</span>
                </span>
                <RiArrowDownSLine aria-hidden className="size-5 text-[#525866]" />
              </button>
            </div>
          </div>
        </td>
      </tr>
    </tfoot>
  );
}

export function SubscribersTable({
  subscribers,
  total = subscribers.length,
  onOpen,
  onMenu,
  onSort,
}: SubscribersTableProps) {
  const sortable = (label: string, sorted?: boolean) => (
    <button
      type="button"
      onClick={() => onSort?.(label)}
      className={cn(
        "flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-sm hover:text-[#181b25]",
        RING,
      )}
    >
      {label}
      {sorted ? (
        <RiArrowDownSFill aria-hidden className="size-4" />
      ) : (
        <RiExpandUpDownLine aria-hidden className="size-4 text-[#0e121b]" />
      )}
    </button>
  );
  const td =
    "border-b border-[rgba(126,156,185,0.1)] px-6 py-2 align-middle group-hover:bg-[rgba(176,176,176,0.05)] text-[#525866]";
  return (
    <div
      data-kesai-part="subscribers-table"
      className="novu-ui relative w-full overflow-x-auto rounded-lg border border-[rgba(105,120,150,0.2)] bg-white shadow-[0_1px_2px_rgba(10,13,20,0.03)]"
    >
      <table className="w-full border-separate border-spacing-0 text-sm">
        <thead className="bg-[#fafafa] shadow-[0_0_0_1px_rgba(105,120,150,0.2)]">
          <tr>
            <th className="h-14 px-6 py-2 text-left md:h-10 align-middle font-medium text-[#525866]">
              Subscriber
            </th>
            <th className="h-14 px-6 py-2 text-left md:h-10 align-middle font-medium text-[#525866]">
              Email address
            </th>
            <th className="h-14 px-6 py-2 text-left md:h-10 align-middle font-medium text-[#525866]">
              Phone number
            </th>
            <th className="h-14 px-6 py-2 text-left md:h-10 align-middle font-medium text-[#525866]">
              {sortable("Created at", true)}
            </th>
            <th className="h-14 px-6 py-2 text-left md:h-10 align-middle font-medium text-[#525866]">
              {sortable("Updated at")}
            </th>
            <th className="h-14 px-6 py-2 text-left md:h-10 align-middle font-medium text-[#525866]">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {subscribers.map((s, i) => (
            <tr
              key={`${s.id}-${i}`}
              data-kesai-item
              data-kesai-target={i === 1 ? "hover" : undefined}
              className="group"
            >
              <td className={td}>
                <div className="flex items-center gap-3">
                  <span
                    aria-hidden
                    className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#fafafa]"
                  >
                    {s.name[0]}
                  </span>
                  <div className="flex flex-col">
                    <button
                      type="button"
                      onClick={() => onOpen?.(s)}
                      className={cn(
                        "max-w-[36ch] cursor-pointer truncate rounded-sm text-left font-medium text-[#0e121b]",
                        RING,
                      )}
                    >
                      {s.name}
                    </button>
                    <span className="max-w-[40ch] truncate font-[family-name:JetBrains_Mono,monospace] font-medium text-[#6b7180] text-xs">
                      {s.id}
                    </span>
                  </div>
                </div>
              </td>
              <td className={td}>
                <span className="inline-block max-w-[28ch] truncate align-bottom font-medium">
                  {s.email}
                </span>
              </td>
              <td className={td}>{s.phone ?? "-"}</td>
              <td className={td}>{s.createdAt}</td>
              <td className={td}>{s.updatedAt}</td>
              <td className={cn(td, "w-px")}>
                <button
                  type="button"
                  aria-label={`Actions for ${s.name}`}
                  onClick={() => onMenu?.(s)}
                  className={cn(
                    "flex size-8 cursor-pointer items-center justify-center rounded-md hover:bg-[#fafafa]",
                    RING,
                  )}
                >
                  <RiMore2Fill aria-hidden className="size-[18px]" />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
        <Footer total={total} pages={total > subscribers.length} columns={6} />
      </table>
    </div>
  );
}
