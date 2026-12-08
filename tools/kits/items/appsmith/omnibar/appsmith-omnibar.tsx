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
// Source: app/client/src/components/editorComponents/GlobalSearch/SearchModal.tsx
// Changed: made standalone on a Radix dialog; the dialog and field are named, rows form a listbox, and Escape returns focus.
import { Dialog } from "radix-ui";
import { type ReactNode, useEffect, useId, useState } from "react";
import { RiCloseLine, RiExternalLinkLine, RiSearchLine, RiTableLine } from "react-icons/ri";
import { cn, RING } from "@/components/appsmith-ui";

const AS_CHILD = { asChild: true } as const;

export interface OmniCategory {
  title: string;
  description: string;
  shortcut: string;
}

export interface OmniEntity {
  name: string;
  page: string;
}

export interface OmnibarProps {
  categories: OmniCategory[];
  entities: OmniEntity[];
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onRun?: (value: string) => void;
  trigger?: ReactNode;
}

export function Omnibar({
  categories,
  entities,
  open,
  onOpenChange,
  onRun,
  trigger,
}: OmnibarProps) {
  const [inner, setInner] = useState(false);
  const shown = open ?? inner;
  const setShown = (v: boolean) => {
    setInner(v);
    onOpenChange?.(v);
  };
  const [query, setQuery] = useState("");
  const [at, setAt] = useState(0);
  const list = useId();
  const found = entities.filter((e) => e.name.toLowerCase().includes(query.toLowerCase()));
  const rows: { key: string; body: ReactNode; tall: boolean }[] = query
    ? found.map((e) => ({
        key: e.name,
        tall: false,
        body: (
          <>
            <RiTableLine aria-hidden className="size-4 shrink-0" />
            <span className="ml-3 truncate font-medium text-[#202939]">{e.name}</span>
            <span className="ml-auto text-xs">{e.page}</span>
            <RiExternalLinkLine aria-hidden className="ml-3.5 size-4" />
          </>
        ),
      }))
    : categories.map((c) => ({
        key: c.title,
        tall: true,
        body: (
          <>
            <span>
              <span className="block font-medium text-[#202939] text-base leading-[19px]">
                {c.title}
              </span>
              <span className="block text-xs leading-[19px]">{c.description}</span>
            </span>
            <span className="ml-auto text-xs">{c.shortcut}</span>
          </>
        ),
      }));
  const run = (key: string) => {
    document.dispatchEvent(new CustomEvent("kesai:run", { detail: { value: key } }));
    onRun?.(key);
    setShown(false);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setInner(true);
        onOpenChange?.(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onOpenChange]);

  return (
    <Dialog.Root open={shown} onOpenChange={setShown}>
      {trigger && <Dialog.Trigger {...AS_CHILD}>{trigger}</Dialog.Trigger>}
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/45" />
        <Dialog.Content
          data-kesai-part="omnibar"
          aria-describedby={undefined}
          className="appsmith-ui fixed top-40 left-1/2 w-[500px] max-w-[calc(100vw-24px)] -translate-x-1/2 rounded bg-white pb-4 text-sm"
        >
          <Dialog.Title className="sr-only">Search the app</Dialog.Title>
          <div className="px-6 pt-6 pb-[17px]">
            <div className="flex h-[41px] items-center rounded border border-[#cdd5df] px-2.5 focus-within:border-[#4c5664]">
              <RiSearchLine aria-hidden className="mr-2.5 size-4 shrink-0" />
              <input
                data-kesai-input
                role="combobox"
                aria-label="Search widgets, queries or create new"
                aria-expanded="true"
                aria-controls={list}
                aria-activedescendant={rows[at] ? `${list}-${at}` : undefined}
                placeholder="Search widgets, queries or create new"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setAt(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") setAt((i) => Math.min(i + 1, rows.length - 1));
                  else if (e.key === "ArrowUp") setAt((i) => Math.max(i - 1, 0));
                  else if (e.key === "Enter" && rows[at]) run(rows[at].key);
                  else return;
                  e.preventDefault();
                }}
                className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-[#6a7585]"
              />
              {query && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setQuery("")}
                  className={cn(
                    "flex size-6 cursor-pointer items-center justify-center rounded",
                    RING,
                  )}
                >
                  <RiCloseLine aria-hidden className="size-4" />
                </button>
              )}
            </div>
          </div>
          <div id={list} role="listbox" aria-label="Results" className="px-5">
            {rows.map((row, i) => (
              <div
                key={row.key}
                id={`${list}-${i}`}
                role="option"
                tabIndex={-1}
                aria-selected={i === at}
                data-kesai-item
                onMouseMove={() => setAt(i)}
                onClick={() => run(row.key)}
                onKeyDown={() => {}}
                className={cn(
                  "flex cursor-pointer items-center rounded px-2.5 aria-selected:bg-[#e3e8ef]",
                  row.tall ? "h-[58px]" : "h-11",
                )}
              >
                {row.body}
              </div>
            ))}
            {rows.length === 0 && <p className="py-3 text-center">No results</p>}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
