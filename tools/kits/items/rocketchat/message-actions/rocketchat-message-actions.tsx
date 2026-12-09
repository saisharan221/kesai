"use client";

// SPDX-License-Identifier: MIT
// From Rocket.Chat 9.1.0 (MIT); made standalone by Kesai Teardowns
//
// Copyright (c) 2015-2022 Rocket.Chat Technologies Corp.
//
// Permission is hereby granted, free of charge, to any person obtaining a copy
// of this software and associated documentation files (the "Software"), to deal
// in the Software without restriction, including without limitation the rights
// to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
// copies of the Software, and to permit persons to whom the Software is
// furnished to do so, subject to the following conditions:
//
// The above copyright notice and this permission notice shall be included in all
// copies or substantial portions of the Software.
//
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
// IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
// FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
// AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
// LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
// OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
// SOFTWARE.
//
// Source: MessageToolbarActionMenu and GenericMenu. Made standalone: the actions come in as data.

import "@fontsource-variable/inter";
import { type KeyboardEvent, useEffect, useRef, useState } from "react";

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

export type RocketTheme = "rocketchat" | "host";

/** Fuselage's colours as --rc-* variables (light, and under `.dark`); "host" uses shadcn tokens. */
const rcTheme = (theme: RocketTheme) =>
  theme === "host"
    ? "[--rc-surface:var(--popover)] [--rc-fg:var(--popover-foreground)] [--rc-hint:var(--muted-foreground)] [--rc-edge:var(--border)] [--rc-input-edge:var(--input)] [--rc-hover:var(--accent)] [--rc-secondary:var(--secondary)] [--rc-primary:var(--primary)] [--rc-primary-fg:var(--primary-foreground)] [--rc-strong:var(--foreground)] [--rc-danger:var(--destructive)] [--rc-link:var(--primary)] [--rc-tint:var(--muted)] [--rc-ring:var(--ring)] [--rc-focus-edge:var(--ring)]"
    : cx(
        "[--rc-surface:#ffffff] [--rc-fg:#2f343d] [--rc-strong:#1f2329] [--rc-hint:#6c737a] [--rc-edge:#ebecef] [--rc-input-edge:#cbced1] [--rc-hover:#f2f3f5] [--rc-secondary:#e4e7ea] [--rc-primary:#156ff5] [--rc-primary-fg:#ffffff] [--rc-danger:#9b1325] [--rc-link:#095ad2] [--rc-tint:#e4e7ea] [--rc-ring:#d1ebfe] [--rc-focus-edge:#156ff5]",
        "dark:[--rc-surface:#262931] dark:[--rc-fg:#c1c7d0] dark:[--rc-strong:#e4e7ea] dark:[--rc-hint:#9ea2a8] dark:[--rc-edge:#2f343d] dark:[--rc-input-edge:#404754] dark:[--rc-hover:#353b45] dark:[--rc-secondary:#353b45] dark:[--rc-primary:#095ad2] dark:[--rc-danger:#d88892] dark:[--rc-link:#739ede] dark:[--rc-tint:#2d3039] dark:[--rc-ring:#0b3f8a] dark:[--rc-focus-edge:#6292da]",
      );

const rcFont =
  "font-['Inter_Variable',Inter,ui-sans-serif,system-ui,sans-serif] antialiased leading-5 text-left [text-rendering:optimizeLegibility] [&_*]:box-border box-border";
const rcRing = "outline-none focus-visible:shadow-[0_0_0_2px_var(--rc-focus-edge)]";
const rcShadow = "shadow-[0_0_2px_rgba(47,52,61,0.08),0_0_12px_rgba(47,52,61,0.12)]";

