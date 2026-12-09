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
// Source: app/client/src/ce/pages/workspace/InviteUsersForm.tsx
// Changed: made standalone on Radix dialog, tabs and switch; a native role select; every field is labelled and the orange is darker.
import { Dialog, Switch, Tabs } from "radix-ui";
import { type ReactNode, useState } from "react";
import {
  RiArrowDownSLine,
  RiArrowRightSLine,
  RiCloseLine,
  RiLinkM,
  RiQuestionLine,
  RiUserLine,
} from "react-icons/ri";
import { cn, RING } from "@/components/appsmith-ui";

const AS_CHILD = { asChild: true } as const;

export interface Member {
  initials: string;
  name: string;
  role: string;
}

export interface InviteModalProps {
  workspace: string;
  members: Member[];
  roles: string[];
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onInvite?: (emails: string, role: string) => void;
  onCopy?: () => void;
  trigger?: ReactNode;
}

const TAB =
  "cursor-pointer rounded px-1 pb-2 text-[#6a7585] data-[state=active]:border-[#c4480f] data-[state=active]:border-b-2 data-[state=active]:text-[#4c5664]";

export function InviteModal({
  workspace,
  members,
  roles,
  open,
  onOpenChange,
  onInvite,
  onCopy,
  trigger,
}: InviteModalProps) {
  const [emails, setEmails] = useState("");
  const [role, setRole] = useState("");
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      {trigger && <Dialog.Trigger {...AS_CHILD}>{trigger}</Dialog.Trigger>}
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/45" />
        <Dialog.Content
          data-kesai-part="invite-modal"
          aria-describedby={undefined}
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            (e.currentTarget as HTMLElement)
              .querySelector<HTMLInputElement>("input[type=email]")
              ?.focus();
          }}
          className="appsmith-ui fixed top-[206px] left-1/2 w-[640px] max-w-[calc(100vw-24px)] -translate-x-1/2 rounded bg-white px-5 pb-4 text-sm max-md:top-8 md:h-[386px]"
        >
          <div className="flex h-[66px] items-center">
            <Dialog.Title className="font-medium text-[#202939] text-xl">
              Invite users to {workspace}
            </Dialog.Title>
            <Dialog.Close
              aria-label="Close"
              className={cn(
                "-mr-1 ml-auto flex size-9 cursor-pointer items-center justify-center rounded",
                RING,
              )}
            >
              <RiCloseLine aria-hidden className="size-4" />
            </Dialog.Close>
          </div>
          <Tabs.Root defaultValue="invite">
            <Tabs.List
              aria-label="Share"
              className="mt-2.5 flex h-[38px] items-end gap-3 border-[#cdd5df] border-b px-0.5"
            >
              <Tabs.Trigger value="invite" className={cn(TAB, RING)}>
                Invite
              </Tabs.Trigger>
              <Tabs.Trigger value="embed" className={cn(TAB, RING)}>
                Embed
              </Tabs.Trigger>
            </Tabs.List>
            <Tabs.Content value="invite" className="pt-3 outline-none">
              <form
                className="flex gap-3 max-md:flex-wrap"
                onSubmit={(e) => {
                  e.preventDefault();
                  onInvite?.(emails, role);
                }}
              >
                <input
                  type="email"
                  multiple
                  aria-label="Email addresses"
                  placeholder="Enter email address(es)"
                  value={emails}
                  onChange={(e) => setEmails(e.target.value)}
                  className={cn(
                    "ml-0.5 h-9 w-[295px] rounded border border-[#4c5664] px-[5px] placeholder:text-[#6a7585] max-md:w-full",
                    RING,
                  )}
                />
                <span className="relative">
                  <select
                    aria-label="Role"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className={cn(
                      "h-9 w-[198px] cursor-pointer appearance-none rounded border border-[#cdd5df] bg-white px-2 text-[#6a7585]",
                      RING,
                    )}
                  >
                    <option value="">Select a role</option>
                    {roles.map((r) => (
                      <option key={r}>{r}</option>
                    ))}
                  </select>
                  <RiArrowDownSLine
                    aria-hidden
                    className="pointer-events-none absolute top-2.5 right-2 size-4"
                  />
                </span>
                <button
                  type="submit"
                  disabled={!emails || !role}
                  className={cn(
                    "h-9 w-20 cursor-pointer rounded bg-[#e15615] font-semibold text-white enabled:bg-[#c4480f] disabled:cursor-default disabled:opacity-60",
                    RING,
                  )}
                >
                  Invite
                </button>
              </form>
              <p className="relative mt-[10px] pl-6">
                <RiUserLine aria-hidden className="absolute top-0.5 left-0 size-4" />
                Users will have access to all applications in the workspace. For application-level
                access, try out our <span className="text-[#c4480f]">business plan</span>
              </p>
              <ul className="mt-3 ml-0.5 border-[#cdd5df] border-b">
                {members.map((m) => (
                  <li key={m.name} data-kesai-item className="flex h-[54px] items-center pr-2">
                    <span
                      aria-hidden
                      className="mr-2.5 flex size-8 items-center justify-center rounded-full bg-[#f1f5f9]"
                    >
                      {m.initials}
                    </span>
                    <span className="mr-auto font-medium">{m.name}</span>
                    <span>{m.role}</span>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                data-kesai-target="hover"
                className={cn(
                  "mt-3 flex cursor-pointer items-center gap-1 rounded hover:underline",
                  RING,
                )}
              >
                Manage users
                <RiArrowRightSLine aria-hidden className="size-4" />
              </button>
            </Tabs.Content>
            <Tabs.Content value="embed" className="py-6">
              <p>Embed this app by putting its URL in an iframe.</p>
            </Tabs.Content>
          </Tabs.Root>
          <div className="mt-3 flex items-center border-[#cdd5df] border-t pt-3 max-md:flex-wrap max-md:gap-2">
            <button
              type="button"
              onClick={onCopy}
              className={cn(
                "flex h-9 cursor-pointer items-center gap-2 rounded px-3 font-semibold",
                RING,
              )}
            >
              Copy application url
              <RiLinkM aria-hidden className="size-4" />
            </button>
            <label htmlFor="appsmith-public" className="ml-auto">
              Make application public
            </label>
            <RiQuestionLine aria-hidden className="mx-2 size-4" />
            <Switch.Root
              id="appsmith-public"
              className={cn(
                "h-5 w-8 cursor-pointer rounded-full bg-[#cdd5df] p-0.5 data-[state=checked]:bg-[#c4480f]",
                RING,
              )}
            >
              <Switch.Thumb className="block size-4 rounded-full bg-white data-[state=checked]:translate-x-3" />
            </Switch.Root>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
