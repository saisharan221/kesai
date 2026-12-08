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
// Source: app/client/src/pages/AppIDE/components/QueryAdd/QueryAddView.tsx
// Changed: made standalone with Remix and Simple Icons glyphs in place of the vendor logos; rows are buttons in labelled lists with a focus ring.
import { RiAddLine } from "react-icons/ri";
import { SiPostgresql } from "react-icons/si";
import { cn, RING } from "@/components/appsmith-ui";

const ICONS = {
  database: (
    <span aria-hidden="true" className="relative size-4">
      <span className="absolute inset-x-px inset-y-0 rounded-[40%] bg-[#336791]" />
      <SiPostgresql className="relative size-4 text-white" />
    </span>
  ),
  add: <RiAddLine aria-hidden className="size-4" />,
  rest: (
    <svg aria-hidden="true" viewBox="0 0 16 16" fill="#3a87ad" className="size-4">
      <path d="M4 13a3.5 3.5 0 0 1-.4-7A4.5 4.5 0 0 1 12 6.600 3.2 3.2 0 0 1 12 13Z" />
    </svg>
  ),
  graphql: (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      fill="none"
      stroke="#d64292"
      strokeWidth="1.2"
      className="size-4"
    >
      <path d="M8 1.5 13.6 4.75v6.5L8 14.5l-5.6-3.25v-6.5ZM8 1.5l5.6 9.750H2.4Z" />
    </svg>
  ),
  curl: (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      fill="none"
      stroke="#073b4c"
      strokeWidth="1.6"
      className="size-4"
    >
      <path d="M2 6v1.5M2 11v1.5M5 14 10 2M10 14 15 2" />
    </svg>
  ),
};

export interface PickerRow {
  label: string;
  icon: keyof typeof ICONS;
}

export interface NewQueryListProps {
  groups: { title: string; rows: PickerRow[] }[];
  onSelect?: (label: string) => void;
}

export function NewQueryList({ groups, onSelect }: NewQueryListProps) {
  return (
    <div
      data-kesai-part="new-query"
      className="appsmith-ui w-full max-w-[576px] bg-white text-sm md:h-[233px] md:w-[576px]"
    >
      {groups.map((group, i) => (
        <div key={group.title} className={cn(i > 0 && "mt-2 border-[#e3e8ef] border-t pt-3")}>
          <h2 className="h-[22px] text-[#6a7585] text-xs leading-[22px]">{group.title}</h2>
          <ul>
            {group.rows.map((row) => (
              <li key={row.label}>
                <button
                  type="button"
                  data-kesai-item
                  data-kesai-target={row.icon === "database" ? "hover" : undefined}
                  onClick={() => onSelect?.(row.label)}
                  className={cn(
                    "flex h-8 w-full cursor-pointer items-center gap-2 rounded px-2.5 text-left hover:bg-[#f1f5f9]",
                    RING,
                  )}
                >
                  {ICONS[row.icon]}
                  <span className="truncate">{row.label}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
