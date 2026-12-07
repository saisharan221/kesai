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
// Source: the access control page's members card (frontend/src/pages/project/AccessControlPage/
// components/MembersTab/components/MembersSection.tsx and its table) on the v3 Card, InputGroup,
// Table, Badge and Pagination.
// Fixed: the actions column's header is empty (empty-table-header) and one text pair fails
// contrast (color-contrast). Here the column is named for screen readers.
//
// Usage:
//
//   <MembersTable members={[{ name: "Ada", email: "ada@example.com", role: "admin" }]}
//     onInvite={openInvite} />
import {
  ChevronDown,
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Ellipsis,
  ExternalLink,
  Funnel,
  Search,
  UserPlus,
} from "lucide-react";
import { useState } from "react";
import { Button, cn, HEADING, IconButton } from "@/components/infisical-ui";

export interface Member {
  name: string;
  email: string;
  role: string;
}

export interface MembersTableProps {
  members: Member[];
  onInvite?: () => void;
  onFilter?: () => void;
  onActions?: (member: Member) => void;
  docsUrl?: string;
  className?: string;
}

const TH =
  "h-[30px] border-inf-border border-b px-3 text-left font-bold text-inf-accent text-xs whitespace-nowrap dark:text-inf-label";
const TD = "h-10 border-inf-border border-b px-3 py-1.5 whitespace-nowrap";
const PAGE = 20;

export function MembersTable({
  members,
  onInvite,
  onFilter,
  onActions,
  docsUrl = "https://infisical.com/docs/documentation/platform/access-controls/overview",
  className,
}: MembersTableProps) {
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<{ key: "name" | "email"; up: boolean }>({
    key: "name",
    up: true,
  });
  const [page, setPage] = useState(0);
  const found = members
    .filter((m) => `${m.name} ${m.email} ${m.role}`.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => a[sort.key].localeCompare(b[sort.key]) * (sort.up ? 1 : -1));
  const pages = Math.max(1, Math.ceil(found.length / PAGE));
  const at = Math.min(page, pages - 1);
  const rows = found.slice(at * PAGE, (at + 1) * PAGE);

  return (
    <div
      data-kesai-part="members-table"
      className={cn(
        "infisical-ui flex h-fit flex-col gap-5 rounded-[8px] border border-inf-border bg-inf-card p-5 shadow-xs",
        className,
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="grid gap-2">
          <h2 className={cn(HEADING, "flex items-center gap-1.5 font-normal text-lg leading-none")}>
            Project Users
            <a
              href={docsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-x-1 rounded-[4px] border border-inf-info/10 bg-inf-info/15 py-0.5 pr-1 pl-1.5 font-sans text-[color-mix(in_oklab,var(--inf-info),black_20%)] text-xs dark:text-inf-info outline-0 focus-visible:ring-2 focus-visible:ring-inf-ring"
            >
              Documentation
              <ExternalLink aria-hidden className="size-3" />
            </a>
          </h2>
          <p className="text-inf-accent text-sm dark:text-[color-mix(in_oklab,var(--inf-label)_50%,var(--inf-accent))]">
            Invite and manage project users
          </p>
        </div>
        <Button variant="project" onClick={onInvite}>
          <UserPlus aria-hidden className="size-4" />
          Add Users to Project
        </Button>
      </div>
      <div>
        <div className="mb-4 flex gap-2">
          <div className="flex h-9 min-w-0 flex-1 items-center rounded-[6px] border border-inf-border pl-2.5 shadow-xs focus-within:border-inf-ring focus-within:ring-[3px] focus-within:ring-inf-ring/50">
            <Search aria-hidden className="size-4 text-inf-muted" />
            <input
              data-kesai-input
              aria-label="Search project users"
              placeholder="Search project users..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
              className="w-full min-w-0 bg-transparent px-2.5 text-sm outline-none placeholder:text-inf-muted focus-visible:ring-1 focus-visible:ring-inf-ring"
            />
          </div>
          <IconButton
            variant="outline"
            className="size-9 rounded-[6px]"
            aria-label="Filter users by role"
            onClick={onFilter}
          >
            <Funnel />
          </IconButton>
        </div>
        <div className="overflow-x-auto rounded-[6px] border border-inf-border bg-inf-container">
          <table className="w-max min-w-full border-separate border-spacing-0 text-sm">
            <thead>
              <tr>
                {(["name", "email"] as const).map((key) => (
                  <th
                    key={key}
                    aria-sort={sort.key !== key ? "none" : sort.up ? "ascending" : "descending"}
                    className={cn(TH, "p-0", "w-1/3")}
                  >
                    <button
                      type="button"
                      onClick={() => setSort({ key, up: sort.key === key ? !sort.up : true })}
                      className="flex h-[29px] w-full cursor-pointer items-center gap-1 px-3 capitalize outline-none focus-visible:ring-2 focus-visible:ring-inf-ring focus-visible:ring-inset"
                    >
                      {key}
                      <ChevronDown
                        aria-hidden
                        className={cn(
                          "size-4",
                          sort.key !== key && "opacity-30",
                          sort.key === key && !sort.up && "rotate-180",
                        )}
                      />
                    </button>
                  </th>
                ))}
                <th className={TH}>Project Role</th>
                <th className={cn(TH, "w-12")}>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="[&>tr:last-of-type>td]:border-b-0">
              {rows.map((m) => (
                <tr key={m.email} className="hover:bg-inf-container-hover">
                  <td className={cn(TD, "max-w-0 truncate")}>{m.name}</td>
                  <td className={cn(TD, "max-w-0 truncate")}>{m.email}</td>
                  <td className={TD}>
                    <span className="inline-flex rounded-[4px] border border-inf-neutral/10 bg-inf-neutral/15 px-1.5 py-0.5 text-inf-neutral text-xs capitalize">
                      {m.role}
                    </span>
                  </td>
                  <td className={cn(TD, "pr-1.5 text-right")}>
                    <IconButton aria-label={`Actions for ${m.name}`} onClick={() => onActions?.(m)}>
                      <Ellipsis />
                    </IconButton>
                  </td>
                </tr>
              ))}
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={4} className={cn(TD, "text-center")}>
                    No users match your search.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-end gap-4 px-2 pt-2">
          <p className="text-xs">
            {found.length ? at * PAGE + 1 : 0} - {at * PAGE + rows.length} of {found.length}
          </p>
          <ChevronDown aria-hidden className="-ml-2 size-4" />
          <div className="flex items-center gap-2">
            {(
              [
                ["Go to first page", ChevronFirst, 0],
                ["Go to previous page", ChevronLeft, at - 1],
                ["Go to next page", ChevronRight, at + 1],
                ["Go to last page", ChevronLast, pages - 1],
              ] as const
            ).map(([label, Icon, to]) => (
              <IconButton
                key={label}
                aria-label={label}
                disabled={to < 0 || to >= pages || to === at}
                onClick={() => setPage(to)}
              >
                <Icon />
              </IconButton>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
