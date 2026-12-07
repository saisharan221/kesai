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
  dev: {
    box: "0 0 20 20",
    fill: "none",
    stroke: "none",
    width: 0,
    body: '<circle cx="10" cy="10" r="2" fill="currentColor"></circle><path d="M7 3H5C3.89543 3 3 3.89543 3 5V7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path><path d="M17 7L17 5C17 3.89543 16.1046 3 15 3L13 3" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path><path d="M13 17L15 17C16.1046 17 17 16.1046 17 15L17 13" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path><path d="M3 13L3 15C3 16.1046 3.89543 17 5 17L7 17" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path>',
  },
  chevron: {
    box: "0 0 20 20",
    fill: "currentColor",
    stroke: "none",
    width: 0,
    body: '<path fill-rule="evenodd" d="M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z" clip-rule="evenodd"></path>',
  },
  staging: {
    box: "0 0 20 20",
    fill: "none",
    stroke: "none",
    width: 0,
    body: '<circle cx="10" cy="10" r="2" fill="currentColor"></circle><rect x="3" y="3" width="14" height="14" rx="3" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></rect>',
  },
  prod: {
    box: "0 0 20 20",
    fill: "none",
    stroke: "none",
    width: 0,
    body: '<rect x="3" y="3" width="14" height="14" rx="3" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></rect><path d="M10.4174 6.23514C10.263 5.86384 9.73701 5.86384 9.58258 6.23514L8.70207 8.35213L6.4166 8.53536C6.01575 8.56749 5.85322 9.06773 6.15862 9.32934L7.89991 10.8209L7.36792 13.0512C7.27461 13.4423 7.70014 13.7515 8.04332 13.5419L10 12.3467L11.9567 13.5419C12.2999 13.7515 12.7254 13.4423 12.6321 13.0512L12.1001 10.8209L13.8414 9.32934C14.1468 9.06773 13.9842 8.56749 13.5834 8.53536L11.2979 8.35213L10.4174 6.23514Z" fill="currentColor"></path>',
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
