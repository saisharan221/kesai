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
// Source: app/client/src/components/common/Card.tsx
// Changed: made standalone with the colours inline; tiles are buttons, every control has a name, the heading is an h1.
import {
  RiArrowDownSLine,
  RiBriefcaseFill,
  RiEditLine,
  RiMoreFill,
  RiRocketLine,
  RiShareLine,
  RiStarLine,
} from "react-icons/ri";
import { cn, RING } from "@/components/appsmith-ui";

export interface AppTile {
  id: string;
  name: string;
  color: string;
  edited: string;
  icon?: boolean;
}

export interface AppCardsProps {
  workspace: string;
  initial: string;
  apps: AppTile[];
  onOpen?: (id: string) => void;
}

const BUTTON = "flex h-9 cursor-pointer items-center gap-2 rounded border px-3 font-semibold";

export function AppCards({ workspace, initial, apps, onOpen }: AppCardsProps) {
  return (
    <section
      data-kesai-part="app-cards"
      aria-label={workspace}
      className="appsmith-ui h-[586px] w-full bg-white px-4 text-sm md:h-[299px] md:px-6"
    >
      <div className="flex h-[42px] items-center md:h-[84px]">
        <h1 className="mr-auto font-semibold text-2xl text-[#202939]">{workspace}</h1>
        <span className="mr-6 flex size-6 items-center justify-center rounded-full bg-[#f1f5f9] text-xs">
          {initial}
        </span>
        <button type="button" className={cn(BUTTON, "mr-2 border-[#cdd5df] max-md:hidden", RING)}>
          <RiShareLine aria-hidden className="size-4" />
          Share
        </button>
        <button
          type="button"
          className={cn(
            BUTTON,
            "mr-2 border-[#c4480f] bg-[#c4480f] text-white max-md:hidden",
            RING,
          )}
        >
          Create new
          <RiArrowDownSLine aria-hidden className="size-4" />
        </button>
        <button
          type="button"
          aria-label="Workspace options"
          className={cn(
            "flex size-9 cursor-pointer items-center justify-center rounded max-md:hidden",
            RING,
          )}
        >
          <RiMoreFill aria-hidden className="size-4" />
        </button>
      </div>
      <h2 className="font-semibold text-[#202939] text-base leading-6">Applications</h2>
      <ul className="mt-[18px] md:mt-2.5 flex flex-col gap-[11px] md:flex-row md:gap-3">
        {apps.map((app, i) => (
          <li
            key={app.id}
            data-kesai-item
            data-kesai-target={i === 0 ? "hover" : undefined}
            className="group relative w-full px-1.5 md:w-[241px] md:py-1.5 md:pr-[18px]"
          >
            <button
              type="button"
              onClick={() => onOpen?.(app.id)}
              className={cn(
                "relative block h-[125px] w-full cursor-pointer rounded text-left md:h-[113px] ",
                RING,
              )}
              style={{ backgroundColor: app.color }}
            >
              <span className="block truncate px-4 pr-16 font-medium text-[#202939] text-base">
                {app.name}
              </span>
              {app.icon && (
                <span
                  aria-hidden
                  className="absolute top-1/2 right-4 flex size-[50px] -translate-y-1/2 items-center justify-center rounded-full bg-white shadow-[0_2px_16px_rgba(0,0,0,0.07)]"
                >
                  <RiBriefcaseFill className="size-[26px]" />
                </span>
              )}
            </button>
            <span className="pointer-events-none absolute inset-x-1.5 top-1.5 flex h-[113px] items-center justify-center gap-2 rounded bg-white/50 opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 max-md:hidden md:right-[18px]">
              <button
                type="button"
                onClick={() => onOpen?.(app.id)}
                className={cn(
                  "pointer-events-auto flex h-9 cursor-pointer items-center gap-2 rounded bg-[#c4480f] px-3 font-semibold text-white",
                  RING,
                )}
              >
                <RiEditLine aria-hidden className="size-4" />
                Edit
              </button>
              <button
                type="button"
                className={cn(
                  "pointer-events-auto flex h-9 cursor-pointer items-center gap-2 rounded border border-[#cdd5df] bg-white px-3 font-semibold",
                  RING,
                )}
              >
                <RiRocketLine aria-hidden className="size-4" />
                Launch
              </button>
            </span>
            <button
              type="button"
              aria-label={`Favorite ${app.name}`}
              className={cn(
                "absolute top-2 left-3.5 flex size-5 md:top-3.5 cursor-pointer items-center justify-center rounded-full bg-white/90",
                RING,
              )}
            >
              <RiStarLine aria-hidden className="size-4" />
            </button>
            <div className="flex h-[38px] items-center justify-between text-[#6a7585] text-[13px]">
              <span className="truncate">{app.edited}</span>
              <button
                type="button"
                aria-label={`${app.name} options`}
                className={cn(
                  "flex max-md:hidden size-6 cursor-pointer items-center justify-center rounded text-[#4c5664]",
                  RING,
                )}
              >
                <RiMoreFill aria-hidden className="size-4" />
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
