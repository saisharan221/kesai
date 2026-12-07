"use client";

// SPDX-License-Identifier: MIT
// From Langfuse v4.94.0 (MIT); made standalone by Kesai Teardowns
//
// Copyright (c) 2023-2026 ClickHouse, Inc.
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
import { ArrowUpRight, ChevronsUpDown, type LucideIcon, Search, X } from "lucide-react";
import { useState } from "react";
import { cn, FOCUS } from "@/components/langfuse-ui";

export interface NavItem {
  id: string;
  label: string;
  icon: LucideIcon;
  badge?: string;
  external?: boolean;
}

export interface NavGroup {
  label?: string;
  items: NavItem[];
}

export interface SidebarProps {
  organisation: string;
  groups: NavGroup[];
  current: string;
  onNavigate: (id: string) => void;
  user: { name: string; initials: string; detail: string };
  note?: { title: string; body: string };
  onSearch?: () => void;
}

const ROW =
  "mb-0.5 flex h-8 w-full cursor-pointer items-center gap-2 rounded-[6px] px-2 text-[13px] hover:bg-lf-accent " +
  FOCUS;

export function Sidebar({
  organisation,
  groups,
  current,
  onNavigate,
  user,
  note,
  onSearch,
}: SidebarProps) {
  const [dismissed, setDismissed] = useState(false);
  return (
    <nav
      aria-label="Main"
      data-kesai-part="sidebar"
      className="langfuse-ui flex h-[900px] w-[204px] flex-col border-lf-border border-r bg-lf-sidebar text-lf-nav!"
    >
      <button
        type="button"
        className={
          "flex h-11 shrink-0 cursor-pointer items-center gap-2.5 border-lf-border border-b px-3 text-lf-strong font-medium text-[13px] " +
          FOCUS
        }
      >
        <svg
          aria-hidden
          viewBox="0 0 18 14"
          className="h-3.5 w-[18px]"
          fill="none"
          strokeWidth="1.5"
        >
          <path d="M1 3c3 0 5 8 8 8s5-8 8-8" stroke="#e11d48" />
          <path d="M1 11c3 0 5-8 8-8s5 8 8 8" stroke="#2563eb" />
        </svg>
        <span className="truncate">{organisation}</span>
        <ChevronsUpDown aria-hidden className="ml-auto size-3 text-lf-muted" />
      </button>
      <div className="min-h-0 flex-1 overflow-hidden px-2 pt-2">
        <button type="button" onClick={onSearch} className={ROW}>
          <Search aria-hidden className="size-3.5" />
          Go to...
          <kbd className="ml-auto flex items-center gap-1 font-[inherit] text-lf-faint text-xs">
            <span className="text-base">⌘</span>
            <span>K</span>
          </kbd>
        </button>
        {groups.map((g) => (
          <div key={g.label ?? "top"} className={g.label ? "pt-[13px]" : undefined}>
            {g.label ? (
              <p className="flex h-[25px] items-center px-2 font-medium text-lf-muted text-xs">
                {g.label}
              </p>
            ) : null}
            <ul>
              {g.items.map((i) => (
                <li key={i.id}>
                  <a
                    href={`#${i.id}`}
                    data-kesai-item
                    aria-current={current === i.id ? "page" : undefined}
                    onClick={() => onNavigate(i.id)}
                    className={cn(
                      ROW,
                      current === i.id && "bg-lf-current font-medium text-lf-strong",
                    )}
                  >
                    <i.icon aria-hidden className="size-3.5 shrink-0" />
                    <span className="relative top-px truncate">{i.label}</span>
                    {i.badge ? (
                      <span className="rounded-[4px] border border-lf-badge/20 bg-lf-badge/10 px-1 font-lf-mono text-lf-badge text-xs">
                        {i.badge}
                      </span>
                    ) : null}
                    {i.external ? (
                      <ArrowUpRight aria-hidden className="size-3 text-lf-muted" />
                    ) : null}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      {note && !dismissed ? (
        <div className="relative mx-2 h-[62px] shrink-0 overflow-hidden rounded-[6px] border border-lf-border bg-lf-background px-3 pt-3">
          <p className="font-medium text-[13px]">{note.title}</p>
          <p className="mt-2 text-lf-muted text-[13px]">{note.body}</p>
          <button
            type="button"
            aria-label="Dismiss"
            onClick={() => setDismissed(true)}
            className={
              "absolute top-2 right-2 flex size-6 cursor-pointer items-center justify-center rounded-[4px] " +
              FOCUS
            }
          >
            <X aria-hidden className="size-3.5" />
          </button>
        </div>
      ) : null}
      <button
        type="button"
        className={
          "mx-2 my-2 flex h-10 shrink-0 cursor-pointer items-center gap-2 rounded-[6px] px-1 text-left " +
          FOCUS
        }
      >
        <span
          aria-hidden
          className="flex size-6 items-center justify-center rounded-[6px] bg-lf-accent font-lf-mono text-xs"
        >
          {user.initials}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium text-[13px] leading-4">{user.name}</span>
          <span className="block truncate text-lf-muted text-xs leading-4">{user.detail}</span>
        </span>
        <ChevronsUpDown aria-hidden className="size-3.5 text-lf-muted" />
      </button>
    </nav>
  );
}
