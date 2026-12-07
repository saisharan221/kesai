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
import { Info, Search, X } from "lucide-react";
import { Popover } from "radix-ui";
import { useState } from "react";
import { Box, cn, FOCUS } from "@/components/langfuse-ui";

export interface Column {
  id: string;
  label: string;
  visible: boolean;
  /** Shown but not switchable. */
  locked?: boolean;
  info?: string;
  /** A group heading with its own count, instead of a checkbox. */
  group?: string;
  /** A group's own columns, listed while a search matches them. */
  items?: Column[];
}

export interface ColumnMenuProps {
  columns: Column[];
  /** "16/37", shown beside Select All. */
  count: string;
  onToggle: (id: string) => void;
  onToggleAll?: () => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

const AS_CHILD = { asChild: true } as const;

export function ColumnMenu({
  columns,
  count,
  onToggle,
  onToggleAll,
  open,
  onOpenChange,
}: ColumnMenuProps) {
  const [inner, setInner] = useState(false);
  const [search, setSearch] = useState("");
  const isOpen = open ?? inner;
  const setOpen = (v: boolean) => {
    setInner(v);
    onOpenChange?.(v);
  };
  const match = (c: Column) => c.label.toLowerCase().includes(search.toLowerCase());
  const shown: (Column & { nested?: boolean })[] = search
    ? columns.flatMap((c) => {
        const inner = (c.items ?? []).filter(match);
        if (inner.length) return [c, ...inner.map((x) => ({ ...x, nested: true }))];
        return !c.group && match(c) ? [c] : [];
      })
    : columns;
  return (
    <Popover.Root open={isOpen} onOpenChange={setOpen}>
      <Popover.Trigger {...AS_CHILD}>
        <button
          type="button"
          data-kesai-trigger
          className={
            "langfuse-ui inline-flex h-8 cursor-pointer items-center gap-2 rounded-[6px] border border-lf-border bg-lf-popover px-3 text-[13px] " +
            FOCUS
          }
        >
          Columns
          <span className="rounded-[4px] bg-lf-accent px-1 font-lf-mono text-xs">{count}</span>
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          data-kesai-part="column-menu"
          aria-label="Columns"
          align="end"
          sideOffset={4}
          collisionPadding={0}
          className={cn(
            "langfuse-ui z-50 rounded-[6px] border border-lf-border bg-lf-popover shadow-md outline-hidden",
            "flex max-h-[630px] w-[360px] max-w-[100vw] flex-col overflow-hidden",
          )}
        >
          <p className="flex h-10 shrink-0 items-center border-lf-border border-b px-3 font-medium text-[13px]">
            Columns
          </p>
          <div className="shrink-0 p-1">
            <div className="flex h-8 items-center gap-2 rounded-[6px] border border-lf-field px-2 focus-within:ring-2 focus-within:ring-lf-border">
              <Search aria-hidden className="size-3.5 text-lf-faint" />
              <input
                data-kesai-input
                aria-label="Search columns"
                placeholder="Search columns"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-full w-full bg-transparent font-lf-mono text-xs outline-hidden placeholder:text-lf-muted"
              />
              {search ? (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearch("")}
                  className={cn("shrink-0 cursor-pointer rounded-[4px] text-lf-muted", FOCUS)}
                >
                  <X aria-hidden className="size-3.5" />
                </button>
              ) : null}
            </div>
          </div>
          {search ? (
            <div className="mt-px shrink-0 border-lf-border border-b" />
          ) : (
            <div className="shrink-0 border-lf-border border-b p-1">
              <button
                type="button"
                onClick={onToggleAll}
                className={
                  "flex h-8 w-full cursor-pointer items-center justify-between rounded-[6px] px-2 text-[13px] " +
                  FOCUS
                }
              >
                Select All Columns
                <span className="text-lf-muted text-xs">{count}</span>
              </button>
            </div>
          )}
          <ul
            // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrolling region must be focusable
            tabIndex={0}
            aria-label="Table columns"
            className={`min-h-0 flex-1 overflow-y-auto p-1 [scrollbar-width:none] ${FOCUS}`}
          >
            {shown.map((c) => (
              <li
                key={c.id}
                className={cn(
                  "mb-0.5 flex h-8 items-center gap-2 rounded-[6px] px-2 text-[13px]",
                  c.nested && "pl-6",
                )}
              >
                {c.group ? (
                  <span className="-mx-2 flex h-8 flex-1 items-center gap-2 bg-lf-accent/30 pl-7 font-medium">
                    {c.label}
                    <span className="font-normal text-lf-muted text-xs">{c.group}</span>
                  </span>
                ) : (
                  <>
                    {/* biome-ignore lint/a11y/useSemanticElements: the original is a styled button checkbox */}
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={c.visible}
                      disabled={c.locked}
                      data-kesai-item
                      onClick={() => onToggle(c.id)}
                      className={cn(
                        "flex cursor-pointer items-center gap-2 rounded-[4px] disabled:cursor-default disabled:text-lf-muted",
                        FOCUS,
                      )}
                    >
                      <Box on={c.visible} dim={c.locked} />
                      {c.label}
                    </button>
                    {c.info ? (
                      <Info role="img" aria-label={c.info} className="size-3 text-lf-muted" />
                    ) : null}
                  </>
                )}
              </li>
            ))}
          </ul>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
