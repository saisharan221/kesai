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
import { Check, ChevronsUpDown, House, Plus, Search, Settings } from "lucide-react";
import { Popover } from "radix-ui";
import { useState } from "react";
import { arrows, cn, FOCUS } from "@/components/langfuse-ui";

export interface Project {
  id: string;
  name: string;
}

export interface ProjectSwitcherProps {
  projects: Project[];
  value: string;
  onSelect: (id: string) => void;
  onSettings?: () => void;
  onNewProject?: () => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

const AS_CHILD = { asChild: true } as const;
const ACTION =
  "flex h-8 w-full cursor-pointer items-center gap-2 rounded-[4px] px-2 text-[13px] hover:bg-lf-accent " +
  FOCUS;

export function ProjectSwitcher({
  projects,
  value,
  onSelect,
  onSettings,
  onNewProject,
  open,
  onOpenChange,
}: ProjectSwitcherProps) {
  const [inner, setInner] = useState(false);
  const [search, setSearch] = useState("");
  const isOpen = open ?? inner;
  const setOpen = (v: boolean) => {
    setInner(v);
    onOpenChange?.(v);
  };
  const shown = projects.filter((p) => p.name.toLowerCase().includes(search.toLowerCase()));
  return (
    <Popover.Root open={isOpen} onOpenChange={setOpen}>
      <Popover.Trigger {...AS_CHILD}>
        <button
          type="button"
          data-kesai-trigger
          className={`langfuse-ui inline-flex h-5 cursor-pointer items-center gap-1 text-sm ${FOCUS}`}
        >
          {projects.find((p) => p.id === value)?.name ?? "Select project"}
          <ChevronsUpDown aria-hidden className="size-3 text-lf-muted" />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          data-kesai-part="project-switcher"
          aria-label="Projects"
          align="start"
          sideOffset={4}
          collisionPadding={0}
          onKeyDown={(e) => arrows(e, "input, [data-kesai-item]")}
          className={cn(
            "langfuse-ui z-50 rounded-[6px] border border-lf-border bg-lf-popover shadow-md outline-hidden",
            "w-72",
          )}
        >
          <div className="flex h-9 items-center border-lf-border border-b focus-within:ring-1 focus-within:ring-lf-border focus-within:ring-inset">
            <span className="flex w-9 justify-center">
              <Search aria-hidden className="size-3.5 text-lf-muted" />
            </span>
            <input
              data-kesai-input
              aria-label="Search projects"
              placeholder="Search projects..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-full w-full bg-transparent font-lf-mono text-xs outline-hidden placeholder:text-lf-muted"
            />
          </div>
          <ul className="p-1">
            {shown.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  data-kesai-item
                  aria-current={p.id === value ? "true" : undefined}
                  onClick={() => {
                    onSelect(p.id);
                    setOpen(false);
                  }}
                  className={
                    "flex h-[52px] w-full cursor-pointer items-center gap-3 rounded-[6px] px-2 text-left font-medium text-[13px] hover:bg-lf-accent " +
                    FOCUS
                  }
                >
                  <span className="flex size-9 items-center justify-center rounded-[6px] bg-lf-accent">
                    <House aria-hidden className="size-3.5 text-lf-muted" />
                  </span>
                  <span className="flex-1 truncate">{p.name}</span>
                  {p.id === value ? <Check aria-hidden className="size-3.5 text-lf-muted" /> : null}
                </button>
              </li>
            ))}
          </ul>
          <div className="border-lf-border border-t p-1">
            <button type="button" data-kesai-item onClick={onSettings} className={ACTION}>
              <Settings aria-hidden className="size-3.5 text-lf-muted" />
              Project settings
            </button>
            <button type="button" data-kesai-item onClick={onNewProject} className={ACTION}>
              <Plus aria-hidden className="size-3.5 text-lf-muted" />
              New project
            </button>
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
