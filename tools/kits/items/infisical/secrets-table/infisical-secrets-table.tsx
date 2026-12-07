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
// Source: the project overview's secrets table (frontend/src/pages/secret-manager/OverviewPage/
// OverviewPage.tsx, its folder and secret rows, and components/v3/generic/Table).
// Fixed: Infisical's table sits after controls that Tab never gets past, so no row control is
// reachable from the page start (tab-reaches-all). Here every control is in the page's tab order,
// shows a ring when focused, and the row actions appear on focus as on hover. Values are masked
// until revealed. Revealing, copying and the row menu call your handlers.
//
// Usage:
//
//   <SecretsTable folders={["billing"]} secrets={[{ name: "LOG_LEVEL", value: "info" }]}
//     onAdd={(name, value) => save(name, value)} />
import {
  ChevronDown,
  Copy,
  Ellipsis,
  Eye,
  EyeOff,
  Folder,
  GitCommitHorizontal,
  Key,
  MessageSquare,
  PencilLine,
  Plus,
  SquarePen,
} from "lucide-react";
import { type ReactNode, useState } from "react";
import { Checkbox, cn, IconButton } from "@/components/infisical-ui";

export interface Secret {
  name: string;
  value: string;
  comment?: string;
}

export interface SecretsTableProps {
  folders?: string[];
  secrets: Secret[];
  onAdd?: (name: string, value: string) => void;
  onOpenFolder?: (name: string) => void;
  onEdit?: (secret: Secret) => void;
  onMore?: (secret: Secret) => void;
  onHistory?: () => void;
  className?: string;
}

const CELL = "h-10 border-inf-border border-b p-0 text-inf-foreground whitespace-nowrap";
const FIELD =
  "w-full border-0 bg-transparent p-0 text-sm outline-none placeholder:text-inf-muted focus-visible:ring-2 focus-visible:ring-inf-ring";
const ROW = "group transition-colors duration-75 hover:bg-inf-container-hover";
const CHIP =
  "inline-flex min-h-4.5 cursor-pointer items-center gap-x-1 rounded-[4px] px-1.5 py-0.5 font-normal text-xs outline-0 focus-visible:ring-2 focus-visible:ring-inf-ring [&>svg]:size-3 [&>svg]:stroke-[2.25]";

function Lead({
  icon,
  name,
  checked,
  onCheck,
}: {
  icon: ReactNode;
  name: string;
  checked: boolean;
  onCheck: () => void;
}) {
  return (
    <td className={cn(CELL, "w-10")}>
      <div className="relative flex h-10 items-center justify-center">
        <Checkbox
          aria-label={`Select ${name}`}
          checked={checked}
          onCheckedChange={onCheck}
          className={cn(
            "peer absolute opacity-0 group-hover:opacity-100 focus-visible:opacity-100",
            checked && "opacity-100",
          )}
        />
        <span
          aria-hidden
          className={cn(
            "pointer-events-none group-hover:invisible peer-focus-visible:invisible [&>svg]:size-4",
            checked && "invisible",
          )}
        >
          {icon}
        </span>
      </div>
    </td>
  );
}

