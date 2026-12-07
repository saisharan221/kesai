"use client";

import "@fontsource-variable/geist";
// SPDX-License-Identifier: Apache-2.0
// From Trigger.dev v4.9.3 (Apache-2.0); made standalone by Kesai Teardowns
//
// Copyright (c) Trigger.dev authors. Licensed under the Apache License, Version 2.0
// (http://www.apache.org/licenses/LICENSE-2.0). Modified by Kesai Teardowns: rewritten as a
// standalone component without Remix, the product's stores or its design-system package.
//
// The dashboard's side menu: switchers above grouped, collapsible links.

import { useState } from "react";
import { Icon, type IconName } from "./triggerdev-side-menu-icons";

export interface MenuLink {
  label: string;
  icon: IconName;
  href?: string;
  /** Icon colour while active. */
  colour?: string;
}
export interface MenuSection {
  title?: string;
  links: MenuLink[];
}

export const SECTIONS: MenuSection[] = [
  {
    links: [
      { label: "Tasks", icon: "tasks", colour: "text-blue-500" },
      { label: "Runs", icon: "runs", colour: "text-indigo-500" },
      { label: "Sessions", icon: "sessions" },
    ],
  },
  {
    title: "Deployments",
    links: [
      { label: "Deploys", icon: "deploys" },
      { label: "Preview branches", icon: "branches" },
      { label: "Regions", icon: "regions" },
      { label: "Session upgrades", icon: "upgrades" },
    ],
  },
  {
    title: "Security",
    links: [
      { label: "API keys", icon: "keys" },
      { label: "Environment variables", icon: "envvars" },
    ],
  },
  {
    title: "Manage",
    links: [
      { label: "Waitpoint tokens", icon: "tokens" },
      { label: "Batches", icon: "batches" },
      { label: "Bulk actions", icon: "bulk" },
      { label: "Alerts", icon: "alerts" },
      { label: "Limits", icon: "limits" },
      { label: "Integrations", icon: "integrations" },
    ],
  },
];

const ROW =
  "flex h-8 w-full shrink-0 items-center gap-1.5 rounded pr-1 pl-[7px] text-left text-[14.5px] font-medium tracking-[-0.01em] hover:bg-[#212327] focus-visible:outline focus-visible:-outline-offset-1 focus-visible:outline-[#826dff]";

export function SideMenu({
  organisation,
  project,
  environment = "Production",
  sections = SECTIONS,
  active,
  onNavigate,
  onSwitch,
}: {
  organisation: string;
  project: string;
  environment?: string;
  sections?: MenuSection[];
  active?: string;
  onNavigate?: (link: MenuLink) => void;
  onSwitch?: (what: "organisation" | "account" | "project" | "environment" | "help") => void;
}) {
  const [closed, setClosed] = useState<string[]>([]);
  return (
    <nav
      aria-label="Main"
      data-kesai-part="side-menu"
      className="grid h-full w-[223px] grid-cols-[100%] grid-rows-[40px_auto_1fr_auto] overflow-hidden border-r border-[#272a2e] bg-[#1a1b1f] text-[#878c99] [font-family:'Geist_Variable','Helvetica_Neue',Helvetica,Arial,sans-serif] antialiased"
    >
      <div className="flex min-w-0 items-center p-1">
        <button
          type="button"
          data-kesai-item=""
          onClick={() => onSwitch?.("organisation")}
          className={`${ROW} min-w-0 flex-1`}
        >
          <span className="grid size-5 place-items-center rounded-[10%] bg-indigo-500 text-xs font-bold text-white">
            {organisation.slice(0, 2)}
          </span>
          <span className="truncate text-[#d7d9dd]">{organisation}</span>
        </button>
        <button
          type="button"
          data-kesai-item=""
          aria-label="Account"
          onClick={() => onSwitch?.("account")}
          className="grid size-8 shrink-0 place-items-center rounded hover:bg-[#212327] focus-visible:outline focus-visible:-outline-offset-1 focus-visible:outline-[#826dff]"
        >
          <Icon name="account" className="size-5" />
        </button>
      </div>
      <div className="mx-0 border-b border-[#272a2e] px-2.5 pt-1 pb-2.5">
        <h2 className="flex h-4 items-center pl-1.5 text-xs">Project</h2>
        <div className="mt-1 flex flex-col gap-1">
          <button
            type="button"
            data-kesai-item=""
            onClick={() => onSwitch?.("project")}
            className={`${ROW} border border-[#272a2e] pl-1.5 text-[#d7d9dd]`}
          >
            <Icon name="folder" className="size-5 shrink-0" />
            <span className="truncate">{project}</span>
          </button>
          <button
            type="button"
            data-kesai-item=""
            onClick={() => onSwitch?.("environment")}
            className={`${ROW} text-[#28bf5c]`}
          >
            <Icon name="prod" className="size-5 shrink-0" />
            <span className="truncate">{environment}</span>
          </button>
        </div>
      </div>
      <div className="min-h-0 overflow-y-auto pt-2.5 pr-2 pl-2.5">
        <div className="mb-6 flex flex-col gap-4">
          {sections.map((section, s) => {
            const title = section.title;
            const hidden = title ? closed.includes(title) : false;
            return (
              <div key={title ?? s}>
                {title ? (
                  <button
                    type="button"
                    data-kesai-item=""
                    aria-expanded={!hidden}
                    onClick={() =>
                      setClosed((c) => (hidden ? c.filter((t) => t !== title) : [...c, title]))
                    }
                    className="flex h-6 w-full items-center gap-1 rounded-sm pl-1.5 text-xs hover:text-[#d7d9dd] focus-visible:outline focus-visible:-outline-offset-1 focus-visible:outline-[#826dff]"
                  >
                    {title}
                    <Icon name="caret" className={`size-2 ${hidden ? "-rotate-90" : ""}`} />
                  </button>
                ) : null}
                {hidden
                  ? null
                  : section.links.map((link) => {
                      const on = link.label === active;
                      return (
                        <a
                          key={link.label}
                          href={link.href ?? "#"}
                          data-kesai-item=""
                          data-kesai-target={link.label === "Batches" ? "hover" : undefined}
                          aria-current={on ? "page" : undefined}
                          onClick={(e) => {
                            if (!link.href) e.preventDefault();
                            onNavigate?.(link);
                          }}
                          className={`${ROW} gap-2 ${on ? "bg-[#272a2e] text-[#d7d9dd]" : "hover:text-[#d7d9dd]"}`}
                        >
                          <Icon
                            name={link.icon}
                            className={`size-5 shrink-0 ${on ? (link.colour ?? "") : ""}`}
                          />
                          <span className="truncate">{link.label}</span>
                        </a>
                      );
                    })}
              </div>
            );
          })}
        </div>
      </div>
      <div className="flex items-center justify-between p-1">
        <button
          type="button"
          data-kesai-item=""
          onClick={() => onSwitch?.("help")}
          className={`${ROW} w-[182px]`}
        >
          <Icon name="help" className="size-5 text-[#28bf5c]" />
          <span className="text-[#d7d9dd]">Help &amp; Feedback</span>
        </button>
        <span className="grid size-8 place-items-center">
          <Icon name="collapse" className="size-5" />
        </span>
      </div>
    </nav>
  );
}
