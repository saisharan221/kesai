"use client";

import "@fontsource-variable/geist";
// SPDX-License-Identifier: Apache-2.0
// From Trigger.dev v4.9.3 (Apache-2.0); made standalone by Kesai Teardowns
//
// Copyright (c) Trigger.dev authors. Licensed under the Apache License, Version 2.0
// (http://www.apache.org/licenses/LICENSE-2.0). Modified by Kesai Teardowns: rewritten as a
// standalone component without Remix, the product's stores or its design-system package.
//
// The run list's remaining filters, each opened by a number key.

import { Popover } from "radix-ui";
import { type KeyboardEvent, type ReactNode, useId, useState } from "react";
import { Icon, type IconName } from "./triggerdev-more-filters-icons";

export interface FilterRow {
  value: string;
  label: string;
  icon: IconName;
  /** Tailwind text colour for the icon (and the label when `tinted`). */
  colour?: string;
  tinted?: boolean;
  shortcut?: string;
}

export const ROWS: FilterRow[] = [
  { value: "tags", label: "Tags", icon: "tag", shortcut: "1" },
  { value: "versions", label: "Versions", icon: "version", shortcut: "2" },
  { value: "queues", label: "Queues", icon: "queue", shortcut: "3" },
  { value: "region", label: "Region", icon: "region", shortcut: "4" },
  { value: "machines", label: "Machines", icon: "machine", shortcut: "5" },
  { value: "run", label: "Run ID", icon: "run", shortcut: "6" },
  { value: "batch", label: "Batch ID", icon: "batch", shortcut: "7" },
  { value: "schedule", label: "Schedule ID", icon: "clock", shortcut: "8" },
  { value: "bulk", label: "Bulk action", icon: "bulk", shortcut: "9" },
  { value: "error", label: "Error ID", icon: "error", shortcut: "0" },
  { value: "type", label: "Task type", icon: "task" },
];

export function MoreFilters({
  rows = ROWS,
  onSelect,
  open,
  onOpenChange,
  avoidCollisions = true,
  trigger = "More filters",
}: {
  rows?: FilterRow[];
  onSelect?: (value: string) => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: ReactNode;
  avoidCollisions?: boolean;
}) {
  const [own, setOwn] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(-1);
  const listId = useId();
  const isOpen = open ?? own;
  const setOpen = (next: boolean) => {
    setOwn(next);
    onOpenChange?.(next);
    if (!next) {
      setQuery("");
      setActive(-1);
    }
  };
  const shown = rows.filter((r) => r.label.toLowerCase().includes(query.toLowerCase()));
  const run = (row: FilterRow | undefined) => {
    if (!row) return;
    onSelect?.(row.value);
    setOpen(false);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const byKey = query === "" && shown.find((r) => r.shortcut === event.key);
    if (byKey) {
      event.preventDefault();
      run(byKey);
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((i) => (Math.max(i, step > 0 ? -1 : 0) + step + shown.length) % shown.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      run(shown[Math.max(active, 0)]);
    }
  };
  return (
    <Popover.Root open={isOpen} onOpenChange={setOpen}>
      <Popover.Trigger
        data-kesai-trigger=""
        className="flex h-6 items-center gap-1 rounded border border-[#3b3e45] bg-[#2c3034] px-2 text-xs text-[#d7d9dd] focus-visible:outline focus-visible:outline-[#826dff] [font-family:'Geist_Variable','Helvetica_Neue',Helvetica,Arial,sans-serif] antialiased"
      >
        {trigger}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={5}
          avoidCollisions={avoidCollisions}
          aria-label="More filters"
          data-kesai-part="more-filters"
          className="flex w-[201px] flex-col z-50 overflow-hidden rounded border border-[#272a2e] bg-[#1a1b1f] text-[#d7d9dd] shadow-md outline-hidden [font-family:'Geist_Variable','Helvetica_Neue',Helvetica,Arial,sans-serif] antialiased"
        >
          <div className="flex h-9 flex-none items-center border-b border-[#212327] pr-3">
            <input
              data-kesai-input=""
              role="combobox"
              aria-label="Filter by"
              aria-expanded="true"
              aria-controls={listId}
              aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
              placeholder="Filter by..."
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActive(0);
              }}
              onKeyDown={onKeyDown}
              className="h-8 w-full min-w-0 flex-1 rounded border-0 bg-transparent px-3 text-xs text-[#878c99] outline-hidden placeholder:text-[#878c99] focus-visible:shadow-[inset_0_-1px_0_#826dff40]"
            />
            <span
              aria-hidden="true"
              className="flex size-4 flex-none items-center justify-center rounded-[2px] border border-[#878c99]/40 font-mono text-[0.6rem] font-medium uppercase text-[#878c99]"
            >
              f
            </span>
          </div>
          <div id={listId} role="listbox" aria-label="More filters" className="pb-1">
            {shown.map((row, i) => (
              <div
                key={row.value}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={active === i}
                tabIndex={-1}
                data-kesai-item=""
                data-kesai-target={i === 2 ? "hover" : undefined}
                onClick={() => run(row)}
                onKeyDown={(e) => e.key === "Enter" && run(row)}
                className="group cursor-pointer px-1 pt-1"
              >
                <div className="flex h-8 w-full items-center gap-1 rounded-sm px-2 group-hover:bg-[#272a2e] group-aria-selected:bg-[#272a2e]">
                  <span className="flex min-w-0 grow items-center gap-1">
                    <Icon
                      name={row.icon}
                      className={`size-4 flex-none ${row.colour ?? "text-[#878c99]"}`}
                    />
                    <span
                      className={`truncate text-[13px] leading-[14px] font-medium tracking-[-0.01em] ${row.tinted ? row.colour : "text-[#d7d9dd]"}`}
                    >
                      {row.label}
                    </span>
                  </span>
                  {row.shortcut ? (
                    <span className="flex size-4 flex-none items-center justify-center rounded-[2px] border border-[#878c99]/40 font-mono text-[0.6rem] font-medium uppercase text-[#878c99]">
                      {row.shortcut}
                    </span>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
