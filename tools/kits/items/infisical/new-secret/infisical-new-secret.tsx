"use client";

// SPDX-License-Identifier: MIT
// From Infisical v0.167.23 (MIT); made standalone by Kesai Teardowns
//
// Copyright (c) 2022 Infisical Inc.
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
// Source: the overview's "Create Secret" sheet (frontend/src/pages/secret-manager/OverviewPage,
// its create secret form) on the v3 Sheet (frontend/src/components/v3/generic/Sheet). Made
// standalone: Radix Dialog for the sheet, plain state for the form, and the environment picker
// reduced to removable chips. The generator, upload and advanced options call your handlers.
//
// Usage:
//
//   <NewSecretSheet environments={["Development"]} onCreate={(secret) => save(secret)} />
import { ChevronDown, Info, Plus, Upload, X } from "lucide-react";
import { Dialog } from "radix-ui";
import { type FormEvent, useState } from "react";
import { Button, cn, HEADING } from "@/components/infisical-ui";

export interface NewSecret {
  name: string;
  value: string;
  comment: string;
  environments: string[];
}

export interface NewSecretSheetProps {
  environments: string[];
  /** The environments chosen when it opens. */
  selected?: string[];
  onCreate: (secret: NewSecret) => void;
  onUpload?: () => void;
  onGenerate?: () => string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

const LABEL = "flex w-fit items-center gap-1.5 text-inf-accent text-xs";
const FIELD =
  "w-full rounded-[6px] border border-inf-border bg-transparent px-2.5 text-sm shadow-xs outline-none placeholder:text-inf-muted focus-visible:border-inf-ring focus-visible:ring-[3px] focus-visible:ring-inf-ring/50";

const AS_CHILD = { asChild: true } as const;

export function NewSecretSheet({
  environments,
  selected,
  onCreate,
  onUpload,
  onGenerate,
  open,
  onOpenChange,
}: NewSecretSheetProps) {
  const [inner, setInner] = useState(false);
  const isOpen = open ?? inner;
  const setOpen = (v: boolean) => {
    setInner(v);
    onOpenChange?.(v);
  };
  const [chosen, setChosen] = useState(selected ?? environments);
  const [typed, setTyped] = useState("");
  const [form, setForm] = useState({ name: "", value: "", comment: "" });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!form.name || !chosen.length) return;
    onCreate({ ...form, environments: chosen });
    setForm({ name: "", value: "", comment: "" });
    setOpen(false);
  };

  return (
    <Dialog.Root open={isOpen} onOpenChange={setOpen}>
      <Dialog.Trigger {...AS_CHILD}>
        <Button variant="project" className="infisical-ui" data-kesai-trigger>
          <Plus className="size-4" />
          Add secret
        </Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50" />
        <Dialog.Content
          data-kesai-part="new-secret"
          aria-describedby={undefined}
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            (e.currentTarget as HTMLElement)
              .querySelector<HTMLElement>("[data-kesai-input]")
              ?.focus();
          }}
          className="infisical-ui fixed inset-y-0 right-0 z-50 flex h-full w-3/4 flex-col overflow-hidden border-inf-border border-l bg-inf-popover shadow-lg outline-0 sm:max-w-lg"
        >
          <div className="border-inf-border border-b p-4">
            <Dialog.Title className={cn(HEADING, "font-normal text-base")}>
              Create Secret
            </Dialog.Title>
          </div>
          <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col overflow-hidden">
            <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-4">
              <fieldset className="mb-[3px] flex flex-col gap-2">
                <legend className={cn(LABEL, "mb-2")}>Environments</legend>
                <div className="relative flex min-h-9 w-full flex-wrap items-center gap-1 rounded-[6px] border border-inf-border p-1 pr-8 focus-within:border-inf-ring focus-within:ring-[3px] focus-within:ring-inf-ring/50">
                  {chosen.map((env) => (
                    <button
                      key={env}
                      type="button"
                      aria-label={`Remove ${env}`}
                      onClick={() => setChosen(chosen.filter((c) => c !== env))}
                      className="flex h-6.5 cursor-pointer items-center gap-1 rounded-[4px] bg-inf-foreground/10 px-1.5 text-xs outline-none focus-visible:ring-2 focus-visible:ring-inf-ring"
                    >
                      {env}
                      <X aria-hidden className="size-3" />
                    </button>
                  ))}
                  <input
                    aria-label="Add an environment"
                    list="infisical-environments"
                    value={typed}
                    onChange={(e) => {
                      const v = e.target.value;
                      if (environments.includes(v) && !chosen.includes(v)) {
                        setChosen([...chosen, v]);
                        setTyped("");
                      } else setTyped(v);
                    }}
                    className="h-6 min-w-24 flex-1 bg-transparent px-0.5 text-sm outline-none"
                  />
                  <datalist id="infisical-environments">
                    {environments.map((env) => (
                      <option key={env} value={env} />
                    ))}
                  </datalist>
                  <button
                    type="button"
                    aria-label="Clear all environments"
                    onClick={() => setChosen([])}
                    className="absolute top-1 right-1 flex size-7 cursor-pointer items-center justify-center rounded-[6px] text-inf-muted outline-none hover:bg-inf-foreground/5 focus-visible:ring-2 focus-visible:ring-inf-ring"
                  >
                    <X className="size-4" />
                  </button>
                </div>
              </fieldset>
              <label className="mb-0.5 flex flex-col gap-2">
                <span className={LABEL}>Key</span>
                <input
                  data-kesai-input
                  className={cn(FIELD, "h-9")}
                  placeholder="Type your secret name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </label>
              <div className="mb-0.5 grid grid-cols-[1fr_auto] gap-2">
                <label htmlFor="infisical-secret-value" className={cn(LABEL, "self-end")}>
                  Value
                  <Info aria-hidden className="size-3.5" />
                </label>
                <button
                  type="button"
                  onClick={() => {
                    const value = onGenerate?.() ?? crypto.randomUUID().replaceAll("-", "");
                    setForm({ ...form, value });
                  }}
                  className="h-7 cursor-pointer rounded-[4px] px-2 text-xs outline-none hover:bg-inf-foreground/10 focus-visible:ring-2 focus-visible:ring-inf-ring"
                >
                  Generate
                </button>
                <input
                  id="infisical-secret-value"
                  className={cn(FIELD, "col-span-2 h-9")}
                  placeholder="Enter secret value..."
                  value={form.value}
                  onChange={(e) => setForm({ ...form, value: e.target.value })}
                />
              </div>
              <label className="flex flex-col gap-2">
                <span className={LABEL}>Comment</span>
                <textarea
                  className={cn(FIELD, "max-h-32 min-h-[60px] resize-y py-2")}
                  placeholder="Add a comment for this secret..."
                  value={form.comment}
                  onChange={(e) => setForm({ ...form, comment: e.target.value })}
                />
              </label>
              <details className="group">
                <summary className="flex cursor-pointer list-none items-center gap-2 rounded-[4px] py-3 font-medium text-sm outline-none font-[-apple-system,BlinkMacSystemFont,sans-serif] focus-visible:ring-2 focus-visible:ring-inf-ring">
                  <ChevronDown
                    aria-hidden
                    className="size-4 text-inf-label group-open:rotate-180"
                  />
                  Advanced Options
                </summary>
                <p className="pb-2 text-inf-label text-sm">
                  Add your tags and metadata fields here.
                </p>
              </details>
              <Button className="w-fit">
                <Plus className="size-4" />
                Add More
              </Button>
            </div>
            <div className="flex justify-between gap-2 border-inf-border border-t p-4">
              <Button onClick={onUpload}>
                <Upload className="size-4" />
                Upload
              </Button>
              <div className="ml-auto flex gap-2">
                <Button variant="ghost" onClick={() => setOpen(false)}>
                  Cancel
                </Button>
                <Button variant="project" type="submit">
                  Create
                </Button>
              </div>
            </div>
          </form>
          <Dialog.Close className="absolute top-4 right-4 cursor-pointer rounded-[2px] opacity-70 outline-none hover:opacity-100 focus-visible:ring-2 focus-visible:ring-inf-ring">
            <X className="size-4" />
            <span className="sr-only">Close</span>
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
