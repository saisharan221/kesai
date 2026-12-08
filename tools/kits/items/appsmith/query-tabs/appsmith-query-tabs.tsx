"use client";

// SPDX-License-Identifier: Apache-2.0
// From Appsmith v2.7.3 (Apache-2.0); made standalone by Kesai Teardowns
//
// Copyright (c) 2021 Appsmith Inc.
//
// Licensed under the Apache License, Version 2.0 (the "License"); you may not use this file except
// in compliance with the License. You may obtain a copy of the License at
//
//     http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software distributed under the License
// is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express
// or implied. See the License for the specific language governing permissions and limitations.
//
// Source: app/client/src/components/editorComponents/EntityBottomTabs.tsx
// Changed: made standalone on Radix tabs with a plain table; the collapse button is named and the table scrolls from the keyboard.
import { Tabs } from "radix-ui";
import type { ReactNode } from "react";
import { RiArrowDownSLine, RiBracesLine } from "react-icons/ri";
import { cn, RING } from "@/components/appsmith-ui";

export interface QueryTabsProps {
  query: string;
  columns: string[];
  rows: string[][];
  panels?: Record<string, ReactNode>;
}

const NAMES = ["Datasource", "Response", "Logs", "Linter", "State"];

export function QueryTabs({ query, columns, rows, panels = {} }: QueryTabsProps) {
  return (
    <Tabs.Root data-kesai-part="query-tabs" defaultValue="Response" className="appsmith-ui h-[315px] w-full overflow-hidden bg-white pt-[3px] text-sm md:w-[1134px]">
      <div className="flex h-10 items-center border-[#cdd5df] border-b">
        <Tabs.List aria-label="Query output" className="flex h-full min-w-0 gap-3 overflow-x-auto px-1">
          {NAMES.map((name) => (
            <Tabs.Trigger
              key={name}
              value={name}
              data-kesai-target={name === "Response" ? "hover" : undefined}
              className={cn("h-full cursor-pointer border-transparent border-b-2 px-1 text-[#6a7585] data-[state=active]:border-[#c4480f] data-[state=active]:text-[#4c5664]", RING)}
            >
              {name}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
        <button type="button" aria-label="Collapse pane" className={cn("mr-2 ml-auto flex size-6 shrink-0 cursor-pointer items-center justify-center rounded", RING)}>
          <RiArrowDownSLine aria-hidden className="size-4" />
        </button>
      </div>
      <Tabs.Content value="Response" className="outline-none">
        <div className="flex h-10 items-center border-[#cdd5df] border-b pr-2 pl-3">
          <p className="mr-auto font-mono text-[13px]">
            <b>{query}.run():</b> {rows.length} records
          </p>
          <button type="button" className={cn("flex h-6 cursor-pointer items-center gap-1 rounded border border-[#cdd5df] px-2 font-medium text-xs max-md:hidden", RING)}>
            <RiBracesLine aria-hidden className="size-4" />
            Display on UI
          </button>
        </div>
        {/* biome-ignore lint/a11y/noNoninteractiveTabindex: a scroll area must be reachable */}
        <div tabIndex={0} role="region" aria-label="Result rows" className={cn("h-[232px] overflow-auto", RING)}>
          <table className="w-[1360px] table-fixed text-left">
            <thead>
              <tr className="h-[39px] border-[#f0f0f0] border-b bg-[#f8fafc]">
                {columns.map((c) => (
                  <th key={c} scope="col" className="px-5 font-normal">{c}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row[0]} className="h-[35px] border-[#f0f0f0] border-b">
                  {row.map((cell, i) => (
                    <td key={columns[i]} className="truncate px-5">{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Tabs.Content>
      {NAMES.filter((n) => n !== "Response").map((name) => (
        <Tabs.Content key={name} value={name} className="p-4">
          {panels[name] ?? <p>Nothing to show.</p>}
        </Tabs.Content>
      ))}
    </Tabs.Root>
  );
}
