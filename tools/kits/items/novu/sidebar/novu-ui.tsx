"use client";

// SPDX-License-Identifier: MIT
// From Novu v3.21.0 (MIT); made standalone by Kesai Teardowns
//
// MIT License
//
// Copyright (c) 2019 Noti-fire Apps Ltd.
// shadcn/ui, which the dashboard's primitives are built on: Copyright (c) 2023 shadcn (MIT, the
// terms below).
// Icons from Remix Icon (https://github.com/Remix-Design/RemixIcon), Apache-2.0
// (http://www.apache.org/licenses/LICENSE-2.0); its licence names no copyright holder.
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
// Source: apps/dashboard/src/components/icons/{mail-3-fill,notification-5-fill,sms,api}.tsx and
// icons/utils.ts, with the step colours from the dashboard's theme.
import type { ComponentType } from "react";
import {
  RiCellphoneFill,
  RiChatThreadFill,
  RiHourglassFill,
  RiShadowLine,
  RiSpeedUpFill,
} from "react-icons/ri";

export const cn = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

/** The ring every control shows on keyboard focus. */
export const RING = "outline-none focus-visible:ring-2 focus-visible:ring-[#525866]";

export function MailIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 11 10"
      fill="currentColor"
      className={className}
      width="1em"
      height="1em"
    >
      <path d="M4.70703 1.87402H3.3125H2.60547H2.375V2.0459V2.81152V3.60059V5.33887L0.503906 3.9541C0.535156 3.60059 0.716797 3.27246 1.00586 3.05957L1.4375 2.73926V1.87402C1.4375 1.35645 1.85742 0.936523 2.375 0.936523H3.87109L4.8457 0.21582C5.03516 0.0751953 5.26367 -0.000976562 5.5 -0.000976562C5.73633 -0.000976562 5.96484 0.0751953 6.1543 0.213867L7.12891 0.936523H8.625C9.14258 0.936523 9.5625 1.35645 9.5625 1.87402V2.73926L9.99414 3.05957C10.2832 3.27246 10.4648 3.60059 10.4961 3.9541L8.625 5.33887V3.60059V2.81152V2.0459V1.87402H8.39453H7.6875H6.29297H4.70508H4.70703ZM0.5 8.74902V4.72754L4.75 7.87598C4.9668 8.03613 5.23047 8.12402 5.5 8.12402C5.76953 8.12402 6.0332 8.03809 6.25 7.87598L10.5 4.72754V8.74902C10.5 9.43848 9.93945 9.99902 9.25 9.99902H1.75C1.06055 9.99902 0.5 9.43848 0.5 8.74902ZM3.9375 3.12402H7.0625C7.23438 3.12402 7.375 3.26465 7.375 3.43652C7.375 3.6084 7.23438 3.74902 7.0625 3.74902H3.9375C3.76562 3.74902 3.625 3.6084 3.625 3.43652C3.625 3.26465 3.76562 3.12402 3.9375 3.12402ZM3.9375 4.37402H7.0625C7.23438 4.37402 7.375 4.51465 7.375 4.68652C7.375 4.8584 7.23438 4.99902 7.0625 4.99902H3.9375C3.76562 4.99902 3.625 4.8584 3.625 4.68652C3.625 4.51465 3.76562 4.37402 3.9375 4.37402Z" />
    </svg>
  );
}

export function BellIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 9 12"
      fill="currentColor"
      className={className}
      width="1em"
      height="1em"
    >
      <path d="M4.5.856a.642.642 0 0 0-.643.643v.386a3.216 3.216 0 0 0-2.572 3.15v.377c0 .945-.347 1.857-.974 2.564l-.149.167a.642.642 0 0 0 .48 1.07h7.715a.644.644 0 0 0 .48-1.07l-.149-.167a3.863 3.863 0 0 1-.974-2.564v-.377a3.216 3.216 0 0 0-2.572-3.15v-.386A.642.642 0 0 0 4.5.856Zm.91 9.91c.24-.24.375-.568.375-.91H3.214a1.286 1.286 0 0 0 2.196.91Z" />
    </svg>
  );
}

