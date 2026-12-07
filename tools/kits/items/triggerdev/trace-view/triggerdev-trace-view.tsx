"use client";

import "@fontsource-variable/geist";
// SPDX-License-Identifier: Apache-2.0
// From Trigger.dev v4.9.3 (Apache-2.0); made standalone by Kesai Teardowns
//
// Copyright (c) Trigger.dev authors. Licensed under the Apache License, Version 2.0
// (http://www.apache.org/licenses/LICENSE-2.0). Modified by Kesai Teardowns: rewritten as a
// standalone component without Remix, the product's stores or its design-system package.
//
// A run's trace: a keyboard tree of spans and logs beside their bars on one time axis.

import { type KeyboardEvent, useState } from "react";
import { Icon, type IconName } from "./triggerdev-trace-view-icons";

export interface Span {
  id: string;
  name: string;
  depth: number;
  kind: "task" | "attempt" | "log" | "trigger" | "call" | "wait";
  /** Milliseconds from the start of the run. */
  start: number;
  /** Left out for a point event (a log line). */
  duration?: number;
  level?: "warn" | "error";
  root?: boolean;
  cold?: boolean;
}

const ICON: Record<Span["kind"], [IconName, string]> = {
  task: ["task", "text-blue-500"],
  attempt: ["attempt", "text-[#878c99]"],
  log: ["info", "text-[#878c99]"],
  trigger: ["trigger", "text-orange-500"],
  call: ["fn", "text-[#878c99]"],
  wait: ["wait", "text-sky-500"],
};

const format = (ms: number) => (ms >= 1000 ? `${Number((ms / 1000).toFixed(1))}s` : `${ms}ms`);

