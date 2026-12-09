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
import { type LucideIcon, Search } from "lucide-react";
import { Dialog } from "radix-ui";
import { Fragment, useEffect, useId, useState } from "react";
import { cn, FOCUS } from "@/components/langfuse-ui";

export interface Command {
  id: string;
  label: string;
  icon: LucideIcon;
  /** Listed under this heading, and only while a search matches it. */
  group?: string;
}

export interface CommandMenuProps {
  /** Heading above the list. */
  heading: string;
  commands: Command[];
  onRun: (id: string) => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

const AS_CHILD = { asChild: true } as const;

export function CommandMenu({ heading, commands, onRun, open, onOpenChange }: CommandMenuProps) {
  const [inner, setInner] = useState(false);
  const [search, setSearch] = useState("");
  const [at, setAt] = useState(0);
  const id = useId();
  const isOpen = open ?? inner;
  const setOpen = (v: boolean) => {
    setInner(v);
    onOpenChange?.(v);
    if (v) {
      setSearch("");
      setAt(0);
    }
  };
  const shown = commands.filter((c) =>
    search ? `${c.label} ${c.group ?? ""}`.toLowerCase().includes(search.toLowerCase()) : !c.group,
  );
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setInner(true);
        onOpenChange?.(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onOpenChange]);
  const run = (command: string) => {
    setOpen(false);
    onRun(command);
  };
  return (
    <Dialog.Root open={isOpen} onOpenChange={setOpen}>
      <Dialog.Trigger {...AS_CHILD}>
        <button
          type="button"
          data-kesai-trigger
          data-kesai-open-key="ControlOrMeta+k"
          className={
            "langfuse-ui inline-flex h-8 cursor-pointer items-center gap-2 rounded-[6px] border border-lf-border bg-lf-popover px-3 text-[13px] " +
            FOCUS
          }
        >
          <Search aria-hidden className="size-3.5" />
          Go to...
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/10" />
        <Dialog.Content
          data-kesai-part="command-menu"
          aria-describedby={undefined}
          className="langfuse-ui fixed top-[180px] left-1/2 z-50 flex max-h-[436px] w-[512px] max-w-[calc(100vw-16px)] -translate-x-1/2 flex-col overflow-hidden rounded-[8px] bg-lf-popover shadow-lg outline-hidden"
        >
          <Dialog.Title className="sr-only">Search</Dialog.Title>
          <div className="flex h-[53px] shrink-0 -mt-px items-center gap-3 border-lf-border border-b px-4">
            <Search aria-hidden className="size-3.5 text-lf-muted" />
            <input
              data-kesai-input
              role="combobox"
              aria-label="Search pages, projects, dashboards"
              aria-expanded="true"
              aria-controls={`${id}-list`}
              aria-activedescendant={shown[at] ? `${id}-${shown[at].id}` : undefined}
              placeholder="Search pages, projects, dashboards..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setAt(0);
              }}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                  e.preventDefault();
                  const next = Math.max(
                    0,
                    Math.min(shown.length - 1, at + (e.key === "ArrowDown" ? 1 : -1)),
                  );
                  setAt(next);
                  document
                    .getElementById(`${id}-${shown[next]?.id}`)
                    ?.scrollIntoView({ block: "nearest" });
                }
                if (e.key === "Enter" && shown[at]) run(shown[at].id);
              }}
              className="h-full w-full bg-transparent text-base outline-hidden placeholder:text-lf-muted"
            />
          </div>
          <div
            // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrolling region must be focusable
            tabIndex={0}
            className="min-h-0 flex-1 overflow-y-auto px-2 pt-1 outline-0 [scrollbar-width:none] focus-visible:ring-2 focus-visible:ring-lf-ring focus-visible:ring-inset"
          >
            <p aria-hidden className="flex h-[30px] items-center px-2 text-lf-muted text-xs">
              {heading}
            </p>
            <div role="listbox" id={`${id}-list`} aria-label={heading}>
              {shown.map((c, i) => (
                <Fragment key={c.id}>
                  {c.group && c.group !== shown[i - 1]?.group ? (
                    <div
                      role="presentation"
                      className="flex h-[38px] items-end px-2 pb-2 text-lf-muted text-xs"
                    >
                      {c.group}
                    </div>
                  ) : null}
                  {/* biome-ignore lint/a11y/useKeyWithClickEvents: the combobox input handles Enter for its options */}
                  <div
                    key={c.id}
                    id={`${id}-${c.id}`}
                    role="option"
                    tabIndex={-1}
                    aria-selected={i === at}
                    data-kesai-item
                    onMouseMove={() => setAt(i)}
                    onClick={() => run(c.id)}
                    className={cn(
                      "flex h-10 cursor-pointer items-center gap-2 rounded-[4px] px-2 text-[13px]",
                      i === at && "bg-lf-accent",
                    )}
                  >
                    <c.icon aria-hidden className="size-3.5 text-lf-muted" />
                    <span className="relative top-px">{c.label}</span>
                  </div>
                </Fragment>
              ))}
            </div>
            {shown.length === 0 ? (
              <p className="py-6 text-center text-[13px]">No results found.</p>
            ) : null}
          </div>
          <Dialog.Close className={`sr-only ${FOCUS}`} tabIndex={-1}>
            Close
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