/** Glyphs from Rocket.Chat's own icon set (packages/icons). */
const ICONS: Record<string, [string, string]> = {
  kebab: [
    "0 0 32 32",
    "M18 8C18 9.10457 17.1046 10 16 10C14.8954 10 14 9.10457 14 8C14 6.89543 14.8954 6 16 6C17.1046 6 18 6.89543 18 8Z M18 16C18 17.1046 17.1046 18 16 18C14.8954 18 14 17.1046 14 16C14 14.8954 14.8954 14 16 14C17.1046 14 18 14.8954 18 16Z M18 24C18 25.1046 17.1046 26 16 26C14.8954 26 14 25.1046 14 24C14 22.8954 14.8954 22 16 22C17.1046 22 18 22.8954 18 24Z",
  ],
  "reply-directly": [
    "0 0 32 32",
    "M11.7071 9.29289C11.3166 8.90237 10.6834 8.90237 10.2929 9.29289L4.29289 15.2929C3.90237 15.6834 3.90237 16.3166 4.29289 16.7071L10.2929 22.7071C10.6834 23.0976 11.3166 23.0976 11.7071 22.7071C12.0976 22.3166 12.0976 21.6834 11.7071 21.2929L7.41421 17H25.5V21C25.5 21.5523 25.9477 22 26.5 22C27.0523 22 27.5 21.5523 27.5 21V16C27.5 15.4477 27.0523 15 26.5 15H7.41421L11.7071 10.7071C12.0976 10.3166 12.0976 9.68342 11.7071 9.29289Z",
  ],
  discussion: [
    "0 0 32 32",
    "M11.0346 12.4532V12.5001L11.0302 12.5468C10.836 14.6114 11.5939 16.045 12.8225 17.0497C14.0971 18.092 15.93 18.7055 17.8535 18.912C19.7731 19.1181 21.8961 18.9412 23.5743 18.5982C24.3003 18.4498 24.9176 18.2755 25.3833 18.1001C25.3258 18.0754 25.2668 18.0504 25.2064 18.0249L25.162 18.0062L25.1619 18.0061C24.9607 17.9212 24.7175 17.8186 24.5296 17.7171C24.207 17.5427 23.8704 17.3341 23.6152 17.1009C23.4908 16.9872 23.3301 16.8181 23.2183 16.5937C23.0982 16.3528 23.001 15.9671 23.1837 15.5551C23.8636 14.022 24.1773 13.2025 24.3263 12.6748C24.4588 12.2051 24.4588 11.983 24.4588 11.583V11.5763C24.4588 11.3104 24.2777 9.8749 23.3361 8.53398C22.4417 7.26013 20.816 6 17.7467 6C14.9736 6 13.3446 7.09623 12.3789 8.39237C11.3768 9.73747 11.0346 11.378 11.0346 12.4532ZM26.137 17.7199C26.1373 17.72 26.1347 17.7228 26.1284 17.7283C26.1336 17.7227 26.1367 17.7199 26.137 17.7199ZM17.7467 4C21.4822 4 23.7125 5.58961 24.9729 7.3847C26.1863 9.11273 26.4588 10.9654 26.4588 11.5763C26.4588 12.0489 26.458 12.4846 26.2511 13.218C26.0833 13.8125 25.7807 14.604 25.2495 15.8254C25.3158 15.8659 25.3927 15.9101 25.4807 15.9577C25.5773 16.0099 25.7342 16.0767 25.9848 16.1826C26.2099 16.2777 26.4922 16.3972 26.7539 16.5319C26.9998 16.6584 27.3187 16.8429 27.5656 17.0992C27.8247 17.3681 28.1526 17.8924 27.9261 18.5494C27.7819 18.9674 27.4591 19.2399 27.2366 19.3972C26.9848 19.5752 26.6819 19.7289 26.3635 19.8624C25.7225 20.1313 24.8935 20.3699 23.9747 20.5577C22.1367 20.9334 19.8032 21.1329 17.6399 20.9006C15.4806 20.6687 13.2305 19.9669 11.5564 18.5979C9.84588 17.1991 8.79142 15.1408 9.03477 12.4058C9.04429 10.9974 9.47823 8.93825 10.7751 7.19749C12.1231 5.38815 14.3501 4 17.7467 4ZM24.9518 15.6125C24.9493 15.6096 24.9479 15.6082 24.9478 15.6082C24.9478 15.6082 24.9479 15.6084 24.9483 15.6088C24.9489 15.6095 24.9501 15.6107 24.9518 15.6125ZM6.02705 13.8848C6.53119 13.1668 7.19049 12.4816 8.03921 11.918C8.00291 12.4979 8.00001 13.038 8.00001 13.5001C8.02195 13.8338 8.05981 14.1577 8.11272 14.4719C7.94544 14.6562 7.7966 14.845 7.66386 15.034C6.72234 16.375 6.54121 17.8105 6.54121 18.0764V18.083V18.083C6.5412 18.4831 6.5412 18.7052 6.67374 19.1748C6.82265 19.7025 7.13643 20.5221 7.81631 22.0552C7.99901 22.4672 7.90182 22.8528 7.78173 23.0938C7.66991 23.3181 7.50922 23.4872 7.38481 23.6009C7.12964 23.8342 6.79298 24.0427 6.47039 24.2171C6.28247 24.3187 6.03933 24.4213 5.83812 24.5062L5.83808 24.5062L5.838 24.5062L5.7936 24.525C5.73321 24.5505 5.67419 24.5755 5.61669 24.6002C6.08241 24.7756 6.6997 24.9499 7.42574 25.0983C9.10385 25.4412 11.2269 25.6182 13.1465 25.4121C15.07 25.2055 16.9029 24.5921 18.1775 23.5497C18.7033 23.1198 19.1429 22.6112 19.4586 22.0082C20.1917 22.019 20.927 22.0041 21.6419 21.9673C21.2184 23.2383 20.443 24.2807 19.4436 25.098C17.7695 26.467 15.5194 27.1688 13.3601 27.4006C11.1968 27.6329 8.86325 27.4334 7.02527 27.0578C6.10646 26.87 5.27749 26.6314 4.63647 26.3625C4.31815 26.229 4.01515 26.0752 3.7634 25.8972C3.54094 25.7399 3.21812 25.4674 3.07394 25.0494C2.84735 24.3925 3.17534 23.8682 3.43443 23.5993C3.68132 23.343 4.00019 23.1585 4.24611 23.0319C4.50776 22.8973 4.79015 22.7777 5.0152 22.6826C5.26578 22.5768 5.42269 22.51 5.51933 22.4577C5.60725 22.4102 5.68415 22.3659 5.75052 22.3255C5.21932 21.104 4.91669 20.3125 4.74891 19.718C4.54195 18.9846 4.54121 18.5489 4.54121 18.0764C4.54121 17.4654 4.81372 15.6128 6.02705 13.8848ZM4.86299 24.22C4.86271 24.22 4.86531 24.2229 4.87158 24.2284C4.8664 24.2227 4.86326 24.22 4.86299 24.22ZM6.05221 22.1082L6.05105 22.1093L6.0482 22.1125C6.05105 22.1097 6.0523 22.1082 6.05221 22.1082Z",
  ],
  "bell-off": [
    "0 0 32 32",
    "M15.9988 4.09253C18.0714 4.09253 20.0708 4.79945 21.6779 6.0795L20.3196 7.43785C19.0781 6.50829 17.5643 5.99807 15.9988 5.99807C14.0818 5.99807 12.2424 6.76308 10.8855 8.12624C9.52852 9.48954 8.76537 11.3395 8.76537 13.2694C8.76537 15.8084 8.41363 18.0819 7.94541 19.812L5.0676 22.6898C5.05322 22.5957 5.046 22.5003 5.04614 22.4045C5.04664 22.0786 5.13224 21.7583 5.29472 21.4756C5.9341 20.3644 6.85982 17.2562 6.85982 13.2694C6.85982 10.837 7.82161 8.50326 9.535 6.78193C11.2485 5.06045 13.5735 4.09253 15.9988 4.09253Z M24.928 11.3147L23.2277 13.015C23.2307 13.0996 23.2322 13.1844 23.2322 13.2694C23.2322 17.4113 24.1687 20.8447 25.0207 22.3683H13.8744L11.5894 24.6533C11.8071 25.3739 12.2001 26.0371 12.7421 26.5791C13.6062 27.4431 14.7781 27.9286 16.0001 27.9286C17.2221 27.9286 18.394 27.4431 19.2581 26.5791C19.894 25.9431 20.3248 25.1405 20.508 24.2738H25.0945L25.0979 24.2738C25.4251 24.2727 25.746 24.1851 26.0284 24.0203C26.3108 23.8555 26.5446 23.6194 26.7067 23.3361C26.8689 23.0527 26.9539 22.7319 26.9537 22.4056C26.9534 22.0794 26.8678 21.7587 26.7051 21.4756L26.7045 21.4747C26.0643 20.3636 25.1377 17.2572 25.1377 13.2694C25.1377 12.607 25.0664 11.952 24.928 11.3147ZM18.5285 24.2738C18.3942 24.63 18.185 24.9573 17.9106 25.2316C17.4039 25.7383 16.7167 26.023 16.0001 26.023C15.2835 26.023 14.5962 25.7383 14.0895 25.2316C13.8152 24.9573 13.6059 24.63 13.4717 24.2738H18.5285Z M25.2929 5.29295C25.6834 4.90243 26.3166 4.90243 26.7071 5.29295C27.0976 5.68348 27.0976 6.31664 26.7071 6.70717L5.70711 27.7072C5.31658 28.0977 4.68342 28.0977 4.29289 27.7072C3.90237 27.3166 3.90237 26.6835 4.29289 26.293L25.2929 5.29295Z",
  ],
  pin: [
    "0 0 32 32",
    "M16.4305 5.0006C16.9828 4.04402 18.2063 3.71591 19.1629 4.26818L24.9617 7.61584C25.918 8.16822 26.2454 9.3918 25.6932 10.3483L20.6834 19.025L22.0008 22.608C22.2913 23.3981 22.0567 24.2854 21.4129 24.8278C20.7688 25.3701 19.8531 25.4509 19.1238 25.0299L13.9285 22.0299L10.9285 27.2262C10.6524 27.7045 10.0406 27.8685 9.56232 27.5924C9.08403 27.3163 8.91997 26.7045 9.19611 26.2262L12.1961 21.0299L6.99982 18.0299C6.2708 17.6088 5.88347 16.7758 6.03107 15.9469C6.17894 15.1184 6.82971 14.4712 7.659 14.3278L11.4207 13.6774L16.4305 5.0006ZM12.6854 15.4879L7.99982 16.2985L14.0574 19.7955L14.0623 19.7985L14.0662 19.8004L20.1238 23.2985L18.4832 18.8356L23.9617 9.34826L18.1629 6.0006L12.6854 15.4879Z",
  ],
  star: [
    "0 0 32 32",
    "M14.4078 4.15153C14.9755 2.31929 17.5471 2.25961 18.1991 4.06355L20.3811 10.0999H26.4886C28.2971 10.0999 29.1769 12.3094 27.8634 13.5525L23.2418 17.9265L24.9101 24.7281C25.3529 26.5334 23.3086 27.9136 21.7997 26.828L16.2453 22.8319L10.6909 26.828C9.18201 27.9136 7.13762 26.5334 7.58044 24.7281L9.24322 17.9491L4.3185 13.5989C2.9379 12.3794 3.80047 10.0999 5.64257 10.0999H12.5648L14.4078 4.15153ZM18.5002 10.7798L16.3182 4.74343L14.4752 10.6919C14.2158 11.5292 13.4414 12.0999 12.5648 12.0999L5.64257 12.0999L10.5673 16.4501C11.1246 16.9424 11.3628 17.7033 11.1856 18.4255L9.52286 25.2045L15.0773 21.2084C15.775 20.7064 16.7155 20.7064 17.4133 21.2084L22.9677 25.2045L21.2994 18.403C21.1281 17.7047 21.3448 16.9682 21.867 16.4739L26.4886 12.0999H20.3811C19.5387 12.0999 18.7866 11.5721 18.5002 10.7798Z",
  ],
  flag: [
    "0 0 32 32",
    "M8.33333 5.33325C8.33333 4.78097 8.78105 4.33325 9.33333 4.33325H24.9778C25.3565 4.33325 25.7028 4.54725 25.8722 4.88604C26.0416 5.22482 26.005 5.63023 25.7778 5.93325L21.9611 11.0221L25.7778 16.111C26.005 16.414 26.0416 16.8195 25.8722 17.1582C25.7028 17.497 25.3565 17.711 24.9778 17.711H10.3333V26.6666C10.3333 27.2189 9.88562 27.6666 9.33333 27.6666C8.78105 27.6666 8.33333 27.2189 8.33333 26.6666V5.33325ZM10.3333 15.711H22.9778L19.9111 11.6221C19.6444 11.2666 19.6444 10.7777 19.9111 10.4221L22.9778 6.33325H10.3333V15.711Z",
  ],
  emoji: [
    "0 0 32 32",
    "M27 16C27 22.0751 22.0751 27 16 27C9.92487 27 5 22.0751 5 16C5 9.92487 9.92487 5 16 5C22.0751 5 27 9.92487 27 16ZM29 16C29 8.8203 23.1797 3 16 3C8.8203 3 3 8.8203 3 16C3 23.1797 8.8203 29 16 29C23.1797 29 29 23.1797 29 16ZM10.3148 20.1527C11.1833 20.9427 12.0721 21.517 12.9718 21.9006C14.5285 22.5643 16.0559 22.63 17.4557 22.3258C19.0723 21.9745 20.506 21.1355 21.6595 20.1748C22.3851 19.5705 21.9039 18.5 20.9596 18.5C20.6905 18.5 20.4321 18.599 20.2219 18.767C19.3016 19.5024 18.207 20.1159 17.031 20.3714C16.0001 20.5954 14.8988 20.548 13.7562 20.0608C13.1293 19.7936 12.4719 19.3861 11.7968 18.7949C11.586 18.6103 11.3184 18.5 11.0383 18.5C10.127 18.5 9.64069 19.5396 10.3148 20.1527ZM12.5052 15C13.6098 15 14.5052 14.1046 14.5052 13C14.5052 11.8954 13.6098 11 12.5052 11C11.4007 11 10.5052 11.8954 10.5052 13C10.5052 14.1046 11.4007 15 12.5052 15ZM19.5052 15C20.6098 15 21.5052 14.1046 21.5052 13C21.5052 11.8954 20.6098 11 19.5052 11C18.4007 11 17.5052 11.8954 17.5052 13C17.5052 14.1046 18.4007 15 19.5052 15Z",
  ],
  permalink: [
    "0 0 32 32",
    "M7.87931 8.61289L7.44268 9.05885C6.28356 10.2427 6.30364 12.1421 7.48753 13.3013L12.0382 17.7567C13.2221 18.9158 15.1215 18.8957 16.2806 17.7118L16.7172 17.2659C16.7398 17.2428 16.762 17.2194 16.7837 17.1958L16.7868 17.1989C16.9683 17.0144 17.2208 16.8999 17.5 16.8999C18.0523 16.8999 18.5 17.3476 18.5 17.8999C18.5 18.1999 18.3679 18.469 18.1587 18.6523L18.1463 18.6651L17.7097 19.111C15.7778 21.0842 12.6121 21.1177 10.639 19.1858L6.08834 14.7303C4.11519 12.7985 4.08172 9.63282 6.0136 7.65966L6.45022 7.21371C8.38209 5.24055 11.5477 5.20709 13.5209 7.13896L15.8551 9.42431C15.8856 9.45077 15.9145 9.47906 15.9416 9.50899L15.9532 9.52042L15.9525 9.52122C16.1066 9.69716 16.2 9.92763 16.2 10.1799C16.2 10.7322 15.7523 11.1799 15.2 11.1799C14.9553 11.1799 14.7312 11.092 14.5574 10.9461L14.5541 10.9495L12.1217 8.56805C10.9378 7.40892 9.03843 7.429 7.87931 8.61289ZM24.6207 24.0001L25.0573 23.5542C26.2164 22.3703 26.1964 20.4709 25.0125 19.3118L20.4618 14.8563C19.2779 13.6972 17.3785 13.7173 16.2194 14.9012L15.7828 15.3471C15.7602 15.3702 15.738 15.3936 15.7163 15.4172L15.7132 15.4141C15.5317 15.5987 15.2792 15.7131 15 15.7131C14.4477 15.7131 14 15.2654 14 14.7131C14 14.4131 14.1321 14.144 14.3413 13.9607L14.3537 13.948L14.7903 13.502C16.7222 11.5288 19.8879 11.4954 21.861 13.4273L26.4117 17.8827C28.3848 19.8146 28.4183 22.9802 26.4864 24.9534L26.0498 25.3993C24.1179 27.3725 20.9523 27.4059 18.9791 25.4741L16.6449 23.1887C16.6144 23.1623 16.5855 23.134 16.5584 23.104L16.5468 23.0926L16.5475 23.0918C16.3934 22.9159 16.3 22.6854 16.3 22.4331C16.3 21.8808 16.7477 21.4331 17.3 21.4331C17.5447 21.4331 17.7688 21.521 17.9426 21.6669L17.9459 21.6635L20.3783 24.045C21.5622 25.2041 23.4616 25.184 24.6207 24.0001Z",
  ],
  copy: [
    "0 0 32 32",
    "M14.5 8.5C13.3954 8.5 12.5 9.39543 12.5 10.5V25.5C12.5 26.6046 13.3954 27.5 14.5 27.5H25.5C26.6046 27.5 27.5 26.6046 27.5 25.5V16C27.5 15.7966 27.438 15.598 27.3222 15.4308L23.1204 9.36158C22.7469 8.82198 22.1323 8.5 21.476 8.5H20H14.5ZM14.5 10.5H19V15C19 16.1046 19.8954 17 21 17H25.5V25.5H14.5V10.5ZM21 15V10.5H21.476L24.5914 15H21ZM4.5 6.5V21.5C4.5 22.6046 5.39543 23.5 6.5 23.5H10H10.5V21.5H10H6.5V6.5H10.5H14.0576H16.7606L15.5375 5.15465C15.1585 4.73771 14.6211 4.5 14.0576 4.5H6.5C5.39543 4.5 4.5 5.39543 4.5 6.5Z",
  ],
  edit: [
    "0 0 32 32",
    "M24.841 4.0706L28.0554 7.47976C28.8023 8.2719 28.7783 9.51592 28.0016 10.2788L11.1961 26.7825C10.8868 27.0862 10.4872 27.2812 10.0576 27.3382L6.56885 27.8007C5.18073 27.9847 4.03809 26.7221 4.35934 25.3592L5.27696 21.4663C5.3607 21.111 5.54005 20.7854 5.79559 20.5248L21.9578 4.04235C22.7527 3.23172 24.0622 3.24455 24.841 4.0706ZM20.1534 8.73912L23.4045 11.9902L26.6002 8.85179L23.3859 5.44263L20.1534 8.73912ZM18.7531 10.1672L7.22361 21.9251L6.306 25.818L9.79471 25.3555L21.9774 13.3916L18.7531 10.1672Z",
  ],
  report: [
    "0 0 32 32",
    "M16 11C16.5523 11 17 11.4477 17 12V19C17 19.5523 16.5523 20 16 20C15.4477 20 15 19.5523 15 19V12C15 11.4477 15.4477 11 16 11Z M16 21C16.5523 21 17 21.4477 17 22C17 22.5523 16.5523 23 16 23C15.4477 23 15 22.5523 15 22C15 21.4477 15.4477 21 16 21Z M17.7219 4.94824L28.9694 23.9826C29.7572 25.3158 28.7961 27 27.2476 27H4.75245C3.20385 27 2.24278 25.3158 3.0306 23.9826L14.2781 4.94824C15.0523 3.63818 16.9477 3.63819 17.7219 4.94824ZM4.75245 25L27.2476 25L16 5.9657L4.75245 25Z",
  ],
  trash: [
    "0 0 32 32",
    "M23 27H9V13H23V27ZM7 27C7 28.1046 7.89543 29 9 29H23C24.1046 29 25 28.1046 25 27V13C26.1046 13 27 12.1046 27 11V7C27 5.89543 26.1046 5 25 5H18C18 3.89543 17.1046 3 16 3C14.8954 3 14 3.89543 14 5H7C5.89543 5 5 5.89543 5 7V11C5 12.1046 5.89543 13 7 13V27ZM16 7H25V11H23H9H7L7 7H16ZM13 17V23C13 23.5523 13.4477 24 14 24C14.5523 24 15 23.5523 15 23V17C15 16.4477 14.5523 16 14 16C13.4477 16 13 16.4477 13 17ZM18 16C17.4477 16 17 16.4477 17 17V23C17 23.5523 17.4477 24 18 24C18.5523 24 19 23.5523 19 23V17C19 16.4477 18.5523 16 18 16Z",
  ],
};

