"use client";

import "@fontsource-variable/geist";
// SPDX-License-Identifier: Apache-2.0
// From Trigger.dev v4.9.3 (Apache-2.0); made standalone by Kesai Teardowns
//
// Copyright (c) Trigger.dev authors. Licensed under the Apache License, Version 2.0
// (http://www.apache.org/licenses/LICENSE-2.0). Modified by Kesai Teardowns: rewritten as a
// standalone component without Remix, the product's stores or its design-system package.
//
// The runs list: id, task, status, version, timing, machine and queue, with row selection.

import { useState } from "react";
import { Icon, type IconName } from "./triggerdev-runs-table-icons";

export type RunStatus =
  | "completed"
  | "executing"
  | "queued"
  | "delayed"
  | "failed"
  | "canceled"
  | "crashed"
  | "timed-out";

export interface Run {
  id: string;
  task: string;
  root?: boolean;
  status: RunStatus;
  version?: string;
  started?: string;
  queued?: string;
  duration?: string;
  compute?: string;
  machine?: string;
}

const STATUS: Record<RunStatus, { label: string; icon: IconName; colour: string }> = {
  completed: { label: "Completed", icon: "completed", colour: "text-[#28bf5c]" },
  executing: { label: "Executing", icon: "executing", colour: "text-blue-500" },
  queued: { label: "Queued", icon: "waiting", colour: "text-[#878c99]" },
  delayed: { label: "Delayed", icon: "delayed", colour: "text-[#878c99]" },
  failed: { label: "Failed", icon: "failed", colour: "text-rose-500" },
  canceled: { label: "Canceled", icon: "ban", colour: "text-[#878c99]" },
  crashed: { label: "Crashed", icon: "crashed", colour: "text-rose-500" },
  "timed-out": { label: "Timed out", icon: "timeout", colour: "text-rose-500" },
};

const COLUMNS: [string, number, boolean?][] = [
  ["ID", 82],
  ["Task", 204],
  ["Status", 105, true],
  ["Version", 144],
  ["Started", 164],
  ["Duration", 257, true],
  ["Machine", 102, true],
  ["Queue", 167],
];

export function RunsTable({ runs, onOpen }: { runs: Run[]; onOpen?: (run: Run) => void }) {
  const [picked, setPicked] = useState<string[]>([]);
  const all = picked.length === runs.length && runs.length > 0;
  return (
    <section
      aria-label="Runs"
      // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrollable region has to be reachable by keyboard
      tabIndex={0}
      data-kesai-part="runs-table"
      className="h-full w-full overflow-auto border-t border-[#272a2e] bg-[#15171a] whitespace-nowrap text-[#878c99] focus-visible:outline focus-visible:-outline-offset-1 focus-visible:outline-[#826dff] [font-family:'Geist_Variable','Helvetica_Neue',Helvetica,Arial,sans-serif] antialiased"
    >
      <table className="w-[1255px] table-fixed border-collapse">
        <thead className="sticky top-0 z-10 bg-[#15171a]">
          <tr className="h-[42px] border-b border-[#272a2e]">
            <th className="w-[28px] pl-3 text-left">
              <input
                type="checkbox"
                aria-label="Select all runs"
                checked={all}
                onChange={() => setPicked(all ? [] : runs.map((r) => r.id))}
                className="size-4 appearance-none rounded-sm border border-[#3b3e45] bg-transparent checked:bg-indigo-500 focus-visible:outline focus-visible:-outline-offset-1 focus-visible:outline-[#826dff]"
              />
            </th>
            {COLUMNS.map(([name, width, info]) => (
              <th
                key={name}
                style={{ width }}
                className="px-3 py-2.5 pb-3 text-left text-sm font-medium text-[#d7d9dd]"
              >
                <span className="flex items-center gap-1">
                  {name}
                  {info ? <Icon name="info" className="size-4 text-[#878c99]" /> : null}
                </span>
              </th>
            ))}
            <th className="w-6">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {runs.map((run, i) => {
            const status = STATUS[run.status];
            return (
              <tr
                key={run.id}
                data-kesai-item=""
                data-kesai-target={i === 2 ? "hover" : undefined}
                className="h-12 border-b border-[#212327] text-xs hover:bg-[#1a1b1f]"
              >
                <td className="pl-3">
                  <input
                    type="checkbox"
                    aria-label={`Select run ${run.id}`}
                    checked={picked.includes(run.id)}
                    onChange={() =>
                      setPicked((p) =>
                        p.includes(run.id) ? p.filter((k) => k !== run.id) : [...p, run.id],
                      )
                    }
                    className="size-4 appearance-none rounded-sm border border-[#3b3e45] bg-transparent checked:bg-indigo-500 focus-visible:outline focus-visible:-outline-offset-1 focus-visible:outline-[#826dff]"
                  />
                </td>
                <td className="px-3">
                  <button
                    type="button"
                    onClick={() => onOpen?.(run)}
                    className="rounded-sm font-mono focus-visible:outline focus-visible:-outline-offset-1 focus-visible:outline-[#826dff]"
                  >
                    {run.id}
                  </button>
                </td>
                <td className="px-3">
                  <span className="flex items-center gap-1">
                    <Icon name="task" className="size-4 shrink-0 text-blue-500" />
                    <span className="truncate">{run.task}</span>
                    {run.root ? (
                      <span className="rounded-sm border border-[#3b3e45] bg-[#1a1b1f] px-1 text-[10px] leading-[14px] text-blue-400">
                        Root
                      </span>
                    ) : null}
                  </span>
                </td>
                <td className="px-3">
                  <span className={`flex items-center gap-1 ${status.colour}`}>
                    <Icon name={status.icon} className="size-4" />
                    {status.label}
                  </span>
                </td>
                <td className="px-3">
                  {run.version ? (
                    <span className="flex items-center gap-1.5">
                      <span className="underline decoration-[#5f6570] underline-offset-2">
                        {run.version}
                      </span>
                      <span className="rounded-sm border border-blue-500/60 px-1 text-[10px] leading-[14px] text-blue-400">
                        Current
                      </span>
                    </span>
                  ) : (
                    "–"
                  )}
                </td>
                <td className="px-3 tabular-nums">{run.started ?? "–"}</td>
                <td className="px-3">
                  <span className="grid grid-cols-3 gap-2 tabular-nums">
                    <span className="flex items-center gap-1">
                      <Icon name="waiting" className="size-4" />
                      {run.queued ?? "–"}
                    </span>
                    <span className="flex items-center gap-1">
                      <Icon name="clock" className="size-4 text-blue-500" />
                      {run.duration ?? "–"}
                    </span>
                    <span className="flex items-center gap-1">
                      <Icon name="compute" className="size-4 text-[#28bf5c]" />
                      {run.compute ?? "–"}
                    </span>
                  </span>
                </td>
                <td className="px-3">
                  <span className="flex items-center gap-1">
                    <Icon name="machine" className="size-4" />
                    {run.machine ?? "Small 1x"}
                  </span>
                </td>
                <td className="overflow-hidden px-3">
                  <span className="flex items-center gap-1">
                    <span className="grid size-4 shrink-0 place-items-center rounded-sm border border-blue-500 text-[10px] font-semibold text-blue-400">
                      T
                    </span>
                    <span className="truncate">{run.task}</span>
                  </span>
                </td>
                <td>
                  <Icon name="dots" className="size-4" />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}
