"use client";

import "@fontsource-variable/geist";
// SPDX-License-Identifier: Apache-2.0
// From Trigger.dev v4.9.3 (Apache-2.0); made standalone by Kesai Teardowns
//
// Copyright (c) Trigger.dev authors. Licensed under the Apache License, Version 2.0
// (http://www.apache.org/licenses/LICENSE-2.0). Modified by Kesai Teardowns: rewritten as a
// standalone component without Remix, the product's stores or its design-system package.
//
// The side menu's environment switcher; each environment keeps its own colour.

import { Popover } from "radix-ui";
import { useState } from "react";
import { Icon, type IconName } from "./triggerdev-environment-switcher-icons";

export interface Environment {
  id: string;
  name: string;
  icon: IconName;
  /** Tailwind text colour. */
  colour: string;
  /** Shows the branch chevron. */
  branches?: boolean;
}

export const ENVIRONMENTS: Environment[] = [
  { id: "dev", name: "Development", icon: "dev", colour: "text-pink-500", branches: true },
  { id: "staging", name: "Staging", icon: "staging", colour: "text-orange-400" },
  {
    id: "preview",
    name: "Preview",
    icon: "staging",
    colour: "text-blue-500 group-hover:text-blue-400",
    branches: true,
  },
  { id: "prod", name: "Production", icon: "prod", colour: "text-[#28bf5c]" },
];

export function EnvironmentSwitcher({
  environments = ENVIRONMENTS,
  value,
  onChange,
  open,
  onOpenChange,
}: {
  environments?: Environment[];
  value: string;
  onChange: (id: string) => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const [own, setOwn] = useState(false);
  const isOpen = open ?? own;
  const setOpen = (next: boolean) => {
    setOwn(next);
    onOpenChange?.(next);
  };
  const current = environments.find((e) => e.id === value) ?? environments[0];
  return (
    <Popover.Root open={isOpen} onOpenChange={setOpen}>
      <Popover.Trigger
        data-kesai-trigger=""
        className="flex w-56 flex h-[28.8px] w-full shrink-0 items-center gap-1.5 rounded-[3px] px-[6px] text-left text-[14.5px] leading-5 font-medium tracking-[-0.01em] text-[#d7d9dd] hover:bg-[#212327] focus-visible:outline focus-visible:rounded-[5px] focus-visible:-outline-offset-1 focus-visible:outline-[#826dff] [font-family:'Geist_Variable','Helvetica_Neue',Helvetica,Arial,sans-serif] antialiased"
      >
        {current ? (
          <Icon name={current.icon} className={`size-5 shrink-0 ${current.colour}`} />
        ) : null}
        <span className={current?.colour}>{current?.name}</span>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={4}
          aria-label="Environments"
          data-kesai-part="environment-switcher"
          className="flex w-56 flex-col gap-1 p-1 z-50 overflow-hidden rounded border border-[#272a2e] bg-[#1a1b1f] text-[#d7d9dd] shadow-md outline-hidden [font-family:'Geist_Variable','Helvetica_Neue',Helvetica,Arial,sans-serif] antialiased"
        >
          {environments.map((env, i) => (
            <button
              key={env.id}
              type="button"
              data-kesai-item=""
              data-kesai-target={i === 2 ? "hover" : undefined}
              aria-current={env.id === value}
              // As in the product, pointing at a row takes the focus ring off the first one.
              onMouseEnter={(e) => e.currentTarget.parentElement?.focus()}
              onClick={() => {
                onChange(env.id);
                setOpen(false);
              }}
              className="group flex h-[28.8px] w-full shrink-0 items-center gap-1.5 rounded-[3px] px-[6px] text-left text-[14.5px] leading-5 font-medium tracking-[-0.01em] text-[#d7d9dd] hover:bg-[#212327] focus-visible:outline focus-visible:rounded-[5px] focus-visible:-outline-offset-1 focus-visible:outline-[#826dff] aria-[current=true]:bg-[#212327] group"
            >
              <Icon name={env.icon} className={`size-5 shrink-0 ${env.colour}`} />
              <span className={`grow truncate ${env.colour}`}>{env.name}</span>
              {env.id === value ? (
                <Icon name="check" className="size-[18px] shrink-0" />
              ) : env.branches ? (
                <Icon name="chevron" className="size-[18px] shrink-0 text-[#878c99]" />
              ) : null}
            </button>
          ))}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
