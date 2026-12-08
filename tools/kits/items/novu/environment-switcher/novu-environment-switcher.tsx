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
// Source: the environment dropdown (environment-dropdown.tsx) on the select primitive.
// Changed: made standalone with the dashboard's colours inline; accessible names added and muted
// text darkened to 4.5:1.
import { Select } from "radix-ui";
import { RiCheckLine, RiExpandUpDownLine, RiTerminalFill } from "react-icons/ri";
import { cn, RING } from "@/components/novu-ui";

export interface Environment {
  id: string;
  name: string;
  /** A live environment is listed under its own label. */
  live?: boolean;
  color: string;
}

export interface EnvironmentSwitcherProps {
  environments: Environment[];
  value: string;
  onValueChange: (id: string) => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

const PORTAL = { position: "popper", sideOffset: 4 } as const;
const AS_CHILD = { asChild: true } as const;

function Mark({ color, className }: { color: string; className: string }) {
  return (
    <span
      aria-hidden
      className={cn("flex items-center justify-center rounded-[6px] border p-1", className)}
      style={{ backgroundColor: `${color}1a`, borderColor: color, color }}
    >
      <RiTerminalFill className={className === "size-5" ? "size-2.5 shrink-0" : "size-4"} />
    </span>
  );
}

export function EnvironmentSwitcher({
  environments,
  value,
  onValueChange,
  open,
  onOpenChange,
}: EnvironmentSwitcherProps) {
  const current = environments.find((e) => e.id === value) ?? environments[0];
  const row = (env: Environment) => (
    <Select.Item
      key={env.id}
      value={env.id}
      data-kesai-item
      data-kesai-target={env.live ? "hover" : undefined}
      className="relative flex w-full cursor-default select-none items-center rounded-sm py-1.5 pr-8 pl-2 text-sm outline-none data-[highlighted]:bg-[#f5f5f5]"
    >
      <span className="absolute right-2 flex size-3.5 items-center justify-center">
        <Select.ItemIndicator>
          <RiCheckLine aria-hidden className="size-3.5" />
        </Select.ItemIndicator>
      </span>
      <span className="flex items-center gap-2">
        <Mark color={env.color} className="size-5" />
        <Select.ItemText>
          <span className="max-w-[190px] truncate font-medium">{env.name}</span>
        </Select.ItemText>
      </span>
    </Select.Item>
  );
  return (
    <Select.Root
      value={value}
      onValueChange={onValueChange}
      open={open}
      onOpenChange={onOpenChange}
    >
      <Select.Trigger
        data-kesai-trigger
        aria-label="Environment"
        className={cn(
          "novu-ui flex h-9 w-full cursor-pointer items-center justify-between rounded-lg border border-[#e1e4ea] bg-white p-1.5 text-sm shadow-sm",
          RING,
        )}
      >
        <span className="flex items-center gap-2">
          <Mark color={current.color} className="size-6" />
          <span className="font-medium">{current.name}</span>
        </span>
        <Select.Icon {...AS_CHILD}>
          <RiExpandUpDownLine aria-hidden className="size-4 opacity-50" />
        </Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Content
          {...PORTAL}
          data-kesai-part="environment-switcher"
          aria-label="Environments"
          className="novu-ui z-50 w-[var(--radix-select-trigger-width)] min-w-[253px] overflow-hidden rounded-md border border-[#ebebeb] bg-white text-[#525866] shadow-md"
        >
          <Select.Viewport className="p-1 text-[#525866]">
            {environments.filter((e) => !e.live).map(row)}
            <Select.Group>
              <Select.Label className="flex h-[24px] w-full items-center gap-2.5 font-medium text-[#6b7180] text-[11px] uppercase tracking-wider before:h-px before:flex-1 before:bg-[#e1e4ea] after:h-px after:flex-1 after:bg-[#e1e4ea]">
                Live Environments
              </Select.Label>
              {environments.filter((e) => e.live).map(row)}
            </Select.Group>
          </Select.Viewport>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  );
}
