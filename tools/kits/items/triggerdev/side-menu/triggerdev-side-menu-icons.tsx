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
  updown: {
    box: "0 0 24 24",
    fill: "none",
    stroke: "none",
    width: 0,
    body: '<path d="M7.5 9L12 5L16.5 9" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path><path d="M7.5 15L12 19L16.5 15" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path>',
  },
  account: {
    box: "0 0 24 24",
    fill: "none",
    stroke: "none",
    width: 0,
    body: '<circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2"></circle><circle cx="12" cy="9.5" r="2.5" stroke="currentColor" stroke-width="2"></circle><path d="M6 19C7.00156 16.6478 9.32233 15 12.0254 15C14.6837 15 16.9724 16.5938 18 18.884" stroke="currentColor" stroke-width="2"></path>',
  },
  folder: {
    box: "0 0 24 24",
    fill: "none",
    stroke: "none",
    width: 0,
    body: '<path d="M20 8C20 6.96907 19.1643 6.13333 18.1333 6.13333H12.3602C11.8439 6.13333 11.3476 5.93367 10.9751 5.57611L9.91378 4.55723C9.54132 4.19967 9.04502 4 8.52871 4H6C4.89543 4 4 4.89543 4 6V8" stroke="currentColor" stroke-width="2" stroke-linecap="round"></path><path d="M3.24676 13.2209C3.11513 12.0361 4.04251 11 5.23453 11H18.7655C19.9575 11 20.8849 12.0361 20.7532 13.2209L20.1977 18.2209C20.0851 19.2337 19.229 20 18.2099 20H5.79009C4.77099 20 3.91486 19.2337 3.80232 18.2209L3.24676 13.2209Z" stroke="currentColor" stroke-width="2"></path>',
  },
  prod: {
    box: "0 0 20 20",
    fill: "none",
    stroke: "none",
    width: 0,
    body: '<rect x="3" y="3" width="14" height="14" rx="3" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></rect><path d="M10.4174 6.23514C10.263 5.86384 9.73701 5.86384 9.58258 6.23514L8.70207 8.35213L6.4166 8.53536C6.01575 8.56749 5.85322 9.06773 6.15862 9.32934L7.89991 10.8209L7.36792 13.0512C7.27461 13.4423 7.70014 13.7515 8.04332 13.5419L10 12.3467L11.9567 13.5419C12.2999 13.7515 12.7254 13.4423 12.6321 13.0512L12.1001 10.8209L13.8414 9.32934C14.1468 9.06773 13.9842 8.56749 13.5834 8.53536L11.2979 8.35213L10.4174 6.23514Z" fill="currentColor"></path>',
  },
  tasks: {
    box: "0 0 24 24",
    fill: "none",
    stroke: "none",
    width: 0,
    body: '<rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" stroke-width="2"></rect><rect width="8.993" height="2" rx="1" transform="matrix(1 0 0 -1 7.5035 9)" fill="currentColor"></rect><path d="M11 8.49536L11 16.4954C11 17.0476 11.4477 17.4954 12 17.4954C12.5523 17.4954 13 17.0476 13 16.4954L13 8.49536L11 8.49536Z" fill="currentColor"></path>',
  },
  runs: {
    box: "0 0 24 24",
    fill: "none",
    stroke: "none",
    width: 0,
    body: '<path d="M7 6.5L19 6.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path><path d="M3 17.5L13 17.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path><path d="M16 11L20.5 6.5L16 2" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path><path d="M10 22L14.5 17.5L10 13" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path>',
  },
  sessions: {
    box: "0 0 24 24",
    fill: "none",
    stroke: "none",
    width: 0,
    body: '<path fill-rule="evenodd" clip-rule="evenodd" d="M5.42975 3.52374C7.56942 3.17905 9.76406 3 12 3C14.2359 3 16.4306 3.17905 18.5702 3.52374C20.0066 3.75513 21 5.01325 21 6.42589V13.5741C21 14.9868 20.0066 16.2449 18.5702 16.4763C16.8747 16.7494 15.1447 16.9185 13.3869 16.977C13.1832 16.9837 12.9952 17.0654 12.8594 17.2013L9.28032 20.7803C9.06582 20.9948 8.74323 21.059 8.46298 20.9429C8.18272 20.8268 7.99999 20.5534 7.99999 20.25V16.8073C7.13516 16.7236 6.27812 16.6129 5.42975 16.4763C3.99338 16.2449 2.99998 14.9868 2.99998 13.5741V6.42589C2.99998 5.01325 3.99337 3.75513 5.42975 3.52374Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"></path><path fill-rule="evenodd" clip-rule="evenodd" d="M12 6C12.3443 6 12.6501 6.22034 12.7589 6.54702L13.1795 7.8086C13.3387 8.28637 13.7136 8.66127 14.1914 8.82053L15.453 9.24106C15.7797 9.34995 16 9.65566 16 10C16 10.3443 15.7797 10.6501 15.453 10.7589L14.1914 11.1795C13.7136 11.3387 13.3387 11.7136 13.1795 12.1914L12.7589 13.453C12.6501 13.7797 12.3443 14 12 14C11.6557 14 11.3499 13.7797 11.2411 13.453L10.8205 12.1914C10.6613 11.7136 10.2864 11.3387 9.8086 11.1795L8.54702 10.7589C8.22034 10.6501 8 10.3443 8 10C8 9.65566 8.22034 9.34995 8.54702 9.24106L9.8086 8.82053C10.2864 8.66127 10.6613 8.28637 10.8205 7.8086L11.2411 6.54702C11.3499 6.22034 11.6557 6 12 6Z" fill="currentColor"></path>',
  },
  caret: {
    box: "0 0 6 5",
    fill: "none",
    stroke: "none",
    width: 0,
    body: '<path d="M3.43301 4.25C3.24056 4.58333 2.75944 4.58333 2.56699 4.25L0.834937 1.25C0.642486 0.916667 0.883049 0.5 1.26795 0.5L4.73205 0.5C5.11695 0.5 5.35751 0.916667 5.16506 1.25L3.43301 4.25Z" fill="currentColor"></path>',
  },
  dots: {
    box: "0 0 20 20",
    fill: "currentColor",
    stroke: "none",
    width: 0,
    body: '<path d="M3 10a1.5 1.5 0 113 0 1.5 1.5 0 01-3 0zM8.5 10a1.5 1.5 0 113 0 1.5 1.5 0 01-3 0zM15.5 8.5a1.5 1.5 0 100 3 1.5 1.5 0 000-3z"></path>',
  },
  deploys: {
    box: "0 0 24 24",
    fill: "none",
    stroke: "none",
    width: 0,
    body: '<rect x="3" y="4" width="18" height="16" rx="2" stroke="currentColor" stroke-width="2"></rect><line x1="4" y1="12" x2="20" y2="12" stroke="currentColor" stroke-width="2"></line><circle cx="17.25" cy="8" r="1.25" fill="currentColor"></circle><circle cx="17.25" cy="16" r="1.25" fill="currentColor"></circle>',
  },
  branches: {
    box: "0 0 18 18",
    fill: "none",
    stroke: "none",
    width: 0,
    body: '<path d="M2.23059 7C1.65409 6.99967 1.30545 6.36259 1.61634 5.87695L3.88489 2.33301C4.17195 1.88466 4.82727 1.88472 5.11438 2.33301L7.38294 5.87695C7.69386 6.36265 7.34531 6.99982 6.76868 7L2.23059 7Z" fill="currentColor"></path><path d="M3.5 6H5.5V15C5.5 15.5523 5.05228 16 4.5 16C3.94772 16 3.5 15.5523 3.5 15V6Z" fill="currentColor"></path><path d="M13.5 7V7.5C13.5 9.15685 12.1569 10.5 10.5 10.5H7.5C5.84315 10.5 4.5 11.8431 4.5 13.5V15" stroke="currentColor" stroke-width="2"></path><circle cx="13.5" cy="5" r="2" stroke="currentColor" stroke-width="2"></circle>',
  },
  regions: {
    box: "0 0 24 24",
    fill: "none",
    stroke: "none",
    width: 0,
    body: '<circle cx="12" cy="12.0232" r="9" stroke="currentColor" stroke-width="2"></circle><path d="M12 3C12.7978 3 13.789 3.67288 14.6406 5.37598C15.4624 7.0195 16 9.36016 16 12C16 14.6398 15.4624 16.9805 14.6406 18.624C13.789 20.3271 12.7978 21 12 21C11.2022 21 10.211 20.3271 9.35938 18.624C8.53761 16.9805 8 14.6398 8 12C8 9.36016 8.53761 7.0195 9.35938 5.37598C10.211 3.67288 11.2022 3 12 3Z" stroke="currentColor" stroke-width="2"></path><path d="M4 9H20" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path><path d="M4 15H20" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path>',
  },
  upgrades: {
    box: "0 0 20 20",
    fill: "currentColor",
    stroke: "none",
    width: 0,
    body: '<path fill-rule="evenodd" d="M9.661 2.237a.531.531 0 01.678 0 11.947 11.947 0 007.078 2.749.5.5 0 01.479.425c.069.52.104 1.05.104 1.59 0 5.162-3.26 9.563-7.834 11.256a.48.48 0 01-.332 0C5.26 16.564 2 12.163 2 7c0-.538.035-1.069.104-1.589a.5.5 0 01.48-.425 11.947 11.947 0 007.077-2.75zm4.196 5.954a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z" clip-rule="evenodd"></path>',
  },
  keys: {
    box: "0 0 24 24",
    fill: "none",
    stroke: "none",
    width: 0,
    body: '<circle cx="15.5" cy="8.5" r="1.5" fill="currentColor"></circle><path d="M3.50164 20.9983L7.30857 20.9859C7.44061 20.9854 7.56712 20.9328 7.66049 20.8394L10.3536 18.1464C10.4473 18.0526 10.5 17.9254 10.5 17.7928L10.5 15.6098C10.5 15.2943 10.7887 15.0577 11.0981 15.1195L12.7376 15.4474C12.9015 15.4802 13.071 15.4289 13.1892 15.3107L14.5771 13.9228C14.8772 13.9735 15.1855 13.9999 15.5 13.9999C18.5376 13.9999 21 11.5375 21 8.49993C21 5.46236 18.5376 2.99993 15.5 2.99993C12.4624 2.99993 10 5.46236 10 8.49993C10 8.96086 10.0567 9.40856 10.1635 9.83642L3.14645 16.8535C3.05268 16.9472 3 17.0744 3 17.207L3 20.4983C3 20.7751 3.22486 20.9992 3.50164 20.9983Z" stroke="currentColor" stroke-width="2"></path>',
  },
  envvars: {
    box: "0 0 24 24",
    fill: "none",
    stroke: "none",
    width: 0,
    body: '<rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" stroke-width="2"></rect><circle cx="9.5" cy="11.5" r="2.5" stroke="currentColor" stroke-width="2"></circle><path d="M14 18.5C14 16.0147 11.9853 14 9.5 14C7.01472 14 5 16.0147 5 18.5" stroke="currentColor" stroke-width="2"></path><rect x="16" y="8" width="5" height="2" rx="1" fill="currentColor"></rect><rect x="16" y="12" width="5" height="2" rx="1" fill="currentColor"></rect>',
  },
  tokens: {
    box: "0 0 24 24",
    fill: "none",
    stroke: "none",
    width: 0,
    body: '<path d="M15.1718 3.00043C15.4369 3.00049 15.6908 3.10564 15.8782 3.29305L20.7066 8.1216C20.8941 8.30914 21.0003 8.56363 21.0003 8.82885L20.9996 15.1718C20.9996 15.4369 20.8944 15.6907 20.707 15.8782L15.8781 20.7075C15.6906 20.8947 15.4362 21.0002 15.1712 21.0002L8.82829 20.9996C8.5632 20.9996 8.30933 20.8944 8.12184 20.707L3.29315 15.8794C3.10561 15.6918 2.99982 15.4364 2.99982 15.1712L3.00045 8.82827C3.00052 8.5632 3.10567 8.30929 3.29307 8.12182L8.12162 3.2935C8.30915 3.10597 8.56365 2.99981 8.82886 2.9998L15.1718 3.00043Z" stroke="currentColor" stroke-width="2"></path><path d="M8.49998 9C8.49998 8.44772 8.9477 8 9.49998 8H9.99998C10.5523 8 11 8.44772 11 9V15C11 15.5523 10.5523 16 9.99998 16H9.49998C8.9477 16 8.49998 15.5523 8.49998 15L8.49998 9Z" fill="currentColor"></path><path d="M13 9C13 8.44772 13.4477 8 14 8H14.5C15.0523 8 15.5 8.44772 15.5 9V15C15.5 15.5523 15.0523 16 14.5 16H14C13.4477 16 13 15.5523 13 15L13 9Z" fill="currentColor"></path>',
  },
  batches: {
    box: "0 0 24 24",
    fill: "none",
    stroke: "none",
    width: 0,
    body: '<rect x="3" y="3" width="7" height="7" rx="2" stroke="currentColor" stroke-width="2"></rect><rect x="3" y="14" width="7" height="7" rx="2" stroke="currentColor" stroke-width="2"></rect><rect x="14" y="3" width="7" height="7" rx="2" stroke="currentColor" stroke-width="2"></rect><rect x="14" y="14" width="7" height="7" rx="2" stroke="currentColor" stroke-width="2"></rect>',
  },
  bulk: {
    box: "0 0 18 18",
    fill: "none",
    stroke: "none",
    width: 0,
    body: '<path d="M2.85001 3.82759L4.09139 5.06897L6.16035 3" stroke="currentColor" stroke-width="1.65517" stroke-linecap="round" stroke-linejoin="round"></path><path d="M2.85001 8.82759L4.09139 10.069L6.16035 8" stroke="currentColor" stroke-width="1.65517" stroke-linecap="round" stroke-linejoin="round"></path><path d="M2.85001 13.8276L4.09139 15.069L6.16035 13" stroke="currentColor" stroke-width="1.65517" stroke-linecap="round" stroke-linejoin="round"></path><path d="M9 4H15" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path><path d="M9 9H15" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path><path d="M9 14H15" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path>',
  },
  alerts: {
    box: "0 0 24 24",
    fill: "none",
    stroke: "none",
    width: 0,
    body: '<path d="M15 18C15 19.6569 13.6569 21 12 21C10.3431 21 9 19.6569 9 18" stroke="currentColor" stroke-width="2"></path><path d="M12 3C15.4217 3 18.2705 5.63978 18.5762 9.06641C18.7369 10.8684 18.9014 12.5444 19.0156 13.1777C19.1051 13.6742 19.2358 14.3446 19.373 15.0332L19.7715 16.9971C19.7714 16.9973 19.7713 16.9981 19.7705 16.999L19.7695 17H4.23047L4.22949 16.999L4.22852 16.9971C4.46222 15.8599 4.80534 14.1705 4.98438 13.1777C5.09858 12.5444 5.26306 10.8684 5.42383 9.06641C5.72954 5.63978 8.57828 3 12 3Z" stroke="currentColor" stroke-width="2"></path>',
  },
  limits: {
    box: "0 0 24 24",
    fill: "none",
    stroke: "none",
    width: 0,
    body: '<circle cx="12" cy="12.0232" r="9" stroke="currentColor" stroke-width="2"></circle><path d="M12 12L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path>',
  },
  integrations: {
    box: "0 0 24 24",
    fill: "none",
    stroke: "none",
    width: 0,
    body: '<path d="M10 14V21H4C3.44772 21 3 20.5523 3 20V14H10Z" stroke="currentColor" stroke-width="2"></path><path d="M4 7H10V14H3V8C3 7.44772 3.44772 7 4 7Z" stroke="currentColor" stroke-width="2"></path><path d="M17 14V20C17 20.5523 16.5523 21 16 21H10V14H17Z" stroke="currentColor" stroke-width="2"></path><path d="M15 3H20C20.5523 3 21 3.44772 21 4V9C21 9.55228 20.5523 10 20 10H14V4C14 3.44772 14.4477 3 15 3Z" stroke="currentColor" stroke-width="2"></path>',
  },
  help: {
    box: "0 0 24 24",
    fill: "none",
    stroke: "none",
    width: 0,
    body: '<circle cx="12" cy="12.0232" r="9" stroke="currentColor" stroke-width="2"></circle><path d="M9.27051 8.7533C9.7438 7.71876 10.788 7 12 7C13.6569 7 15 8.34315 15 10C15 11.6569 13.6569 13 12 13V14.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path><circle cx="12" cy="17" r="1" fill="currentColor"></circle>',
  },
  collapse: {
    box: "0 0 24 24",
    fill: "none",
    stroke: "none",
    width: 0,
    body: '<rect x="4" y="4" width="16" height="16" rx="2" stroke="currentColor" stroke-width="2"></rect><rect x="6" y="6" width="5" height="12" rx="1" fill="currentColor" transform-origin="6px 12px" style="transform: none; transform-origin: 6px 12px;"></rect>',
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
