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
// Changed: made standalone with Remix icons in place of the vendor logos; rows are buttons in labelled lists with a focus ring.
import { RiAddLine, RiCloudFill, RiCodeSSlashLine, RiDatabase2Line, RiNodeTree } from "react-icons/ri";
import { cn, RING } from "@/components/appsmith-ui";

const ICONS = {
  database: <RiDatabase2Line aria-hidden className="size-4 text-[#336791]" />,
  add: <RiAddLine aria-hidden className="size-4" />,
  rest: <RiCloudFill aria-hidden className="size-4 text-[#2f7fb5]" />,
  graphql: <RiNodeTree aria-hidden className="size-4 text-[#d6249f]" />,
  curl: <RiCodeSSlashLine aria-hidden className="size-4" />,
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
    <div data-kesai-part="new-query" className="appsmith-ui w-full max-w-[576px] bg-white text-sm md:h-[233px] md:w-[576px]">
      {groups.map((group, i) => (
        <div key={group.title} className={cn(i > 0 && "mt-3 border-[#e3e8ef] border-t pt-[11px]")}>
          <h2 className="h-[22px] text-[#6a7585] text-xs leading-[18px]">{group.title}</h2>
          <ul>
            {group.rows.map((row) => (
              <li key={row.label}>
                <button
                  type="button"
                  data-kesai-item
                  data-kesai-target={row.icon === "database" ? "hover" : undefined}
                  onClick={() => onSelect?.(row.label)}
                  className={cn("flex h-8 w-full cursor-pointer items-center gap-2 rounded px-2 text-left hover:bg-[#f1f5f9]", RING)}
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
