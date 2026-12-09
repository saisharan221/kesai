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
  chevron: {
    box: "0 0 20 20",
    fill: "currentColor",
    stroke: "none",
    width: 0,
    body: '<path fill-rule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clip-rule="evenodd"></path>',
  },
  task: {
    box: "0 0 24 24",
    fill: "none",
    stroke: "none",
    width: 0,
    body: '<rect x="11" y="16" width="2" height="7" rx="1" fill="currentColor"></rect><rect x="11" y="1" width="2" height="7" rx="1" fill="currentColor"></rect><rect x="13" y="11" width="2" height="12" rx="1" transform="rotate(90 13 11)" fill="currentColor"></rect><rect x="23" y="11" width="2" height="7" rx="1" transform="rotate(90 23 11)" fill="currentColor"></rect><rect x="4.92758" y="20.4867" width="2" height="12.0018" rx="1" transform="rotate(-135 4.92758 20.4867)" fill="currentColor"></rect><rect x="15.3185" y="10.0958" width="2" height="6.99687" rx="1" transform="rotate(-135 15.3185 10.0958)" fill="currentColor"></rect><rect x="20.3488" y="18.9346" width="2" height="6.99653" rx="1" transform="rotate(135 20.3488 18.9346)" fill="currentColor"></rect><rect x="13.4161" y="12.002" width="2" height="11.9956" rx="1" transform="rotate(135 13.4161 12.002)" fill="currentColor"></rect>',
  },
  attempt: {
    box: "0 0 24 24",
    fill: "none",
    stroke: "none",
    width: 0,
    body: '<rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" stroke-width="2"></rect><rect width="6" height="2" rx="1" transform="matrix(1 0 0 -1 9 15)" fill="currentColor"></rect><rect width="2.48444" height="2" rx="1" transform="matrix(1 0 0 -1 10.8042 9)" fill="currentColor"></rect><path d="M12.125 7.06332C11.6119 6.88324 11.0493 7.14809 10.8613 7.65823L7.70722 16.2127C7.52479 16.7075 7.77801 17.2565 8.27281 17.4389C8.7645 17.6202 9.31041 17.3713 9.49607 16.8813L12.7262 8.35528C12.9243 7.83221 12.6528 7.24858 12.125 7.06332Z" fill="currentColor"></path><path d="M11.9626 7.06332C12.4757 6.88324 13.0383 7.14809 13.2264 7.65823L16.3804 16.2127C16.5628 16.7075 16.3096 17.2565 15.8148 17.4389C15.3231 17.6202 14.7772 17.3713 14.5915 16.8813L11.3614 8.35528C11.1633 7.83221 11.4349 7.24858 11.9626 7.06332Z" fill="currentColor"></path>',
  },
  cold: {
    box: "0 0 24 24",
    fill: "none",
    stroke: "none",
    width: 0,
    body: '<path d="M12.0016 2C12.7127 2 13.2872 2.55859 13.2872 3.25V4.42578L13.8898 3.83984C14.2675 3.47266 14.8782 3.47266 15.2518 3.83984C15.6255 4.20703 15.6295 4.80078 15.2518 5.16406L13.2832 7.07812V9.82422L15.75 8.42578L16.4611 5.84375C16.5977 5.34375 17.1281 5.04688 17.6423 5.17969C18.1566 5.3125 18.4619 5.82813 18.3253 6.32813L18.1164 7.08203L19.0645 6.54297C19.6792 6.19531 20.4667 6.39844 20.8243 6.99219C21.1818 7.58594 20.9769 8.35547 20.3622 8.70313L19.3458 9.28125L20.2176 9.50781C20.7319 9.64062 21.0372 10.1563 20.9006 10.6563C20.764 11.1563 20.2337 11.4531 19.7194 11.3203L16.9995 10.6133L14.5528 12L16.9995 13.3867L19.7194 12.6797C20.2337 12.5469 20.764 12.8437 20.9006 13.3437C21.0372 13.8437 20.7319 14.3594 20.2176 14.4922L19.3458 14.7188L20.3622 15.2969C20.9769 15.6445 21.1818 16.4102 20.8243 17.0078C20.4667 17.6055 19.6792 17.8047 19.0645 17.457L18.1164 16.918L18.3253 17.6719C18.4619 18.1719 18.1566 18.6875 17.6423 18.8203C17.1281 18.9531 16.5977 18.6563 16.4611 18.1563L15.75 15.5742L13.2872 14.1758V16.9219L15.2558 18.8359C15.6335 19.2031 15.6335 19.7969 15.2558 20.1602C14.8782 20.5234 14.2675 20.5273 13.8939 20.1602L13.2912 19.5742V20.75C13.2912 21.4414 12.7167 22 12.0056 22C11.2945 22 10.7199 21.4414 10.7199 20.75V19.5742L10.1173 20.1602C9.73964 20.5273 9.12896 20.5273 8.75532 20.1602C8.38169 19.793 8.37767 19.1992 8.75532 18.8359L10.724 16.9219V14.1758L8.25714 15.5742L7.54602 18.1563C7.40942 18.6563 6.87909 18.9531 6.36484 18.8203C5.85058 18.6875 5.54524 18.1719 5.68184 17.6719L5.89076 16.918L4.93456 17.4531C4.31987 17.8008 3.53241 17.5977 3.17485 17.0039C2.81728 16.4102 3.02619 15.6406 3.63687 15.293L4.65333 14.7148L3.78151 14.4883C3.26725 14.3555 2.96191 13.8398 3.09851 13.3398C3.23511 12.8398 3.76544 12.543 4.27969 12.6758L6.99962 13.3828L9.45037 12L7.00364 10.6133L4.28371 11.3203C3.76945 11.4531 3.23913 11.1563 3.10253 10.6563C2.96593 10.1563 3.27127 9.64062 3.78552 9.50781L4.65735 9.28125L3.64089 8.70313C3.02619 8.35547 2.82129 7.58984 3.17886 6.99609C3.53643 6.40234 4.32389 6.19922 4.93858 6.54688L5.88674 7.08594L5.67783 6.33203C5.54123 5.83203 5.84657 5.31641 6.36082 5.18359C6.87508 5.05078 7.4054 5.34766 7.542 5.84766L8.25312 8.42969L10.7159 9.82422V7.07812L8.74729 5.16406C8.36963 4.79688 8.36963 4.20312 8.74729 3.83984C9.12495 3.47656 9.73562 3.47266 10.1093 3.83984L10.7119 4.42578L10.7159 3.25C10.7159 2.55859 11.2904 2 12.0016 2Z" fill="currentColor"></path>',
  },
  info: {
    box: "0 0 24 24",
    fill: "none",
    stroke: "none",
    width: 0,
    body: '<rect x="3" y="3" width="18" height="18" rx="9" stroke="currentColor" stroke-width="2"></rect><path d="M9.90005 11.7C9.90005 11.2029 10.303 10.8 10.8 10.8H11.1041C12.4476 10.8 13.4455 12.044 13.1541 13.3555L12.6031 15.8348C12.5615 16.0222 12.704 16.1999 12.896 16.1999H13.2C13.6971 16.1999 14.1 16.6029 14.1 17.0999C14.1 17.597 13.6971 17.9999 13.2 17.9999H12.896C11.5525 17.9999 10.5545 16.7558 10.846 15.4444L11.397 12.965C11.4386 12.7777 11.296 12.5999 11.1041 12.5999H10.8C10.303 12.5999 9.90005 12.197 9.90005 11.7Z" fill="currentColor"></path><path d="M12 8.39998C12.6628 8.39998 13.2 7.86273 13.2 7.19999C13.2 6.53725 12.6628 6 12 6C11.3373 6 10.8 6.53725 10.8 7.19999C10.8 7.86273 11.3373 8.39998 12 8.39998Z" fill="currentColor"></path>',
  },
  trigger: {
    box: "0 0 20 20",
    fill: "currentColor",
    stroke: "none",
    width: 0,
    body: '<path d="M11.983 1.907a.75.75 0 00-1.292-.657l-8.5 9.5A.75.75 0 002.75 12h6.572l-1.305 6.093a.75.75 0 001.292.657l8.5-9.5A.75.75 0 0017.25 8h-6.572l1.305-6.093z"></path>',
  },
  fn: {
    box: "0 0 24 24",
    fill: "none",
    stroke: "none",
    width: 0,
    body: '<rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" stroke-width="2"></rect><path fill-rule="evenodd" clip-rule="evenodd" d="M14.9987 7.99477C13.8955 7.99477 13.0012 8.88907 13.0012 9.99225V10.6649H14.3363H15.3376V12.6675H14.3363H13.0012V14.0084C13.0012 16.2171 11.2107 18.0077 9.00191 18.0077H8.00062V16.0051H9.00191C10.1047 16.0051 10.9986 15.1111 10.9986 14.0084V12.6675H9.66357H8.66228V10.6649H9.66357H10.9986V9.99225C10.9986 7.78308 12.7895 5.99219 14.9987 5.99219H16V7.99477H14.9987Z" fill="currentColor"></path>',
  },
  wait: {
    box: "0 0 24 24",
    fill: "none",
    stroke: "none",
    width: 0,
    body: '<path fill-rule="evenodd" clip-rule="evenodd" d="M2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12ZM8 8.25C8 7.55964 8.55964 7 9.25 7C9.94036 7 10.5 7.55964 10.5 8.25V15.75C10.5 16.4404 9.94036 17 9.25 17C8.55964 17 8 16.4404 8 15.75V8.25ZM14.75 7C14.0596 7 13.5 7.55964 13.5 8.25V15.75C13.5 16.4404 14.0596 17 14.75 17C15.4404 17 16 16.4404 16 15.75V8.25C16 7.55964 15.4404 7 14.75 7Z" fill="currentColor"></path>',
  },
  zoomOut: {
    box: "0 0 24 24",
    fill: "none",
    stroke: "none",
    width: 0,
    body: '<path d="M11.1221 6.60947C11.5011 5.91461 12.4989 5.91461 12.8779 6.60947L17.1934 14.5211C17.5568 15.1875 17.0745 16 16.3155 16L7.68454 16C6.92548 16 6.44317 15.1875 6.80665 14.5211L11.1221 6.60947Z" fill="currentColor"></path>',
  },
  zoomIn: {
    box: "0 0 24 24",
    fill: "none",
    stroke: "none",
    width: 0,
    body: '<path d="M12.8779 16.3905C12.4989 17.0854 11.5011 17.0854 11.1221 16.3905L6.80665 8.47885C6.44317 7.81248 6.92548 7 7.68454 7L16.3155 7C17.0745 7 17.5568 7.81248 17.1934 8.47885L12.8779 16.3905Z" fill="currentColor"></path>',
  },
  shortcuts: {
    box: "0 0 24 24",
    fill: "none",
    stroke: "none",
    width: 0,
    body: '<path d="M7.5 9L12 5L16.5 9" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path><path d="M7.5 15L12 19L16.5 15" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path>',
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
