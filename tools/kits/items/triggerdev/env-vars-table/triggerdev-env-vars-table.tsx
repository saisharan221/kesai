"use client";

import "@fontsource-variable/geist";
// SPDX-License-Identifier: Apache-2.0
// From Trigger.dev v4.9.3 (Apache-2.0); made standalone by Kesai Teardowns
//
// Copyright (c) Trigger.dev authors. Licensed under the Apache License, Version 2.0
// (http://www.apache.org/licenses/LICENSE-2.0). Modified by Kesai Teardowns: rewritten as a
// standalone component without Remix, the product's stores or its design-system package.
//
// The environment variables table: keys, hidden secret values, environment and last change.

import { useState } from "react";
import { Icon } from "./triggerdev-env-vars-table-icons";

export interface EnvVar {
  key: string;
  environment: string;
  updated: string;
  updatedBy: string;
}

export function EnvVarsTable({
  variables,
  onOpen,
  onCopyKey,
}: {
  variables: EnvVar[];
  onOpen?: (variable: EnvVar) => void;
  onCopyKey?: (key: string) => void;
}) {
  const [picked, setPicked] = useState<string[]>([]);
  const all = picked.length === variables.length && variables.length > 0;
  return (
    <section
      aria-label="Environment variables"
      data-kesai-part="env-vars-table"
      className="w-full overflow-x-auto border-t border-[#272a2e] bg-[#15171a] whitespace-nowrap text-[#878c99] [font-family:'Geist_Variable','Helvetica_Neue',Helvetica,Arial,sans-serif] antialiased"
    >
      <table className="w-full min-w-[880px] border-collapse">
        <thead>
          <tr className="h-[42px] border-b border-[#272a2e]">
            <th className="w-0 pl-3 text-left">
              <input
                type="checkbox"
                aria-label="Select all"
                checked={all}
                onChange={() => setPicked(all ? [] : variables.map((v) => v.key))}
                className="size-4 appearance-none rounded-sm border border-[#3b3e45] bg-transparent checked:bg-indigo-500 focus-visible:outline focus-visible:-outline-offset-1 focus-visible:outline-[#826dff]"
              />
            </th>
            <th className="w-[25%] px-3 py-2.5 pb-3 text-left text-sm font-medium text-[#d7d9dd]">
              Key
            </th>
            <th className="w-[37%] px-3 py-2.5 pb-3 text-left text-sm font-medium text-[#d7d9dd] pl-0">
              Value
            </th>
            <th className="w-[15%] px-3 py-2.5 pb-3 text-left text-sm font-medium text-[#d7d9dd]">
              <span className="flex items-center gap-1">
                Environment <Icon name="info" className="size-4 text-[#878c99]" />
              </span>
            </th>
            <th className="w-[22%] px-3 py-2.5 pb-3 text-left text-sm font-medium text-[#d7d9dd]">
              <span className="flex items-center gap-1">
                Updated <Icon name="sort" className="ml-1 size-4 text-[#878c99]" />
              </span>
            </th>
            <th className="w-6">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {variables.map((v, i) => (
            <tr
              key={v.key}
              data-kesai-item=""
              data-kesai-target={i === 2 ? "hover" : undefined}
              className="group h-12 border-b border-[#3b3e45]/60 text-xs hover:bg-[#1a1b1f]"
            >
              <td className="pl-3">
                <input
                  type="checkbox"
                  aria-label={`Select ${v.key}`}
                  checked={picked.includes(v.key)}
                  onChange={() =>
                    setPicked((p) =>
                      p.includes(v.key) ? p.filter((k) => k !== v.key) : [...p, v.key],
                    )
                  }
                  className="size-4 appearance-none rounded-sm border border-[#3b3e45] bg-transparent checked:bg-indigo-500 focus-visible:outline focus-visible:-outline-offset-1 focus-visible:outline-[#826dff]"
                />
              </td>
              <td className="px-3">
                <span className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onOpen?.(v)}
                    className="rounded-sm font-mono focus-visible:outline focus-visible:-outline-offset-1 focus-visible:outline-[#826dff]"
                  >
                    {v.key}
                  </button>
                  <button
                    type="button"
                    aria-label={`Copy ${v.key}`}
                    onClick={() =>
                      onCopyKey ? onCopyKey(v.key) : navigator.clipboard?.writeText(v.key)
                    }
                    className="grid size-6 place-items-center rounded border border-[#3b3e45] bg-[#212327] opacity-0 group-hover:opacity-100 focus-visible:opacity-100 max-md:opacity-100 focus-visible:outline focus-visible:-outline-offset-1 focus-visible:outline-[#826dff]"
                  >
                    <Icon name="copy" className="size-3.5" />
                  </button>
                </span>
              </td>
              <td>
                <span className="flex items-center gap-1">
                  <Icon name="lock" className="size-3" />
                  Secret
                </span>
              </td>
              <td className="px-3">
                <span className="flex items-center gap-1.5 text-sm text-[#28bf5c]">
                  <Icon name="prod" className="size-[18px]" />
                  {v.environment}
                </span>
              </td>
              <td className="px-3 text-sm">
                <span className="flex items-center gap-3 tabular-nums">
                  {v.updated}
                  <span className="flex items-center gap-2">
                    <Icon name="user" className="size-5" />
                    {v.updatedBy}
                  </span>
                </span>
              </td>
              <td />
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
