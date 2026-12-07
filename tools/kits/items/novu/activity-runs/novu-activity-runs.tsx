"use client";

// SPDX-License-Identifier: MIT
// From Novu v3.21.0 (MIT); made standalone by Kesai Teardowns
//
// MIT License
//
// Copyright (c) 2019 Noti-fire Apps Ltd.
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
// Source: the workflow runs table (activity-table.tsx).
// Changed: made standalone with the dashboard's colours inline; accessible names added and muted
// text darkened to 4.5:1.
import {
  RiArrowDownSLine,
  RiArrowLeftSLine,
  RiArrowRightSLine,
  RiCheckboxCircleFill,
  RiErrorWarningFill,
  RiForbidFill,
  RiLoader3Line,
} from "react-icons/ri";
import { cn, RING, STEPS, type StepType } from "@/components/novu-ui";

export type RunStatus = "completed" | "pending" | "failed" | "merged";
export interface Run {
  id: string;
  workflow: string;
  subscriber: string;
  status: RunStatus;
  time: string;
  steps: { type: StepType; state: "done" | "active" | "failed" | "idle" }[];
}

export interface ActivityRunsProps {
  runs: Run[];
  selected?: string;
  onSelect?: (run: Run) => void;
}

const STATUS = {
  completed: { Icon: RiCheckboxCircleFill, color: "text-[#1fc16b]" },
  pending: { Icon: RiLoader3Line, color: "text-[#ff8547]" },
  failed: { Icon: RiErrorWarningFill, color: "text-[#fb3747]" },
  merged: { Icon: RiForbidFill, color: "text-[#525866]" },
};
const CHIP = {
  done: "border-[#99e3bb] bg-[#e9faf0] text-[#99e3bb]",
  active: "border-[#ffc9a3] bg-[#fff3eb] text-[#ffb27a]",
  failed: "border-[#fda4ac] bg-[#ffebec] text-[#fb6b77]",
  idle: "border-[#e1e4ea] bg-white text-[#cacfd8]",
};

export function ActivityRuns({ runs, selected, onSelect }: ActivityRunsProps) {
  const arrow = cn(
    "flex h-7 w-8 items-center justify-center p-1.5 text-[#525866] disabled:text-[#cacfd8]",
    RING,
  );
  return (
    <div data-kesai-part="activity-runs" className="novu-ui flex h-full w-full flex-col">
      <div className="w-full overflow-hidden rounded-lg border border-[rgba(105,120,150,0.2)] bg-white shadow-xs">
        <h2 className="flex h-8 items-center border-[rgba(105,120,150,0.2)] border-b bg-[#fafafa] px-2 font-medium text-[#0e121b] text-sm">
          Workflow runs
        </h2>
        <ul>
          {runs.map((run) => {
            const { Icon, color } = STATUS[run.status];
            return (
              <li key={run.id} className="border-[rgba(126,156,185,0.1)] border-b">
                <button
                  type="button"
                  data-kesai-item
                  data-kesai-target={
                    run.workflow === "Shipment delayed" && run.subscriber.startsWith("Priyanka")
                      ? "selected"
                      : undefined
                  }
                  aria-pressed={run.id === selected}
                  onClick={() => onSelect?.(run)}
                  className={cn(
                    "flex min-h-[67px] md:min-h-0 w-full md:h-[50.5px] cursor-pointer justify-between text-left hover:bg-[#fafafa]",
                    run.id === selected && "bg-[#fafafa]",
                    RING,
                    "focus-visible:ring-inset",
                  )}
                >
                  <span className="flex w-[168px] min-w-0 flex-col justify-center p-1.5 md:w-auto md:justify-start">
                    <span className="flex items-center gap-1 font-medium  text-[#0e121b] text-xs">
                      <Icon
                        aria-label={run.status}
                        role="img"
                        className={cn("size-4 shrink-0", color)}
                      />
                      {run.workflow}
                    </span>
                    <span className="text-[10px] leading-[14px]">
                      <span className="inline-block rounded-sm bg-[#fafafa] px-1.5 font-[family-name:JetBrains_Mono,monospace] text-[#6b7180]">
                        {run.id} • {run.subscriber}
                      </span>
                    </span>
                  </span>
                  <span className="hidden shrink-0 flex-col items-end p-1.5 md:flex">
                    <span className="mb-0.5 font-[family-name:JetBrains_Mono,monospace] text-[#6b7180] text-[11px] leading-normal">
                      {run.time}
                    </span>
                    <span className="flex items-center" aria-hidden>
                      {run.steps.map((step, i) => {
                        const S = STEPS[step.type].Icon;
                        return (
                          <span
                            key={i}
                            className={cn(
                              "-ml-2 flex size-5 items-center justify-center rounded-full border first:ml-0",
                              CHIP[step.state],
                            )}
                          >
                            <S className="size-2.5" />
                          </span>
                        );
                      })}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        <div className="flex items-center justify-between px-3 py-2">
          <span className="w-20" />
          <div className="flex items-center overflow-hidden rounded-lg border border-[#e1e4ea]">
            <button
              type="button"
              aria-label="Previous page"
              disabled
              className={cn(arrow, "border-[#e1e4ea] border-r")}
            >
              <RiArrowLeftSLine className="size-5" />
            </button>
            <button type="button" aria-label="Next page" className={cn(arrow, "cursor-pointer")}>
              <RiArrowRightSLine className="size-5" />
            </button>
          </div>
          <button
            type="button"
            className={cn(
              "flex h-7 w-20 cursor-pointer whitespace-nowrap items-center justify-between rounded-lg border border-[#e1e4ea] px-2.5 font-medium text-[#525866] text-xs",
              RING,
            )}
          >
            10 / page
            <RiArrowDownSLine aria-hidden className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
