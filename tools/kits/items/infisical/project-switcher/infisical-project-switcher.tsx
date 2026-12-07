"use client";

// SPDX-License-Identifier: MIT
// From Infisical v0.167.23 (MIT); made standalone by Kesai Teardowns
//
// Copyright (c) 2022 Infisical Inc.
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
// Source: the breadcrumb's project switcher (frontend/src/layouts/ProjectLayout/components/
// ProjectSelect/ProjectSelect.tsx) on the v3 Popover and Command.
// Fixed: Infisical's popover has no name (aria-dialog-name) and puts a link and a favourite
// button inside each cmdk option (nested-interactive); the project description fails contrast.
// Here the popover is named, each row is two sibling buttons, and the arrow keys move between
// rows from the search field.
//
// Usage:
//
//   <ProjectSwitcher projects={projects} value={id} onSelect={setId} />
import { Check, ChevronsUpDown, Plus, Search, Star } from "lucide-react";
import { Popover } from "radix-ui";
import { type KeyboardEvent, useState } from "react";
import { Button, cn, IconButton } from "@/components/infisical-ui";

export interface Project {
  id: string;
  name: string;
  description?: string;
  favorite?: boolean;
}

export interface ProjectSwitcherProps {
  projects: Project[];
  value: string;
  onSelect: (id: string) => void;
  onToggleFavorite?: (id: string) => void;
  onNewProject?: () => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

const AS_CHILD = { asChild: true } as const;

/** Arrow keys walk the rows; Arrow Up from the first returns to the search field. */
function walk(e: KeyboardEvent<HTMLElement>) {
  if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
  e.preventDefault();
  const root = e.currentTarget;
  const stops = [
    ...root.querySelectorAll<HTMLElement>("input[data-kesai-input], [data-kesai-item]"),
  ];
  const at = stops.indexOf(document.activeElement as HTMLElement);
  stops[Math.max(0, Math.min(stops.length - 1, at + (e.key === "ArrowDown" ? 1 : -1)))]?.focus();
}

export function ProjectSwitcher({
  projects,
  value,
  onSelect,
  onToggleFavorite,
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
  const choose = (id: string) => {
    onSelect(id);
    setOpen(false);
  };

  return (
    <Popover.Root open={isOpen} onOpenChange={setOpen}>
      <Popover.Trigger {...AS_CHILD}>
        <Button variant="ghost" className="infisical-ui h-8" data-kesai-trigger>
          {projects.find((p) => p.id === value)?.name ?? "Select project"}
          <ChevronsUpDown aria-hidden className="size-4 text-inf-muted" />
        </Button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          data-kesai-part="project-switcher"
          aria-label="Switch project"
          align="start"
          sideOffset={4}
          collisionPadding={3}
          onKeyDown={walk}
          className="infisical-ui z-50 w-96 overflow-hidden rounded-[8px] border border-inf-border bg-inf-popover shadow-md outline-hidden"
        >
          <div className="flex h-9 items-center gap-2 border-inf-border border-b px-3">
            <Search aria-hidden className="size-4 shrink-0 opacity-50" />
            <input
              data-kesai-input
              aria-label="Search projects"
              placeholder="Search projects..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && shown[0]) choose(shown[0].id);
              }}
              className="h-full w-full bg-transparent text-sm outline-hidden placeholder:text-inf-muted"
            />
          </div>
          <div className="max-h-[300px] overflow-y-auto p-1">
            <p className="px-2 py-1.5 font-medium text-inf-accent text-xs dark:text-[color-mix(in_oklab,var(--inf-label)_50%,var(--inf-accent))]">
              Projects
            </p>
            <ul>
              {shown.map((p, i) => (
                <li
                  key={p.id}
                  className={cn(
                    "relative flex items-center gap-2 rounded-[4px] px-2 py-1.5 text-sm focus-within:bg-inf-foreground/5 hover:bg-inf-foreground/5",
                    i === 0 && "bg-inf-foreground/5",
                  )}
                >
                  <Check
                    aria-hidden
                    className={cn("size-4 shrink-0", p.id !== value && "opacity-0")}
                  />
                  <button
                    type="button"
                    data-kesai-item
                    aria-current={p.id === value ? "true" : undefined}
                    onClick={() => choose(p.id)}
                    className="flex min-w-0 flex-1 cursor-pointer flex-col rounded-[4px] text-left outline-0 focus-visible:ring-2 focus-visible:ring-inf-ring"
                  >
                    <span className="truncate">{p.name}</span>
                    {p.description ? (
                      <span className="truncate text-[11px] text-inf-accent dark:text-[color-mix(in_oklab,var(--inf-label)_50%,var(--inf-accent))]">
                        {p.description}
                      </span>
                    ) : null}
                  </button>
                  <IconButton
                    aria-label={`Favourite ${p.name}`}
                    aria-pressed={p.favorite ?? false}
                    onClick={() => onToggleFavorite?.(p.id)}
                  >
                    <Star className={cn("text-inf-warning", p.favorite && "fill-current")} />
                  </IconButton>
                </li>
              ))}
            </ul>
            {shown.length === 0 ? (
              <p className="py-6 text-center text-sm">No projects found.</p>
            ) : null}
          </div>
          <div className="border-inf-border border-t p-1">
            <button
              type="button"
              onClick={onNewProject}
              className="flex w-full cursor-pointer items-center gap-2 rounded-[4px] px-2 py-1.5 text-sm outline-0 hover:bg-inf-foreground/5 focus-visible:ring-2 focus-visible:ring-inf-ring"
            >
              <Plus aria-hidden className="size-4" />
              New Project
            </button>
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
