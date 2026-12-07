"use client";

import type { SVGProps } from "react";

// SPDX-License-Identifier: Apache-2.0
// From Trigger.dev v4.9.3 (Apache-2.0); made standalone by Kesai Teardowns
//
// Copyright (c) Trigger.dev authors. Licensed under the Apache License, Version 2.0
// (http://www.apache.org/licenses/LICENSE-2.0). Modified by Kesai Teardowns: rewritten as a
// standalone component without Remix, the product's stores or its design-system package.
// Icon paths include Heroicons and Tabler Icons (MIT), as the dashboard renders them.
//
// Heroicons: Copyright (c) Tailwind Labs, Inc.
// Tabler Icons: Copyright (c) 2020-2026 Paweł Kuna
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

const ICONS = {
  plus: {
    box: "0 0 24 24",
    fill: "none",
    stroke: "none",
    width: 0,
    body: '<path d="M5 12L19 12" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path><path d="M12.005 5.005L12.005 19.005" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path>',
  },
  settings: {
    box: "0 0 24 24",
    fill: "none",
    stroke: "none",
    width: 0,
    body: '<path d="M4 7H12" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path><path d="M13 16H21" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path><path d="M18 7L21 7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path><path d="M3 16L6 16" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path><circle cx="15" cy="7" r="3" stroke="currentColor" stroke-width="2"></circle><circle cx="9" cy="16" r="3" stroke="currentColor" stroke-width="2"></circle>',
  },
  clipboard: {
    box: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    width: 1.5,
    body: '<path stroke-linecap="round" stroke-linejoin="round" d="M8.25 7.5V6.108c0-1.135.845-2.098 1.976-2.192.373-.03.748-.057 1.123-.08M15.75 18H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08M15.75 18.75v-1.875a3.375 3.375 0 00-3.375-3.375h-1.5a1.125 1.125 0 01-1.125-1.125v-1.5A3.375 3.375 0 006.375 7.5H5.25m11.9-3.664A2.251 2.251 0 0015 2.25h-1.5a2.251 2.251 0 00-2.15 1.586m5.8 0c.065.21.1.433.1.664v.75h-6V4.5c0-.231.035-.454.1-.664M6.75 7.5H4.875c-.621 0-1.125.504-1.125 1.125v12c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V16.5a9 9 0 00-9-9z"></path>',
  },
  folder: {
    box: "0 0 24 24",
    fill: "none",
    stroke: "none",
    width: 0,
    body: '<path d="M3 6C3 4.89543 3.89543 4 5 4H8.26265C8.73856 4 9.19887 4.16971 9.56089 4.47863L10.9391 5.65471C11.3011 5.96363 11.7614 6.13333 12.2373 6.13333H19C20.1046 6.13333 21 7.02876 21 8.13333V18C21 19.1046 20.1046 20 19 20H5C3.89543 20 3 19.1046 3 18V6Z" stroke="currentColor" stroke-width="2"></path><rect x="3" y="10" width="18" height="10" rx="2" stroke="currentColor" stroke-width="2"></rect>',
  },
  folderOpen: {
    box: "0 0 24 24",
    fill: "none",
    stroke: "none",
    width: 0,
    body: '<path d="M20 8C20 6.96907 19.1643 6.13333 18.1333 6.13333H12.3602C11.8439 6.13333 11.3476 5.93367 10.9751 5.57611L9.91378 4.55723C9.54132 4.19967 9.04502 4 8.52871 4H6C4.89543 4 4 4.89543 4 6V8" stroke="currentColor" stroke-width="2" stroke-linecap="round"></path><path d="M3.24676 13.2209C3.11513 12.0361 4.04251 11 5.23453 11H18.7655C19.9575 11 20.8849 12.0361 20.7532 13.2209L20.1977 18.2209C20.0851 19.2337 19.229 20 18.2099 20H5.79009C4.77099 20 3.91486 19.2337 3.80232 18.2209L3.24676 13.2209Z" stroke="currentColor" stroke-width="2"></path>',
  },
  check: {
    box: "0 0 20 20",
    fill: "currentColor",
    stroke: "none",
    width: 0,
    body: '<path fill-rule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" clip-rule="evenodd"></path>',
  },
} as const;

export type IconName = keyof typeof ICONS;

export function Icon({ name, ...props }: { name: IconName } & SVGProps<SVGSVGElement>) {
  const icon = ICONS[name];
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox={icon.box}
      fill={icon.fill}
      stroke={icon.stroke}
      strokeWidth={icon.width}
      strokeLinecap="round"
      strokeLinejoin="round"
      dangerouslySetInnerHTML={{ __html: icon.body }}
      {...props}
    />
  );
}