export function SecretsTable({
  folders = [],
  secrets,
  onAdd,
  onOpenFolder,
  onEdit,
  onMore,
  onHistory,
  className,
}: SecretsTableProps) {
  const [selected, setSelected] = useState<string[]>([]);
  const [revealed, setRevealed] = useState<string[]>([]);
  const [draft, setDraft] = useState({ name: "", value: "" });
  const rows = [...folders, ...secrets.map((s) => s.name)];
  const toggle = (list: string[], v: string) =>
    list.includes(v) ? list.filter((x) => x !== v) : [...list, v];
  const allShown = revealed.length === secrets.length && secrets.length > 0;

  return (
    <div
      data-kesai-part="secrets-table"
      className={cn(
        "infisical-ui w-full overflow-x-auto rounded-[6px] rounded-t-none border border-inf-border bg-inf-container",
        className,
      )}
    >
      <table className="w-full min-w-[688px] table-fixed border-separate border-spacing-0 text-sm">
        <colgroup>
          <col className="w-10" />
          <col className="w-72 md:w-[510px]" />
          <col />
        </colgroup>
        <thead>
          <tr className="h-10">
            <th className={cn(CELL, "text-center")}>
              <div className="flex justify-center">
                <Checkbox
                  aria-label="Select all rows"
                  checked={rows.length > 0 && selected.length === rows.length}
                  onCheckedChange={(v) => setSelected(v === true ? rows : [])}
                />
              </div>
            </th>
            <th
              className={cn(
                CELL,
                "border-r pr-3 pl-1 text-left font-medium text-inf-muted dark:text-inf-label",
              )}
            >
              <span className="flex items-center justify-between">
                Name
                <ChevronDown aria-hidden className="size-3.5" />
              </span>
            </th>
            <th
              className={cn(CELL, "px-3 text-left font-medium text-inf-muted dark:text-inf-label")}
            >
              <div className="flex w-full items-center justify-between gap-2">
                Value
                <div className="-mr-1.5 flex items-center gap-2">
                  <button
                    type="button"
                    className={cn(CHIP, "text-inf-foreground hover:bg-inf-foreground/10")}
                    onClick={() => setRevealed(allShown ? [] : secrets.map((s) => s.name))}
                  >
                    {allShown ? <EyeOff /> : <Eye />}
                    {allShown ? "Hide All" : "Reveal All"}
                  </button>
                  <button
                    type="button"
                    className={cn(
                      CHIP,
                      "border border-inf-neutral/10 bg-inf-neutral/15 text-inf-neutral hover:bg-inf-neutral/35",
                    )}
                    onClick={onHistory}
                  >
                    <GitCommitHorizontal />
                    Commit History
                  </button>
                </div>
              </div>
            </th>
          </tr>
        </thead>
        <tbody className="[&>tr:last-of-type>td]:border-b-0">
          <tr className={ROW}>
            <td className={cn(CELL, "text-center")}>
              <IconButton
                variant="muted"
                className="size-6"
                aria-label="Add secret"
                onClick={() => {
                  if (!draft.name) return;
                  onAdd?.(draft.name, draft.value);
                  setDraft({ name: "", value: "" });
                }}
              >
                <Plus />
              </IconButton>
            </td>
            <td className={cn(CELL, "border-r pr-3 pl-1")}>
              <input
                className={FIELD}
                aria-label="New secret name"
                placeholder="Add a secret name or paste a .env"
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              />
            </td>
            <td className={cn(CELL, "px-3")}>
              <input
                className={FIELD}
                aria-label="New secret value"
                placeholder="Add a secret value"
                value={draft.value}
                onChange={(e) => setDraft({ ...draft, value: e.target.value })}
              />
            </td>
          </tr>
          {folders.map((name) => (
            <tr key={name} className={ROW}>
              <Lead
                icon={<Folder className="text-inf-folder" />}
                name={name}
                checked={selected.includes(name)}
                onCheck={() => setSelected(toggle(selected, name))}
              />
              <td className={cn(CELL, "pr-3 pl-1")} colSpan={2}>
                <button
                  type="button"
                  className="block w-full cursor-pointer truncate rounded-[4px] text-left outline-0 focus-visible:ring-2 focus-visible:ring-inf-ring"
                  onClick={() => onOpenFolder?.(name)}
                >
                  {name}
                </button>
              </td>
            </tr>
          ))}
          {secrets.map((secret) => {
            const shown = revealed.includes(secret.name);
            return (
              <tr key={secret.name} data-kesai-item className={ROW}>
                <Lead
                  icon={<Key className="text-inf-secret" />}
                  name={secret.name}
                  checked={selected.includes(secret.name)}
                  onCheck={() => setSelected(toggle(selected, secret.name))}
                />
                <td className={cn(CELL, "border-r pr-3 pl-1")}>
                  <div className="flex items-center gap-2">
                    <span className="truncate">{secret.name}</span>
                    {secret.comment ? (
                      <IconButton
                        variant="muted"
                        className="size-5 [&>svg]:size-3.5"
                        aria-label={`Comment on ${secret.name}: ${secret.comment}`}
                        title={secret.comment}
                      >
                        <MessageSquare />
                      </IconButton>
                    ) : null}
                    <span className="group/tip relative ml-auto flex">
                      <IconButton
                        variant="muted"
                        className="size-6 opacity-100 focus-visible:opacity-100 md:opacity-0 md:group-hover:opacity-100 [&>svg]:size-3.5"
                        aria-label={`Annotate ${secret.name}`}
                        onClick={() => onMore?.(secret)}
                      >
                        <PencilLine />
                      </IconButton>
                      <span
                        aria-hidden
                        className="pointer-events-none absolute right-[-24px] bottom-full z-20 mb-1 hidden rounded-[6px] border border-inf-border bg-inf-popover px-3 py-1.5 text-xs shadow-md group-hover/tip:block"
                      >
                        Annotate
                      </span>
                    </span>
                  </div>
                </td>
                <td className={cn(CELL, "relative px-3")}>
                  <button
                    type="button"
                    aria-label={`${shown ? "Hide" : "Reveal"} ${secret.name}`}
                    className="block w-full cursor-pointer truncate rounded-[4px] text-left outline-0 focus-visible:ring-2 focus-visible:ring-inf-ring"
                    onClick={() => setRevealed(toggle(revealed, secret.name))}
                  >
                    {shown ? secret.value : "•".repeat(16)}
                  </button>
                  <div className="-translate-y-1/2 pointer-events-none absolute top-1/2 right-0.5 flex items-center gap-0.5 rounded-[6px] border border-inf-border bg-inf-container-hover p-0.5 opacity-0 shadow-md group-focus-within:pointer-events-auto group-focus-within:opacity-100 group-hover:pointer-events-auto group-hover:opacity-100">
                    <IconButton aria-label={`Edit ${secret.name}`} onClick={() => onEdit?.(secret)}>
                      <SquarePen />
                    </IconButton>
                    <IconButton
                      aria-label={`Copy value of ${secret.name}`}
                      onClick={() => navigator.clipboard?.writeText(secret.value)}
                    >
                      <Copy />
                    </IconButton>
                    <IconButton
                      aria-label={`More actions for ${secret.name}`}
                      onClick={() => onMore?.(secret)}
                    >
                      <Ellipsis />
                    </IconButton>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
