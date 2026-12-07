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
// Source: the overview's environment picker (frontend/src/pages/secret-manager/OverviewPage/
// components/EnvironmentSelect/EnvironmentSelect.tsx) on the v3 Popover, Command and Checkbox.
// Fixed: Infisical's popover has no name (aria-dialog-name), its separators and checkboxes sit
// inside the cmdk listbox (aria-required-children, aria-required-parent) and each option nests a
// checkbox (nested-interactive). Here the popover is named and each row is a button and a
// checkbox side by side; the arrow keys move between rows from the search field.
//
// Usage:
//
//   <EnvironmentSelect environments={envs} value={["dev"]} onChange={setSelected} />
import { ChevronDown, Plus, Search } from "lucide-react";
import { Popover } from "radix-ui";
import { type KeyboardEvent, useState } from "react";
import { Button, Checkbox, cn } from "@/components/infisical-ui";

export interface Environment {
  id: string;
  name: string;
}

export interface EnvironmentSelectProps {
  environments: Environment[];
  value: string[];
  onChange: (ids: string[]) => void;
  onAdd?: () => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

const AS_CHILD = { asChild: true } as const;
const ROW =
  "flex items-center gap-2 rounded-[4px] px-2 py-1.5 text-sm focus-within:bg-inf-foreground/5 hover:bg-inf-foreground/5";
const PICK =
  "min-w-0 flex-1 cursor-pointer truncate rounded-[4px] text-left outline-0 focus-visible:ring-2 focus-visible:ring-inf-ring";

/** Arrow keys walk the rows; Arrow Up from the first returns to the search field. */
function walk(e: KeyboardEvent<HTMLElement>) {
  if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
  e.preventDefault();
  const stops = [
    ...e.currentTarget.querySelectorAll<HTMLElement>("input[data-kesai-input], [data-kesai-item]"),
  ];
  const at = stops.indexOf(document.activeElement as HTMLElement);
  stops[Math.max(0, Math.min(stops.length - 1, at + (e.key === "ArrowDown" ? 1 : -1)))]?.focus();
}

export function EnvironmentSelect({
  environments,
  value,
  onChange,
  onAdd,
  open,
  onOpenChange,
}: EnvironmentSelectProps) {
  const [inner, setInner] = useState(false);
  const [search, setSearch] = useState("");
  const isOpen = open ?? inner;
  const setOpen = (v: boolean) => {
    setInner(v);
    onOpenChange?.(v);
  };
  const all = environments.map((e) => e.id);
  const shown = environments.filter((e) => e.name.toLowerCase().includes(search.toLowerCase()));
  const names = environments.filter((e) => value.includes(e.id)).map((e) => e.name);

  return (
    <Popover.Root open={isOpen} onOpenChange={setOpen}>
      <Popover.Trigger {...AS_CHILD}>
        <Button className="infisical-ui h-8" data-kesai-trigger>
          {names.length === 1 ? names[0] : `${names.length} environments`}
          <ChevronDown aria-hidden className="size-4 text-inf-muted" />
        </Button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          data-kesai-part="environment-select"
          aria-label="Environments"
          align="start"
          sideOffset={4}
          collisionPadding={8}
          onKeyDown={walk}
          className="infisical-ui z-50 w-80 overflow-hidden rounded-[8px] border border-inf-border bg-inf-popover shadow-md outline-hidden"
        >
          <div className="flex h-9 items-center gap-2 border-inf-border border-b px-3">
            <Search aria-hidden className="size-4 shrink-0 opacity-50" />
            <input
              data-kesai-input
              aria-label="Filter environments"
              placeholder="Filter environments"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-full w-full bg-transparent text-sm outline-hidden placeholder:text-inf-muted"
            />
          </div>
          {search ? null : (
            <div className="border-inf-border border-b p-1">
              <div className={cn(ROW, "bg-inf-foreground/5")}>
                <button
                  type="button"
                  data-kesai-item
                  className={PICK}
                  onClick={() => onChange(all)}
                >
                  All Environments
                </button>
              </div>
            </div>
          )}
          <ul className="max-h-[220px] overflow-y-auto p-1">
            {shown.map((env) => (
              <li
                key={env.id}
                className={cn(ROW, search && env === shown[0] && "bg-inf-foreground/5")}
              >
                <button
                  type="button"
                  data-kesai-item
                  className={PICK}
                  onClick={() => {
                    onChange([env.id]);
                    setOpen(false);
                  }}
                >
                  {env.name}
                </button>
                <Checkbox
                  aria-label={`Select ${env.name}`}
                  checked={value.includes(env.id)}
                  onCheckedChange={(on) =>
                    onChange(on === true ? [...value, env.id] : value.filter((v) => v !== env.id))
                  }
                />
              </li>
            ))}
          </ul>
          <div className="border-inf-border border-t p-1">
            <button
              type="button"
              onClick={onAdd}
              className="flex w-full cursor-pointer items-center gap-2 rounded-[4px] px-2 py-1.5 text-sm outline-0 hover:bg-inf-foreground/5 focus-visible:ring-2 focus-visible:ring-inf-ring"
            >
              <Plus aria-hidden className="size-4" />
              Add Environment
            </button>
          </div>
          <p className="border-inf-border border-t px-2 py-1.5 text-[10px] text-inf-label">
            Use the checkboxes to select multiple environments.
          </p>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
