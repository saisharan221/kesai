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
import { Calendar } from "lucide-react";
import { Popover } from "radix-ui";
import { useState } from "react";
import { arrows, cn, FOCUS } from "@/components/langfuse-ui";

export const PRESETS = [
  ["30m", "Past 30 min"],
  ["1h", "Past 1 hour"],
  ["6h", "Past 6 hours"],
  ["1d", "Past 1 day"],
  ["3d", "Past 3 days"],
  ["7d", "Past 7 days"],
  ["14d", "Past 14 days"],
  ["30d", "Past 30 days"],
  ["90d", "Past 90 days"],
] as const;

export interface DateRangeProps {
  value: string;
  onSelect: (value: string) => void;
  onCustom?: () => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

const AS_CHILD = { asChild: true } as const;
const ROW =
  "flex h-8 w-full cursor-pointer items-center gap-2 rounded-[4px] px-2 text-[13px] hover:bg-lf-accent " +
  FOCUS;
const CODE =
  "flex h-5 w-10 items-center justify-center rounded-[4px] bg-lf-accent font-lf-mono text-xs";

export function DateRange({ value, onSelect, onCustom, open, onOpenChange }: DateRangeProps) {
  const [inner, setInner] = useState(false);
  const isOpen = open ?? inner;
  const setOpen = (v: boolean) => {
    setInner(v);
    onOpenChange?.(v);
  };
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
          <span className={CODE}>{value}</span>
          {PRESETS.find(([v]) => v === value)?.[1] ?? "Custom range"}
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          data-kesai-part="date-range"
          aria-label="Time range"
          align="end"
          sideOffset={4}
          collisionPadding={0}
          tabIndex={-1}
          // Focus lands on the popover; Arrow Down or Tab reaches the presets.
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            (e.currentTarget as HTMLElement).focus();
          }}
          onKeyDown={(e) => arrows(e, "[data-kesai-item]")}
          className={cn(
            "langfuse-ui z-50 rounded-[6px] border border-lf-border bg-lf-popover shadow-md outline-hidden",
            "w-72 p-1",
          )}
        >
          {PRESETS.map(([v, label]) => (
            <button
              key={v}
              type="button"
              data-kesai-item
              aria-pressed={v === value}
              onClick={() => {
                onSelect(v);
                setOpen(false);
              }}
              className={ROW}
            >
              <span className={CODE}>{v}</span>
              {label}
            </button>
          ))}
          <button type="button" data-kesai-item onClick={onCustom} className={ROW}>
            <span className={CODE}>
              <Calendar aria-hidden className="size-3" />
            </span>
            Select from calendar
          </button>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