const Icon = ({
  name,
  size = 20,
  className,
}: {
  name: string;
  size?: number;
  className?: string;
}) => (
  <svg
    aria-hidden="true"
    width={size}
    height={size}
    viewBox={ICONS[name]?.[0]}
    fill="currentColor"
    fillRule="evenodd"
    className={cx("shrink-0", className)}
  >
    <path d={ICONS[name]?.[1]} />
  </svg>
);

/** A menu button and its Fuselage popover: arrows move, Enter runs, Escape returns focus. */
function useMenu(initialOpen: boolean) {
  const [open, setOpen] = useState(initialOpen);
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const items = () => [...(menu.current?.querySelectorAll<HTMLElement>("[data-kesai-item]") ?? [])];
  const startedOpen = useRef(initialOpen);
  const byPointer = useRef(false);
  useEffect(() => {
    // Focus moves on a user's open; a menu that starts open leaves the page's focus alone.
    if (!open) startedOpen.current = false;
    else if (!startedOpen.current)
      (byPointer.current ? menu.current : items()[0])?.focus({ preventScroll: true });
  }, [open]);
  const close = () => {
    setOpen(false);
    requestAnimationFrame(() => trigger.current?.focus());
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const list = items();
    const at = list.indexOf(document.activeElement as HTMLElement);
    const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: list.length - 1 }[event.key];
    if (to !== undefined) {
      event.preventDefault();
      list[(to + list.length) % list.length]?.focus();
    } else if (event.key === "Escape" || event.key === "Tab") {
      event.preventDefault();
      close();
    }
  };
  const highlight = {
    onFocus: (e: { target: HTMLElement }) => e.target.setAttribute("data-highlighted", ""),
    onBlur: (e: { target: HTMLElement }) => e.target.removeAttribute("data-highlighted"),
  };
  return { byPointer, open, setOpen, close, trigger, menu, onKeyDown, highlight };
}

