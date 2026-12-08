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
// Source: the API keys page (api-keys.tsx).
// Changed: made standalone with the dashboard's colours inline; accessible names added and muted
// text darkened to 4.5:1.
import { type ReactNode, useState } from "react";
import {
  RiArrowRightUpLine,
  RiEyeLine,
  RiEyeOffLine,
  RiFileCopyLine,
  RiLoopRightFill,
  RiQuestionLine,
} from "react-icons/ri";
import { cn, RING } from "@/components/novu-ui";

export interface ApiKeysProps {
  applicationIdentifier: string;
  secretKey: string;
  apiHostname: string;
  websocketHostname: string;
  onRotate?: () => void;
}

const BUTTON = cn(
  "flex w-9 shrink-0 cursor-pointer items-center justify-center text-[#525866] hover:bg-[#fafafa]",
  RING,
  "focus-visible:ring-inset",
);

function Field({
  label,
  value,
  mask,
  children,
}: {
  label: string;
  value: string;
  mask?: boolean;
  children?: ReactNode;
}) {
  const [shown, setShown] = useState(false);
  const id = `novu-${label.replace(/\W+/g, "-").toLowerCase()}`;
  return (
    <div className="grid grid-cols-[minmax(68px,1fr)_minmax(0,400px)] items-center gap-3 max-md:gap-1.5">
      <label
        htmlFor={id}
        className="inline-flex items-center gap-1 font-medium text-[#525866] text-xs"
      >
        {label}
        <RiQuestionLine aria-hidden className="size-4 text-[#99a0ad]" />
      </label>
      <div className="flex min-w-0 items-center gap-2 max-md:gap-1">
        {/* Narrow: the field shrinks (min-w-0), so its buttons and what follows stay in view. */}
        <div className="flex h-[38px] min-w-0 flex-1 divide-x divide-[#e1e4ea] overflow-hidden rounded-lg border border-[#e1e4ea] shadow-xs">
          <input
            id={id}
            readOnly
            value={mask && !shown ? `${"•".repeat(28)}${value.slice(-4)}` : value}
            className={cn(
              "w-full min-w-0 bg-white px-2.5 font-[family-name:JetBrains_Mono,monospace] text-[#6b7180] text-xs",
              RING,
              "focus-visible:ring-inset",
            )}
          />
          {mask && (
            <button
              type="button"
              aria-label={shown ? `Hide ${label}` : `Reveal ${label}`}
              onClick={() => setShown(!shown)}
              className={BUTTON}
            >
              {shown ? (
                <RiEyeOffLine aria-hidden className="size-4" />
              ) : (
                <RiEyeLine aria-hidden className="size-4" />
              )}
            </button>
          )}
          <button
            type="button"
            data-kesai-item
            aria-label={`Copy ${label}`}
            onClick={() => navigator.clipboard.writeText(value)}
            className={BUTTON}
          >
            <RiFileCopyLine aria-hidden className="size-3.5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Card({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <section className="w-full overflow-hidden rounded-xl border border-[#ebebeb] bg-white">
      <div className="flex flex-col bg-[#fafafa] p-4">
        <h2 className="font-medium text-sm">{title}</h2>
        <p className="mt-1 text-[#6b7180] text-xs leading-4 [&>a]:h-4 [&>a]:align-top">
          {text}{" "}
          <a
            href="https://docs.novu.co"
            aria-label={`Read the docs about ${title}`}
            className={cn("inline-flex items-center gap-1 underline underline-offset-[3px]", RING)}
          >
            Read the docs
            <RiArrowRightUpLine aria-hidden className="size-4" />
          </a>
        </p>
      </div>
      <div className="space-y-4 border-[#ebebeb] border-t p-4">{children}</div>
    </section>
  );
}

export function ApiKeys({
  applicationIdentifier,
  secretKey,
  apiHostname,
  websocketHostname,
  onRotate,
}: ApiKeysProps) {
  return (
    <div
      data-kesai-part="api-keys"
      className="novu-ui mx-auto flex w-full max-w-[800px] flex-col gap-6 bg-white px-14 py-14 max-[359px]:px-2"
    >
      <Card title="<Inbox />" text="Use the public application identifier in Novu <Inbox />.">
        <Field label="Application Identifier" value={applicationIdentifier} />
      </Card>
      <Card
        title="Secret Keys"
        text="Use the secret key to authenticate your SDK requests. Keep it secure and never share it publicly."
      >
        <Field label="Secret Key" value={secretKey} mask>
          <button
            type="button"
            aria-label="Rotate secret key"
            onClick={onRotate}
            className={cn(BUTTON, "h-[38px] rounded-lg border border-[#e1e4ea]")}
          >
            <RiLoopRightFill aria-hidden className="size-4" />
          </button>
        </Field>
      </Card>
      <Card title="API URLs" text="API and WebSocket endpoints for your self-hosted Novu instance.">
        <Field label="API Hostname" value={apiHostname} />
        <Field label="WebSocket Hostname" value={websocketHostname} />
      </Card>
    </div>
  );
}
