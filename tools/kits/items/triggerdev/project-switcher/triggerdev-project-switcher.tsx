"use client";

import "@fontsource-variable/geist";
// SPDX-License-Identifier: Apache-2.0
// From Trigger.dev v4.9.3 (Apache-2.0); made standalone by Kesai Teardowns
//
// Copyright (c) Trigger.dev authors. Licensed under the Apache License, Version 2.0
// (http://www.apache.org/licenses/LICENSE-2.0). Modified by Kesai Teardowns: rewritten as a
// standalone component without Remix, the product's stores or its design-system package.
//
// The side menu's project switcher: actions above the organisation's projects.

import { Popover } from "radix-ui";
import { useState } from "react";
import { Icon, type IconName } from "./triggerdev-project-switcher-icons";

export interface Project {
  id: string;
  name: string;
}

export function ProjectSwitcher({
  projects,
  value,
  onChange,
  onAction,
  open,
  onOpenChange,
}: {
  projects: Project[];
  value: string;
  onChange: (id: string) => void;
  onAction?: (action: "new" | "settings" | "copy-ref") => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const [own, setOwn] = useState(false);
  const isOpen = open ?? own;
  const setOpen = (next: boolean) => {
    setOwn(next);
    onOpenChange?.(next);
  };
  const actions: { id: "new" | "settings" | "copy-ref"; label: string; icon: IconName }[] = [
    { id: "new", label: "New project", icon: "plus" },
    { id: "settings", label: "Project settings", icon: "settings" },
    { id: "copy-ref", label: "Copy project ref", icon: "clipboard" },
  ];
  return (
    <Popover.Root open={isOpen} onOpenChange={setOpen}>
      <Popover.Trigger
        data-kesai-trigger=""
        className="flex w-56 flex h-[28.8px] w-full shrink-0 items-center gap-1.5 rounded-[3px] px-[6px] text-left text-[14.5px] leading-5 font-medium tracking-[-0.002em] text-[#d7d9dd] hover:bg-[#212327] focus-visible:outline focus-visible:rounded-[5px] focus-visible:-outline-offset-1 focus-visible:outline-[#826dff] [font-family:'Geist_Variable','Helvetica_Neue',Helvetica,Arial,sans-serif] antialiased"
      >
        <Icon name="folder" className="size-5 shrink-0" />
        {projects.find((p) => p.id === value)?.name}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={4}
          aria-label="Projects"
          data-kesai-part="project-switcher"
          onOpenAutoFocus={(event) => {
            // The product's first button is Copy project ref (the two above are links).
            event.preventDefault();
            (event.currentTarget as HTMLElement)
              .querySelector<HTMLElement>("[data-kesai-target]")
              ?.focus();
          }}
          className="w-56 z-50 overflow-hidden rounded border border-[#272a2e] bg-[#1a1b1f] text-[#d7d9dd] shadow-md outline-hidden [font-family:'Geist_Variable','Helvetica_Neue',Helvetica,Arial,sans-serif] antialiased"
        >
          <div className="flex flex-col gap-1 px-1 pt-1 pb-1.5">
            {actions.map((action, i) => (
              <button
                key={action.id}
                type="button"
                data-kesai-item=""
                data-kesai-target={i === 2 ? "hover" : undefined}
                onClick={() => {
                  onAction?.(action.id);
                  setOpen(false);
                }}
                className="flex h-[28.8px] w-full shrink-0 items-center gap-1.5 rounded-[3px] px-[6px] text-left text-[14.5px] leading-5 font-medium tracking-[-0.002em] text-[#d7d9dd] hover:bg-[#212327] focus-visible:outline focus-visible:rounded-[5px] focus-visible:-outline-offset-1 focus-visible:outline-[#826dff]"
              >
                <Icon name={action.icon} className="size-5 shrink-0 text-[#878c99]" />
                {action.label}
              </button>
            ))}
          </div>
          <div className="flex flex-col gap-1 border-t border-[#272a2e] p-1">
            {projects.map((project) => (
              <button
                key={project.id}
                type="button"
                data-kesai-item=""
                aria-current={project.id === value}
                onClick={() => {
                  onChange(project.id);
                  setOpen(false);
                }}
                className="flex h-[28.8px] w-full shrink-0 items-center gap-1.5 rounded-[3px] px-[6px] text-left text-[14.5px] leading-5 font-medium tracking-[-0.002em] text-[#d7d9dd] hover:bg-[#212327] focus-visible:outline focus-visible:rounded-[5px] focus-visible:-outline-offset-1 focus-visible:outline-[#826dff] aria-[current=true]:bg-[#212327] pb-0.5"
              >
                <Icon
                  name={project.id === value ? "folderOpen" : "folder"}
                  className="size-5 shrink-0 text-indigo-500"
                />
                <span className="grow truncate">{project.name}</span>
                {project.id === value ? (
                  <Icon name="check" className="size-[18px] shrink-0" />
                ) : null}
              </button>
            ))}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