const popover = cx(
  "absolute z-50 rounded-[4px] border border-(--rc-edge) bg-(--rc-surface) py-[11px] max-sm:fixed max-sm:inset-x-0 max-sm:bottom-0 max-sm:top-auto max-sm:max-h-[90vh] max-sm:w-auto max-sm:overflow-auto max-sm:rounded-b-none max-sm:border-x-0 max-sm:py-0",
  rcShadow,
);
const row =
  "flex h-7 w-full cursor-pointer items-center gap-1 border-0 bg-transparent px-3 text-left text-[14px] leading-5 whitespace-nowrap outline-none hover:bg-(--rc-hover) focus-visible:bg-(--rc-hover) focus-visible:shadow-[inset_0_0_0_2px_var(--rc-focus-edge)] max-sm:h-9 max-sm:px-4";
const rule = <hr className="mx-0 my-1 h-px border-0 bg-(--rc-edge)" />;
export interface MessageAction {
  id: string;
  label: string;
  icon: string;
  danger?: boolean;
}

const GROUPS: MessageAction[][] = [
  [
    { id: "reply-dm", label: "Reply in direct message", icon: "reply-directly" },
    { id: "discussion", label: "Start a discussion", icon: "discussion" },
  ],
  [
    { id: "unfollow", label: "Unfollow message", icon: "bell-off" },
    { id: "pin", label: "Pin", icon: "pin" },
    { id: "star", label: "Star", icon: "star" },
    { id: "unread", label: "Mark unread", icon: "flag" },
    { id: "reactions", label: "Reactions", icon: "emoji" },
  ],
  [
    { id: "copy-link", label: "Copy link", icon: "permalink" },
    { id: "copy-text", label: "Copy text", icon: "copy" },
  ],
  [
    { id: "edit", label: "Edit", icon: "edit" },
    { id: "report", label: "Report", icon: "report", danger: true },
    { id: "delete", label: "Delete", icon: "trash", danger: true },
  ],
];