export function TraceView({
  spans,
  selected,
  onSelect,
}: {
  spans: Span[];
  selected?: string;
  onSelect?: (span: Span) => void;
}) {
  const [own, setOwn] = useState(spans[0]?.id);
  const [closed, setClosed] = useState<string[]>([]);
  const current = selected ?? own;
  const total = Math.max(...spans.map((s) => s.start + (s.duration ?? 0)), 1);
  let hiddenBelow: number | null = null;
  const rows = spans
    .map((span, i) => ({ span, parent: (spans[i + 1]?.depth ?? 0) > span.depth }))
    .filter(({ span }) => {
      if (hiddenBelow !== null && span.depth > hiddenBelow) return false;
      hiddenBelow = closed.includes(span.id) ? span.depth : null;
      return true;
    });
  const pick = (span: Span) => {
    setOwn(span.id);
    onSelect?.(span);
  };
  const toggle = (id: string, open: boolean) =>
    setClosed((c) => (open ? c.filter((x) => x !== id) : [...c, id]));
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const at = rows.findIndex((r) => r.span.id === current);
    const row = rows[at];
    const next =
      event.key === "ArrowDown"
        ? rows[at + 1]
        : event.key === "ArrowUp"
          ? rows[at - 1]
          : event.key === "Home"
            ? rows[0]
            : event.key === "End"
              ? rows.at(-1)
              : undefined;
    if (next) pick(next.span);
    else if (row && event.key === "ArrowLeft" && row.parent) toggle(row.span.id, false);
    else if (row && event.key === "ArrowRight" && row.parent) toggle(row.span.id, true);
    else return;
    event.preventDefault();
  };
  const left = (ms: number) => `${(ms / total) * 100}%`;
  return (
    <section
      aria-label="Run trace"
      data-kesai-part="trace-view"
      className="h-full w-full overflow-hidden bg-[#15171a] text-[#989da9] [font-family:'Geist_Variable','Helvetica_Neue',Helvetica,Arial,sans-serif] antialiased"
    >
      <div className="grid h-full min-w-[713px] grid-cols-[354px_1fr] grid-rows-[32px_1fr] max-md:grid-cols-[154px_1fr] max-md:grid-rows-[0px_1fr]">
        <p className="flex items-center overflow-hidden pl-4 text-xs font-medium">
          This is the root task
        </p>
        <div className="relative overflow-hidden border-b border-l border-[#272a2e]">
          {[0, 0.25, 0.5, 0.75, 1].map((f) => (
            <span
              key={f}
              className={`absolute top-2.5 font-mono text-[10px] ${f === 1 ? "right-1 text-[#28bf5c]" : ""}`}
              style={f === 1 ? undefined : { left: `calc(${f * 96}% + 4px)` }}
            >
              {f === 0 ? "0ms" : format(Math.round(total * f))}
            </span>
          ))}
        </div>
        <div
          role="tree"
          aria-label="Spans"
          tabIndex={0}
          data-kesai-input=""
          aria-activedescendant={`span-${current}`}
          onKeyDown={onKeyDown}
          className="overflow-hidden pl-3 focus-visible:outline focus-visible:-outline-offset-1 focus-visible:outline-[#826dff]"
        >
          {rows.map(({ span, parent }, i) => {
            const open = !closed.includes(span.id);
            const [icon, colour] = ICON[span.kind];
            const tone =
              span.level === "warn" ? "text-amber-400" : span.kind === "wait" ? "text-sky-500" : "";
            return (
              // biome-ignore lint/a11y/useKeyWithClickEvents: the tree handles the keys
              <div
                key={span.id}
                id={`span-${span.id}`}
                role="treeitem"
                aria-label={span.name}
                aria-level={span.depth + 1}
                aria-expanded={parent ? open : undefined}
                aria-selected={span.id === current}
                tabIndex={-1}
                data-kesai-item=""
                data-kesai-target={i === 3 ? "hover" : undefined}
                onClick={() => pick(span)}
                className="flex h-8 cursor-pointer items-center rounded-l-sm pr-2 hover:bg-[#212327] aria-selected:bg-[#272a2e]"
              >
                {Array.from({ length: span.depth }, (_, d) => (
                  <span key={d} className="h-8 w-2 shrink-0 border-r border-[#272a2e]" />
                ))}
                {/* biome-ignore lint/a11y/noStaticElementInteractions: ArrowLeft and ArrowRight on the tree do the same */}
                {/* biome-ignore lint/a11y/useKeyWithClickEvents: the tree handles the keys */}
                <span
                  className="grid h-8 w-4 shrink-0 place-items-center"
                  onClick={(e) => {
                    if (!parent) return;
                    e.stopPropagation();
                    toggle(span.id, !open);
                  }}
                >
                  {parent ? (
                    <Icon name="chevron" className={`size-4 ${open ? "" : "-rotate-90"}`} />
                  ) : null}
                </span>
                <Icon
                  name={icon}
                  className={`ml-1 size-5 shrink-0 ${span.level === "warn" ? "text-amber-400" : colour}`}
                />
                <span className={`ml-1.5 truncate text-sm font-medium max-md:text-clip ${tone}`}>
                  {span.name}
                </span>
                {span.root ? (
                  <span className="ml-1.5 rounded-sm border border-[#3b3e45] bg-[#1a1b1f] px-1 text-[10px] leading-[14px] text-blue-400">
                    Root
                  </span>
                ) : null}
                {span.cold ? <Icon name="cold" className="ml-auto size-4 text-blue-400" /> : null}
              </div>
            );
          })}
        </div>
        <div aria-hidden="true" className="relative overflow-hidden border-l border-[#272a2e]">
          {[1, 2, 3].map((f) => (
            <span
              key={f}
              className="absolute inset-y-0 w-px bg-[#212327]"
              style={{ left: `${f * 24}%` }}
            />
          ))}
          <div className="relative mr-[10px] max-md:mr-0">
            {rows.map(({ span }) => (
              <div
                key={span.id}
                className={`relative h-8 ${span.id === current ? "bg-[#272a2e]" : ""}`}
              >
                {span.duration === undefined ? (
                  <span
                    className={`absolute top-3 size-2 rounded-full ${span.level === "warn" ? "bg-amber-400" : "bg-[#5f6570]"}`}
                    style={{ left: left(span.start) }}
                  />
                ) : (
                  <span
                    className={`absolute top-2 flex h-4 min-w-6 items-center rounded-sm px-1 font-mono text-[10px] text-[#fff] ${span.level === "error" ? "bg-rose-600" : "bg-[#5f6570]"}`}
                    style={{ left: left(span.start), width: left(span.duration) }}
                  >
                    {format(span.duration)}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
