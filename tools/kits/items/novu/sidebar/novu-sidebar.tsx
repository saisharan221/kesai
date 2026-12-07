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
// Source: the side navigation (side-navigation.tsx, navigation-group.tsx, navigation-link.tsx).
// Changed: made standalone with the dashboard's colours inline; accessible names added and muted
// text darkened to 4.5:1.
import type { ComponentType, ReactNode } from "react";
import { useState } from "react";
import {
  RiArrowRightSLine,
  RiBarChartBoxLine,
  RiBuildingLine,
  RiCodeSSlashLine,
  RiDatabase2Line,
  RiDiscussLine,
  RiExpandUpDownLine,
  RiGroup2Line,
  RiKey2Line,
  RiLayout5Line,
  RiQuestionLine,
  RiRouteFill,
  RiStore3Line,
  RiTerminalFill,
  RiTranslate2,
} from "react-icons/ri";
import { cn, RING } from "@/components/novu-ui";

type Icon = ComponentType<{ className?: string }>;
export interface NavGroup {
  label: string;
  items: { label: string; icon: Icon; href: string }[];
}

export const NOVU_GROUPS: NavGroup[] = [
  {
    label: "Notifications",
    items: [
      { label: "Workflows", icon: RiRouteFill, href: "#workflows" },
      { label: "Layouts", icon: RiLayout5Line, href: "#layouts" },
      { label: "Translations", icon: RiTranslate2, href: "#translations" },
    ],
  },
  {
    label: "Data",
    items: [
      { label: "Subscribers", icon: RiGroup2Line, href: "#subscribers" },
      { label: "Contexts", icon: RiBuildingLine, href: "#contexts" },
      { label: "Topics", icon: RiDiscussLine, href: "#topics" },
    ],
  },
  { label: "Monitor", items: [{ label: "Activity", icon: RiBarChartBoxLine, href: "#activity" }] },
  {
    label: "Developer",
    items: [
      { label: "API Keys", icon: RiKey2Line, href: "#api-keys" },
      { label: "Environments", icon: RiDatabase2Line, href: "#environments" },
      { label: "Variables", icon: RiCodeSSlashLine, href: "#variables" },
    ],
  },
  {
    label: "Platform",
    items: [{ label: "Integration Store", icon: RiStore3Line, href: "#integrations" }],
  },
];

export interface SidebarProps {
  organization: string;
  environment: string;
  current: string;
  groups?: NavGroup[];
  onNavigate?: (href: string) => void;
  onEnvironment?: () => void;
  footer?: ReactNode;
}

export function Sidebar({
  organization,
  environment,
  current,
  groups = NOVU_GROUPS,
  onNavigate,
  onEnvironment,
  footer,
}: SidebarProps) {
  const [closed, setClosed] = useState<string[]>([]);
  return (
    <aside
      data-kesai-part="sidebar"
      aria-label="Dashboard"
      className="novu-ui relative flex h-full w-[275px] shrink-0 flex-col gap-2.5 bg-[#fbfbfb] p-3"
    >
      <div className="flex items-center gap-2 rounded-lg p-1.5">
        <span
          aria-hidden
          className="flex size-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#ff512f] to-[#8a1f77]"
        />
        <span className="min-w-0 flex-1 truncate font-medium text-[#0e121b] text-sm">
          {organization}
        </span>
      </div>
      <button
        type="button"
        onClick={onEnvironment}
        className={cn(
          "flex h-9 w-full cursor-pointer items-center justify-between rounded-lg border border-[#e1e4ea] bg-white p-1.5 text-sm shadow-sm",
          RING,
        )}
      >
        <span className="flex items-center gap-2">
          <span
            aria-hidden
            className="flex size-6 items-center justify-center rounded-[6px] border border-[#ff8547] bg-[#ff85471a] text-[#ff8547]"
          >
            <RiTerminalFill className="size-4" />
          </span>
          <span className="font-medium">{environment}</span>
        </span>
        <RiExpandUpDownLine aria-hidden className="size-4 opacity-50" />
      </button>
      <nav aria-label="Main" className="flex flex-1 flex-col gap-4 overflow-auto">
        {groups.map((group) => {
          const open = !closed.includes(group.label);
          return (
            <div key={group.label} className="flex flex-col">
              <button
                type="button"
                aria-expanded={open}
                onClick={() =>
                  setClosed((c) =>
                    open ? [...c, group.label] : c.filter((l) => l !== group.label),
                  )
                }
                className={cn(
                  "flex w-full cursor-pointer items-center gap-1 rounded-md px-2 py-1",
                  RING,
                  "focus-visible:ring-inset",
                )}
              >
                <span className="font-medium text-[#6b7180] text-sm">{group.label}</span>
                <RiArrowRightSLine
                  aria-hidden
                  className={cn("size-3.5 text-[#6b7180]", open && "rotate-90")}
                />
              </button>
              {open &&
                group.items.map((item) => (
                  <a
                    key={item.label}
                    href={item.href}
                    data-kesai-item
                    data-kesai-target={item.label === "Subscribers" ? "hover" : undefined}
                    aria-current={item.href === current ? "page" : undefined}
                    onClick={() => onNavigate?.(item.href)}
                    className={cn(
                      "flex items-center gap-2 rounded-lg px-2 py-1.5 font-medium text-sm hover:bg-[#f5f5f5]",
                      item.href === current
                        ? "bg-[rgba(126,156,185,0.1)] text-[#0e121b]"
                        : "text-[#525866]",
                      RING,
                      "focus-visible:ring-inset",
                    )}
                  >
                    <item.icon className="size-4" />
                    <span>{item.label}</span>
                  </a>
                ))}
            </div>
          );
        })}
      </nav>
      {footer ?? (
        <button
          type="button"
          className={cn(
            "flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 font-medium text-[#525866] text-sm",
            RING,
          )}
        >
          <RiQuestionLine aria-hidden className="size-4" />
          Help and first steps
        </button>
      )}
    </aside>
  );
}