export function MessageActions({
  groups = GROUPS,
  onAction,
  defaultOpen = false,
  theme = "rocketchat",
}: {
  groups?: MessageAction[][];
  onAction?: (id: string) => void;
  defaultOpen?: boolean;
  theme?: RocketTheme;
}) {
  const m = useMenu(defaultOpen);
  return (
    <div className={cx(rcTheme(theme), rcFont, "relative inline-block text-(--rc-fg)")}>
      <button
        ref={m.trigger}
        type="button"
        data-kesai-trigger=""
        aria-haspopup="menu"
        aria-expanded={m.open}
        aria-label="More"
        onClick={(e) => {
          m.byPointer.current = e.detail > 0;
          m.setOpen(!m.open);
        }}
        className={cx(
          "flex size-7 items-center justify-center rounded-[4px] border-0 bg-transparent p-0 aria-expanded:bg-(--rc-secondary)",
          rcRing,
        )}
      >
        <Icon name="kebab" />
      </button>
      {m.open && (
        <div className={cx(popover, "top-8 right-0")}>
          <div
            ref={m.menu}
            tabIndex={-1}
            role="menu"
            aria-label="Message actions"
            data-kesai-part="message-actions"
            onKeyDown={m.onKeyDown}
            {...m.highlight}
            className="w-[205.4px] outline-none max-sm:w-full"
          >
            {groups.map((group, g) => (
              // biome-ignore lint/a11y/useSemanticElements: matches the product's element; the behaviour checks cover it
              <div role="group" key={group[0]?.id}>
                {g > 0 && rule}
                {group.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="menuitem"
                    tabIndex={item === groups[0]?.[0] ? 0 : -1}
                    data-kesai-item=""
                    data-kesai-target={item.id === "pin" ? "hover" : undefined}
                    onClick={() => {
                      onAction?.(item.id);
                      m.close();
                    }}
                    className={cx(row, item.danger && "text-(--rc-danger)")}
                  >
                    <Icon name={item.icon} />
                    {item.label}
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