export function SmsIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 17 15"
      fill="currentColor"
      className={className}
      width="1em"
      height="1em"
    >
      <path d="M8.5 13.693c4.42 0 8-3.064 8-6.847C16.5 3.064 12.92 0 8.5 0 4.084-.001.503 3.064.503 6.846c0 1.485.553 2.858 1.49 3.98-.06.807-.356 1.524-.669 2.07a5.945 5.945 0 0 1-.628.9l-.04.046-.01.01a.542.542 0 0 0-.106.572.5.5 0 0 0 .463.326c.896 0 1.8-.293 2.55-.635a9.244 9.244 0 0 0 1.696-1.008c.994.379 2.094.59 3.253.59v-.004ZM3.502 5.951c0-.668.516-1.212 1.15-1.212h.6c.275 0 .5.237.5.527 0 .29-.225.527-.5.527h-.6a.154.154 0 0 0-.15.158c0 .052.025.102.069.131l.919.646c.321.224.512.602.512 1.01 0 .669-.516 1.212-1.15 1.212l-.85.003a.515.515 0 0 1-.5-.527c0-.29.225-.526.5-.526h.85c.085 0 .15-.073.15-.158a.158.158 0 0 0-.069-.132l-.918-.645A1.244 1.244 0 0 1 3.5 5.95Zm8.65-1.212h.6c.274 0 .5.237.5.527 0 .29-.226.527-.5.527h-.6c-.085 0-.15.072-.15.158 0 .052.024.102.068.131l.919.646c.319.224.512.602.512 1.01 0 .669-.515 1.212-1.15 1.212l-.85.003a.515.515 0 0 1-.5-.527c0-.29.226-.526.5-.526h.85c.085 0 .15-.073.15-.158a.158.158 0 0 0-.068-.132l-.919-.645a1.233 1.233 0 0 1-.512-1.01c0-.67.515-1.212 1.15-1.212v-.004ZM7.4 4.95l1.1 1.544L9.6 4.95a.486.486 0 0 1 .559-.184c.206.072.34.273.34.5v3.16c0 .29-.224.527-.5.527a.515.515 0 0 1-.5-.527v-1.58l-.6.843a.495.495 0 0 1-.4.21.495.495 0 0 1-.4-.21l-.6-.843v1.58c0 .29-.224.527-.499.527a.515.515 0 0 1-.5-.527v-3.16c0-.227.137-.428.34-.5a.488.488 0 0 1 .56.184Z" />
    </svg>
  );
}

export function ApiIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 12 12"
      fill="currentColor"
      className={className}
      width="1em"
      height="1em"
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M10.5 2.54999H1.5C1.08578 2.54999 0.75 2.88577 0.75 3.29999V8.69999C0.75 9.11423 1.08578 9.44999 1.5 9.44999H10.5C10.9142 9.44999 11.25 9.11423 11.25 8.69999V3.29999C11.25 2.88577 10.9142 2.54999 10.5 2.54999ZM1.5 1.79999C0.671574 1.79999 0 2.47156 0 3.29999V8.69999C0 9.52841 0.671574 10.2 1.5 10.2H10.5C11.3284 10.2 12 9.52841 12 8.69999V3.29999C12 2.47156 11.3284 1.79999 10.5 1.79999H1.5ZM3.3 5.99999V5.24999C3.3 5.16715 3.36716 5.09999 3.45 5.09999H3.75C3.83284 5.09999 3.9 5.16715 3.9 5.24999V5.99999H3.3ZM3.3 6.89999V7.79999H2.4V5.24999C2.4 4.67009 2.8701 4.19999 3.45 4.19999H3.75C4.3299 4.19999 4.8 4.67009 4.8 5.24999V7.79999H3.9V6.89999H3.3ZM6.45 6.59999V7.79999H5.55V6.59999V6.14999V4.64999V4.19999H6H6.45H6.9C7.4799 4.19999 7.95 4.67009 7.95 5.24999V5.54999C7.95 6.12989 7.4799 6.59999 6.9 6.59999H6.45ZM6.45 5.69999H6.9C6.98286 5.69999 7.05 5.63283 7.05 5.54999V5.24999C7.05 5.16715 6.98286 5.09999 6.9 5.09999H6.45V5.69999ZM8.7 7.79999H9.6V4.19999H8.7V7.79999Z"
      />
    </svg>
  );
}

export type StepType =
  | "email"
  | "in_app"
  | "push"
  | "chat"
  | "sms"
  | "delay"
  | "digest"
  | "throttle"
  | "http_request";

export const STEPS: Record<
  StepType,
  { label: string; color: string; Icon: ComponentType<{ className?: string }> }
> = {
  email: { label: "Email", color: "#335cff", Icon: MailIcon },
  in_app: { label: "In-App", color: "#22d3bb", Icon: BellIcon },
  push: { label: "Push", color: "#47c2ff", Icon: RiCellphoneFill },
  chat: { label: "Chat", color: "#7e52f4", Icon: RiChatThreadFill },
  sms: { label: "SMS", color: "#fb3747", Icon: SmsIcon },
  delay: { label: "Delay", color: "#ff8547", Icon: RiHourglassFill },
  digest: { label: "Digest", color: "#fb4ba3", Icon: RiShadowLine },
  throttle: { label: "Throttle", color: "#fb3747", Icon: RiSpeedUpFill },
  http_request: { label: "HTTP Request", color: "#7e52f4", Icon: ApiIcon },
};
