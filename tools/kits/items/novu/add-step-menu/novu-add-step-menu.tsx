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
// Source: the add step menu (add-step-menu.tsx) on the popover primitive.
// Changed: made standalone with the dashboard's colours inline; accessible names added and muted
// text darkened to 4.5:1.
import { Popover } from "radix-ui";
import { type KeyboardEvent, useState } from "react";
import { RiAddLine } from "react-icons/ri";
import { cn, RING, STEPS, type StepType } from "@/components/novu-ui";

export interface AddStepMenuProps {
  onAdd: (type: StepType) => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

const AS_CHILD = { asChild: true } as const;
const GROUPS: { title: string; types: StepType[] }[] = [
  { title: "Channels", types: ["email", "in_app", "push", "chat", "sms"] },
  { title: "Actions", types: ["delay", "digest", "throttle", "http_request"] },
];

function walk(e: KeyboardEvent<HTMLElement>) {
  if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
  e.preventDefault();
  const stops = [...e.currentTarget.querySelectorAll<HTMLElement>("[data-kesai-item]")];
  const at = stops.indexOf(document.activeElement as HTMLElement);
  stops[(at + (e.key === "ArrowDown" ? 1 : -1) + stops.length) % stops.length]?.focus();
}

export function AddStepMenu({ onAdd, open, onOpenChange }: AddStepMenuProps) {
  const [inner, setInner] = useState(false);
  const setOpen = (v: boolean) => {
    setInner(v);
    onOpenChange?.(v);
  };
  return (
    <Popover.Root open={open ?? inner} onOpenChange={setOpen}>
      <Popover.Trigger {...AS_CHILD}>
        <button
          type="button"
          data-kesai-trigger
          aria-label="Add step"
          className={cn(
            "flex size-[18px] cursor-pointer items-center justify-center rounded-md border border-[#e1e4ea] bg-white text-[#525866]",
            RING,
          )}
        >
          <RiAddLine aria-hidden className="size-3.5" />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          data-kesai-part="add-step-menu"
          aria-label="Add step"
          side="right"
          sideOffset={4}
          onKeyDown={walk}
          onOpenAutoFocus={(e) => {
            // Focus the menu itself: arrows or Tab then walk the steps.
            e.preventDefault();
            (e.target as HTMLElement).focus();
          }}
          className="novu-ui z-50 flex w-72 flex-col overflow-auto rounded-lg border border-[#f5f5f5] bg-white shadow-md outline-none"
        >
          {GROUPS.map((group) => (
            <div key={group.title} className="flex flex-col">
              <span className="border-[rgba(126,156,185,0.1)] border-b bg-[rgba(176,176,176,0.05)] p-1.5 text-[#6b7180] text-xs uppercase">
                {group.title}
              </span>
              <div className="flex flex-col gap-1 p-1">
                {group.types.map((type) => {
                  const { Icon, color, label } = STEPS[type];
                  return (
                    <button
                      key={type}
                      type="button"
                      data-kesai-item
                      data-kesai-target={type === "email" ? "hover" : undefined}
                      onClick={() => {
                        onAdd(type);
                        setOpen(false);
                      }}
                      className={cn(
                        "flex cursor-pointer items-center gap-2 rounded-lg p-1.5 text-left text-[#525866] shadow-xs hover:bg-[#f5f5f5]",
                        RING,
                        "focus-visible:ring-inset",
                      )}
                    >
                      <span
                        aria-hidden
                        className="flex size-6 items-center justify-center rounded-md bg-[rgba(176,176,176,0.05)] p-1 opacity-40"
                        style={{ color }}
                      >
                        <Icon className="size-4" />
                      </span>
                      <span className="text-xs">{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
