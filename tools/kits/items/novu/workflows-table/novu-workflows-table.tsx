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
// Source: the workflows list (workflow-list.tsx, workflow-row.tsx).
// Changed: made standalone with the dashboard's colours inline; accessible names added and muted
// text darkened to 4.5:1.
import {
  RiArrowDownSLine,
  RiArrowLeftSLine,
  RiArrowRightSLine,
  RiCheckboxCircleFill,
  RiExpandUpDownLine,
  RiMore2Fill,
  RiPauseCircleLine,
  RiRouteFill,
} from "react-icons/ri";
import { cn, RING, STEPS, type StepType } from "@/components/novu-ui";

export interface Workflow {
  id: string;
  name: string;
  steps: StepType[];
  tags: string[];
  active: boolean;
  lastTriggered: string;
  lastUpdated: string;
}

export interface WorkflowsTableProps {
  workflows: Workflow[];
  onOpen?: (workflow: Workflow) => void;
  onMenu?: (workflow: Workflow) => void;
  onSort?: (column: string) => void;
}

/** The footer both tables share: the count, the pager and the page size. */
function Footer({ total, pages, columns }: { total: number; pages: boolean; columns: number }) {
  const arrow = cn(
    "flex h-7 w-8 cursor-pointer items-center justify-center p-1.5 text-[#525866] disabled:cursor-default disabled:text-[#cacfd8]",
    RING,
  );
  return (
    <tfoot>
      <tr>
        <td colSpan={columns} className="p-0">
          <div className="flex w-full items-center bg-white px-3 py-2 text-xs font-medium">
            <div className="flex flex-1 items-center gap-1">
              <span className="text-[#525866]">{total}</span>
              <span className="text-[#6b7180]">results</span>
            </div>
            <div className="flex flex-1 items-center justify-center">
              <div className="flex items-center overflow-hidden rounded-lg border border-[#e1e4ea]">
                <button
                  type="button"
                  aria-label="Previous page"
                  disabled
                  className={cn(arrow, "border-[#e1e4ea] border-r")}
                >
                  <RiArrowLeftSLine className="size-5" />
                </button>
                <button type="button" aria-label="Next page" disabled={!pages} className={arrow}>
                  <RiArrowRightSLine className="size-5" />
                </button>
              </div>
            </div>
            <div className="flex flex-1 items-center justify-end">
              <button
                type="button"
                className={cn(
                  "flex h-7 min-w-20 cursor-pointer items-center justify-between whitespace-nowrap rounded-lg border border-[#e1e4ea] px-2.5 shadow-xs",
                  RING,
                )}
              >
                <span>
                  <span className="text-[#525866]">10</span>
                  <span className="ml-1 text-[#6b7180]">/ page</span>
                </span>
                <RiArrowDownSLine aria-hidden className="size-5 text-[#525866]" />
              </button>
            </div>
          </div>
        </td>
      </tr>
    </tfoot>
  );
}

