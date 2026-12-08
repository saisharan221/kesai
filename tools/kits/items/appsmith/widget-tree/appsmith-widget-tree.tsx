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
// Source: app/client/src/pages/AppIDE/components/UIList/UIList.tsx
// Changed: made standalone as a tree with arrow-key movement, roving tab focus and a focus ring.
import { type KeyboardEvent, useState } from "react";
import { RiArrowDownSLine, RiArrowRightSLine } from "react-icons/ri";
import { cn, RING } from "@/components/appsmith-ui";

const ICONS = {
  container: {
    viewBox: "0 0 16 16",
    body: (
      <>
        <path
          stroke="#000"
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M2.5 3.5v8a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-8a1 1 0 0 0-1 1ZM.5 3.5v-1a2 2 0 0 1 2-2h1M.5 11.5v1a2 2 0 0 0 2 2h1M14.5 3.5v-1a2 2 0 0 0-2-2h-1M14.5 11.5v1a2 2 0 0 1-2 2h-1M.5 6.5v2M14.5 6.5v2M6.5.5h2M6.5 14.5h2"
        />
      </>
    ),
  },
  table: {
    viewBox: "0 0 16 16",
    body: (
      <>
        <path
          stroke="#000"
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M12.5 1.5h-10a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-10a1 1 0 0 0-1-1ZM7.5 5.5v8M1.5 5.5h12M1.5 9.5h12"
        />
      </>
    ),
  },
  text: {
    viewBox: "0 0 16 16",
    body: (
      <>
        <path
          stroke="#000"
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M8.273 2v12m0-12H2v2.25M8.273 2H14v2.25M6.09 14h4.364"
        />
      </>
    ),
  },
  button: {
    viewBox: "0 0 16 16",
    body: (
      <>
        <path
          stroke="#000"
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M11.5 2.5h-8a3 3 0 0 0-3 3v4a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3v-4a3 3 0 0 0-3-3Z"
        />
        <path
          stroke="#000"
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M8.5 5.5v2m0 2v-2m3-2L9.793 7.207a1 1 0 0 1-.707.293H8.5M8.5 9.5v-4m3 4-2-2M3.5 8V7a1.5 1.5 0 1 1 3 0v1a1.5 1.5 0 1 1-3 0Z"
        />
        <path stroke="#000" strokeLinecap="square" d="M.5 9.5v1a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3v-1" />
      </>
    ),
  },
  modal: {
    viewBox: "0 0 16 16",
    body: (
      <>
        <path
          stroke="#000"
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M11.5.5h-10a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-10a1 1 0 0 0-1-1ZM7.5 5.5l2-2m0 2-2-2M14.5 11.5v1a2 2 0 0 1-2 2h-1M14.5 6.5v2M14.5 2.5v1M6.5 14.5h2M2.5 14.5h1"
        />
      </>
    ),
  },
  form: {
    viewBox: "0 0 16 16",
    body: (
      <>
        <path
          stroke="#000"
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M13.5 1.5h-12a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-10a1 1 0 0 0-1-1Z"
        />
        <path
          stroke="#000"
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M10 4.5h.5a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H10M5 4.5h-.5a1 1 0 0 0-1 1v4a1 1 0 0 0 1 1H5"
        />
        <path
          stroke="#000"
          strokeLinecap="square"
          d="M2.5 7.5h.001M5.5 7.5h.001M7.5 7.5h.001M9.5 7.5h.001M12.5 7.5h.001"
        />
      </>
    ),
  },
  chart: {
    viewBox: "0 0 16 16",
    body: (
      <>
        <path
          stroke="#000"
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M4.5 7.5h-3v6h3v-6ZM9.5 1.5h-3v12h3v-12ZM14.5 5.5h-3v8h3v-8Z"
        />
      </>
    ),
  },
};

export interface WidgetNode {
  id: string;
  name: string;
  type: keyof typeof ICONS;
  children?: WidgetNode[];
}

export interface WidgetTreeProps {
  nodes: WidgetNode[];
  defaultExpanded?: string[];
  defaultSelected?: string;
  onSelect?: (id: string) => void;
}

export function WidgetTree({
  nodes,
  defaultExpanded = [],
  defaultSelected,
  onSelect,
}: WidgetTreeProps) {
  const [open, setOpen] = useState(new Set(defaultExpanded));
  const [selected, setSelected] = useState(defaultSelected);
  const [focused, setFocused] = useState(defaultSelected ?? nodes[0]?.id);

  const toggle = (id: string, value = !open.has(id)) => {
    const next = new Set(open);
    if (value) next.add(id);
    else next.delete(id);
    setOpen(next);
  };

  const onKey = (e: KeyboardEvent<HTMLDivElement>, node: WidgetNode) => {
    const rows = [
      ...(e.currentTarget
        .closest("[role=tree]")
        ?.querySelectorAll<HTMLElement>("[role=treeitem]") ?? []),
    ];
    const at = rows.indexOf(e.currentTarget);
    const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: rows.length - 1 }[e.key];
    if (to !== undefined) rows[to]?.focus();
    else if (e.key === "ArrowRight" && node.children) toggle(node.id, true);
    else if (e.key === "ArrowLeft" && node.children) toggle(node.id, false);
    else if (e.key === "Enter" || e.key === " ") {
      setSelected(node.id);
      onSelect?.(node.id);
    } else return;
    e.preventDefault();
  };

  const rows = (list: WidgetNode[], level: number): React.ReactNode =>
    list.map((node) => {
      const icon = ICONS[node.type];
      const expanded = node.children ? open.has(node.id) : undefined;
      return (
        <div key={node.id} role="none">
          <div
            role="treeitem"
            aria-level={level}
            aria-expanded={expanded}
            aria-selected={selected === node.id}
            tabIndex={focused === node.id ? 0 : -1}
            data-kesai-item
            data-kesai-target={node.id === "form" ? "hover" : undefined}
            onFocus={() => setFocused(node.id)}
            onKeyDown={(e) => onKey(e, node)}
            onClick={() => {
              setSelected(node.id);
              onSelect?.(node.id);
            }}
            className={cn(
              "mx-2 flex h-8 cursor-pointer items-center rounded hover:bg-[#f1f5f9] aria-selected:bg-[#e3e8ef]",
              RING,
            )}
            style={{ paddingLeft: level > 1 ? 32 : 4 }}
          >
            {node.children ? (
              <span
                aria-hidden
                className="mr-1 flex size-4 items-center justify-center"
                onClick={(e) => {
                  e.stopPropagation();
                  toggle(node.id);
                }}
              >
                {expanded ? (
                  <RiArrowDownSLine className="size-4" />
                ) : (
                  <RiArrowRightSLine className="size-4" />
                )}
              </span>
            ) : (
              level === 1 && <span className="w-5" />
            )}
            <svg
              aria-hidden="true"
              viewBox={icon.viewBox}
              fill="none"
              className="mr-2 size-4 shrink-0"
            >
              {icon.body}
            </svg>
            <span className="truncate">{node.name}</span>
          </div>
          {expanded && node.children && (
            // biome-ignore lint/a11y/useSemanticElements: a tree group is not a fieldset
            <div role="group">{rows(node.children, level + 1)}</div>
          )}
        </div>
      );
    });

  return (
    <div
      data-kesai-part="widget-tree"
      role="tree"
      aria-label="Widgets"
      className="appsmith-ui h-[320px] w-[254px] overflow-auto bg-white text-sm"
    >
      {rows(nodes, 1)}
    </div>
  );
}
