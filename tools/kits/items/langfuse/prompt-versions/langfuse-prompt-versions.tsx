"use client";

// SPDX-License-Identifier: MIT
// From Langfuse v4.94.0 (MIT); made standalone by Kesai Teardowns
//
// Copyright (c) 2023-2026 ClickHouse, Inc.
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
import { arrows, cn, FOCUS } from "@/components/langfuse-ui";

export interface PromptVersion {
  version: number;
  message: string;
  /** "07/12/2026, 18:55:47 by API" */
  meta: string;
  labels?: string[];
}

export interface PromptVersionsProps {
  versions: PromptVersion[];
  selected: number;
  onSelect: (version: number) => void;
}

const CHIP =
  "flex h-[19px] items-center gap-1 rounded-[4px] border px-1.5 font-lf-mono text-lf-label text-xs";

export function PromptVersions({ versions, selected, onSelect }: PromptVersionsProps) {
  return (
    <ul
      aria-label="Prompt versions"
      data-kesai-part="prompt-versions"
      onKeyDown={(e) => arrows(e, "[data-kesai-item]")}
      className="langfuse-ui h-[417px] w-[284px] overflow-y-auto bg-lf-background pl-5 [scrollbar-width:none]"
    >
      {versions.map((v) => (
        <li key={v.version} className="h-[85px]">
          <button
            type="button"
            data-kesai-item
            aria-current={selected === v.version ? "true" : undefined}
            onClick={() => onSelect(v.version)}
            className={cn(
              "relative flex h-[77px] w-[264px] cursor-pointer flex-col justify-start rounded-[4px] pt-2 pl-2 text-left",
              selected === v.version && "bg-lf-selected",
              FOCUS,
            )}
          >
            <span
              aria-hidden
              className="absolute top-[13px] -left-3.5 size-1.5 rounded-full bg-lf-faint"
            />
            <span
              aria-hidden
              className="absolute top-[23px] bottom-[-17px] -left-3 border-lf-line border-l border-dashed"
            />
            <span className="flex gap-1">
              <span className={cn(CHIP, "border-lf-border")}># {v.version}</span>
              {v.labels?.map((l) => (
                <span key={l} className={cn(CHIP, "border-transparent bg-lf-chip")}>
                  {l === "production" ? (
                    <span aria-hidden className="size-1.5 rounded-full bg-lf-live" />
                  ) : null}
                  {l}
                </span>
              ))}
            </span>
            <span className="mt-1.5 block truncate text-lf-muted text-xs leading-[18px]">
              {v.message}
            </span>
            <span className="block truncate text-lf-muted text-xs leading-[18px]">{v.meta}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