export function WorkflowsTable({ workflows, onOpen, onMenu, onSort }: WorkflowsTableProps) {
  const sortable = (label: string) => (
    <button
      type="button"
      onClick={() => onSort?.(label)}
      className={cn("flex cursor-pointer items-center gap-1 rounded-sm hover:text-[#181b25]", RING)}
    >
      {label}
      <RiExpandUpDownLine aria-hidden className="size-4 text-[#0e121b]" />
    </button>
  );
  const td =
    "border-b border-[rgba(126,156,185,0.1)] px-6 py-2 align-middle group-hover:bg-[rgba(176,176,176,0.05)]";
  return (
    <div
      data-kesai-part="workflows-table"
      className="novu-ui relative w-full overflow-x-auto rounded-lg border border-[rgba(105,120,150,0.2)] bg-white shadow-[0_1px_2px_rgba(10,13,20,0.03)]"
    >
      <table className="w-full border-separate border-spacing-0 text-sm">
        <thead className="bg-[#fafafa] shadow-[0_0_0_1px_rgba(105,120,150,0.2)]">
          <tr>
            <th className="h-10 px-6 py-2 text-left md:whitespace-nowrap align-middle font-medium text-[#525866]">
              {sortable("Workflows")}
            </th>
            <th className="h-10 px-6 py-2 text-left md:whitespace-nowrap align-middle font-medium text-[#525866]">
              Status
            </th>
            <th className="h-10 px-6 py-2 text-left md:whitespace-nowrap align-middle font-medium text-[#525866]">
              Steps
            </th>
            <th className="h-10 px-6 py-2 text-left md:whitespace-nowrap align-middle font-medium text-[#525866]">
              Tags
            </th>
            <th className="h-10 px-6 py-2 text-left md:whitespace-nowrap align-middle font-medium text-[#525866]">
              {sortable("Last triggered")}
            </th>
            <th className="h-10 px-6 py-2 text-left md:whitespace-nowrap align-middle font-medium text-[#525866]">
              {sortable("Last updated")}
            </th>
            <th className="h-10 px-6 py-2 text-left md:whitespace-nowrap align-middle font-medium text-[#525866]">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {workflows.map((w, i) => (
            <tr
              key={w.id}
              data-kesai-item
              data-kesai-target={i === 1 ? "hover" : undefined}
              className="group"
            >
              <td className={cn(td, "font-medium")}>
                <div className="flex items-center gap-2">
                  <RiRouteFill aria-hidden className="size-4 shrink-0 text-[#7e52f4]" />
                  <div>
                    <button
                      type="button"
                      onClick={() => onOpen?.(w)}
                      className={cn(
                        "block max-w-[32ch] cursor-pointer truncate rounded-sm text-left font-medium",
                        RING,
                      )}
                    >
                      {w.name}
                    </button>
                    <span className="block max-w-[40ch] truncate font-[family-name:JetBrains_Mono,monospace] text-[#6b7180] text-xs">
                      {w.id}
                    </span>
                  </div>
                </div>
              </td>
              <td className={cn(td, "min-w-[200px]")}>
                <span
                  className={cn(
                    "inline-flex h-6 items-center gap-2 whitespace-nowrap rounded-md px-2 font-medium text-xs",
                    w.active
                      ? "bg-[rgba(31,193,107,0.1)] text-[#0c7a43]"
                      : "bg-[#f5f7fa] text-[#525866]",
                  )}
                >
                  {w.active ? (
                    <RiCheckboxCircleFill aria-hidden className="-mx-1 size-4" />
                  ) : (
                    <RiPauseCircleLine aria-hidden className="-mx-1 size-4" />
                  )}
                  {w.active ? "Active" : "Inactive"}
                </span>
              </td>
              <td className={td}>
                <div
                  className="flex items-center"
                  role="img"
                  aria-label={w.steps.map((s) => STEPS[s].label).join(", ")}
                >
                  {w.steps.map((s, n) => {
                    const { Icon, color } = STEPS[s];
                    return (
                      <span
                        key={`${s}-${n}`}
                        className="-ml-2 inline-flex items-center rounded-full border bg-[#fafafa] p-1 text-xs shadow-xs first:ml-0"
                        style={{ borderColor: `${color}4d`, color: `${color}4d` }}
                      >
                        <Icon className="size-4" />
                      </span>
                    );
                  })}
                </div>
              </td>
              <td className={td}>
                <div className="flex flex-wrap items-center gap-1 md:flex-nowrap">
                  {w.tags.map((t) => (
                    <span
                      key={t}
                      className="inline-flex h-5 items-center rounded-full bg-[rgba(126,82,244,0.1)] px-2 font-medium text-[#6236d8] text-xs"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </td>
              <td className={cn(td, "font-medium text-[#525866]")}>{w.lastTriggered}</td>
              <td className={cn(td, "font-medium text-[#525866]")}>{w.lastUpdated}</td>
              <td className={cn(td, "w-px")}>
                <button
                  type="button"
                  aria-label={`Actions for ${w.name}`}
                  onClick={() => onMenu?.(w)}
                  className={cn(
                    "flex size-8 cursor-pointer items-center justify-center rounded-md text-[#525866] hover:bg-[#fafafa]",
                    RING,
                  )}
                >
                  <RiMore2Fill aria-hidden className="size-[18px]" />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
        <Footer total={workflows.length} pages={false} columns={7} />
      </table>
    </div>
  );
}
