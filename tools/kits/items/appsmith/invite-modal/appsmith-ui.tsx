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
// Tokens and component looks follow @appsmith/ads, which is ISC:
// Copyright (c) 2021 Appsmith Inc.
//
// Permission to use, copy, modify, and/or distribute this software for any purpose with or without
// fee is hereby granted, provided that the above copyright notice and this permission notice appear
// in all copies.
//
// THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH REGARD TO THIS
// SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE
// AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
// WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT,
// NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR
// PERFORMANCE OF THIS SOFTWARE.
//
// Source: the Appsmith Design System tokens (packages/design-system/ads, colours and focus ring).
// Changed: only the tokens and helpers these components use.

export const cn = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

/** The ring every control shows on keyboard focus. */
export const RING =
  "outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#4c5664]";
