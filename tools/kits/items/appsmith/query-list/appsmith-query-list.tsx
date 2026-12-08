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
// Source: app/client/src/pages/AppIDE/components/QueryExplorer/QuerySegmentList.tsx
// Changed: made standalone with a Remix database icon in place of the vendor logo; rows are buttons with a focus ring.
import { useState } from "react";
import { RiDatabase2Line } from "react-icons/ri";
import { cn, RING } from "@/components/appsmith-ui";

export interface QueryGroup {
  datasource: string;
  queries: string[];
}

export interface QueryListProps {
  groups: QueryGroup[];
  defaultSelected?: string;
  onSelect?: (name: string) => void;
}

export function QueryList({ groups, defaultSelected, onSelect }: QueryListProps) {
  const [selected, setSelected] = useState(defaultSelected);
  return (
    <nav data-kesai-part="query-list" aria-label="Queries" className="appsmith-ui h-[214px] w-[238px] overflow-auto bg-white text-sm">
      {groups.map((group) => (
        <div key={group.datasource}>
          <h2 className="h-[22px] text-[#6a7585] text-xs leading-[18px]">{group.datasource}</h2>
          <ul>
            {group.queries.map((name) => (
              <li key={name}>
                <button
                  type="button"
                  data-kesai-item
                  data-kesai-target={name === "UpdateQuery" ? "hover" : undefined}
                  aria-current={selected === name ? "page" : undefined}
                  onClick={() => {
                    setSelected(name);
                    onSelect?.(name);
                  }}
                  className={cn("flex h-8 w-full cursor-pointer items-center gap-2 rounded px-2 text-left hover:bg-[#f1f5f9] aria-[current=page]:bg-[#e3e8ef]", RING)}
                >
                  <RiDatabase2Line aria-hidden className="size-4 shrink-0 text-[#336791]" />
                  <span className="truncate">{name}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}
